/* Écarts : classification affichée dans la liste, lien de récidive et fiche modifiable. Données fictives. */
import { expect, test, type Page } from '@playwright/test';
import { csrfOf, sessionAdmin, watchPage } from '../helpers';

async function post(page: Page, path: string, data: unknown) {
  const r = await page.request.post(path, {
    headers: { Origin: new URL(page.url()).origin, 'X-CSRF-Token': await csrfOf(page.request) },
    data,
  });
  expect(r.ok(), await r.text()).toBe(true);
  return r.json();
}

test('Écarts : classification et récidive visibles dans la liste', async ({ browser }) => {
  const ctx = await browser.newContext({ storageState: (await sessionAdmin(browser)).state, ignoreHTTPSErrors: true });
  const page = await ctx.newPage(),
    problems = watchPage(page);
  const suffixe = Date.now().toString(36),
    perimetre = `Périmètre écarts ${suffixe}`,
    premier = `Constat initial ${suffixe}`,
    second = `Constat récidive ${suffixe}`;
  try {
    await page.goto('/pilotage/amelioration');
    const p = await post(page, '/api/grc/smsis', {
      name: perimetre,
      nature: 'SMSI',
      scope: 'Fixture de recette',
      timezone: 'Europe/Paris',
      parentId: null,
      entityKind: 'organisation',
      inheritFrameworks: false,
    });
    const initial = await post(page, `/api/grc/${p.id}/objects`, {
      kind: 'nonconformity',
      name: premier,
      data: { cause: 'Cause de recette', classification: 'majeure' },
    });
    await post(page, `/api/grc/${p.id}/objects`, {
      kind: 'nonconformity',
      name: second,
      data: { cause: 'Cause de recette', classification: 'mineure', recidiveRef: 'object:' + initial.id },
    });
    await page.reload();
    await page.getByRole('combobox', { name: 'Périmètre affiché', exact: true }).click();
    await page.getByRole('option', { name: perimetre, exact: true }).click();
    const ligneInitiale = page.getByRole('row', { name: new RegExp(premier) });
    await expect(ligneInitiale.getByText('Non-conformité majeure', { exact: true })).toBeVisible();
    const ligneRecidive = page.getByRole('row', { name: new RegExp(second) });
    await expect(ligneRecidive.getByText('Non-conformité mineure', { exact: true })).toBeVisible();
    await expect(ligneRecidive.getByText('Récidive', { exact: true })).toBeVisible();
    // La fiche propose les trois nouveaux champs.
    // Critique Verre, constat F58 (11/12/2026) : la ligne du registre ouvre la fiche ; plus de bouton « Ouvrir ».
    await ligneRecidive.getByRole('cell').first().click();
    const fiche = page.getByRole('dialog');
    await expect(fiche.getByRole('combobox', { name: 'Classification' })).toBeVisible();
    // Critique Verre (11/12/2026) : la fiche a un sommaire par parties, dont un bouton « Audit d’origine… » ; on vise le
    // libellé exact du champ. Avant : getByText('Audit d’origine') et getByText('Constat précédent (récidive)').
    await expect(fiche.getByText('Audit d’origine', { exact: true })).toBeVisible();
    await expect(fiche.getByText('Constat précédent (récidive)', { exact: true })).toBeVisible();
    expect(problems).toEqual([]);
  } finally {
    await ctx.close();
  }
});
