/* Module Vulnérabilités (ADR 0100, lots V2 et V3) : écran « Veille » de bout en bout, sans capture de référence (aucune
   n'est approuvée sans relecture) : état des sources, fenêtre de validation du flux (destinations, ce qui sort), recherche,
   accessibilité, CSP. Le flux n'est jamais ouvert ici : la fenêtre est annulée, pour qu'aucune source réelle ne soit jointe
   depuis la pile de test. Lot V4c : état de la lecture des fiches du CERT Santé.
   Lot L1 : alertes et avis en liste aérée, pastilles de source, fiche d'une alerte et CVE citées, en clair et en sombre, à
   1 366 et 390 px ; lectures remplacées par des données fictives (`page.route`, rien n'atteint la base ni n'y est écrit).
   Lot VEILLE-PLATEFORME (décision du RSSI du 23/11/2026) : la configuration (activation et sa validation, sources et
   fréquences, « Collecter maintenant », dictionnaire CPE, sources facultatives) est dans la carte « Veille des
   vulnérabilités » de la Plateforme ; l'écran « Veille » n'en garde qu'une ligne d'état par source et un lien « Configurer »,
   visible seulement de qui administre le module (compte fictif à `vulnerabilites:lire` seul : ni lien, ni carte). */
import AxeBuilder from '@axe-core/playwright';
import type { FicheFailleDto } from '../../../packages/shared/src/fiche-faille-vulnerabilites';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { attendreFenetresStables, preparerCompte, sessionAdmin, sessionCompte, watchPage } from '../helpers';

const CONFIGURER = 'Configurer la veille des vulnérabilités';
const HOTES = [
  'www.cisa.gov',
  'services.nvd.nist.gov',
  'api.first.org',
  'cert.cyber.gouv.fr',
  'cyberveille.esante.gouv.fr',
];
const SOURCES = [
  'Catalogue des failles exploitées (KEV)',
  'Base nationale des vulnérabilités (NVD)',
  'Dictionnaire des produits (CPE)',
  'Préavis des CVE (Cloudflare Radar)',
];

/** L'écran « Veille » ne porte aucun réglage : ni activation, ni collecte, ni fréquence, ni interrupteur. */
async function sansReglage(page: Page) {
  for (const nom of [
    'Activer la veille',
    'Désactiver la veille',
    'Collecter maintenant',
    'Copier le dictionnaire complet',
  ])
    await expect(page.getByRole('button', { name: nom, exact: true })).toHaveCount(0);
  // La barre de recherche du module est une liste de choix (combobox) : seules les fréquences sont cherchées.
  await expect(page.getByRole('combobox', { name: /^Fréquence/ })).toHaveCount(0);
  await expect(page.getByRole('combobox', { name: 'Lecture des nouveautés' })).toHaveCount(0);
  await expect(page.getByRole('switch')).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Sources de la veille', exact: true })).toHaveCount(0);
}

