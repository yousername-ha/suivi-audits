/* Plans du SMSI repris de l'outil de suivi (clé `plans`) : plan de formation, calendrier, planning annuel (SVG, décalage
   au clavier), exercice et action du registre des écarts. Données fictives. */
import { expect, test } from '@playwright/test';
import { sessionAdmin, watchPage } from '../helpers';

test('Plans : action de formation créée, calendrier, planning décalé au clavier, exercice vers le registre des écarts', async ({
  browser,
}) => {
  const ctx = await browser.newContext({ storageState: (await sessionAdmin(browser)).state, ignoreHTTPSErrors: true });
  const page = await ctx.newPage(),
    problems = watchPage(page);
  const annee = new Date().getFullYear(),
    suffixe = Date.now().toString(36),
    titre = `Accueil des arrivants ${suffixe}`;
  try {
    // Style « Verre », seul style depuis l'ADR 0121 : « Planifier … » ouvre une fiche de création ; « Enregistrer » crée
    // l'action et referme la fenêtre ; l'action prend sa carte dans « Fiches des plans » ; une fiche existante s'ouvre en
    // lecture. Les détails propres à chaque plan (participants, RETEX…) sont dans une section repliable de la fiche.

    // Plan de formation : création, saisie, enregistrement.
    await page.goto('/pilotage/plans-formation');
    await expect(page.getByText('Plan de formation', { exact: true }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Planifier une formation', exact: true }).click();
    const fiche = page.getByRole('dialog', { name: 'Planifier une formation' });
    await fiche.getByRole('textbox', { name: 'Intitulé de l’action' }).fill(titre);
    await fiche.getByLabel('Date prévue').fill(`${annee}-03-10`);
    await fiche.getByLabel('Responsable').fill('Responsable fictif');
    await fiche.getByText('Organisme et participants', { exact: true }).click();
    await fiche.getByLabel('Participants prévus').fill('12');
    await fiche.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(fiche).toHaveCount(0);
    const liste = page.getByRole('region', { name: 'Fiches des plans' });
    const carte = liste.locator('article').filter({ hasText: titre });
    await expect(carte).toBeVisible();
    await expect(carte.getByText('Planifié').or(carte.getByText('En retard')).first()).toBeVisible();

    // Calendrier : l'action est placée dans son mois, son entrée ouvre la fiche (en lecture).
    await page.goto('/pilotage/plans-calendrier');
    await page
      .getByRole('button', { name: new RegExp(titre) })
      .first()
      .click();
    await expect(page.getByRole('dialog').getByRole('heading', { name: titre, exact: true })).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Fermer la fenêtre', exact: true }).click();

    // Planning annuel : la barre se décale d'un jour avec la flèche droite.
    await page.goto('/pilotage/plans-planning');
    const svg = page.getByRole('group', { name: `Planning des plans ${annee}` });
    const barre = svg.getByRole('button', { name: new RegExp(titre) });
    await barre.focus();
    const decale = page.waitForResponse((r) => /\/api\/plans\/PL-FOR-\d+\/decalage$/.test(r.url()) && r.ok());
    // La liste est relue après le décalage : on attend cette relecture avant d'ouvrir la fiche, sinon elle s'ouvre
    // avec l'ancienne date.
    const relue = page.waitForResponse(
      (r) => r.request().method() === 'GET' && new URL(r.url()).pathname === '/api/plans' && r.ok(),
    );
    await barre.press('ArrowRight');
    await decale;
    await relue;
    await barre.press('Enter');
    await expect(page.getByRole('dialog')).toContainText(`11/03/${annee}`);
    await page.getByRole('dialog').getByRole('button', { name: 'Fermer la fenêtre', exact: true }).click();
    await page.screenshot({ path: 'test-results/plans-planning.png', fullPage: true });

    // Exercice : création, puis action créée dans le registre des écarts depuis la fiche en lecture.
    const exercice = `Exercice fictif ${suffixe}`;
    await page.goto('/pilotage/exercices');
    await page.getByRole('button', { name: 'Planifier un exercice', exact: true }).click();
    const exo = page.getByRole('dialog', { name: 'Planifier un exercice' });
    await exo.getByRole('textbox', { name: 'Intitulé de l’action' }).fill(exercice);
    await exo.getByText('Scénario et résultats', { exact: true }).click();
    await exo.getByRole('textbox', { name: 'Retour d’expérience (RETEX)' }).fill('Retour fictif de recette');
    await exo.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(exo).toHaveCount(0);
    await page
      .getByRole('region', { name: 'Fiches des plans' })
      .getByRole('button', { name: new RegExp(exercice) })
      .click();
    const lecture = page.getByRole('dialog');
    await lecture.getByText('Actions associées', { exact: true }).click();
    await lecture.getByRole('button', { name: 'Créer une action dans le registre des écarts' }).click();
    await expect(lecture.getByText(/Action EXO-\d+ créée dans le registre des écarts\./)).toBeVisible();
    expect(problems).toEqual([]);
  } finally {
    await ctx.close();
  }
});
