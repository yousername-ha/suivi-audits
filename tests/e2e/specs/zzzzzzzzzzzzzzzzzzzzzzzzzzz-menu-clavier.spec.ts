/* Menu au clavier (R15) : familles atteignables et activables sans souris, focus visible dans les deux thèmes, menu mobile
   (390 px) ouvert et fermé au clavier avec retour du focus, aucun défilement horizontal de la page. */
import { expect, test, type Page } from '@playwright/test';
import { entreeCompte, ouvrirFamille, sessionAdmin, watchPage } from '../helpers';

/** Le focus clavier est visible : un contour (outline) ou une ombre portée est appliqué à l'élément actif. */
async function focusVisible(page: Page) {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return false;
    const s = getComputedStyle(el);
    const contour = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0;
    const ombre = s.boxShadow !== 'none';
    return contour || ombre;
  });
}

for (const theme of ['light', 'dark'] as const) {
  test(`Menu : une famille s’active au clavier, focus visible, thème ${theme}`, async ({ browser }) => {
    const ctx = await browser.newContext({
      storageState: (await sessionAdmin(browser)).state,
      ignoreHTTPSErrors: true,
      colorScheme: theme,
    });
    const page = await ctx.newPage(),
      problems = watchPage(page);
    try {
      await page.goto('/');
      const nav = page.getByRole('navigation', { name: 'Navigation principale' });
      // Critique Verre, constat F81 (11/12/2026) : une famille du menu complet est un bouton qui déplie, plus un lien.
      // Le menu est un bandeau horizontal dans les deux thèmes (ADR 0126) : la famille ouvre une liste déroulante.
      const famille = nav.getByRole('button', { name: /^Risques/ }).first();
      await expect(famille).toHaveAttribute('aria-expanded', 'false');
      await famille.focus();
      await page.keyboard.press('Tab');
      await page.keyboard.press('Shift+Tab');
      await expect(famille).toBeFocused();
      expect(await focusVisible(page)).toBe(true);
      // Entrée ouvre la famille ; flèche bas mène à sa première destination, que Entrée ouvre.
      await page.keyboard.press('Enter');
      const destination = nav.getByRole('menuitem', { name: 'Gestion des risques' });
      await expect(destination).toBeVisible();
      await expect(famille).toHaveAttribute('aria-expanded', 'true');
      await page.keyboard.press('ArrowDown');
      await expect(destination).toBeFocused();
      expect(await focusVisible(page)).toBe(true);
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/\/pilotage\/risques/);
      expect(problems).toEqual([]);
    } finally {
      await ctx.close();
    }
  });
}

test('En-tête : « Mes rappels » au clavier par la cloche ; la configuration du pilotage est dans la Plateforme', async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    storageState: (await sessionAdmin(browser)).state,
    ignoreHTTPSErrors: true,
    viewport: { width: 1440, height: 900 },
  });
  const page = await ctx.newPage(),
    problems = watchPage(page);
  try {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Navigation principale' });
    const famille = nav.getByRole('button', { name: /^Pilotage/ }).first();
    await famille.focus();
    await page.keyboard.press('Enter');
    // 7.6.1 : « Mes rappels » quitte le menu du Pilotage pour une cloche dans l'en-tête, à gauche du compte.
    await expect(nav.getByRole('menuitem').first()).toBeVisible();
    await expect(nav.getByRole('menuitem', { name: 'Mes rappels' })).toHaveCount(0);
    await expect(nav.getByRole('menuitem', { name: 'Rappels et configuration' })).toHaveCount(0);
    await expect(nav.getByRole('menuitem', { name: 'Configuration du pilotage' })).toHaveCount(0);
    await page.keyboard.press('Escape');
    const cloche = page.getByRole('button', { name: /^Mes rappels : / });
    await cloche.focus();
    expect(await focusVisible(page)).toBe(true);
    await page.keyboard.press('Enter');
    const tout = page.getByRole('dialog', { name: 'Mes rappels' }).getByRole('link', { name: 'Voir tous mes rappels' });
    await expect(tout).toBeVisible();
    await tout.focus();
    expect(await focusVisible(page)).toBe(true);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/pilotage\/rappels$/);
    await expect(page.getByRole('heading', { name: 'Mes rappels', level: 1 })).toBeVisible();
    // Ancien signet : la page est toujours là, rattachée à « Plateforme » (famille Pilotage non surlignée).
    await page.goto('/pilotage/configuration');
    await expect(page.getByRole('heading', { name: 'Configuration du pilotage', level: 1 })).toBeVisible();
    await expect(await entreeCompte(page, 'Plateforme')).toHaveAttribute('aria-current', 'page');
    expect(problems).toEqual([]);
  } finally {
    await ctx.close();
  }
});

