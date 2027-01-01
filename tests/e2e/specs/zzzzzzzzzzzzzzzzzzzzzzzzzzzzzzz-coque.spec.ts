/* Coque de l'application (dossiers 020 et 012) : en-tête et menu fixes pendant le défilement du contenu (ordinateur,
   tablette, téléphone) ; style « Verre » unique (ADR 0121, 15/12/2026) posé dès le premier rendu, connexion comprise, sans
   sélecteur de style dans Paramètres > Apparence, sans écart d'accessibilité en thème clair. */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { sessionAdmin, watchPage } from '../helpers';

const AFFICHAGES = [
  ['ordinateur', 1366, 768],
  ['tablette', 800, 900],
  ['téléphone', 390, 844],
] as const;

/** Ajoute au contenu une hauteur de 3000 px, fait défiler la page puis renvoie le haut de chaque élément fixe avant/après. */
async function positionsApresDefilement(page: Page, selecteurs: string[]) {
  const lire = () =>
    page.evaluate(
      (s) => s.map((sel) => Math.round(document.querySelector(sel)?.getBoundingClientRect().top ?? Number.NaN)),
      selecteurs,
    );
  await page.evaluate(() => {
    const cale = document.createElement('div');
    cale.style.height = '3000px';
    cale.setAttribute('data-cale', '');
    (document.querySelector('main') ?? document.body).appendChild(cale);
  });
  const avant = await lire();
  await page.evaluate(() => window.scrollTo(0, 1500));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
  return { avant, apres: await lire() };
}

for (const [nom, largeur, hauteur] of AFFICHAGES) {
  test(`Coque (${nom}, ${largeur} px) : en-tête et menu restent en place pendant le défilement`, async ({
    browser,
  }) => {
    const ctx = await browser.newContext({
      storageState: (await sessionAdmin(browser)).state,
      ignoreHTTPSErrors: true,
      viewport: { width: largeur, height: hauteur },
    });
    const page = await ctx.newPage(),
      problems = watchPage(page);
    try {
      await page.goto('/pilotage/synthese');
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
      // Ordinateur : menu horizontal, dans l'en-tête (ADR 0126) ; tablette : menu replié, à gauche.
      const menuLateral = largeur >= 576 && largeur < 1024;
      const selecteurs = menuLateral ? ['.shell-top', '.shell-nav-inner'] : ['.shell-top'];
      const { avant, apres } = await positionsApresDefilement(page, selecteurs);
      expect(avant.every((v) => Number.isFinite(v))).toBe(true);
      // L'en-tête ne bouge pas ; le menu (collant) reste visible, sous l'en-tête, sans s'éloigner de sa position de départ.
      expect(apres[0]).toBe(avant[0]);
      if (menuLateral) {
        expect(apres[1]).toBeGreaterThanOrEqual(0);
        expect(apres[1]).toBeLessThanOrEqual(avant[1]!);
      }
      if (menuLateral) {
        // Le menu est borné à la hauteur de la fenêtre et défile seul s'il est plus long, sans barre de défilement visible.
        const borne = await page.evaluate(() => {
          const el = document.querySelector('.shell-nav-inner') as HTMLElement;
          return {
            hauteur: el.getBoundingClientRect().height,
            fenetre: window.innerHeight,
            overflowY: getComputedStyle(el).overflowY,
            // Bordures du menu (filet de verre) déduites : il reste la largeur d'une éventuelle barre de défilement.
            largeurBarre:
              el.offsetWidth -
              el.clientWidth -
              parseFloat(getComputedStyle(el).borderLeftWidth) -
              parseFloat(getComputedStyle(el).borderRightWidth),
          };
        });
        expect(borne.overflowY).toBe('auto');
        expect(borne.hauteur).toBeLessThanOrEqual(borne.fenetre);
        expect(borne.largeurBarre).toBe(0);
      }
      expect(problems).toEqual([]);
    } finally {
      await ctx.close();
    }
  });
}

test('Style Verre unique : posé dès la connexion et sur chaque écran, aucun sélecteur de style, accessible en clair', async ({
  browser,
}) => {
  // Page de connexion, sans session : l'attribut vient d'index.html avant toute réponse du serveur.
  const anonyme = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1366, height: 768 } });
  try {
    const p = await anonyme.newPage();
    await p.goto('/');
    await expect(p.locator('html')).toHaveAttribute('data-style', 'verre');
  } finally {
    await anonyme.close();
  }
  const ctx = await browser.newContext({
    storageState: (await sessionAdmin(browser)).state,
    ignoreHTTPSErrors: true,
    viewport: { width: 1366, height: 768 },
    colorScheme: 'light',
    reducedMotion: 'reduce', // comme le contrôle axe des autres écrans : les transitions d'entrée faussent les contrastes
  });
  // Thème clair choisi par la personne (le thème sombre est celui par défaut).
  await ctx.addInitScript(() => localStorage.setItem('mantine-color-scheme-value', 'light'));
  const pb = await ctx.newPage();
  const problems = watchPage(pb);
  try {
    await pb.goto('/parametres/apparence');
    await expect(pb.getByRole('heading', { level: 1 }).first()).toBeVisible();
    await expect(pb.getByRole('radio', { name: /Verre|Sauge|Clair bleuté|Référence 08/ })).toHaveCount(0);
    await expect(pb.getByText(/Style de l’application/)).toHaveCount(0);
    for (const url of ['/', '/parametres', '/pilotage/synthese']) {
      await pb.goto(url);
      await expect(pb.locator('html')).toHaveAttribute('data-style', 'verre');
      // Un indicateur de chargement encore affiché n'est pas l'écran : on attend la fin du chargement avant le contrôle.
      await expect(pb.locator('.mantine-Loader-root')).toHaveCount(0, { timeout: 15_000 });
      const r = await new AxeBuilder({ page: pb }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      expect(
        r.violations.map(
          (v) =>
            `${v.id} (${v.nodes.length}) : ` +
            v.nodes
              .slice(0, 6)
              .map((n) => `${n.target.join(' ')} ${JSON.stringify(n.any[0]?.data ?? {})}`)
              .join(' | '),
        ),
        url,
      ).toEqual([]);
    }
    expect(problems).toEqual([]);
  } finally {
    await ctx.close();
  }
});
