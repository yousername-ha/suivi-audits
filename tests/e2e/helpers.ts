/* Outils des tests de bout en bout : TOTP, jeton d'installation, surveillance des violations de CSP, appels API. */
import { execSync } from 'node:child_process';
import crypto from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { APIRequestContext, APIResponse, Browser, BrowserContext, Page } from '@playwright/test';
import { expect } from '@playwright/test';

/** Les critères sont repliés dans la boîte d'outils. Ouvre uniquement le panneau qui possède le champ demandé,
 * puis vérifie son accès ; les assertions métier des scénarios restent inchangées. */
export async function ouvrirFiltres(page: Page, nom: string | RegExp) {
  const champs = page
    .getByLabel(nom, { exact: true })
    .and(page.locator('input:not([type="hidden"]), select, textarea, button'));
  await champs.first().waitFor({ state: 'attached' });
  for (const candidat of await champs.all()) if (await candidat.isVisible()) return;
  const champ = champs.first();
  const panneau = champ.locator(
    'xpath=ancestor::*[contains(concat(" ", normalize-space(@class), " "), " filtres-avances ")][1]',
  );
  const declencheur = await panneau.getAttribute('aria-labelledby');
  if (!declencheur) throw new Error(`Le filtre « ${String(nom)} » n'a pas de bouton d'ouverture associé`);
  await page.locator(`[id=${JSON.stringify(declencheur)}]`).click();
  await expect(champ).toBeVisible();
}

/** Attend la fin de l'ouverture des fenêtres affichées, avant une analyse d'accessibilité : opacité calculée à 1 et aucune
 * animation en cours sur chaque fenêtre (dialog, alertdialog), sur le voile d'une fenêtre Mantine et sur leurs ancêtres.
 * Analysée pendant le fondu, une fenêtre mêle ses couleurs au fond (contraste 4,49 pour 4,5 mesuré sur un exécuteur lent,
 * lot ROBUSTESSE-TESTS du 23/11/2026) ; une attente fixe ne suffit pas. Sans fenêtre affichée, rend la main tout de suite. */
export async function attendreFenetresStables(page: Page) {
  await page
    .waitForFunction(
      () =>
        [
          ...document.querySelectorAll(
            '[role="dialog"], [role="alertdialog"], .mantine-Modal-overlay, .mantine-Drawer-overlay',
          ),
        ]
          .filter((fenetre) => fenetre.getClientRects().length > 0)
          .every((fenetre) => {
            for (let e: Element | null = fenetre; e; e = e.parentElement)
              if (
                getComputedStyle(e).opacity !== '1' ||
                e.getAnimations().some((a) => a.pending || a.playState === 'running')
              )
                return false;
            return true;
          }),
      undefined,
      { timeout: 10_000 },
    )
    .catch((e: unknown) => {
      throw new Error(`Fenêtre encore en transition avant l'analyse d'accessibilité : ${String(e)}`, { cause: e });
    });
}

/** Ordinateur (1 024 px et plus), dans les deux thèmes : menu horizontal (ADR 0126). Ouvre la liste d'une famille, si elle ne
 * l'est pas déjà, et rend le menu. */
export async function ouvrirFamille(page: Page, nom: string | RegExp) {
  const nav = page.getByRole('navigation', { name: 'Navigation principale' });
  const famille = nav.getByRole('button', { name: nom });
  if ((await famille.getAttribute('aria-expanded')) !== 'true') await famille.click();
  await expect(famille).toHaveAttribute('aria-expanded', 'true');
  return nav;
}
/** Menu « Compte et administration » de l'en-tête, sur ordinateur : rend l'entrée demandée. */
export async function entreeCompte(page: Page, nom: string) {
  const bouton = page.getByRole('button', { name: 'Compte et administration', exact: true });
  if ((await bouton.getAttribute('aria-expanded')) !== 'true') await bouton.click();
  return page.getByRole('menuitem', { name: nom, exact: true });
}

export const PASSWORD = 'E2e-Mot-de-passe-2026!';

/** Commande qui affiche un nouveau jeton (par défaut sur la pile locale). */
export function setupToken(): string {
  const cmd = process.env.E2E_TOKEN_CMD || 'docker compose exec -T app setup-token';
  const out = execSync(cmd, { cwd: process.env.E2E_STACK_DIR || '../..', encoding: 'utf8' });
  const m = /[A-Z2-9]{5}(-[A-Z2-9]{5}){3}/.exec(out);
  if (!m) throw new Error(`Jeton introuvable dans la sortie de « ${cmd} »`);
  return m[0];
}

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32Decode(s: string): Buffer {
  const out: number[] = [];
  let bits = 0,
    val = 0;
  for (const ch of s.toUpperCase().replace(/[^A-Z2-7]/g, '')) {
    val = (val << 5) | B32.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      out.push((val >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}
export function totp(secret: string, offset = 0): string {
  const c = Buffer.alloc(8);
  c.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000) + offset));
  const h = crypto.createHmac('sha1', base32Decode(secret)).update(c).digest();
  const o = h[h.length - 1]! & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, '0');
}

