/* Critique Verre du 11/12/2026, lot R2 (gouvernance, registres, documents, veille, plateforme) : libellés lisibles au lieu
   de codes et de tirets (F35, F37, F105), second facteur dit d'une seule façon (F74), décision des flux en clair (F93),
   plateforme rangée en sections aux icônes distinctes (F73), et branchements dans les pages (F42, F54, F60, F66, F82,
   F87, F102). Données fictives, rendu statique sans réseau. */
import { texteRendu } from './rendu-statique';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { libelleDecision } from '../src/flux-externes';
import { cartesDuCote, SECTIONS_PLATEFORME, sectionsPlateforme } from '../src/pages/Administration';
import { AccesFournisseur } from '../src/pilotage/FournisseursVerre';
import { prochainControleLisible } from '../src/pilotage/fournisseurs-verre';
import { cibleLisible, valeurLisible } from '../src/pilotage/objectifs-presentation';
import { etatSecondFacteur, LIBELLE_TOTP_A_CONFIGURER } from '../src/second-facteur';

const source = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const texte = (h: string) =>
  texteRendu(h)
    .replace(/&#x27;/g, '’')
    .replace(/\s+/g, ' ')
    .trim();

describe('F37 : valeurs absentes dites en toutes lettres', () => {
  it('indicateurs : cible et valeur non saisies', () => {
    expect(cibleLisible('? –')).toBe('Non renseignée');
    expect(cibleLisible('')).toBe('Non renseignée');
    expect(cibleLisible('≥ 95 %')).toBe('≥ 95 %');
    expect(valeurLisible('–')).toBe('Non mesurée');
    expect(valeurLisible('')).toBe('Non mesurée');
    expect(valeurLisible('42 %')).toBe('42 %');
  });

  it('fournisseurs : « non renseigné » au lieu de « ? »', () => {
    const tout = texte(
      renderToStaticMarkup(
        <AccesFournisseur
          champs={[
            ['SSO', ''],
            ['MFA', ''],
          ]}
        />,
      ),
    );
    expect(tout).toBe('Non renseigné (SSO, MFA)');
    const partiel = texte(
      renderToStaticMarkup(
        <AccesFournisseur
          champs={[
            ['SSO', 'Oui'],
            ['MFA', ''],
          ]}
        />,
      ),
    );
    expect(partiel).toBe('SSO ✓oui · MFA non renseigné');
    expect(partiel).not.toContain('?');
  });

  it('listes GRC génériques : état absent « Non renseigné », colonnes vides masquées', () => {
    const s = source('pilotage/Registry.tsx');
    expect(s).toContain("const NON_RENSEIGNE = 'Non renseigné';");
    expect(s).toContain('{!etatVide && <Table.Th>État</Table.Th>}');
    expect(s).toContain('{!echeanceVide && <Table.Th>Échéance</Table.Th>}');
  });
});

describe('F105 : prochain contrôle d’un fournisseur', () => {
  it('échéance dépassée : durée du retard, échéance en info-bulle', () => {
    expect(prochainControleLisible({ prochain: '2026-10-05', enRetard: 1 }, '2026-12-11')).toEqual({
      texte: 'En retard de 2 mois',
      retard: null,
      titre: 'Échéance : 10/2026',
    });
    expect(prochainControleLisible({ prochain: '2026-12-01', enRetard: 1 }, '2026-12-11').texte).toBe(
      'En retard de 10 jours',
    );
    expect(prochainControleLisible({ prochain: '2026-12-10', enRetard: 1 }, '2026-12-11').texte).toBe(
      'En retard de 1 jour',
    );
    expect(prochainControleLisible({ prochain: '2026-10-05', enRetard: 3 }, '2026-12-11').retard).toBe(
      '3 contrôles en retard',
    );
  });

  it('échéance à venir ou absente', () => {
    expect(prochainControleLisible({ prochain: '2027-02-15', enRetard: 0 }, '2026-12-11')).toEqual({
      texte: '02/2027',
      retard: null,
      titre: 'Échéance : 02/2027',
    });
    expect(prochainControleLisible({ prochain: null, enRetard: 0 }, '2026-12-11').texte).toBe('Non planifié');
  });

  it('branché dans la liste des fournisseurs', () => {
    const s = source('pilotage/FournisseursVerre.tsx');
    expect(s).toContain('prochainControleLisible(c, p.aujourdhui)');
    expect(s).not.toMatch(/\{c\.enRetard\} en retard/);
  });
});

describe('F74 : second facteur, une seule source de vérité', () => {
  it('même libellé court pour le même état', () => {
    expect(etatSecondFacteur({ totp: true }).libelle).toBe('Application d’authentification configurée');
    expect(etatSecondFacteur({ totp: false }).libelle).toBe(LIBELLE_TOTP_A_CONFIGURER);
    expect(etatSecondFacteur({ totp: false, cles: 2 }).libelle).toBe(LIBELLE_TOTP_A_CONFIGURER);
    expect(etatSecondFacteur({ totp: true, obligatoire: true }).detail).toContain('le second facteur est obligatoire');
    expect(etatSecondFacteur({ totp: false, obligatoire: true }).ton).toBe('attention');
    expect(etatSecondFacteur({ totp: false, cles: 1 }).detail).toContain('clé de sécurité (1)');
  });

  it('Mon compte et Administration lisent la même fonction ; plus d’état écrit en dur', () => {
    const compte = source('pages/Account.tsx');
    expect(compte).toContain('etatSecondFacteur(');
    expect(compte).not.toMatch(/^\s*Active et obligatoire/m);
    expect(compte).toContain('{etat.detail}');
    const admin = source('pages/AdminAccess.tsx');
    expect(admin).toContain('etatSecondFacteur({ totp: false }).libelle');
    expect(admin).not.toContain('TOTP à configurer');
  });
});

describe('F93 : décision d’un flux externe en clair', () => {
  it('ouverture, fermeture décidée, ou fermé faute de décision', () => {
    expect(libelleDecision({ ouvert: true, decideLe: '2026-12-01T10:00:00Z' })).toBe('Ouverture décidée');
    expect(libelleDecision({ ouvert: false, decideLe: '2026-12-01T10:00:00Z' })).toBe('Fermeture décidée');
    expect(libelleDecision({ ouvert: false, decideLe: null })).toBe('Fermé par défaut');
    expect(source('components/FluxExternes.tsx')).not.toContain('Voulu :');
  });
});

describe('F73 : plateforme en quatre sections titrées', () => {
  const cartes = cartesDuCote(() => true, 'plateforme');

  it('chaque carte de la plateforme est rangée dans une des quatre sections', () => {
    expect(SECTIONS_PLATEFORME.map((s) => s.titre)).toEqual([
      'Organisation et référentiels',
      'Comptes et droits',
      'Affichage et notifications',
      'Outils et connecteurs',
    ]);
    const sections = sectionsPlateforme(cartes);
    expect(sections.map((s) => s.titre)).toEqual(SECTIONS_PLATEFORME.map((s) => s.titre));
    expect(sections.flatMap((s) => s.cartes).length).toBe(cartes.length);
    const ids = SECTIONS_PLATEFORME.flatMap((s) => s.ids);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('une carte inconnue de la table reste visible sous « Autres réglages » ; sections vides retirées', () => {
    const s = sectionsPlateforme([{ id: 'utilisateurs' }, { id: 'carte-fictive' }]);
    expect(s).toEqual([
      { titre: 'Comptes et droits', cartes: [{ id: 'utilisateurs' }] },
      { titre: 'Autres réglages', cartes: [{ id: 'carte-fictive' }] },
    ]);
  });

  it('sous le style « Verre », une icône distincte par carte', () => {
    const icones = cartes.map((c) => c.iconeVerre ?? c.icone);
    expect(new Set(icones).size).toBe(icones.length);
    expect(source('pages/Administration.tsx')).toContain('icone={(verre && c.iconeVerre) || c.icone}');
  });
});

describe('branchements dans les pages', () => {
  it('F42 : liens des registres de la charte', () => {
    for (const f of ['registres/Registres.tsx', 'registres/ElementsFiltres.tsx', 'registres/AccesSujets.tsx'])
      expect(source(f), f).toMatch(/<Anchor[^>]*component=\{Link\}/);
    expect(source('registres/Registres.tsx')).not.toMatch(/<Text className="texte-fort" component=\{Link\}/);
  });

  it('F54 : longs textes de tête repliés dans l’aide « ? » sous le style « Verre »', () => {
    expect(source('registres/Registres.tsx')).toContain('description={verre ? undefined : AIDE_REGISTRES}');
    expect(source('registres/Registres.tsx')).toContain('<AideDePage libelle="À propos des registres">');
    expect(source('pilotage/BibliothequeStudio.tsx')).toContain('libelle="À propos de la bibliothèque"');
    expect(source('dda/Dda.tsx')).toContain('<AideDePage');
    expect(source('veille-reglementaire/VeilleReglementaire.tsx')).toContain('<TitreAide');
  });

  it('F35 : noms lisibles, code en info-bulle', () => {
    const carte = source('grc/RiskMap.tsx');
    expect(carte).not.toMatch(/· publication \{/);
    expect(carte).toContain('title={`Publication ${');
    expect(source('pilotage/BibliothequeStudio.tsx')).toContain('title={`Identifiant : ${f.identifier}`}');
    expect(source('veille-reglementaire/VeilleReglementaire.tsx')).toContain('portsEnInfobulle');
  });

  it('F60 : pastilles de classification marquées pour leurs teintes sombres', () => {
    const s = source('pilotage/CartesPerimetres.tsx');
    expect(s).toContain('data-classe={cle}');
    expect(s).toContain('data-classe="non_classe"');
  });

  it('F66 : vue « Liste » par défaut sous le style « Verre », arbre ailleurs', () => {
    expect(source('parcours-iso/ParcoursIso.tsx')).toContain("const vue = pc.vue ?? (verre ? 'liste' : 'arbre');");
  });

  it('F82 : une seule forme de badge dans la veille sous le style « Verre »', () => {
    expect(source('veille-reglementaire/VeilleReglementaire.tsx')).toContain(
      "const forme = useStyleVerre() ? 'rectangle' : d.forme;",
    );
  });

  it('F87 : configuration GRC sans texte redondant, champ « Rechercher »', () => {
    const s = source('config-grc/ConfigurationGrc.tsx');
    expect(s).toContain('<TextInput label="Rechercher"');
    expect(s).not.toContain('Définissez une fois les échelles');
  });

  it('F102 : zéros neutres des tuiles des documents, des liens et de la veille', () => {
    for (const f of ['pages/DocumentsVerre.tsx', 'pages/LiensVerre.tsx', 'veille-reglementaire/VeilleVerre.tsx'])
      expect(source(f), f).toMatch(/data-nul=\{[^}]*=== 0 \? '' : undefined\}/);
  });
});