test('Vulnérabilités : écran « Veille » (lignes d’état), carte de la Plateforme, validation du flux annulée, recherche', async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    ignoreHTTPSErrors: true,
    locale: 'fr-FR',
    viewport: { width: 1366, height: 900 },
    storageState: (await sessionAdmin(browser)).state,
  });
  const page = await ctx.newPage(),
    problems = watchPage(page);
  try {
    await page.goto('/vulnerabilites/veille');
    await expect(page.getByRole('heading', { name: 'Veille', level: 1 })).toBeVisible();
    // Une ligne d'état par source, en lecture seule ; veille fermée sur la pile de test.
    const etat = page.getByRole('region', { name: 'État des sources de la veille', exact: true });
    for (const s of SOURCES) await expect(etat).toContainText(s);
    await expect(etat.getByText('Veille inactive').first()).toBeVisible();
    await expect(page.getByRole('region', { name: 'État de la veille', exact: true })).toContainText('Veille inactive');
    await sansReglage(page);
    // Lot V4c : état de la lecture des fiches du CERT Santé, aucune lue sur une pile vierge.
    await expect(page.getByText(/Fiches du CERT Santé .* 0 fiche lue, aucune à lire\./)).toBeVisible();
    // L'animation d'arrivée de l'en-tête fausse le contraste mesuré : même attente que zzzzz-accessibilite.
    await page.waitForTimeout(400);
    expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations).toEqual([]);

    // Le lien « Configurer » ouvre la carte de la Plateforme, où se trouvent les sources et leurs hôtes.
    await page.getByRole('link', { name: CONFIGURER, exact: true }).click();
    await expect(page).toHaveURL(/\/plateforme\/veille-vulnerabilites$/);
    const carte = page.getByRole('dialog', { name: 'Veille des vulnérabilités', exact: true });
    await expect(carte).toBeVisible();
    const sources = carte.getByRole('region', { name: 'Sources de la veille', exact: true });
    for (const hote of HOTES) await expect(sources).toContainText(hote);
    await expect(carte.getByText('Aucune source n’est lue')).toBeVisible();
    await expect(carte.getByRole('group', { name: 'Dictionnaire des produits (CPE)' })).toBeVisible();
    await expect(carte.getByRole('table', { name: 'Sources facultatives de la veille' })).toBeVisible();
    await page.waitForTimeout(400);
    await attendreFenetresStables(page); // carte ouverte juste avant : fin de son fondu
    expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations).toEqual([]);

    // Validation du flux : destinations et ce qui sort ; « Confirmer » exige la case ; annulée, rien n'est ouvert.
    await carte.getByRole('button', { name: 'Activer la veille' }).click();
    const fenetre = page.getByRole('dialog', { name: /Veille sur les vulnérabilités/ });
    await expect(fenetre).toContainText('cyberveille.esante.gouv.fr');
    await expect(fenetre).toContainText('Aucune donnée métier');
    await expect(fenetre.getByRole('button', { name: 'Confirmer' })).toBeDisabled();
    await fenetre.getByRole('button', { name: 'Annuler' }).click();
    await expect(fenetre).toBeHidden();
    // La carte reste ouverte sous la fenêtre de validation refermée.
    await expect(carte).toBeVisible();
    const flux = (await (await page.request.get('/api/admin/flux-externes')).json()) as {
      modules: { module: string; ouvert: boolean }[];
    };
    expect(flux.modules.find((m) => m.module === 'veille-vulnerabilites')?.ouvert).toBe(false);
    await expect(page.getByRole('button', { name: 'Collecter maintenant' })).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(carte).toBeHidden();
    await expect(page).toHaveURL(/\/plateforme$/);
    // Cartes de la Plateforme rangées sous des titres de section (niveau 2) : le titre d'une carte est de niveau 3.
    await expect(
      page
        .getByRole('region', { name: 'Outils et connecteurs', exact: true })
        .getByRole('heading', { name: 'Veille des vulnérabilités', level: 3 }),
    ).toBeVisible();

    // Recherche : aucune donnée collectée sur la pile de test.
    await page.goto('/vulnerabilites/veille');
    await page.getByLabel('Rechercher', { exact: true }).fill('CVE-2026-0001');
    await page.getByRole('button', { name: 'Rechercher', exact: true }).click();
    await expect(page.getByText('Aucune faille connue ne correspond à la recherche.')).toBeVisible();
    await expect(page.getByText('Aucune alerte ni aucun avis à afficher.')).toBeVisible();
    expect(problems).toEqual([]);
  } finally {
    await ctx.close();
  }
});

/** Compte fictif créé par l'administrateur, avec un rôle personnalisé aux droits donnés (rôle réutilisé s'il existe ; même
    modèle que la spec des intégrations). */
async function compteAvecDroits(
  browser: Browser,
  nomRole: string,
  prefixe: string,
  permissions: string[],
): Promise<{ username: string; secret: string }> {
  const admin = await sessionAdmin(browser);
  const adm = await browser.newContext({ ignoreHTTPSErrors: true, storageState: admin.state });
  const rq = adm.request;
  const username = `${prefixe}-${Date.now().toString(36)}`;
  try {
    const roles = (await (await rq.get('/api/admin/roles')).json()) as { id: string; name: string }[];
    let roleId = roles.find((x) => x.name === nomRole)?.id;
    if (!roleId) {
      const role = await rq.post('/api/admin/roles', {
        data: { from: 'lecteur', name: nomRole },
        headers: { 'x-csrf-token': admin.csrf },
      });
      expect(role.status(), await role.text()).toBe(201);
      const r = await role.json();
      const patch = await rq.patch(`/api/admin/roles/${r.id}`, {
        data: { permissions },
        headers: { 'x-csrf-token': admin.csrf, 'if-match': `"${r.version}"` },
      });
      expect(patch.status(), await patch.text()).toBe(200);
      roleId = r.id as string;
    }
    const u = await rq.post('/api/admin/users', {
      data: { username, displayName: `Compte ${username}`, roles: [{ roleId }] },
      headers: { 'x-csrf-token': admin.csrf },
    });
    expect(u.status(), await u.text()).toBe(201);
    const temp = (await u.json()).temporaryPassword as string;
    const c = await browser.newContext({ ignoreHTTPSErrors: true });
    const secret = (await preparerCompte(c, username, temp)).secret;
    await c.close();
    return { username, secret };
  } finally {
    await adm.close();
  }
}

