import { test, expect, type Page } from '@playwright/test';
import { sessionAdmin, watchPage } from '../helpers';
async function request(page: Page, path: string, body: unknown, version?: number) {
  const me = await (await page.request.get('/api/auth/me')).json();
  const r = await page.request.post(path, {
    headers: {
      Origin: new URL(page.url()).origin,
      'X-CSRF-Token': me.csrf,
      ...(version !== undefined ? { 'If-Match': `"${version}"` } : {}),
    },
    data: body,
  });
  expect(r.ok(), await r.text()).toBeTruthy();
  return r.json();
}
test('Pilotage : objet relié, indicateurs et rapport comité utilisables', async ({ browser }) => {
  const ctx = await browser.newContext({ storageState: (await sessionAdmin(browser)).state, ignoreHTTPSErrors: true });
  const page = await ctx.newPage(),
    problems = watchPage(page);
  try {
    await page.goto('/pilotage');
    const smsi = await request(page, '/api/grc/smsis', {
      name: 'QA-GRC-comite-' + Date.now(),
      scope: 'Recette isolée du comité',
      timezone: 'Europe/Paris',
    });
    const prefix = `/api/grc/${smsi.id}`;
    const process = await request(page, prefix + '/objects', {
      kind: 'process',
      name: 'Processus lié de recette',
      data: { description: 'Activité métier', refs: [] },
    });
    for (const identifier of ['PSSI-source', 'PSSI-cible']) {
      const definition = {
        name: identifier,
        identifier,
        source: {
          organisation: 'Organisation fictive',
          document: 'PSSI de test',
          url: 'https://example.invalid/pssi',
          version: '1',
          date: '2026-10-10',
          license: 'Test fictif',
          verifiedAt: '',
          normative: false,
          status: 'organisation',
        },
        domains: [{ id: 'governance', label: 'Gouvernance' }],
        requirements: [
          {
            id: 'REQ1',
            domain: 'governance',
            title: 'Revue de test',
            description: 'Exemple fictif',
            applicability: 'Recette',
            measureRefs: [],
          },
        ],
      };
      const p = await request(page, prefix + '/frameworks/preview', { id: null, definition });
      await request(
        page,
        prefix + '/frameworks/publish',
        {
          id: null,
          definition,
          previewId: p.previewId,
          reason: 'Référentiel fictif pour le comité',
          confirm: 'PUBLIER',
        },
        0,
      );
    }
    await page.reload();
    await page.getByRole('combobox', { name: 'Périmètre affiché', exact: true }).click();
    await page.getByRole('option', { name: smsi.name, exact: true }).click();
    // La page « Scénarios et actifs » est retirée (ADR 0090) : les biens sont saisis dans les études EBIOS RM ; la fiche
    // reste créable par l'API et son lien vers un processus est conservé.
    await request(page, prefix + '/objects', {
      kind: 'support_asset',
      name: 'Bien support lié de recette',
      data: { description: 'Objet du socle relié à un processus', refs: ['object:' + process.id] },
    });
    const assets = await (await page.request.get(prefix + '/objects?kind=support_asset')).json();
    expect(assets.items[0].data.refs).toEqual(['object:' + process.id]);
    await page.goto('/pilotage/synthese');
    await expect(page.getByText('Référentiels activés', { exact: true })).toBeVisible();
    await page.goto('/pilotage/imports');
    const promise = page.waitForEvent('download');
    // Rendu Verre : la carte « Rapport de pilotage et d’audit » porte le bouton.
    await page
      .getByRole('region', { name: 'Rapport de pilotage et d’audit', exact: true })
      .getByRole('button', { name: 'Produire le rapport', exact: true })
      .click();
    const download = await promise;
    expect(download.suggestedFilename()).toBe('rapport-comite-smsi.html');
    const html = await (await import('node:fs/promises')).readFile((await download.path())!, 'utf8');
    expect(html).not.toContain('<script');
    expect(problems).toEqual([]);
  } finally {
    await ctx.close();
  }
});
test('Pilotage : action réelle, cinq vues synchronisées, historique et clôture justifiée', async ({ browser }) => {
  const ctx = await browser.newContext({ storageState: (await sessionAdmin(browser)).state, ignoreHTTPSErrors: true });
  const page = await ctx.newPage(),
    problems = watchPage(page);
  try {
    await page.goto('/pilotage');
    await expect(page.getByRole('heading', { name: 'Synthèse', exact: true })).toBeVisible();
    const smsi = await request(page, '/api/grc/smsis', {
      name: 'QA-GRC-actions-' + Date.now(),
      scope: 'Recette isolée',
      timezone: 'Europe/Paris',
    });
    await page.reload();
    await page.getByRole('combobox', { name: 'Périmètre affiché', exact: true }).click();
    await page.getByRole('option', { name: smsi.name, exact: true }).click();
    await page.goto('/pilotage/actions');
    // Critique Verre, constat F71 (11/12/2026) : un seul bouton « Ajouter » au bout de la barre, puis le choix.
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Ajouter une action', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Nom de la fiche', { exact: true }).fill('Action synchronisée de recette');
    await dialog.getByLabel('Description', { exact: true }).fill('Vérification de non-régression et preuve');
    // Jour de Paris, comme le mois ouvert par le calendrier : en UTC, l'action tombait dans le mois précédent entre minuit
    // et 1 h (2 h en été) le premier du mois.
    const jourDeParis = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());
    await dialog.getByLabel('Échéance', { exact: true }).fill(jourDeParis + 'T09:00');
    await dialog.getByRole('button', { name: 'Enregistrer', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    for (const name of ['Kanban', 'Calendrier', 'Planning / Gantt', 'Tableau de bord', 'Liste']) {
      // Vue choisie par son pictogramme (barre de recherche et de filtres des listes, refonte Verre, 27/11/2026).
      await page.getByRole('group', { name: 'Vues', exact: true }).getByRole('button', { name, exact: true }).click();
      if (name === 'Tableau de bord') await expect(page.getByText('Total', { exact: true })).toBeVisible();
      else if (name === 'Planning / Gantt')
        await expect(page.getByRole('img', { name: 'Planning des actions et dépendances' })).toBeVisible();
      else
        await expect(page.getByRole('button', { name: 'Action synchronisée de recette', exact: true })).toBeVisible();
    }
    await page.getByRole('button', { name: 'Action synchronisée de recette', exact: true }).click();
    await dialog.getByRole('combobox', { name: 'État de l’action', exact: true }).click();
    await page.getByRole('option', { name: 'En cours', exact: true }).click();
    await dialog.getByRole('button', { name: 'Enregistrer', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await page.getByRole('button', { name: 'Action synchronisée de recette', exact: true }).click();
    await dialog.getByRole('combobox', { name: 'État de l’action', exact: true }).click();
    await page.getByRole('option', { name: 'Terminée', exact: true }).click();
    // Critique Verre, constat F50 (11/12/2026) : le champ, montré pour un état terminal, est obligatoire (astérisque).
    await dialog
      .getByRole('textbox', { name: /^Justification de clôture/ })
      .fill('Contrôle de recette terminé et documenté');
    await dialog.getByRole('button', { name: 'Enregistrer', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    const list = await (await page.request.get(`/api/grc/${smsi.id}/objects?kind=action`)).json();
    expect(list.items[0].data.status).toBe('done');
    expect(
      await (await page.request.get(`/api/grc/${smsi.id}/objects/${list.items[0].id}/history`)).json(),
    ).toHaveLength(3);
    expect(problems).toEqual([]);
  } finally {
    await ctx.close();
  }
});
test('Pilotage : gabarit Excel réel, simulation, import atomique et doublon refusé', async ({ browser }) => {
  const ctx = await browser.newContext({ storageState: (await sessionAdmin(browser)).state, ignoreHTTPSErrors: true });
  const page = await ctx.newPage(),
    problems = watchPage(page);
  try {
    await page.goto('/pilotage');
    const smsi = await request(page, '/api/grc/smsis', {
      name: 'QA-GRC-import-' + Date.now(),
      scope: 'Recette isolée Excel',
      timezone: 'Europe/Paris',
    });
    await page.reload();
    await page.getByRole('combobox', { name: 'Périmètre affiché', exact: true }).click();
    await page.getByRole('option', { name: smsi.name, exact: true }).click();
    await page.goto('/pilotage/imports');
    const promise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Gabarit et exemple Excel XLSX', exact: true }).click();
    const download = await promise;
    expect(download.suggestedFilename()).toBe('exemple-fictif.xlsx');
    const path = await download.path();
    await page.locator('input[type=file]').setInputFiles({
      name: download.suggestedFilename(),
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: await (await import('node:fs/promises')).readFile(path!),
    });
    await expect(page.getByLabel('Contenu à simuler', { exact: true })).toHaveValue(/PSSI-EXEMPLE/);
    await page.getByRole('button', { name: 'Simuler l’importation', exact: true }).click();
    // Rendu Verre : le résultat de la simulation est une rangée de chiffres (libellé au-dessus de chaque valeur).
    const resultat = page.getByRole('region', { name: /^Résultat de la simulation/ });
    await expect(resultat).toContainText('PSSI-EXEMPLE');
    for (const libelle of ['Domaines', 'Exigences'])
      await expect(resultat.getByText(libelle, { exact: true }).locator('..')).toHaveText(
        new RegExp(`^${libelle}\\s*1$`),
      );
    await page.getByRole('button', { name: 'Appliquer l’importation', exact: true }).click();
    const imported = page.waitForResponse(
      (response) =>
        response.url().endsWith(`/api/grc/${smsi.id}/import/commit`) && response.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Confirmer l’importation', exact: true }).click();
    expect((await imported).status()).toBe(200);
    await expect(page.getByRole('button', { name: 'Confirmer l’importation', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Simuler l’importation', exact: true }).click();
    await expect(page.getByText(/Identifiant de référentiel déjà présent/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Appliquer l’importation', exact: true })).toBeDisabled();
    expect((await (await page.request.get(`/api/grc/${smsi.id}/objects?kind=framework`)).json()).items).toHaveLength(1);
    expect(problems).toEqual([]);
  } finally {
    await ctx.close();
  }
});
test('Pilotage : EBIOS RM publié, appréciation conservée, cartographie et export SVG sur mobile', async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    storageState: (await sessionAdmin(browser)).state,
    ignoreHTTPSErrors: true,
    viewport: { width: 390, height: 900 },
  });
  const page = await ctx.newPage(),
    problems = watchPage(page);
  try {
    await page.goto('/pilotage');
    const smsi = await request(page, '/api/grc/smsis', {
        name: 'QA-GRC-risques-' + Date.now(),
        scope: 'Recette risques et carte',
        timezone: 'Europe/Paris',
      }),
      root = '/api/grc/' + smsi.id;
    const definition = await (await page.request.get('/api/grc/methods/templates/ebios_rm')).json();
    const preview = await request(page, root + '/methods/preview', { id: null, definition });
    const method = await request(
      page,
      root + '/methods/publish',
      {
        id: null,
        definition,
        previewId: preview.previewId,
        reason: 'Publication EBIOS RM de recette',
        confirm: 'PUBLIER',
      },
      0,
    );
    expect(method.definition.stages).toHaveLength(5);
    const risk = await request(page, root + '/objects', {
      kind: 'risk',
      name: 'Risque cartographié de recette',
      data: {
        description: 'Source unique du registre',
        code: 'QA-R1',
        ownerId: null,
        methodId: method.methodId,
        methodVersion: 1,
        domain: 'SSI',
        entity: 'Équipe',
        scope: 'Recette',
        strategy: 'reduce',
        acceptanceReason: '',
        reviewAt: '2027-01-01',
        stages: {},
      },
    });
    await page.reload();
    await page.getByRole('combobox', { name: 'Périmètre affiché', exact: true }).click();
    await page.getByRole('option', { name: smsi.name, exact: true }).click();
    await page.goto('/pilotage/risques');
    await page.getByRole('button', { name: `Apprécier / réévaluer ${risk.name}`, exact: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog
      .getByLabel('Justification de l’appréciation', { exact: true })
      .fill('Appréciation de recette explicitement documentée');
    await dialog.getByRole('button', { name: 'Simuler l’appréciation', exact: true }).click();
    await expect(dialog.getByText(/Brut : Faible/)).toBeVisible();
    await dialog.getByRole('button', { name: 'Enregistrer cette décision', exact: true }).click();
    await dialog.getByRole('button', { name: 'Confirmer l’enregistrement', exact: true }).click();
    await expect(dialog.getByText(/Révision 1/)).toBeVisible();
    await page.keyboard.press('Escape');
    // Trajectoire du risque (ADR 0130) : le bouton de la ligne ouvre la page, pas la fiche ; le brouillon attend sa validation.
    await page.getByRole('link', { name: `Trajectoire de ${risk.name}`, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/pilotage/risques/${smsi.id}/${risk.id}$`));
    await expect(page.getByRole('region', { name: 'Chemin du risque' })).toContainText('Aujourd’hui');
    await expect(page.getByRole('region', { name: 'Prochaine étape' })).toContainText('n’est pas validée');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.goto('/pilotage/carte');
    // Rendu Verre : la page s'ouvre sur les matrices ; la carte des liens est une représentation à choisir.
    await page
      .getByRole('group', { name: 'Représentation', exact: true })
      .getByRole('button', { name: 'Cartographie des liens', exact: true })
      .click();
    await expect(page.locator(`.grc-risk-canvas [data-n="object:${risk.id}"]`)).toBeVisible();
    // Régression « écran gris » : la zone de la carte doit rester dans son cadre, jamais recouvrir la page.
    const cadre = (await page.locator('.grc-risk-canvas').boundingBox())!;
    const zone = (await page.locator('.grc-risk-canvas .carte-zone').boundingBox())!;
    expect(zone.width).toBeLessThanOrEqual(cadre.width + 1);
    expect(zone.height).toBeLessThanOrEqual(cadre.height + 1);
    await page.getByRole('button', { name: 'Ajuster la carte', exact: true }).click();
    const downloaded = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Exporter SVG', exact: true }).click();
    expect((await downloaded).suggestedFilename()).toMatch(/\.svg$/);
    const p = await (await page.request.get(root + '/risk-map')).json();
    expect(p.items[0].assessment.risk_snapshot.id).toBe(risk.id);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect(problems).toEqual([]);
  } finally {
    await ctx.close();
  }
});
