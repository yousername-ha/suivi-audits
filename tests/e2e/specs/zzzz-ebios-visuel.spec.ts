/* Couche visuelle EBIOS RM (décision 5) : chemins stratégiques avec flux animé sur le chemin choisi seulement, réglage
   « Animées / Automatiques / Arrêtées » sans bouton de pause (ADR 0099) et mouvement réduit, pictogrammes indicatifs,
   suivi / matrice / cercle à sélection commune. Parcours dans les ateliers « Verre » de l'étude (ADR 0121) : sources de
   l'atelier 2, puis « Synthèse » de l'en-tête. Périmètre privé de recette, données fictives créées par l'API. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { csrfOf, sessionAdmin, watchPage } from '../helpers';

async function appel(page: Page, path: string, data: unknown) {
  const r = await page.request.fetch(path, {
    method: 'POST',
    headers: { Origin: new URL(page.url()).origin, 'X-CSRF-Token': await csrfOf(page.request) },
    data,
  });
  expect(r.ok(), await r.text()).toBeTruthy();
  return r.json();
}

async function jeu(page: Page) {
  await page.goto('/pilotage');
  const s = await appel(page, '/api/grc/smsis', {
    name: 'QA-Ebios-visuel-' + Date.now(),
    scope: 'Fixture privée de recette',
    timezone: 'Europe/Paris',
  });
  const obj = async (kind: string, name: string, data: Record<string, unknown>) =>
    (await appel(page, `/api/grc/${s.id}/objects`, { kind, name, data })).id as string;
  const etude = await obj('risk_study', 'Étude visuelle fictive', { objective: 'Service fictif' });
  const e = { studyRef: 'object:' + etude };
  const source = await obj('risk_source', 'Groupe criminel fictif', { ...e, category: 'Criminel organisé' });
  const feu = await obj('risk_source', 'Incendie fictif', { ...e, category: 'Incendie / accident' });
  const couple = await obj('sr_ov', 'Couple criminel', { ...e, sourceRef: 'object:' + source });
  await obj('sr_ov', 'Couple incendie', { ...e, sourceRef: 'object:' + feu });
  const partie = await obj('ecosystem_party', 'Prestataire fictif', e);
  const evenement = await obj('feared_event', 'Indisponibilité fictive', e);
  const fuite = await obj('feared_event', 'Fuite fictive', e);
  const st1 = await obj('strategic_scenario', 'Rançongiciel fictif', {
    ...e,
    srOvRef: 'object:' + couple,
    partyRefs: ['object:' + partie],
    fearedEventRefs: ['object:' + evenement, 'object:' + fuite],
    gravity: 4,
  });
  await obj('strategic_scenario', 'Intrusion fictive', {
    ...e,
    srOvRef: 'object:' + couple,
    fearedEventRefs: ['object:' + fuite],
    gravity: 3,
  });
  await obj('operational_scenario', 'Chiffrement fictif', {
    ...e,
    strategicScenarioRef: 'object:' + st1,
    likelihood: 3,
  });
  await obj('operational_scenario', 'Sans rang fictif', { ...e, strategicScenarioRef: 'object:' + st1 });
  return s as { id: string; name: string };
}

async function sansViolation(page: Page, zone: string) {
  const r = await new AxeBuilder({ page })
    .include(zone)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(r.violations.map((v) => `${v.id} (${v.nodes.length})`)).toEqual([]);
}

async function ouvrirEtude(page: Page, nom: string) {
  await page.goto('/pilotage/etudes');
  await page.getByRole('combobox', { name: 'Périmètre affiché', exact: true }).click();
  await page.getByRole('option', { name: nom, exact: true }).click();
  // Tuile de l'étude (ateliers « Verre », ADR 0121) : « Ouvrir », puis « Reprendre l’atelier N » une fois l'avancement lu.
  await page.getByRole('button', { name: /^(Ouvrir|Reprendre l’atelier \d|Consulter)$/ }).click();
}

/** Vues de synthèse de l'étude : « Synthèse » dans l'en-tête, puis « Matrice et suivi » ou « Chemins stratégiques ». */
async function vueSynthese(page: Page, vue: 'Matrice et suivi' | 'Chemins stratégiques') {
  await page.getByRole('button', { name: 'Synthèse', exact: true }).click();
  await page.getByRole('button', { name: vue, exact: true }).click();
}