/** Code TOTP jamais encore utilisé pour ce secret (le serveur refuse le rejeu d'un pas déjà accepté) ;
    attend la fenêtre suivante si nécessaire. */
const lastStep = new Map<string, number>();
export async function freshTotp(secret: string): Promise<string> {
  for (;;) {
    const cur = Math.floor(Date.now() / 30000);
    const step = Math.max(cur - 1, (lastStep.get(secret) ?? 0) + 1);
    if (step <= cur + 1) {
      lastStep.set(secret, step);
      return totp(secret, step - cur);
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
}
export const markTotpUsed = (secret: string, offset = 0) =>
  lastStep.set(secret, Math.max(lastStep.get(secret) ?? 0, Math.floor(Date.now() / 30000) + offset));

/** Violation de la CSP appliquée, ou de Trusted Types relevée en observation (en-tête Report-Only, ADR 0006, addendum du
    24/11/2026). Chromium écrit, au niveau « info » : « This document requires 'TrustedHTML' assignment. The policy is
    report-only… » pour un point d'injection (TrustedScript, TrustedScriptURL de même), et « Creating a TrustedTypePolicy
    named '…' violates the following Content Security policy directive… » pour une politique non déclarée. */
const VIOLATION_CSP =
  /Content Security Policy|Refused to (apply|execute|load)|requires 'Trusted(HTML|Script|ScriptURL)' assignment|TrustedTypePolicy/i;

/** Enregistre toute violation de CSP (Trusted Types compris) et toute erreur JavaScript de la page. */
export function watchPage(page: Page) {
  const problems: string[] = [];
  page.on('console', (m) => {
    if (VIOLATION_CSP.test(m.text())) problems.push(`CSP : ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`JS : ${e.message}`));
  return problems;
}

/** Session API (même cookie que le navigateur du contexte) : connexion complète avec TOTP. */
export async function apiLogin(req: APIRequestContext, username: string, password: string, secret: string) {
  const r = await req.post('/api/auth/login', { data: { username, password } });
  if (!r.ok()) throw new Error(`connexion ${username} : ${r.status()} ${await r.text()}`);
  for (let i = 0; i < 3; i++) {
    const csrf = (await (await req.get('/api/auth/me')).json()).csrf as string;
    const m = await req.post('/api/auth/mfa', {
      data: { code: await freshTotp(secret) },
      headers: { 'x-csrf-token': csrf },
    });
    if (m.ok()) return (await (await req.get('/api/auth/me')).json()).csrf as string;
  }
  throw new Error(`double authentification refusée pour ${username}`);
}

export async function csrfOf(req: APIRequestContext): Promise<string> {
  return (await (await req.get('/api/auth/me')).json()).csrf as string;
}

/** Compte administrateur créé par le parcours d'installation, réutilisé par les autres fichiers de tests. */
const ADMIN_FILE = path.join(os.tmpdir(), 'suivi-e2e-admin.json');
export const saveAdmin = (username: string, secret: string, poivre = '') =>
  writeFileSync(ADMIN_FILE, JSON.stringify({ username, secret, poivre }), { mode: 0o600 });
export const loadAdmin = (): { username: string; secret: string; poivre: string } =>
  JSON.parse(readFileSync(ADMIN_FILE, 'utf8'));

type EtatSession = Awaited<ReturnType<BrowserContext['storageState']>>;
export type SessionEnregistree = { state: EtatSession; csrf: string };

/** Relit une session enregistrée dans un fichier temporaire : rendue seulement si le serveur la reconnaît encore comme
    complète (étape « ok ») et, quand `username` est donné, si elle appartient bien à ce compte. Sinon `null` : l'appelant
    se reconnecte normalement (session fermée par une déconnexion ou un changement de rôle, expirée, autre serveur). */
async function sessionEnregistree(
  browser: Browser,
  fichier: string,
  username?: string,
): Promise<SessionEnregistree | null> {
  if (!existsSync(fichier)) return null;
  try {
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true, storageState: fichier });
    try {
      const me = await (await ctx.request.get('/api/auth/me')).json();
      if (me.stage !== 'ok') return null;
      if (username && String(me.user?.username ?? '').toLowerCase() !== username.toLowerCase()) return null;
      return { state: await ctx.storageState(), csrf: me.csrf as string };
    } finally {
      await ctx.close();
    }
  } catch {
    return null;
  }
}

/** Session administrateur partagée par les fichiers de tests : chaque connexion compte dans la limite par adresse
    (20 par quart d'heure), la suite complète la dépasserait. Rouverte seulement si elle n'est plus valide. */
const SESSION_FILE = path.join(os.tmpdir(), 'suivi-e2e-admin-session.json');
export async function sessionAdmin(browser: Browser): Promise<SessionEnregistree> {
  const valide = await sessionEnregistree(browser, SESSION_FILE);
  if (valide) return valide;
  const admin = loadAdmin();
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
  try {
    const csrf = await apiLogin(ctx.request, admin.username, PASSWORD, admin.secret);
    const state = await ctx.storageState({ path: SESSION_FILE });
    return { state, csrf };
  } finally {
    await ctx.close();
  }
}
/** Enregistre la session déjà ouverte par le parcours d'installation (complète : mot de passe et TOTP présentés) : la
    première utilisation de `sessionAdmin` ne coûte plus de connexion. */
export const enregistrerSessionAdmin = (ctx: BrowserContext) => ctx.storageState({ path: SESSION_FILE });

/** Session d'un compte créé par les tests (même principe que `sessionAdmin`, un fichier par compte). Rouverte par une
    connexion complète seulement si la session enregistrée n'est plus valide (rôle modifié, compte recréé, expirée). */
const fichierSession = (username: string) =>
  path.join(os.tmpdir(), `suivi-e2e-session-${username.replace(/[^\w.-]/g, '_')}.json`);
export async function sessionCompte(
  browser: Browser,
  username: string,
  secret: string,
  password = PASSWORD,
): Promise<SessionEnregistree> {
  const fichier = fichierSession(username);
  const valide = await sessionEnregistree(browser, fichier, username);
  if (valide) return valide;
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
  try {
    const csrf = await apiLogin(ctx.request, username, password, secret);
    return { state: await ctx.storageState({ path: fichier }), csrf };
  } finally {
    await ctx.close();
  }
}

/** Prépare, dans le contexte `ctx`, un compte créé par l'administrateur : connexion avec le mot de passe provisoire,
    enrôlement TOTP, mot de passe personnel. La session obtenue est déjà complète (second facteur présenté à l'enrôlement,
    mot de passe changé, session courante conservée) : aucune seconde connexion n'est nécessaire, `ctx` reste connecté et la
    session est enregistrée pour `sessionCompte`. Retombe sur une connexion complète si le serveur ne la juge pas complète. */
export async function preparerCompte(
  ctx: BrowserContext,
  username: string,
  temp: string,
): Promise<{ secret: string; csrf: string }> {
  const rq = ctx.request;
  const controle = async (r: APIResponse, etape: string) => {
    if (!r.ok()) throw new Error(`préparation de ${username}, ${etape} : ${r.status()} ${await r.text()}`);
    return r;
  };
  await controle(await rq.post('/api/auth/login', { data: { username, password: temp } }), 'connexion provisoire');
  let csrf = await csrfOf(rq);
  const begin = await (
    await controle(
      await rq.post('/api/account/totp/begin', { data: {}, headers: { 'x-csrf-token': csrf } }),
      'début de l’enrôlement TOTP',
    )
  ).json();
  await controle(
    await rq.post('/api/account/totp/confirm', {
      data: { code: totp(begin.secret) },
      headers: { 'x-csrf-token': csrf },
    }),
    'confirmation TOTP',
  );
  markTotpUsed(begin.secret);
  csrf = await csrfOf(rq);
  await controle(
    await rq.post('/api/account/password', {
      data: { current: temp, next: PASSWORD },
      headers: { 'x-csrf-token': csrf },
    }),
    'mot de passe personnel',
  );
  const me = await (await rq.get('/api/auth/me')).json();
  csrf = me.stage === 'ok' ? (me.csrf as string) : await apiLogin(rq, username, PASSWORD, begin.secret);
  await ctx.storageState({ path: fichierSession(username) });
  return { secret: begin.secret as string, csrf };
}

/** Crée un écart du périmètre commun (ce que le module Audit et le tableau de bord lisent comme constat). */
export async function creerEcartCommun(
  req: APIRequestContext,
  csrf: string,
  e: {
    name: string;
    source?: 'AFNOR' | 'Interne';
    classification?: 'majeure' | 'mineure' | 'point_sensible';
    items?: string[];
    dueAt?: string;
  },
): Promise<string> {
  const r = await req.post('/api/grc/00000000-0000-4000-8000-000000000001/objects', {
    headers: { 'X-CSRF-Token': csrf },
    data: {
      kind: 'nonconformity',
      name: e.name,
      data: {
        source: e.source ?? '',
        classification: e.classification ?? '',
        refs: (e.items ?? []).map((i) => 'legacy:items:' + i),
        dueAt: e.dueAt ?? '',
      },
    },
  });
  if (!r.ok()) throw new Error(`écart commun : ${r.status()} ${await r.text()}`);
  return ((await r.json()) as { id: string }).id;
}

/** Écrit l'état historique souhaité (ADR 0040) : les modules repris dans des tables passent par l'import « Remplacer un
    module » (seule voie d'écriture hors écrans natifs). */
export async function ecrireEtat(req: APIRequestContext, csrf: string, souhaite: Record<string, unknown>) {
  const modules = (await (await req.get('/api/suivi/modules')).json()) as { key: string; takenOver: boolean }[];
  const repris = modules.filter((m) => m.takenOver).map((m) => m.key);
  const lire = async () => {
    const r = await req.get('/api/suivi/etat');
    return { data: (await r.json()) as Record<string, unknown> };
  };
  const avant = (await lire()).data;
  // Une clé absente de l'état souhaité mais présente dans l'instance est vidée (liste ou objet vide, équivalent à son absence).
  souhaite = { ...souhaite };
  for (const k of repris) {
    const v = avant[k];
    if (!(k in souhaite) && v && typeof v === 'object') souhaite[k] = Array.isArray(v) ? [] : {};
  }
  const delta = repris.filter(
    (k) => k in souhaite && JSON.stringify(souhaite[k] ?? null) !== JSON.stringify(avant[k] ?? null),
  );
  for (const k of delta) {
    const courant = (await lire()).data;
    // Le fichier ne contient que le socle de l'état et le module remplacé : les autres modules repris n'y figurent pas.
    // Socle de l'état (listes et objets vidés, scalaires conservés) : en mode « remplacer », seul le module visé est lu.
    const socle = Object.fromEntries(
      Object.entries(courant).map(([cle, v]) => [cle, Array.isArray(v) ? [] : v && typeof v === 'object' ? {} : v]),
    );
    // Le schéma 15 exige un identifiant sur les valeurs d'indicateur : l'aide en ajoute aux valeurs qui n'en ont pas.
    const valeur =
      k === 'indicators' && Array.isArray(souhaite[k])
        ? (souhaite[k] as Record<string, unknown>[]).map((i, rang) => ({
            ...i,
            values: Array.isArray(i.values)
              ? (i.values as Record<string, unknown>[]).map((x, n) => ({ id: `V-${rang + 1}-${n + 1}`, ...x }))
              : i.values,
          }))
        : souhaite[k];
    const fichier = Buffer.from(JSON.stringify({ ...socle, [k]: valeur }));
    const entetes = { 'x-csrf-token': csrf, 'content-type': 'application/octet-stream', 'x-file-name': 'etat.json' };
    const sim = await req.post(`/api/admin/import/simulate?mode=replace&module=${k}`, {
      data: fichier,
      headers: entetes,
    });
    if (!sim.ok()) throw new Error(`Simulation de l’import « ${k} » : ${sim.status()} ${await sim.text()}`);
    const sha = ((await sim.json()) as { sha256: string }).sha256;
    const app = await req.post(`/api/admin/import/apply?mode=replace&module=${k}&confirm=${k}&sha256=${sha}`, {
      data: fichier,
      headers: entetes,
    });
    if (!app.ok()) throw new Error(`Import « ${k} » : ${app.status()} ${await app.text()}`);
  }
  // Plus d'écriture directe : une clé qui n'est portée par aucun module repris ne peut pas être posée par l'aide.
  const { data } = await lire();
  // Les constats historiques n'existent plus comme module (les écarts sont des fiches de registre) : leur clé est ignorée.
  const retirees = ['findings', 'findingsRev'];
  const inecrivables = Object.keys(souhaite).filter(
    (k) =>
      !repris.includes(k) &&
      !retirees.includes(k) &&
      JSON.stringify(souhaite[k] ?? null) !== JSON.stringify(data[k] ?? null),
  );
  if (inecrivables.length) throw new Error(`Clés non écrivables par l’aide de test : ${inecrivables.join(', ')}`);
}