test('Menu mobile (390 px) : ouverture et fermeture au clavier, focus rendu, pas de défilement horizontal', async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    storageState: (await sessionAdmin(browser)).state,
    ignoreHTTPSErrors: true,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage(),
    problems = watchPage(page);
  try {
    await page.goto('/pilotage/synthese');
    const burger = page.getByRole('button', { name: 'Ouvrir le menu' });
    await burger.focus();
    expect(await focusVisible(page)).toBe(true);
    await page.keyboard.press('Enter');
    const menu = page.getByRole('dialog', { name: 'Menu' });
    await expect(menu).toBeVisible();
    // Le focus est dans le menu ouvert, et Échap le ferme en rendant le focus au bouton.
    expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(burger).toBeFocused();
    const debordement = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(debordement).toBeLessThanOrEqual(0);
    expect(problems).toEqual([]);
  } finally {
    await ctx.close();
  }
});

test('Recherche du menu : la liste se replie au clic dehors et se vide au changement de page (06/12/2026)', async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    storageState: (await sessionAdmin(browser)).state,
    ignoreHTTPSErrors: true,
    viewport: { width: 1440, height: 900 },
  });
  const page = await ctx.newPage(),
    problems = watchPage(page);
  try {
    await page.goto('/pilotage/synthese');
    // Navigation dans l'application (destination du menu), pour revenir ensuite par le retour du navigateur.
    const nav = await ouvrirFamille(page, /^Pilotage/);
    await nav.getByRole('menuitem', { name: /^Objectifs et indicateurs/ }).click();
    await expect(page).toHaveURL(/\/pilotage\/indicateurs/);
    // L'adresse change avant l'affichage de la page : la saisie n'est effacée qu'à l'arrivée de celle-ci, on l'attend.
    await expect(page.getByRole('heading', { name: 'Objectifs et indicateurs', level: 1 })).toBeVisible();
    const champ = page.getByLabel('Rechercher une page du menu').first();
    const liste = page.getByRole('listbox', { name: 'Pages trouvées' });
    await page.keyboard.press('ControlOrMeta+k');
    await expect(champ).toBeFocused();
    await page.keyboard.type('risq');
    await expect(liste).toBeVisible();
    // Clic hors du champ et de la liste : la liste se replie, la saisie reste ; le curseur revenu, elle revient.
    await page.getByRole('heading', { level: 1 }).first().click();
    await expect(liste).toBeHidden();
    await expect(champ).toHaveValue('risq');
    await champ.focus();
    await expect(liste).toBeVisible();
    // Changement de page sans passer par la liste (retour du navigateur), curseur dans le champ : saisie effacée.
    await page.goBack();
    await expect(page).toHaveURL(/\/pilotage\/synthese$/);
    await expect(champ).toHaveValue('');
    await expect(liste).toBeHidden();
    // Échap et Entrée gardent leur rôle.
    await champ.focus();
    await page.keyboard.type('récurrentes');
    await expect(liste).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(champ).toHaveValue('');
    await page.keyboard.type('récurrentes');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/pilotage\/recurrences/);
    await expect(liste).toBeHidden();
    expect(problems).toEqual([]);
  } finally {
    await ctx.close();
  }
});
