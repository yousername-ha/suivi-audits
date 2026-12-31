/* Gestion des risques (lot U3, RISK-01 à RISK-10) : étude EBIOS RM construite dans l'interface, éléments reliés par
   références typées, validation d'un atelier, risque créé depuis un scénario opérationnel, acceptation formelle et
   registre. Périmètre privé de recette, données fictives. */
import { expect, test, type Page } from '@playwright/test';
import { csrfOf, sessionAdmin, watchPage } from '../helpers';

async function appel(page: Page, method: 'POST' | 'PUT', path: string, data: unknown, version?: number) {
  const headers: Record<string, string> = {
    Origin: new URL(page.url()).origin,
    'X-CSRF-Token': await csrfOf(page.request),
  };
  if (version !== undefined) headers['If-Match'] = `"${version}"`;
  const r = await page.request.fetch(path, { method, headers, data });
  expect(r.ok(), await r.text()).toBeTruthy();
  return r.json();
}
async function choisir(page: Page, champ: string, option: string) {
  const dialogue = page.getByRole('dialog');
  await dialogue.getByRole('combobox', { name: champ, exact: true }).click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

test('Risques : étude EBIOS RM, atelier validé, risque issu du scénario et acceptation formelle', async ({
  browser,
}) => {
  const ctx = await browser.newContext({ storageState: (await sessionAdmin(browser)).state, ignoreHTTPSErrors: true });
  const page = await ctx.newPage(),
    problems = watchPage(page);
  try {
    // Périmètre privé et méthode publiée (préparation par l'API, déjà couverte par ses propres tests).
    await page.goto('/pilotage');
    const s = await appel(page, 'POST', '/api/grc/smsis', {
      name: 'QA-Risques-' + Date.now(),
      scope: 'Fixture privée de recette',
      timezone: 'Europe/Paris',
    });
    const root = '/api/grc/' + s.id;
    const definition = await (await page.request.get('/api/grc/methods/templates/iso27005')).json();
    const apercu = await appel(page, 'POST', root + '/methods/preview', { id: null, definition });
    const methode = await appel(
      page,
      'POST',
      root + '/methods/publish',
      { id: null, definition, previewId: apercu.previewId, reason: 'Méthode de la recette', confirm: 'PUBLIER' },
      0,
    );
    await appel(page, 'PUT', root + '/method', { methodId: methode.methodId, version: 1, confirm: 'CHOISIR' }, 1);

    // Étude créée dans l'interface.
    await page.goto('/pilotage/etudes');
    await page.getByRole('combobox', { name: 'Périmètre affiché', exact: true }).click();
    await page.getByRole('option', { name: s.name, exact: true }).click();
    // Liste des études (ateliers « Verre », ADR 0121) : recherche et ajout ; l'en-tête n'a plus de description.
    await expect(page.getByRole('searchbox', { name: 'Rechercher dans les études' })).toBeVisible();
    await page.getByRole('button', { name: 'Nouvelle étude' }).click();
    let d = page.getByRole('dialog');
    await d.getByRole('textbox', { name: 'Intitulé', exact: true }).fill('Étude fictive de recette');
    await d.getByRole('textbox', { name: 'Objet de l’étude', exact: true }).fill('Service fictif de recette');
    // Fiche d'une étude : le périmètre étudié se choisit parmi les périmètres existants.
    await choisir(page, 'Périmètre étudié', s.name);
    await d.getByRole('button', { name: 'Enregistrer', exact: true }).click();
    await expect(d).toHaveCount(0);
    await page.getByRole('button', { name: /^(Ouvrir|Reprendre l’atelier \d|Consulter)$/ }).click();

    // Atelier 1 : valeur métier, puis événement redouté relié (référence typée) et gradué.
    await page.getByRole('button', { name: 'Ajouter une valeur métier' }).click();
    d = page.getByRole('dialog');
    await d.getByRole('textbox', { name: 'Intitulé', exact: true }).fill('Prise en charge fictive');
    await d.getByRole('button', { name: 'Enregistrer', exact: true }).click();
    await expect(d).toHaveCount(0);
    await page.getByRole('button', { name: 'Ajouter un événement redouté' }).click();
    d = page.getByRole('dialog');
    await d.getByRole('textbox', { name: 'Intitulé', exact: true }).fill('Interruption du service');
    await choisir(page, 'Valeur métier', 'Prise en charge fictive');
    await choisir(page, 'Gravité', '3 — Grave');
    await d.getByRole('button', { name: 'Enregistrer', exact: true }).click();
    await expect(d).toHaveCount(0);
    const evenement = page.locator('.em-element').filter({ hasText: 'Interruption du service' });
    await expect(evenement).toContainText('Prise en charge fictive');
    await expect(evenement).toContainText('G3');

    // Validation de l'atelier 1 : décision tracée, liée aux travaux de l'atelier.
    await page.getByRole('button', { name: 'Valider l’atelier' }).click();
    d = page.getByRole('dialog');
    await d.getByRole('textbox', { name: 'Observations et justification' }).fill('Atelier relu en séance de recette');
    await d.getByRole('textbox', { name: 'Rechercher un justificatif' }).fill('Prise');
    await choisir(page, 'Travaux réalisés et justificatifs', 'Prise en charge fictive');
    await d.getByRole('combobox', { name: 'Travaux réalisés et justificatifs', exact: true }).press('Escape');
    await d.getByRole('checkbox', { name: 'Je confirme l’enregistrement de cette décision' }).check();
    await d.getByRole('button', { name: 'Confirmer l’enregistrement' }).click();
    await expect(d).toHaveCount(0);
    await expect(page.getByText('Atelier validé')).toBeVisible();

    // Atelier 4 : un scénario opérationnel (préparé par l'API) donne un risque du registre avec sa filiation.
    const etude = (await (await page.request.get(root + '/objects?kind=risk_study')).json()).items[0];
    await appel(page, 'POST', root + '/objects', {
      kind: 'operational_scenario',
      name: 'Hameçonnage fictif',
      data: { studyRef: 'object:' + etude.id, attackSequence: 'Courriel piégé puis chiffrement', likelihood: 2 },
    });
    await page.reload();
    await page.getByRole('button', { name: /^(Ouvrir|Reprendre l’atelier \d|Consulter)$/ }).click();
    // Atelier 5 : le scénario opérationnel choisi (le seul ici) propose « Créer le risque ».
    await page
      .getByRole('navigation', { name: 'Ateliers de l’étude' })
      .getByRole('button', { name: /Traitement/ })
      .click();
    await page.getByRole('button', { name: 'Créer le risque' }).click();
    d = page.getByRole('dialog', { name: 'Ajouter un risque' });
    // Fenêtre « Verre » du risque : l'intitulé s'appelle « Risque » ; l'analyse et le traitement sont des onglets, les
    // menaces une liste.
    await expect(d.getByRole('textbox', { name: 'Risque', exact: true })).toHaveValue('Risque : Hameçonnage fictif');
    await d.getByRole('tab', { name: 'Analyse', exact: true }).click();
    await d.getByRole('button', { name: 'Ajouter une menace', exact: true }).click();
    await d.getByRole('combobox', { name: 'Menace', exact: true }).fill('Rançongiciel');
    await d.getByRole('combobox', { name: 'Menace', exact: true }).press('Enter');
    await expect(d.getByRole('button', { name: 'Modifier Rançongiciel', exact: true })).toBeVisible();
    await d.getByRole('tab', { name: 'Traitement', exact: true }).click();
    await choisir(page, 'Stratégie', 'Accepter');
    await d.getByRole('textbox', { name: 'Justification d’acceptation' }).fill('Réduction disproportionnée en recette');
    await d.getByRole('button', { name: 'Enregistrer', exact: true }).click();
    await expect(d).toHaveCount(0);

    // Un risque jamais apprécié ne s'accepte pas (6.1.3 f et 8.3, BUG-039) : appréciation préparée par l'API, niveaux imposés
    // par la matrice de la méthode.
    const risque = (await (await page.request.get(root + '/objects?kind=risk')).json()).items[0];
    expect(risque.data.threat).toBe('Rançongiciel');
    const cote = { dimensions: { severity: 'impact_2' }, likelihood: 'likelihood_2', level: null, inputs: {} };
    const appreciation = {
      ratings: { gross: cote, residual: cote },
      rationale: 'Appréciation de la recette',
      decision: 'draft',
    };
    const apercuRisque = await appel(page, 'POST', root + '/risks/' + risque.id + '/preview', appreciation);
    await appel(
      page,
      'POST',
      root + '/risks/' + risque.id + '/evaluate',
      {
        ...appreciation,
        previewId: apercuRisque.previewId,
        requestId: crypto.randomUUID(),
        confirm: 'ENREGISTRER',
      },
      risque.version,
    );

    // Registre : acceptation à décider, puis décision formelle avec échéance.
    await page.goto('/pilotage/risques');
    const ligne = page.getByRole('row', { name: /Risque : Hameçonnage fictif/ });
    await expect(ligne).toContainText('Acceptation à décider');
    await ligne.getByRole('button', { name: 'Décider de l’acceptation' }).click();
    d = page.getByRole('dialog');
    await d.getByLabel('Échéance de l’acceptation').fill('2027-06-30');
    await d
      .getByRole('textbox', { name: 'Conditions et justification de la décision' })
      .fill('Risque accepté sous réserve de surveillance mensuelle');
    await d.getByRole('checkbox', { name: 'Je confirme l’enregistrement de cette décision' }).check();
    await d.getByRole('button', { name: 'Confirmer l’enregistrement' }).click();
    await expect(d).toHaveCount(0);
    await expect(ligne).toContainText('Acceptée');
    await expect(ligne).toContainText('jusqu’au 30/06/2027');
    expect(problems).toEqual([]);
  } finally {
    await ctx.close();
  }
});
