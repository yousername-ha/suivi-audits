/* Registre des incidents et cellule de crise repris de l'outil de suivi : nouvel incident, qualification guidée dans la
   fiche (ADR 0091), obligations, action du registre des écarts, déclarations proposées et fiche de préparation (ADR 0105),
   ouverture d'une cellule, main courante, check-list, contacts et scénarios. Fenêtre de création, échéances en tête de fiche et
   contacts en lecture d'abord (critique du 06/12/2026). Données fictives posées par l'API. */
import { expect, test } from '@playwright/test';
import { sessionAdmin, watchPage, ecrireEtat } from '../helpers';

test('Incidents et cellule de crise : qualification guidée, fiche, cellule, main courante, contacts, scénarios', async ({
  browser,
}) => {
  const { state, csrf } = await sessionAdmin(browser);
  const ctx = await browser.newContext({ storageState: state, ignoreHTTPSErrors: true });
  const page = await ctx.newPage(),
    problems = watchPage(page);
  try {
    const cur = await ctx.request.get('/api/suivi/etat');
    const s = await cur.json();
    Object.assign(s, {
      entityCategory: 'importante',
      incidents: [],
      plans: [{ id: 'EXO-1', type: 'exo', title: 'Exercice PRA fictif', status: 'Planifié' }],
      crisis: {
        scenarios: [
          {
            id: 'SCN-1',
            title: 'Rançongiciel fictif',
            items: [{ phase: 'Alerte', t: 'Alerter la direction', owner: 'RSSI' }],
          },
        ],
        contacts: [],
        cells: [],
      },
    });
    await ecrireEtat(ctx.request, csrf, s);

    // Nouvel incident (critique du 06/12/2026, F1) : fenêtre de création, rien n'est écrit avant « Enregistrer l'incident » ;
    // le bouton s'appelle « Ajouter un incident », la fenêtre garde son titre (décision du RSSI du 09/12/2026).
    // Échap ferme sans rien écrire. Après l'enregistrement, la fiche s'ouvre dans le registre (onglet « Fiche »).
    let creations = 0;
    page.on('request', (r) => {
      if (r.method() === 'POST' && new URL(r.url()).pathname === '/api/incidents') creations++;
    });
    await page.goto('/pilotage/incidents-registre');
    await page.getByRole('button', { name: 'Ajouter un incident' }).click();
    const creation = page.getByRole('dialog', { name: 'Nouvel incident' });
    await expect(creation.getByRole('textbox', { name: 'Détecté le' })).toHaveValue(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    await creation.getByRole('textbox', { name: 'Intitulé' }).fill('Brouillon abandonné fictif');
    await page.keyboard.press('Escape');
    await expect(creation).toHaveCount(0);
    await page.getByRole('button', { name: 'Ajouter un incident' }).click();
    await expect(creation.getByRole('textbox', { name: 'Intitulé' })).toHaveValue('');
    await creation.getByRole('button', { name: 'Annuler' }).click();
    await expect(creation).toHaveCount(0);
    expect(creations).toBe(0);
    await page.getByRole('button', { name: 'Ajouter un incident' }).click();
    await creation.getByRole('textbox', { name: 'Intitulé' }).fill('Courriel suspect fictif');
    await creation.getByRole('button', { name: 'Enregistrer l’incident' }).click();
    await expect(page.getByRole('tab', { name: 'Fiche', exact: true })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('button', { name: 'Qualifier un signalement' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: /Courriel suspect fictif/ })).toBeVisible();
    expect(creations).toBe(1);

    // Qualification guidée : atteinte aux données personnelles, donc incident de sécurité avec obligations.
    await page.getByRole('tab', { name: 'Qualification guidée' }).click();
    await page
      .getByRole('group', { name: /La confidentialité, l’intégrité ou la disponibilité/ })
      .getByRole('button', { name: 'Oui', exact: true })
      .click();
    await page
      .getByRole('group', { name: /Des données à caractère personnel/ })
      .getByRole('button', { name: 'Oui', exact: true })
      .click();
    await expect(page.getByText('Atteinte avérée ou probable', { exact: false })).toBeVisible();
    await expect(page.getByText('Catégorie de l’organisation : importante', { exact: false })).toBeVisible();
    // Les réponses restent modifiables : elles sont enregistrées dans la fiche.
    await expect(
      page
        .getByRole('group', { name: /Des données à caractère personnel/ })
        .getByRole('button', { name: 'Oui', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Retenir « Incident de sécurité »' }).click();
    await expect(page.getByText('Qualification de la fiche : Incident de sécurité', { exact: false })).toBeVisible();

    // Fiche : obligation traitée, action du registre des écarts.
    await page.getByRole('tab', { name: 'Fiche', exact: true }).click();
    const fiche = page.getByRole('tabpanel', { name: 'Fiche' });
    await expect(fiche.getByRole('textbox', { name: 'Intitulé' })).toHaveValue('Courriel suspect fictif');
    await fiche.getByRole('checkbox', { name: /RGPD/ }).click();
    await expect(fiche.getByText(/traité le/)).toBeVisible();
    await fiche.getByRole('button', { name: 'Créer une action dans le registre des écarts' }).click();
    await expect(fiche.getByText(/Action INC-AC-01/)).toBeVisible();

    // Déclarations (ADR 0105) : NIS 2 proposée à la qualification (entité importante), compte à rebours ; l'administrateur
    // prépare la fiche (rubriques et « Copier »), confirmer et marquer envoyée restent au rôle RSSI.
    const declarations = fiche.getByRole('region', { name: 'Déclarations de l’incident' });
    const alerte = declarations.getByRole('row', { name: /Alerte précoce/ });
    await expect(alerte).toContainText('Proposée');
    await expect(alerte).toContainText(/Reste \d+ h/);
    // En tête de la fiche (F3, F39) : résumé et échéances datées (CNIL, données personnelles ; alerte précoce NIS 2).
    const resume = page.getByRole('region', { name: 'Résumé de l’incident' });
    const echeances = resume.getByRole('group', { name: 'Échéances réglementaires' });
    await expect(echeances).toContainText('Notification CNIL (RGPD, art. 33) · 72 h');
    await expect(echeances).toContainText('Alerte précoce NIS 2 (art. 23) · 24 h');
    await expect(echeances).toContainText(/limite le \d{2}\/\d{2}\/\d{4} à \d{2}:\d{2}/);
    await expect(fiche.getByText('réservés au rôle RSSI', { exact: false })).toBeVisible();
    await expect(alerte.getByRole('button', { name: 'Marquer envoyée' })).toHaveCount(0);
    await alerte.getByRole('button', { name: 'Préparer' }).click();
    const preparation = page.getByRole('dialog', { name: /Fiche de préparation/ });
    await expect(preparation.getByText('Caractère illicite ou malveillant soupçonné')).toBeVisible();
    await expect(preparation.getByRole('button', { name: /^Copier : / }).first()).toBeVisible();
    await preparation
      .getByRole('textbox', { name: 'Effet transfrontière possible' })
      .fill('Aucun effet transfrontière connu (fictif).');
    await preparation.getByRole('textbox', { name: 'Effet transfrontière possible' }).blur();
    await expect(preparation.getByRole('button', { name: 'Revenir à la valeur de la fiche' })).toBeVisible();
    await preparation.getByRole('button', { name: 'Fermer la fiche de préparation' }).click();

    // Retour au registre : la ligne indique l'état du RETEX (aucun RETEX n'est ouvert).
    await page.getByRole('button', { name: '← Registre des incidents' }).click();
    const ligne = page.getByRole('row', { name: /^INC-\d{4}-001/ });
    await expect(ligne).toContainText('Incident de sécurité');
    await expect(ligne).toContainText('Pas de RETEX');

    // Les anciennes adresses mènent au registre.
    await page.goto('/pilotage/incidents-qualifier');
    await expect(page).toHaveURL(/\/pilotage\/incidents-registre$/);

    // Cellule de crise : ouverture en exercice, main courante, check-list, échéance, clôture.
    await page.goto('/pilotage/crise-cellule');
    await page.getByRole('textbox', { name: 'Intitulé' }).fill('Exercice fictif');
    await page.getByRole('combobox', { name: 'Scénario' }).click();
    await page.getByRole('option', { name: 'Rançongiciel fictif' }).click();
    await page.getByRole('combobox', { name: 'Exercice planifié lié' }).click();
    await page.getByRole('option', { name: /EXO-1/ }).click();
    await page.getByRole('button', { name: 'Ouvrir la cellule de crise' }).click();
    await expect(page.getByText('EXERCICE', { exact: true })).toBeVisible();
    await page.getByRole('textbox', { name: 'Entrée', exact: true }).last().fill('Isolement du serveur décidé');
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
    await expect(page.getByText('Isolement du serveur décidé')).toBeVisible();
    await page.getByRole('checkbox', { name: /Alerter la direction/ }).click();
    await expect(page.getByText(/Check-list : Alerter la direction — fait\./)).toBeVisible();
    await page.getByRole('button', { name: 'CNIL 72 h' }).click();
    await expect(page.getByText('Notification CNIL (RGPD)')).toBeVisible();
    await page.getByRole('button', { name: 'Clôturer la cellule' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Confirmer', exact: true }).click();
    await expect(page.getByText(/clôturée le/)).toBeVisible();

    // Contacts de crise (critique du 06/12/2026, F11) : lecture d'abord, saisie dans une fenêtre, alerte des contacts clés
    // sans téléphone ; puis scénarios.
    await page.goto('/pilotage/crise-contacts');
    await page.getByRole('button', { name: 'Ajouter un contact' }).click();
    const saisie = page.getByRole('dialog', { name: 'Ajouter un contact' });
    await saisie.getByRole('textbox', { name: 'Nom', exact: true }).fill('Contact fictif');
    await saisie.getByRole('checkbox', { name: /Contact clé/ }).check();
    await saisie.getByRole('button', { name: 'Enregistrer', exact: true }).click();
    await expect(saisie).toHaveCount(0);
    const contacts = page.getByRole('region', { name: 'Contacts de crise' });
    await expect(contacts.getByRole('row', { name: /Contact fictif/ })).toBeVisible();
    await expect(contacts.getByRole('textbox')).toHaveCount(0);
    await expect(page.getByRole('alert').filter({ hasText: '1 contact clé sans téléphone' })).toContainText(
      'Contact fictif',
    );
    await contacts.getByRole('button', { name: 'Modifier le contact Contact fictif' }).click();
    const modification = page.getByRole('dialog', { name: 'Modifier le contact' });
    await expect(modification.getByRole('textbox', { name: 'Nom', exact: true })).toHaveValue('Contact fictif');
    await modification.getByRole('textbox', { name: 'Téléphone', exact: true }).fill('01 99 00 00 99');
    await modification.getByRole('button', { name: 'Enregistrer', exact: true }).click();
    await expect(modification).toHaveCount(0);
    await expect(contacts.getByRole('link', { name: '01 99 00 00 99' })).toHaveAttribute('href', 'tel:0199000099');
    await expect(page.getByText('0 contact clé sans téléphone')).toBeVisible();
    await page.goto('/pilotage/crise-scenarios');
    await page.getByRole('button', { name: 'Ajouter un scénario' }).click();
    await expect(page.getByRole('textbox', { name: 'Scénario' })).toHaveValue('Nouveau scénario');
    expect(problems).toEqual([]);
  } finally {
    await ctx.close();
  }
});
