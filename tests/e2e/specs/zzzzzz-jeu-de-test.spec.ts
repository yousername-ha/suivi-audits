/* Évaluation de la plateforme sur le jeu de données de test fictif (`suivi jeu-de-test`). Ce scénario ne tourne que sur une
   pile dédiée où le jeu a été chargé (E2E_JEU_DE_TEST=1) : la suite complète, elle, part de données vides. Il parcourt les
   écrans repris ou ajoutés par le lot « finalisation » et enregistre une capture de chacun (E2E_CAPTURES_DIR). */
import { expect, test, type Page } from '@playwright/test';
import { sessionAdmin, watchPage } from '../helpers';

test.skip(!process.env.E2E_JEU_DE_TEST, 'Pile avec jeu de données de test requise (E2E_JEU_DE_TEST=1).');
const DIR = process.env.E2E_CAPTURES_DIR || '/tmp/captures';
const capture = (page: Page, nom: string) => page.screenshot({ path: `${DIR}/${nom}.png`, fullPage: true });

test('jeu de test : menu, objectifs, fournisseurs, PESTEL, boîtes, carte des risques, revue et standards', async ({
  browser,
}) => {
  test.setTimeout(240_000);
  const ctx = await browser.newContext({
    storageState: (await sessionAdmin(browser)).state,
    ignoreHTTPSErrors: true,
    viewport: { width: 1440, height: 900 },
  });
  const page = await ctx.newPage(),
    problems = watchPage(page);
  try {
    // Menu : pastilles collées aux libellés ; une seule famille dépliée. Décision du RSSI du 10/12/2026 (« Rouge = critique
    // seul ») : indicateurs non atteints et échéances dépassées en pastille neutre, grise (auparavant : rouge) ; le rouge
    // est réservé aux alertes critiques du module Vulnérabilités.
    await page.goto('/pilotage/synthese');
    const nav = page.getByRole('navigation', { name: 'Navigation principale' });
    await expect(nav.locator('[data-alerte="neutre"]').first()).toBeVisible();
    await expect(nav.locator('.nav-pastille[data-alerte="neutre"]').first()).toHaveAccessibleName(
      /non atteint|échéance/,
    );
    // Une pastille rouge éventuelle compte des alertes critiques (famille : avec ses autres compteurs, sans nom).
    for (const rouge of await nav.locator('.nav-pastille[data-alerte="rouge"]').all())
      await expect(rouge).toHaveAccessibleName(/\d+ alertes? critiques?/);
    await capture(page, '01-menu-pastilles');
    // Sept familles ; celle de la page affichée est dépliée, ouvrir « Organisation » referme « Pilotage ».
    await expect(nav.locator('.nav-famille')).toHaveCount(7);
    await expect(nav.getByRole('link', { name: 'Objectifs et indicateurs' })).toBeVisible();
    // Critique Verre, constat F81 (11/12/2026) : une famille du menu complet est un bouton qui déplie, plus un lien.
    await nav.getByRole('button', { name: 'Organisation', exact: true }).click();
    await expect(nav.locator('.mantine-NavLink-children').filter({ visible: true })).toHaveCount(1);
    await expect(nav.getByRole('link', { name: 'Fournisseurs', exact: true })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Objectifs et indicateurs' })).toBeHidden();
    // Une destination de plusieurs rubriques affiche ses rubriques voisines au-dessus de la page.
    await nav.getByRole('link', { name: 'Fournisseurs', exact: true }).click();
    await expect(page).toHaveURL(/\/pilotage\/fournisseurs$/);
    await expect(page.getByRole('navigation', { name: 'Rubriques : Fournisseurs' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Fournisseurs de l’organisation' })).toBeVisible();

    // Objectifs : trois vues de l'ancienne interface, fiches, boîtes.
    await page.goto('/pilotage/processus');
    await expect(page.getByText('Processus de management')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ouvrir le processus PR2', exact: true })).toBeVisible();
    await capture(page, '02-processus');
    // 7.6.1 : les vues des objectifs et indicateurs sont les onglets de la page (liens de rubrique).
    const vues = page.getByRole('navigation', { name: 'Rubriques : Objectifs et indicateurs' });
    await vues.getByRole('link', { name: 'Par objectif' }).click();
    await expect(page.getByText('Maîtriser les accès aux systèmes').first()).toBeVisible();
    await capture(page, '03-par-objectif');
    await vues.getByRole('link', { name: 'Vue compacte' }).click();
    await expect(page.getByRole('button', { name: 'Ouvrir l’indicateur IND1', exact: true })).toBeVisible();
    await capture(page, '04-vue-compacte');
    await vues.getByRole('link', { name: 'Boîtes de pilotage' }).click();
    const boite = page.getByLabel('Registre du processus PR4');
    await expect(boite).toContainText(/Actions ouvertes\s*2 dont 1 en retard/);
    await expect(page.getByLabel('Indicateurs du processus PR4').getByRole('listitem')).not.toHaveCount(0);
    await capture(page, '05-boites');
    await page.getByRole('button', { name: 'Ouvrir l’indicateur IND2', exact: true }).first().click();
    const fiche = page.getByRole('dialog');
    await expect(fiche.getByLabel('Quand surveiller')).toBeVisible();
    await expect(fiche.getByText('Surveillance et mesure (ISO 9001:2015, 9.1.1)')).toBeVisible();
    await capture(page, '06-fiche-indicateur');
    await fiche.getByRole('button', { name: 'Fermer', exact: true }).click();
    // Filtre d'état des indicateurs (« Plus de filtres », refonte Verre du 27/11/2026).
    await page.getByRole('button', { name: /^Plus de filtres/ }).click();
    await page.getByRole('tab', { name: 'Non atteints' }).click();
    await page.keyboard.press('Escape');

    // Fournisseurs : colonnes de l'outil historique, filtres, fiche.
    await page.goto('/pilotage/fournisseurs');
    for (const colonne of [
      'Fournisseur ou application',
      'Type',
      'SSO',
      'MFA',
      'Critique',
      'Hébergeur HDS',
      'Certificats',
      'Contrôles',
      'Prochain',
    ])
      await expect(page.locator('th').filter({ hasText: colonne }).first()).toBeVisible();
    await expect(page.getByText('SaaS avec MFA')).toBeVisible();
    await capture(page, '07-fournisseurs');
    // Situation en puces (refonte Verre, 27/11/2026) : elles n'apparaissent qu'à partir de 8 fournisseurs. Le jeu de test
    // en compte 5 ; d'autres parcours de la recette peuvent en ajouter avant celui-ci.
    const sansMfa = page
      .getByRole('group', { name: 'Situation', exact: true })
      .getByRole('button', { name: /^Sans MFA/ });
    if (await sansMfa.count()) {
      await sansMfa.click();
      await expect(sansMfa).toHaveAttribute('aria-pressed', 'true');
      await expect(page.getByText('Hébergeur de données fictif')).toHaveCount(0);
    } else await expect(page.getByRole('group', { name: 'Filtres', exact: true })).toHaveCount(0);
    await expect(page.getByText('Logiciel de dossiers fictif')).toBeVisible();
    await page.getByRole('button', { name: /^Fiche du fournisseur Logiciel de dossiers fictif/ }).click();
    await expect(page.getByRole('dialog').getByText('MFA non activée.')).toBeVisible();
    await capture(page, '08-fiche-fournisseur');
    // Matrice RACI fictive (ADR 0113) : onglet « Machines et responsabilités », une liste nommée par case, deux activités
    // à revoir signalées sans bloquer.
    const ficheFournisseur = page.getByRole('dialog');
    await ficheFournisseur.getByRole('tab', { name: 'Machines et responsabilités', exact: true }).click();
    await expect(
      ficheFournisseur.getByRole('combobox', { name: 'Gestion des accès et des comptes – RSSI', exact: true }),
    ).toHaveValue('A');
    await expect(ficheFournisseur.getByRole('status')).toContainText('2 activités à revoir');
    await expect(ficheFournisseur.getByRole('status')).toContainText('« Surveillance et supervision » (Aucun A)');
    await expect(
      ficheFournisseur.getByRole('button', { name: 'Enregistrer la matrice RACI', exact: true }),
    ).toBeDisabled();
    await page.keyboard.press('Escape');

    // Contexte : PESTEL, parties intéressées.
    await page.goto('/pilotage/pestel');
    await expect(page.getByText('Le PESTEL n’est pas exigé par la norme ISO 9001:2015')).toBeVisible();
    await expect(page.getByLabel('Enjeux internes')).toBeVisible();
    await capture(page, '09-pestel');
    await page.goto('/pilotage/parties');
    await expect(page.getByLabel('Synthèse des parties intéressées')).toContainText('non revues depuis un an');
    await capture(page, '10-parties-interessees');

    // Séries proposées sans fréquence, revue de direction préparée, audits.
    await page.goto('/pilotage/recurrences');
    await expect(page.getByLabel('Séries proposées')).toContainText('Aucune n’est créée d’office');
    await capture(page, '12-series-proposees');
    await page.goto('/pilotage/revues');
    // Les faits sont affichés d'emblée, regroupés en cartes (plus d'accordéon à ouvrir).
    await expect(
      page.getByRole('article', { name: 'Statut des actions décidées lors des revues précédentes' }),
    ).toContainText(/Revue du .* : (1 action décidée|aucune action)/);
    await capture(page, '13-revue-entrees');

    // Cartographie des risques : la carte reste dans son cadre (plus d'écran gris).
    await page.goto('/pilotage/carte');
    await expect(page.locator('.grc-risk-canvas .carte-zone')).toBeVisible();
    const cadre = (await page.locator('.grc-risk-canvas').boundingBox())!;
    const zone = (await page.locator('.grc-risk-canvas .carte-zone').boundingBox())!;
    expect(zone.width).toBeLessThanOrEqual(cadre.width + 1);
    expect(zone.height).toBeLessThanOrEqual(cadre.height + 1);
    await capture(page, '14-carte-des-risques');

    // Cartographie du SMSI : la démonstration enregistre déjà les cartes des deux vues ; calque santé.
    await page.goto('/cartographie');
    await page.getByRole('button', { name: 'Vue processus' }).click();
    await expect(page.getByRole('button', { name: 'Générer depuis la plateforme' })).toHaveCount(0);
    await expect(page.getByText('Calques', { exact: true })).toBeVisible();
    await page.getByRole('switch', { name: 'Santé des indicateurs' }).check();
    await capture(page, '15-cartographie-sante');

    // Bibliothèque : standards d'emblée, sans alerte rouge.
    await page.goto('/pilotage/bibliotheque');
    await expect(page.getByText('Référentiel fictif de démonstration').first()).toBeVisible();
    await expect(page.getByText('Figé', { exact: true }).first()).toBeVisible();
    await capture(page, '16-bibliotheque');

    // Tableau de bord et état du pilotage après le jeu de test.
    await page.goto('/');
    await capture(page, '17-tableau-de-bord');
    expect(problems).toEqual([]);
  } finally {
    await ctx.close();
  }
});