test('Vulnérabilités, lot VEILLE-PLATEFORME : lire sans administrer montre l’état, ni lien ni carte', async ({
  browser,
}) => {
  const { username, secret } = await compteAvecDroits(
    browser,
    'Lecture de la veille des vulnérabilités (e2e)',
    'veille-lecture',
    ['vulnerabilites:lire'],
  );
  const ctx = await browser.newContext({
    ignoreHTTPSErrors: true,
    locale: 'fr-FR',
    viewport: { width: 1366, height: 900 },
    storageState: (await sessionCompte(browser, username, secret)).state,
  });
  const page = await ctx.newPage(),
    problems = watchPage(page);
  try {
    await page.goto('/vulnerabilites/veille');
    await expect(page.getByRole('heading', { name: 'Veille', level: 1 })).toBeVisible();
    const etat = page.getByRole('region', { name: 'État des sources de la veille', exact: true });
    for (const s of SOURCES) await expect(etat).toContainText(s);
    await expect(page.getByRole('link', { name: /^Configurer/ })).toHaveCount(0);
    await sansReglage(page);
    // La carte n'existe pas pour ce compte : l'adresse ne l'ouvre pas.
    await page.goto('/plateforme/veille-vulnerabilites');
    await expect(page).not.toHaveURL(/\/plateforme/);
    await expect(page.getByRole('dialog', { name: 'Veille des vulnérabilités', exact: true })).toHaveCount(0);
    expect(problems).toEqual([]);
  } finally {
    await ctx.close();
  }
});

const ALERTE = {
  id: '00000000-0000-4000-8000-0000000000a1',
  source: 'cert-fr',
  identifiant: 'CERTFR-2026-ALE-9001',
  nature: 'alerte',
  titre: 'Vulnérabilité dans une passerelle fictive',
  resume:
    'Une vulnérabilité fictive permet l’exécution de code à distance. L’éditeur indique qu’elle est exploitée. - Appliquer le correctif ; - Restreindre l’accès.',
  adresse: 'https://cert.cyber.gouv.fr/alerte/CERTFR-2026-ALE-9001/',
  publieLe: '2026-11-17T10:00:00.000Z',
  cves: ['CVE-2026-90001'],
  vuLe: '2026-11-18T05:00:00.000Z',
  produit: null,
  fiche: null,
};
const AVIS = {
  ...ALERTE,
  id: '00000000-0000-4000-8000-0000000000a2',
  identifiant: 'CERTFR-2026-AVI-9002',
  nature: 'avis',
  titre: 'Multiples vulnérabilités dans un serveur fictif',
  adresse: 'https://cert.cyber.gouv.fr/avis/CERTFR-2026-AVI-9002/',
  cves: [],
};
const FICHE_CVE = {
  nature: 'cve',
  cves: ['CVE-2026-90001'],
  nombreCves: 1,
  delai: null,
  exception: null,
  composant: 'Passerelle fictive',
  priorite: {
    niveau: 'P4',
    faits: [
      { fait: 'presence', presence: 'absente' },
      { fait: 'gravite', gravite: null },
    ],
  },
  marques: { zeroDay: false, exploitable: false },
  alerte: null,
  presence: { machines: 0, actifs: 0, horsLecture: false },
  correctif: { etat: 'non_renseigne', sources: [] },
  situationExploitation: null,
  finSupport: null,
  vecteurs: [],
  recommandations: {
    tenable: null,
    // Lot QF-TEN : champ rendu par l'API pour toute fiche (aucun correctif regroupé de Tenable ici).
    tenableRegroupes: [],
    kev: [],
    kevTronque: false,
    versionsNvd: [],
    versionsNvdTronquees: false,
    certSante: null,
    avis: [
      {
        source: 'cert-fr',
        identifiant: ALERTE.identifiant,
        nature: 'alerte',
        titre: ALERTE.titre,
        adresse: ALERTE.adresse,
        le: ALERTE.publieLe,
      },
    ],
    avisTronques: false,
    alh: [],
    alhTronquees: false,
  },
} satisfies FicheFailleDto;

