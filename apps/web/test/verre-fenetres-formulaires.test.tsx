/* Critique de la refonte « Verre », lot F (11/12/2026) : fenêtres et formulaires de création et d'édition. Un seul rayon
   de champ (F45), titre « Ajouter … » et pied commun [Annuler] [Enregistrer] (F47), un seul niveau de parties avec
   Précédent et Suivant (F48), création de risque préremplie (F49), grille régulière et justification de clôture masquée
   (F50), fiche de constat sans doublon et archivage dans le pied (F51), invites des filtres (F63), pyramide des
   périmètres (F64), deux tailles de fenêtre (F85), note du planning d'audit (F103), raison des boutons désactivés (F107).
   Rendu statique et lecture des sources, sans réseau ni données réelles. */
import { MantineProvider } from '@mantine/core';
import { GRC_LIBELLES_AJOUT, PILOTAGE_FIELDS } from '@suivi/shared';
import { readFileSync } from 'node:fs';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BoutonRaison, ConfirmationArchivage, PiedFenetre } from '../src/components/PiedFenetre';
import { listePyramide } from '../src/components/selecteurs';

const lire = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const avecMantine = (el: ReactElement) => renderToStaticMarkup(createElement(MantineProvider, null, el));
const verre = lire('../../../packages/ui/src/verre.css');
/** Corps d'une règle CSS dont le sélecteur se termine par `fin` (espaces normalisés). */
function regle(css: string, fin: string): string {
  const plat = css.replace(/\s+/g, ' ');
  const i = plat.indexOf(fin.replace(/\s+/g, ' ') + ' {');
  if (i < 0) return '';
  return plat.slice(i, plat.indexOf('}', i));
}

describe('pied commun des fenêtres (F47, F51, F107)', () => {
  it('[Annuler] puis [Enregistrer] en bouton plein, commandes de la fiche à gauche', () => {
    const html = avecMantine(
      <PiedFenetre onAnnuler={() => {}} onEnregistrer={() => {}} gauche={<span>Archiver la fiche</span>} />,
    );
    expect(html).toContain('fenetre-actions pied-fenetre');
    const annuler = html.indexOf('>Annuler<'),
      enregistrer = html.indexOf('>Enregistrer<');
    expect(annuler).toBeGreaterThan(0);
    expect(enregistrer).toBeGreaterThan(annuler);
    expect(html.indexOf('Archiver la fiche')).toBeLessThan(annuler);
    expect(html).toMatch(/data-variant="filled"[^>]*>(?:(?!<\/button>).)*Enregistrer/s);
    expect(html).not.toContain('aria-disabled');
  });
  it('fiche en lecture seule : « Fermer », sans bouton d’enregistrement', () => {
    const html = avecMantine(<PiedFenetre onAnnuler={() => {}} annuler="Fermer" avecEnregistrer={false} />);
    expect(html).toContain('>Fermer<');
    expect(html).not.toContain('Enregistrer');
  });
  it('un bouton désactivé reste atteignable et donne sa raison aux lecteurs d’écran', () => {
    const html = avecMantine(
      <BoutonRaison raison="Saisissez l’intitulé de la fiche pour l’enregistrer." onClick={() => {}}>
        Enregistrer
      </BoutonRaison>,
    );
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('data-disabled="true"');
    expect(html).not.toMatch(/<button[^>]* disabled=""/);
    const id = /aria-describedby="([^"]+)"/.exec(html)?.[1];
    expect(id).toBeTruthy();
    expect(html).toContain(`id="${id}"`);
    expect(html).toContain('Saisissez l’intitulé de la fiche pour l’enregistrer.');
    // Sans raison : bouton ordinaire.
    const actif = avecMantine(<BoutonRaison onClick={() => {}}>Enregistrer</BoutonRaison>);
    expect(actif).not.toContain('aria-disabled');
    expect(actif).not.toContain('aria-describedby');
  });
  it('la confirmation d’archivage, dans le pied, garde son alerte et son bouton de confirmation', () => {
    const html = avecMantine(<ConfirmationArchivage onConfirmer={() => {}} onRenoncer={() => {}} />);
    expect(html).toContain('role="alert"');
    expect(html).toContain('Confirmer l’archivage');
    expect(html).toContain('Ne pas archiver');
  });
});

