/* Administration en deux pages à cartes (« Plateforme » et « Configuration système ») : entrées de menu, cartes, détail dans
   une fenêtre centrée, retour à la page de cartes, anciennes adresses toujours valables (redirigées vers leur carte depuis la
   critique Verre, constat F86). */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { sessionAdmin, watchPage } from '../helpers';

test('Administration : deux pages à cartes, détail en fenêtre centrée, anciennes adresses valables', async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    ignoreHTTPSErrors: true,
    locale: 'fr-FR',
    // Sans transitions : axe-core calcule les contrastes sur l'état final de la page, pas en plein fondu.
    reducedMotion: 'reduce',
    viewport: { width: 1366, height: 900 },
    storageState: (await sessionAdmin(browser)).state,
  });
  const page = await ctx.newPage(),
    problems = watchPage(page);
  try {
    await page.goto('/');
    const menu = page.getByRole('navigation');
    await expect(menu.getByRole('link', { name: 'Plateforme', exact: true })).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Configuration système', exact: true })).toBeVisible();

    // Page « Plateforme » : une carte par domaine, avec son résumé.
    await menu.getByRole('link', { name: 'Plateforme', exact: true }).click();
    await expect(page).toHaveURL(/\/plateforme$/);
    await expect(page.getByRole('heading', { name: 'Plateforme', level: 1 })).toBeVisible();
    // Cartes rangées sous quatre sections (critique Verre, constat F73, 11/12/2026) : section en niveau 2, carte en niveau 3.
    for (const section of [
      'Organisation et référentiels',
      'Comptes et droits',
      'Affichage et notifications',
      'Outils et connecteurs',
    ])
      await expect(page.getByRole('heading', { name: section, level: 2 })).toBeVisible();
    for (const titre of [
      'Général',
      'Utilisateurs',
      'Groupes',
      'Fonctions',
      'Rôles et droits',
      'Configuration du pilotage',
      'Apparence',
      'Import et export',
    ])
      await expect(page.getByRole('heading', { name: titre, level: 3 })).toBeVisible();
    expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations).toEqual([]);

    // Le détail s'ouvre dans une fenêtre centrée ; Échap ramène à la page de cartes.
    await page.getByRole('link', { name: /^Utilisateurs/ }).click();
    await expect(page).toHaveURL(/\/plateforme\/utilisateurs$/);
    const fenetre = page.getByRole('dialog', { name: 'Utilisateurs' });
    await expect(fenetre).toBeVisible();
    await expect(fenetre.getByRole('button', { name: /Créer un compte|Nouveau/ }).first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(fenetre).toBeHidden();
    await expect(page).toHaveURL(/\/plateforme$/);

    // Types de processus : registre de la Plateforme (création, archivage, suppression d'un type inutilisé).
    const suffixe = Date.now().toString(36);
    await page.getByRole('link', { name: /^Types de processus/ }).click();
    const types = page.getByRole('dialog', { name: 'Types de processus' });
    await expect(types.getByRole('cell', { name: 'Pilotage', exact: true }).first()).toBeVisible();
    await types.getByRole('button', { name: 'Nouveau type' }).click();
    const formulaire = page.getByRole('dialog', { name: 'Nouveau type de processus' });
    await formulaire.getByLabel('Libellé').fill(`Métier ${suffixe}`);
    await formulaire.getByRole('button', { name: 'Enregistrer' }).click();
    const ligne = types.getByRole('row', { name: new RegExp(`Métier ${suffixe}`) });
    await expect(ligne).toBeVisible();
    await ligne.getByRole('button', { name: 'Archiver' }).click();
    await expect(ligne.getByText('Archivé')).toBeVisible();
    await ligne.getByRole('button', { name: 'Supprimer' }).click();
    await page.getByRole('dialog', { name: 'Confirmation' }).getByRole('button', { name: 'Confirmer' }).click();
    await expect(ligne).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/\/plateforme$/);

    // « Configuration du pilotage » : carte de la Plateforme (ADR 0081), adresse d'origine conservée, entrée « Plateforme »
    // en surbrillance, et plus d'entrée dans le menu Pilotage.
    await page.getByRole('link', { name: /^Configuration du pilotage/ }).click();
    await expect(page).toHaveURL(/\/pilotage\/configuration$/);
    await expect(page.getByRole('heading', { name: 'Configuration du pilotage', level: 1 })).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Plateforme', exact: true })).toHaveAttribute('data-active', 'true');
    await page.getByRole('link', { name: '← Plateforme' }).click();
    await expect(page).toHaveURL(/\/plateforme$/);

    // Page « Configuration système ».
    await menu.getByRole('link', { name: 'Configuration système', exact: true }).click();
    await expect(page).toHaveURL(/\/systeme$/);
    for (const titre of [
      'Sauvegardes et restauration',
      'Mises à jour et versions',
      'Sécurité',
      'Sessions actives',
      'Journal d’audit',
      'Journaux techniques',
      'Modules',
      'Détails techniques',
      'Mandataire sortant',
    ])
      await expect(page.getByRole('heading', { name: titre, level: 2 })).toBeVisible();

    // Mandataire sortant de l'établissement (ADR 0101) : inactif par défaut, mot de passe « non défini », flux listés.
    await page.getByRole('link', { name: /^Mandataire sortant/ }).click();
    await expect(page).toHaveURL(/\/systeme\/mandataire$/);
    const mandataire = page.getByRole('dialog', { name: 'Mandataire sortant' });
    await expect(mandataire.getByLabel('Passer par le mandataire de l’établissement')).not.toBeChecked();
    await expect(mandataire.getByText('Non défini', { exact: true })).toBeVisible();
    for (const usage of ['Utilise le mandataire', 'Accès direct, par construction', 'Pas encore pris en charge'])
      await expect(mandataire.getByText(usage, { exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/\/systeme$/);
    // Instantanés de l'état de suivi (décision du RSSI du 19/11/2026) : dans « Sauvegardes et restauration », plus dans
    // « Mises à jour et versions ».
    await page.getByRole('link', { name: /^Sauvegardes et restauration/ }).click();
    const sauvegardes = page.getByRole('dialog', { name: 'Sauvegardes et restauration' });
    await expect(sauvegardes.getByRole('heading', { name: 'Instantanés de l’état de suivi', level: 2 })).toBeVisible();
    await expect(sauvegardes.getByRole('region', { name: 'Instantanés de l’état de suivi' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/\/systeme$/);
    await page.getByRole('link', { name: /^Mises à jour et versions/ }).click();
    const majs = page.getByRole('dialog', { name: 'Mises à jour et versions' });
    await expect(majs.getByRole('heading', { name: 'Mise à jour de l’application', level: 2 })).toBeVisible();
    await expect(majs.getByText('Instantanés de l’état de suivi')).toHaveCount(0);
    await expect(majs.getByText(/ancienne interface/)).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/\/systeme$/);
    await page.getByRole('link', { name: /^Journal d’audit/ }).click();
    await expect(page.getByRole('dialog', { name: 'Journal d’audit' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/\/systeme$/);

    // Journaux techniques : état appliqué, débogage temporaire puis retour au seuil permanent, téléchargement.
    await page.getByRole('link', { name: /^Journaux techniques/ }).click();
    const journaux = page.getByRole('dialog', { name: 'Journaux techniques' });
    await expect(journaux.getByText('Niveau appliqué par le serveur :')).toBeVisible();
    await expect(journaux.getByRole('button', { name: 'Télécharger (NDJSON)' })).toBeVisible();
    await journaux.getByRole('button', { name: 'Activer le débogage' }).click();
    await expect(journaux.getByText('Débogage temporaire actif')).toBeVisible();
    await journaux.getByRole('button', { name: 'Appliquer le seuil' }).click();
    await expect(journaux.getByText('Débogage temporaire actif')).toBeHidden();
    const [fichier] = await Promise.all([
      page.waitForEvent('download'),
      journaux.getByRole('button', { name: 'Télécharger (NDJSON)' }).click(),
    ]);
    expect(fichier.suggestedFilename()).toMatch(/^journaux-techniques-\d{4}-\d{2}-\d{2}\.ndjson$/);
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/\/systeme$/);

    // Les anciennes adresses restent valables : elles ouvrent la carte correspondante, recherche et fragment compris.
    // Critique Verre, constat F86 (12/12/2026) : avant, /admin/users et /parametres/general affichaient les écrans
    // historiques « Administration » et « Paramètres » (titres de niveau 1).
    await page.goto('/admin/users?origine=signet#haut');
    await expect(page).toHaveURL(/\/plateforme\/utilisateurs\?origine=signet#haut$/);
    await expect(page.getByRole('dialog', { name: 'Utilisateurs' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Plateforme', level: 1 })).toBeVisible();
    await page.goto('/parametres/general');
    await expect(page).toHaveURL(/\/plateforme\/general$/);
    await expect(page.getByRole('dialog', { name: 'Général' })).toBeVisible();
    await page.goto('/admin/audit');
    await expect(page).toHaveURL(/\/systeme\/journal$/);
    await expect(page.getByRole('dialog', { name: 'Journal d’audit' })).toBeVisible();
    await page.goto('/parametres/securite');
    await expect(page).toHaveURL(/\/systeme\/securite$/);
    await expect(page.getByRole('dialog', { name: 'Sécurité' })).toBeVisible();
    // La Configuration GRC reste une page (cible de la carte « Échelles et matrices »).
    await page.goto('/parametres/configuration-grc');
    await expect(page).toHaveURL(/\/parametres\/configuration-grc$/);
    expect(problems).toEqual([]);
  } finally {
    await ctx.close();
  }
});