test('EBIOS visuel : chemins, flux sur le chemin choisi seulement, réglage du mouvement et pictogrammes indicatifs', async ({
  browser,
}) => {
  const ctx = await browser.newContext({ storageState: (await sessionAdmin(browser)).state, ignoreHTTPSErrors: true });
  const page = await ctx.newPage(),
    problems = watchPage(page);
  try {
    const s = await jeu(page);
    await ouvrirEtude(page, s.name);
    // Atelier 2 : chaque source est listée avec sa catégorie saisie, sans reclassement.
    await page
      .getByRole('navigation', { name: 'Ateliers de l’étude' })
      .getByRole('button', { name: /Sources de risque/ })
      .click();
    const sources = page.locator('.em-element');
    await expect(sources.filter({ hasText: 'Groupe criminel fictif' })).toContainText('Criminel organisé');
    await expect(sources.filter({ hasText: 'Incendie fictif' })).toContainText('Incendie / accident');

    await vueSynthese(page, 'Chemins stratégiques');
    const zone = page.locator('.ebios-chemins');
    await expect(page.locator('.ebios-flux')).toHaveCount(0);
    await expect(page.locator('.ebios-lien--choisi')).toHaveCount(0);
    await expect(page.locator('.ebios-lien').first()).toBeAttached();

    await page.getByRole('button', { name: 'Rançongiciel fictif', exact: true }).click();
    await expect(page.getByTestId('chemin-detail')).toContainText('Partie prenante : Prestataire fictif');
    await expect(page.getByTestId('chemin-detail')).toContainText('Gravité du scénario : G4 — Critique');
    // Pictogramme indicatif de la source, déduit de sa catégorie, écrit dans le détail du chemin.
    await expect(page.getByTestId('chemin-detail')).toContainText(
      'Source : Groupe criminel fictif (pictogramme indicatif : Criminel, voleur)',
    );
    await expect(page.locator('.ebios-flux').first()).toBeAttached();
    await expect(zone).toHaveAttribute('data-anime', 'oui');
    // Les autres chemins restent tracés (liens non choisis encore présents).
    expect(await page.locator('.ebios-lien:not(.ebios-lien--choisi)').count()).toBeGreaterThan(0);
    await expect(page.getByText('Chemins alternatifs')).toBeVisible();
    await sansViolation(page, '.ebios-chemins');

    // Animations en continu (ADR 0099) : plus de bouton de pause ; le réglage « Arrêtées » reste le moyen de les arrêter.
    await expect(page.getByRole('button', { name: /Mettre en pause|Reprendre le mouvement/ })).toHaveCount(0);
    await page.getByRole('combobox', { name: 'Animations' }).click();
    await page.getByRole('option', { name: 'Arrêtées', exact: true }).click();
    await expect(zone).toHaveAttribute('data-anime', 'non');
    await expect(page.locator('.ebios-lien--choisi').first()).toBeAttached();
    await page.getByRole('combobox', { name: 'Animations' }).click();
    await page.getByRole('option', { name: 'Automatiques (selon le système)', exact: true }).click();
    await expect(zone).toHaveAttribute('data-anime', 'oui');

    await page.getByRole('button', { name: 'Voir tous les chemins' }).click();
    await expect(page.locator('.ebios-flux')).toHaveCount(0);
    expect(problems).toEqual([]);
  } finally {
    await ctx.close();
  }
});

test('EBIOS visuel : mouvement réduit du système, aucun flux animé', async ({ browser }) => {
  const ctx = await browser.newContext({
    storageState: (await sessionAdmin(browser)).state,
    ignoreHTTPSErrors: true,
    reducedMotion: 'reduce',
  });
  const page = await ctx.newPage(),
    problems = watchPage(page);
  try {
    const s = await jeu(page);
    await ouvrirEtude(page, s.name);
    await vueSynthese(page, 'Chemins stratégiques');
    await page.getByRole('button', { name: 'Rançongiciel fictif', exact: true }).click();
    await expect(page.locator('.ebios-lien--choisi').first()).toBeAttached();
    await expect(page.locator('.ebios-chemins')).toHaveAttribute('data-anime', 'non');
    // Le choix « Animées » force l'effet malgré le réglage du système, comme dans le parcours guidé.
    await page.getByRole('combobox', { name: 'Animations' }).click();
    await page.getByRole('option', { name: 'Animées', exact: true }).click();
    await expect(page.locator('.ebios-chemins')).toHaveAttribute('data-anime', 'oui');
    expect(problems).toEqual([]);
  } finally {
    await ctx.close();
  }
});

test('EBIOS visuel : suivi, matrice et cercle partagent la sélection et les filtres', async ({ browser }) => {
  const ctx = await browser.newContext({ storageState: (await sessionAdmin(browser)).state, ignoreHTTPSErrors: true });
  const page = await ctx.newPage(),
    problems = watchPage(page);
  try {
    const s = await jeu(page);
    await ouvrirEtude(page, s.name);
    await vueSynthese(page, 'Matrice et suivi');
    const synthese = page.getByTestId('synthese-ebios');
    await expect(synthese).toContainText('G4 — Critique');
    await expect(page.getByTestId('non-places')).toContainText('Sans rang fictif');

    // Sélection depuis la liste : la matrice et le cercle la reflètent.
    await synthese.getByRole('button', { name: 'Chiffrement fictif', exact: true }).first().click();
    await expect(synthese.getByRole('button', { name: /Scénario S\d+ : Chiffrement fictif/ })).toHaveCount(2);
    for (const b of await synthese.getByRole('button', { name: /Scénario S\d+ : Chiffrement fictif/ }).all())
      await expect(b).toHaveAttribute('aria-pressed', 'true');
    await expect(synthese.locator('.ebios-ligne--choisie')).toHaveCount(1);
    await sansViolation(page, '[data-testid="synthese-ebios"]');

    // Filtre commun : seul le scénario de gravité 4 et vraisemblance 3 reste affiché, les autres s'estompent.
    await synthese.getByRole('combobox', { name: 'Vraisemblance' }).click();
    await page.getByRole('option', { name: 'V3 — Très vraisemblable', exact: true }).click();
    // critique Verre, constat F36 (11/12/2026) : pluriel accordé ; avant : « 1 scénario(s) affiché(s) sur 2 ».
    await expect(synthese.getByRole('status')).toContainText('1 scénario affiché sur 2');
    await expect(synthese.locator('.ebios-point--masque')).toHaveCount(1);
    await synthese.getByRole('button', { name: 'Effacer les filtres' }).click();
    await expect(synthese.getByRole('status')).toContainText('2 scénarios affichés sur 2');

    // Navigation vers le chemin puis retour à la synthèse.
    await synthese.getByRole('button', { name: 'Voir son chemin' }).click();
    await expect(page.getByTestId('chemin-detail')).toContainText('Rançongiciel fictif');
    await page.getByRole('button', { name: 'Voir dans la synthèse' }).first().click();
    await expect(page.getByTestId('synthese-ebios')).toBeVisible();
    expect(problems).toEqual([]);
  } finally {
    await ctx.close();
  }
});
