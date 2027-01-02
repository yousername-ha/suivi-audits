/* « Conformité prouvée » (ADR 0128) et fiche d'une mesure (ADR 0129) : une exigence passe de « Rien en place » à « Couverte », une étape après l'autre, par les
   boutons que la page conseille. Données fictives. */
import { expect, test, type Page } from '@playwright/test';
import { csrfOf, sessionAdmin, watchPage } from '../helpers';

async function envoyer<T>(
  page: Page,
  method: 'POST' | 'PUT',
  path: string,
  data: unknown,
  version?: number,
): Promise<T> {
  const r = await page.request.fetch(path, {
    method,
    headers: {
      Origin: new URL(page.url()).origin,
      'X-CSRF-Token': await csrfOf(page.request),
      ...(version === undefined ? {} : { 'If-Match': `"${version}"` }),
    },
    data,
  });
  expect(r.ok(), await r.text()).toBe(true);
  return r.json() as Promise<T>;
}

test('Conformité prouvée : évaluer, relier une mesure, créer la tâche récurrente', async ({ browser }) => {
  const ctx = await browser.newContext({ storageState: (await sessionAdmin(browser)).state, ignoreHTTPSErrors: true });
  const page = await ctx.newPage(),
    problems = watchPage(page);
  const suffixe = Date.now().toString(36),
    mesure = `Mesure fictive ${suffixe}`;
  try {
    await page.goto('/conformite-prouvee');
    await expect(page.getByRole('heading', { name: 'Conformité prouvée', level: 1 })).toBeVisible();
    // La pile de recette part sans référentiel : le test publie le sien.
    const definition = {
      name: `Référentiel prouvé ${suffixe}`,
      identifier: `prouve-${suffixe}`,
      source: {
        organisation: 'Organisation fictive',
        document: 'Document de recette',
        url: 'https://example.invalid/recette',
        version: '1',
        date: '2026-10-18',
        license: 'Données fictives de test',
        verifiedAt: '',
        normative: false,
        status: 'organisation',
      },
      domains: [{ id: 'd', label: 'Domaine fictif' }],
      requirements: [
        {
          id: 'R1',
          domain: 'd',
          title: '4.1 — Exigence fictive',
          description: 'Fictif',
          applicability: '',
          measureRefs: [],
        },
      ],
    };
    const apercu = await envoyer<{ previewId: string }>(page, 'POST', '/api/library/frameworks/preview', {
      id: null,
      definition,
    });
    const referentiel = await envoyer<{ id: string }>(
      page,
      'POST',
      '/api/library/frameworks/publish',
      {
        id: null,
        definition,
        previewId: apercu.previewId,
        reason: 'Publication fictive de recette',
        confirm: 'PUBLIER',
      },
      0,
    );
    const p = await envoyer<{ id: string }>(page, 'POST', '/api/grc/smsis', {
      name: `Périmètre prouvé ${suffixe}`,
      nature: 'SMSI',
      scope: 'Fixture de recette',
      timezone: 'Europe/Paris',
      parentId: null,
      entityKind: 'organisation',
      inheritFrameworks: false,
    });
    await envoyer(page, 'PUT', `/api/grc/${p.id}/framework-attachments/${referentiel.id}`, {
      version: 1,
      statut: 'applique',
      confirm: 'RATTACHER',
    });
    await envoyer(page, 'POST', `/api/grc/${p.id}/objects`, {
      kind: 'measure',
      name: mesure,
      data: { implementationState: 'in_place' },
    });
    await page.goto(`/conformite-prouvee?referentiel=${referentiel.id}&site=${p.id}&exigence=R1`);

    const choisie = page.getByRole('complementary', { name: 'Exigence choisie' });
    const cas = (etat: string) => page.getByRole('button', { name: new RegExp(`^4\\.1 .*${suffixe} : ${etat}$`) });
    await expect(cas('Rien en place')).toHaveAttribute('aria-pressed', 'true');

    await choisie.getByRole('button', { name: 'Évaluer l’exigence' }).click();
    const evaluation = page.getByRole('dialog', { name: /^Évaluation de l’exigence/ });
    await evaluation.getByRole('combobox', { name: 'Applicabilité' }).click();
    await page.getByRole('option', { name: 'Applicable', exact: true }).click();
    await evaluation.getByRole('combobox', { name: 'Mise en œuvre' }).click();
    await page.getByRole('option', { name: 'Complète', exact: true }).click();
    await evaluation.getByRole('textbox', { name: 'Motif de cette version' }).fill('Évaluation de recette');
    await evaluation.getByRole('button', { name: 'Enregistrer une nouvelle version' }).click();
    await expect(cas('Déclarée seulement')).toBeVisible();

    await choisie.getByRole('button', { name: 'Relier une mesure' }).click();
    const lien = page.getByRole('dialog', { name: 'Relier une mesure' });
    await lien.getByRole('combobox', { name: 'Mesure' }).click();
    await page.getByRole('option', { name: mesure }).click();
    await lien.getByRole('button', { name: 'Relier la mesure' }).click();
    await expect(cas('Couverte par une mesure')).toBeVisible();

    await choisie.getByRole('button', { name: 'Créer la tâche récurrente' }).click();
    const tache = page.getByRole('dialog', { name: 'Créer la tâche récurrente' });
    await tache.getByRole('button', { name: 'Créer la tâche' }).click();
    await expect(tache).toBeHidden();

    // Fiche de la mesure (ADR 0129) : la tâche la fait vivre, l'exigence dépend d'elle.
    await choisie.getByRole('link', { name: mesure }).click();
    await expect(page.getByRole('heading', { name: mesure, level: 1 })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Tâches récurrentes' }).getByRole('listitem')).toHaveCount(1);
    const exigences = page.getByRole('region', { name: 'Exigences couvertes' });
    await expect(exigences).toContainText('Couverte par une mesure');
    await page.getByRole('button', { name: 'Et si cette mesure s’arrêtait ?' }).click();
    await expect(exigences).toContainText('Déclarée seulement');
    await expect(page.getByText(/^Simulation : sans cette mesure, 1 exigence perdrait son état actuel/)).toBeVisible();
    await page.getByRole('link', { name: 'Retour', exact: true }).click();

    await choisie.getByRole('link', { name: 'Ouvrir la tâche' }).click();
    await expect(page).toHaveURL(/\/pilotage\/recurrences/);
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(problems).toEqual([]);
  } finally {
    await ctx.close();
  }
});
