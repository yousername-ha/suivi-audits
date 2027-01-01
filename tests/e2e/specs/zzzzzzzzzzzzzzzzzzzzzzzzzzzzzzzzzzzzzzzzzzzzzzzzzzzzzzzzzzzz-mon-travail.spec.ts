/* « Mon travail » (ADR 0125) : une action confiée à la personne apparaît dans sa liste, sa réponse y reste tant que l'action
   n'est pas close, puis elle passe aux éléments traités. Données fictives. */
import { expect, test, type Page } from '@playwright/test';
import { csrfOf, sessionAdmin, watchPage } from '../helpers';

async function post<T>(page: Page, path: string, data: unknown): Promise<T> {
  const r = await page.request.post(path, {
    headers: { Origin: new URL(page.url()).origin, 'X-CSRF-Token': await csrfOf(page.request) },
    data,
  });
  expect(r.ok(), await r.text()).toBe(true);
  return r.json() as Promise<T>;
}

test('Mon travail : répondre à une action confiée, puis la terminer', async ({ browser }) => {
  const ctx = await browser.newContext({ storageState: (await sessionAdmin(browser)).state, ignoreHTTPSErrors: true });
  const page = await ctx.newPage(),
    problems = watchPage(page);
  const suffixe = Date.now().toString(36),
    titre = `Action confiée ${suffixe}`;
  try {
    await page.goto('/mon-travail');
    await expect(page.getByRole('heading', { name: 'Mon travail', level: 1 })).toBeVisible();
    const moi = (await (await page.request.get('/api/auth/me')).json()) as { user: { id: string } };
    const p = await post<{ id: string }>(page, '/api/grc/smsis', {
      name: `Périmètre travail ${suffixe}`,
      nature: 'SMSI',
      scope: 'Fixture de recette',
      timezone: 'Europe/Paris',
      parentId: null,
      entityKind: 'organisation',
      inheritFrameworks: false,
    });
    await post(page, `/api/grc/${p.id}/objects`, {
      kind: 'action',
      name: titre,
      data: {
        description: 'Action de recette',
        status: 'todo',
        ownerId: moi.user.id,
        startAt: null,
        dueAt: null,
        priority: 'normal',
        category: 'action',
        justification: '',
        reminderDays: 7,
        dependencies: [],
      },
    });
    await page.reload();

    const ligne = page.getByRole('button', { name: new RegExp(titre) });
    const ouvert = page.getByRole('region', { name: 'Élément ouvert' });
    const repondre = async (etat: string, texte: string, bouton: string) => {
      await ligne.click();
      await expect(ouvert.getByRole('heading', { name: titre, level: 2 })).toBeVisible();
      await ouvert.getByText(etat, { exact: true }).click();
      await ouvert.getByRole('textbox', { name: /Compte rendu|Ce qui bloque/ }).fill(texte);
      await ouvert.getByRole('button', { name: bouton, exact: true }).click();
    };
    await repondre('En cours', 'Travaux commencés', 'Enregistrer et ouvrir le suivant');
    await expect(ligne).toContainText('En cours');

    // Une clôture sans compte rendu suffisant est refusée avant l'envoi.
    await repondre('Terminée', 'Fait', 'Valider et ouvrir le suivant');
    await expect(ouvert.getByRole('alert').filter({ hasText: 'au moins 10 caractères' })).toBeVisible();
    await ouvert.getByRole('textbox', { name: 'Compte rendu' }).fill('Travaux terminés et vérifiés');
    await ouvert.getByRole('button', { name: 'Valider et ouvrir le suivant', exact: true }).click();
    await expect(ligne).toBeHidden();

    await page.getByRole('button', { name: /^Voir les éléments traités/ }).click();
    await ligne.click();
    await expect(ouvert.getByText('Travaux terminés et vérifiés')).toBeVisible();
    await expect(ouvert.getByRole('button', { name: 'Rouvrir', exact: true })).toBeVisible();
    expect(problems).toEqual([]);
  } finally {
    await ctx.close();
  }
});