describe('fenêtres de création et d’édition (F47 à F51)', () => {
  const record = lire('../src/pilotage/RecordEditor.tsx');
  const objet = lire('../src/grc/ObjectEditor.tsx');
  it('titre de création identique au bouton d’ajout, pied commun, archivage hors du corps', () => {
    for (const s of [record, objet]) {
      expect(s).toContain('GRC_LIBELLES_AJOUT[kind]');
      expect(s).toContain('<PiedFenetre');
      expect(s).toContain('<ConfirmationArchivage');
      expect(s).not.toMatch(/'Créer'\s*\}\s*—/);
    }
    expect(record).not.toContain("'Ajouter'} —");
    expect(objet).not.toContain('Enregistrer la fiche');
    expect(GRC_LIBELLES_AJOUT.control).toBe('Ajouter un contrôle');
    expect(GRC_LIBELLES_AJOUT.risk).toBe('Ajouter un risque');
  });
  it('fiche du Pilotage : les onglets deviennent des sections, un seul niveau de parties (F48)', () => {
    expect(record).not.toContain('<Tabs');
    expect(record).toContain('data-fiche-section="Liens et justificatifs"');
    expect(record).toContain('data-fiche-section="Historique"');
  });
  it('création de risque : méthode préremplie, domaine en liste, justification d’acceptation selon la stratégie (F49)', () => {
    expect(objet).toContain('const parDefaut = methods.data?.length === 1 ? methods.data[0] : undefined;');
    expect(objet).toContain('methodVersion: parDefaut.version');
    expect(objet).toContain('<Autocomplete');
    expect(objet).toContain('policy.catalogues.riskDomains');
    expect(objet).toContain("const acceptation = data.strategy === 'accept';");
    expect(objet).toMatch(/\{voirJustificationAcceptation && \(\s*<Textarea\s+label="Justification d’acceptation"/);
  });
  it('création d’action : grille régulière, justification de clôture seulement pour un état terminal (F50)', () => {
    expect(objet).toContain("className={risqueCompact ? 'fiche-saisie' : 'fenetre-formulaire grille-reguliere'}");
    expect(record).toContain('className="fenetre-formulaire grille-reguliere"');
    expect(objet).toContain('?.terminal === true');
    expect(objet).toMatch(/\{voirJustificationCloture && \(\s*<Textarea\s+label="Justification de clôture"/);
    expect(objet).not.toContain('<Text size="sm">Dates et heures en UTC');
    const grille = regle(verre, "html[data-style='verre'] .grille-reguliere > .mantine-InputWrapper-root");
    expect(grille).toContain('--champ-largeur: 100%');
    expect(verre.replace(/\s+/g, ' ')).toMatch(
      /\.grille-reguliere > \.mantine-InputWrapper-root:not\(:first-child, \.mantine-Textarea-root, \.mantine-MultiSelect-root\) \{ grid-column: span 3;/,
    );
  });
  it('fiche de constat : « Type d’audit » et « Audit d’origine » ne se répètent plus (F51)', () => {
    const libelles = (PILOTAGE_FIELDS.nonconformity ?? []).map((f) => f.label);
    expect(libelles).toContain('Type d’audit');
    expect(libelles).toContain('Audit d’origine');
    expect(libelles).not.toContain('Audit à l’origine');
  });
  it('fenêtres « Créer un compte » et « Créer un groupe » : titre du bouton, pied commun (F45, F47)', () => {
    const admin = lire('../src/pages/AdminAccess.tsx');
    expect(admin).toContain("'Créer un compte'}");
    expect(admin).toContain("'Créer un groupe'}");
    expect(admin).not.toContain("'Nouveau compte'");
    expect(admin.match(/<PiedFenetre/g)).toHaveLength(2);
  });
});

describe('parties des fiches longues : Précédent et Suivant (F48)', () => {
  const source = lire('../src/components/FichesSansDefilement.tsx');
  it('deux boutons hors du menu des parties, qui gardent le focus aux bornes', () => {
    expect(source).toContain('className="fiche-pas"');
    expect(source).toMatch(/aria-disabled=\{premiere \|\| undefined\}/);
    expect(source).toMatch(/aria-disabled=\{derniere \|\| undefined\}/);
    expect(source).toContain('aller.current(pagination.page - 1)');
    expect(source).toContain('aller.current(pagination.page + 1)');
    // Le menu des parties garde un bouton par partie : les commandes de pas le suivent, hors de <nav>.
    expect(source.indexOf('</nav>')).toBeLessThan(source.indexOf('{commandesPas}'));
  });
  it('la fenêtre « Import et export » garde son défilement : ses étapes ne s’empilent pas sur des parties', () => {
    const admin = lire('../src/pages/Administration.tsx');
    const carte = admin.slice(admin.indexOf("id: 'import'"), admin.indexOf("id: 'sauvegardes'"));
    expect(carte).toContain('consultation: true');
  });
});

describe('rayon des champs et tailles des fenêtres (F45, F85)', () => {
  it('listes à choix multiple et mots de passe prennent la gélule des autres champs, en fenêtre et en page', () => {
    const plat = verre.replace(/\s+/g, ' ');
    const gelule =
      ':is(input.mantine-Input-input, button.mantine-Input-input, .mantine-PillsInput-input, .mantine-PasswordInput-input) { border-radius: 999px;';
    // Règle des fenêtres (corps d'une fenêtre ou d'un panneau) et règle générale (pages, dont Mon compte).
    expect(plat).toContain(`:is(.mantine-Modal-body, .mantine-Drawer-body) ${gelule}`);
    expect(plat).toContain(`html[data-style='verre'] ${gelule}`);
  });
  it('deux tailles : compacte (xs, sm, md) et large (lg, xl)', () => {
    const tailles = regle(verre, "html[data-style='verre'] .mantine-Modal-root");
    expect(tailles).toContain('--modal-size-xs: var(--modal-size-md)');
    expect(tailles).toContain('--modal-size-sm: var(--modal-size-md)');
    expect(tailles).toContain('--modal-size-lg: var(--modal-size-xl)');
  });
});

describe('filtres et sélecteur de périmètre (F63, F64)', () => {
  it('les listes vides de « Plus de filtres » disent qu’aucun filtre n’est posé', () => {
    const taches = lire('../src/grc/Tasks.tsx');
    expect(taches).toContain('placeholder="Tous les responsables"');
    expect(taches).toContain('placeholder="Tous les registres"');
    const carte = lire('../src/grc/RiskMap.tsx');
    for (const invite of ['Toutes les méthodes', 'Tous les objets', 'Toutes les stratégies', 'Tous les domaines'])
      expect(carte).toContain(`placeholder="${invite}"`);
  });
  it('« Périmètre affiché » suit la pyramide, avec un retrait par niveau', () => {
    const { data, renderOption } = listePyramide([
      { id: 'c', name: 'Site fictif B', parentId: 'a' },
      { id: 'b', name: 'Site fictif A', parentId: 'a' },
      { id: 'a', name: 'Organisation fictive', parentId: null },
      { id: 'd', name: 'Prestataire fictif', parentId: 'b' },
      { id: 'e', name: 'Périmètre isolé', parentId: 'inconnu' },
    ]);
    expect(data.map((o) => o.label)).toEqual([
      'Organisation fictive',
      'Site fictif A',
      'Prestataire fictif',
      'Site fictif B',
      'Périmètre isolé',
    ]);
    const option = (id: string) =>
      renderToStaticMarkup(renderOption({ option: data.find((o) => o.value === id)!, checked: false }) as ReactElement);
    expect(option('a')).toContain('option-pyramide--n0');
    expect(option('b')).toContain('option-pyramide--n1');
    expect(option('d')).toContain('option-pyramide--n2');
    // Le libellé de l'option reste le seul nom du périmètre.
    expect(option('d')).toMatch(/>Prestataire fictif<\/span>$/);
    expect(lire('../src/pages/Pilotage.tsx')).toContain('{...listePyramide(scopes.data!)}');
    const css = lire('../src/app.css');
    for (let n = 1; n <= 8; n++) expect(css).toContain(`.option-pyramide--n${n} {`);
  });
});

describe('planning d’audit et boutons d’ajout (F103, F107)', () => {
  const organisation = lire('../src/audit/Organisation.tsx');
  it('la note du plan a son bouton « Enregistrer la note » ; quitter le champ l’enregistre aussi', () => {
    expect(organisation).toContain('Enregistrer la note');
    expect(organisation).not.toMatch(/onBlur=\{\(e\) => \{\s*if \(e\.currentTarget\.value !== plan\.note\)/);
    expect(organisation).toContain("lancer('PATCH', '/plan', { note: envoyee })");
    // Quitter le champ enregistre aussi ; une saisie reprise pendant l'enregistrement est gardée.
    expect(organisation).toContain('onBlur={() => void enregistrerNote()}');
    expect(organisation).toContain('setNote((n) => (n === envoyee ? null : n));');
  });
  it('« Ajouter un créneau » sans jour et les enregistrements sans modification disent pourquoi', () => {
    expect(organisation).toContain('Ajoutez d’abord un jour au plan');
    expect(organisation).toContain('Aucune modification du créneau à enregistrer.');
    for (const f of [
      '../src/grc/TachesAction.tsx',
      '../src/pilotage/Perimetres.tsx',
      // Formulaire « Nouveau registre », extrait de Registres.tsx pour la fenêtre des registres (16/12/2026).
      '../src/registres/NouveauRegistre.tsx',
      '../src/pages/AdminCalendriers.tsx',
      '../src/pages/AdminTypesProcessus.tsx',
      '../src/processus/FicheCarteProcessus.tsx',
    ])
      expect(lire(f), f).toContain('<BoutonRaison');
  });
});