for (const [mode, scheme, largeur] of [
  ['clair', 'light', 1366],
  ['sombre', 'dark', 390],
] as const)
  test(`Vulnérabilités : alertes et avis lisibles, pastilles de source, fiche d’une alerte (${mode}, ${largeur} px)`, async ({
    browser,
  }) => {
    const ctx = await browser.newContext({
      ignoreHTTPSErrors: true,
      locale: 'fr-FR',
      viewport: { width: largeur, height: 900 },
      colorScheme: scheme,
      storageState: (await sessionAdmin(browser)).state,
    });
    const page = await ctx.newPage(),
      problems = watchPage(page);
    const axe = async () => {
      await page.waitForTimeout(400);
      await attendreFenetresStables(page); // fenêtre ouverte juste avant : fin de son fondu
      expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations).toEqual([]);
    };
    try {
      await page.route(/\/api\/vulnerabilites\/veille\/avis(\?|$)/, (r) =>
        r.fulfill({ json: { total: 2, page: 1, parPage: 25, elements: [ALERTE, AVIS] } }),
      );
      await page.route('**/api/vulnerabilites/fiches/cve/CVE-2026-90001', (r) => r.fulfill({ json: FICHE_CVE }));
      await page.goto('/vulnerabilites/veille');
      const liste = page.getByRole('list', { name: 'Alertes et avis' });
      await expect(liste.getByRole('listitem').filter({ has: page.getByRole('heading', { level: 3 }) })).toHaveCount(2);
      await expect(liste.getByRole('heading', { name: ALERTE.titre, level: 3 })).toBeVisible();
      await expect(liste.getByRole('img', { name: 'Source : CERT-FR (ANSSI)' })).toHaveCount(2);
      await expect(liste.locator('.va-item--urgente')).toHaveCount(1);
      await expect(liste.locator('.va-item--urgente')).toContainText('Alerte');
      await expect(liste.getByText('Exploitation avérée (alerte du CERT-FR)')).toBeVisible();
      const original = liste.getByRole('link', { name: /CERTFR-2026-ALE-9001 \(nouvel onglet\)/ });
      await expect(original).toHaveAttribute('target', '_blank');
      await expect(original).toHaveAttribute('rel', 'noopener noreferrer');
      await expect(original).toHaveAttribute('referrerpolicy', 'no-referrer');
      // Aucun débordement horizontal, y compris à 390 px.
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await axe();

      // Fiche de l'alerte, ouverte au clavier : résumé découpé en liste, CVE citée qui ouvre sa fiche illustrée.
      const ouvrir = page.getByRole('button', { name: 'Ouvrir la fiche : CERTFR-2026-ALE-9001', exact: true });
      await ouvrir.focus();
      await page.keyboard.press('Enter');
      const fiche = page.getByRole('dialog', { name: 'CERTFR-2026-ALE-9001 (alerte)' });
      await expect(fiche).toBeVisible();
      await expect(fiche.getByRole('listitem').filter({ hasText: 'Restreindre l’accès.' })).toBeVisible();
      await axe();
      await fiche.getByRole('button', { name: 'CVE-2026-90001', exact: true }).click();
      await expect(fiche).toBeHidden();
      const ficheCve = page.getByRole('dialog', { name: 'CVE-2026-90001 (veille)' });
      await expect(ficheCve.getByRole('list', { name: 'Sources reprises par la fiche' })).toBeVisible();
      await expect(ficheCve.getByText('CERT-FR · alerte', { exact: true })).toBeVisible();
      await axe();
      await ficheCve.getByRole('button', { name: 'Fermer la fenêtre' }).click();
      await expect(ficheCve).toBeHidden();
      expect(problems).toEqual([]);
    } finally {
      await page.unrouteAll({ behavior: 'ignoreErrors' });
      await ctx.close();
    }
  });
