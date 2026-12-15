/* Critique de la refonte « Verre » (11/12/2026), lot R1 : pages Risques, Pilotage et Actions (constats F52, F55, F57,
   F58, F59, F61, F62, F65, F68, F69, F71, F97, F98, F104). Données fictives, rendu statique ou lecture des sources, sans
   réseau ni base. */
import { MantineProvider } from '@mantine/core';
import type { RiskMethod, Synthese } from '@suivi/shared';
import { couleurRampe } from '@suivi/ui';
import { readFileSync } from 'node:fs';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { BoiteOutils, type CriterePuces } from '../src/components/BarreOutils';
import { CartesPilotage } from '../src/components/Synthese';
import { BoutonCreer } from '../src/components/TableauxDeBord';
import { LegendeEchelle, NiveauRisque } from '../src/grc/EchelleRisques';

vi.mock('../src/grc/rampe-verre', () => ({ useRampeVerre: () => 'clair' }));

const lire = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const rendu = (el: ReactElement) => renderToStaticMarkup(createElement(MantineProvider, null, el));
const rien = () => {};

/** Contenu du premier élément qui porte exactement la classe `classe` (jusqu'à sa balise fermante). */
function contenu(html: string, classe: string): string {
  const debut = html.indexOf(`class="${classe}"`);
  if (debut < 0) return '';
  const depart = html.indexOf('>', debut) + 1;
  const balises = /<(\/?)([a-zA-Z][\w-]*)([^>]*?)(\/?)>/g;
  balises.lastIndex = depart;
  let profondeur = 0;
  for (let m = balises.exec(html); m; m = balises.exec(html)) {
    const [, fermante, nom, , autoFermante] = m;
    if (fermante) {
      if (profondeur === 0) return html.slice(depart, m.index);
      profondeur--;
    } else if (!autoFermante && !['input', 'img', 'br', 'hr', 'meta', 'link', 'wbr'].includes(nom!)) profondeur++;
  }
  return html.slice(depart);
}

describe('F52 : Synthèse du Pilotage sans doublon', () => {
  const s = {
    indicateurs: { total: 8, atteints: 2, nonAtteints: 4, nonMesures: 2 },
    risques: { total: 13, sansDecision: 13, revueEchue: 0 },
    continuite: { plans: 2 },
    incidents: { ouverts: 2, securiteOuverts: 1 },
  } as unknown as Synthese;

  it('les objectifs entrent dans la carte « Objectifs et indicateurs », sous l’anneau', () => {
    const html = rendu(
      createElement(CartesPilotage, { s, objectifs: createElement('p', null, 'Objectif fictif de recette') }),
    );
    const carte = html.slice(html.indexOf('aria-label="Objectifs et indicateurs"'));
    expect(carte.indexOf('Objectif fictif de recette')).toBeGreaterThan(-1);
    expect(carte.indexOf('Objectif fictif de recette')).toBeLessThan(
      carte.indexOf('aria-label="Risques et continuité"'),
    );
    const pilotage = lire('../src/pages/Pilotage.tsx');
    expect(pilotage).toContain('<ObjectifsPerimetre smsi={smsi} integre />');
    expect(pilotage).toMatch(/<TableauPilotage smsi=\{smsi\} \/>\s*\) : \(\s*<ObjectifsPerimetre smsi=\{smsi\} \/>/);
  });

  it('cinq chiffres de « Risques et continuité » sur une grille régulière de cinq colonnes', () => {
    expect(rendu(createElement(CartesPilotage, { s }))).toContain('class="chiffres-grille chiffres-grille--cinq"');
    const sansIncidents = { ...s, incidents: undefined } as unknown as Synthese;
    expect(rendu(createElement(CartesPilotage, { s: sansIncidents }))).toContain('class="chiffres-grille"');
    expect(lire('../../../packages/ui/src/styles.css')).toMatch(
      /\.chiffres-grille\.chiffres-grille--cinq \{\s*grid-template-columns: repeat\(5, minmax\(0, 1fr\)\);/,
    );
  });

  it('les comptes déjà écrits par l’anneau ne sont pas répétés en lignes', () => {
    const vue = lire('../src/grc/Overview.tsx');
    expect(vue).toContain("Actions: ['total', 'closed', 'overdue']");
    expect(vue).toContain("Risques: ['total', 'awaitingReview']");
    expect(vue).toContain('!DANS_L_ANNEAU[title].includes(key)');
  });
});

describe('F55 : planning de l’audit', () => {
  const source = lire('../src/audit/Organisation.tsx');
  it('liste des mesures sans créneau repliée derrière un bouton', () => {
    expect(source).toContain('Afficher la liste des ${couverture.miss.length} mesure');
    expect(source).toContain('{listeSansCreneau && <Text size="sm">');
  });
  it('première heure sur l’axe, intitulés coupés proprement sur plusieurs lignes', () => {
    expect(source).toContain('for (let m = debut; m < fin; m += 60) heures.push(m);');
    expect(source).toContain('<foreignObject');
    const css = lire('../src/app.css');
    for (let n = 1; n <= 4; n++)
      expect(css).toMatch(new RegExp(`\\.audit-evenement-titre--${n} \\{\\s*-webkit-line-clamp: ${n};`));
  });
});

describe('F57 et F71 : boîte d’outils', () => {
  it('une vue avec libellé court l’écrit à côté de son pictogramme, nom complet conservé', () => {
    const html = rendu(
      createElement(BoiteOutils, {
        label: 'Outils fictifs',
        vues: [
          { value: 'a', label: 'Matrices et niveaux par méthode', icone: createElement('svg'), court: 'Matrices' },
          { value: 'b', label: 'Vue fictive', icone: createElement('svg') },
        ],
        vue: 'a',
        onVue: rien,
      }),
    );
    expect(html).toContain('aria-label="Matrices et niveaux par méthode"');
    expect(html).toContain('>Matrices<');
    expect(html).toContain('aria-label="Vue fictive"');
    expect(lire('../src/grc/RiskMap.tsx')).toContain("court: 'Liens'");
  });

  it('barre de l’accueil : « Créer » écrit, nom complet conservé', () => {
    const html = rendu(createElement(BoutonCreer, { onCreer: rien }));
    expect(html).toContain('aria-label="Créer un tableau de bord"');
    expect(html).toContain('>Créer<');
    const tableau = lire('../src/components/TableauDeBord.tsx');
    expect(tableau).toContain('Rechercher\n            </Button>');
    expect(tableau).not.toContain('ActionIcon');
  });

  const puces = (valeur: string | null): CriterePuces[] => [
    {
      cle: 'etat',
      libelle: 'État',
      valeur,
      options: [
        { value: 'todo', label: 'À faire', compte: 10 },
        { value: 'doing', label: 'En cours', compte: 3 },
      ],
      onChange: rien,
    },
  ];

  it('filtres en ligne : « Filtres » sur la ligne des outils, critères actifs seuls dessous', () => {
    const base = {
      label: 'Outils fictifs',
      total: 20,
      recherche: { label: 'Rechercher dans les fiches', value: '', onChange: rien },
      filtresEnLigne: true,
      ajout: createElement('button', { type: 'button' }, 'Ajouter'),
    };
    const repos = rendu(createElement(BoiteOutils, { ...base, puces: puces(null) }));
    expect(contenu(repos, 'liste-outils__ligne')).toContain('aria-label="Filtres"');
    expect(repos).not.toContain('class="liste-puces"');
    const actif = rendu(createElement(BoiteOutils, { ...base, puces: puces('todo') }));
    expect(contenu(actif, 'liste-outils__ligne')).toContain('aria-label="Filtres (1 actif)"');
    expect(contenu(actif, 'liste-puces')).toContain('<strong>À faire</strong>');
    // Sans l'option, les puces restent sous la ligne, comme avant.
    const classique = rendu(createElement(BoiteOutils, { ...base, filtresEnLigne: false, puces: puces(null) }));
    expect(contenu(classique, 'liste-puces')).toContain('À faire');
    // Liste courte (sous le seuil de la recherche) : « Filtres » reste, car il porte aussi l'état et les actions closes
    // (revue de code du 11/12/2026).
    const courte = rendu(
      createElement(BoiteOutils, {
        ...base,
        total: 3,
        filtres: { contenu: createElement('span', null, 'Afficher les actions closes'), actifs: 0 },
      }),
    );
    expect(contenu(courte, 'liste-outils__ligne')).toContain('aria-label="Filtres"');
  });

  it('plan d’actions : un seul « Ajouter », les actions closes dans les filtres', () => {
    const pilotage = lire('../src/pages/Pilotage.tsx');
    // Un seul « Ajouter » : bouton rond du menu des ajouts (action ou tâche récurrente).
    expect(pilotage).toMatch(
      /<Menu\.Target>\s*<Tooltip label="Ajouter" withArrow>\s*<ActionIcon variant="default" size="lg" className="outil-rond" aria-label="Ajouter">/,
    );
    expect(pilotage.match(/aria-label="Ajouter"/g)).toHaveLength(1);
    const taches = lire('../src/grc/Tasks.tsx');
    expect(taches).toContain('filtresEnLigne');
    expect(taches.indexOf('label="Afficher les actions closes"')).toBeLessThan(taches.indexOf('</BoiteOutils>'));
    expect(taches.indexOf('label="Afficher les actions closes"')).toBeGreaterThan(taches.indexOf('contenu: ('));
  });
});

describe('F57 et F58 : lignes de registre', () => {
  it('registre du Pilotage : ligne cliquable et un seul menu, décision usuelle en tête', () => {
    const registre = lire('../src/pilotage/Registry.tsx');
    expect(registre).not.toContain("'Afficher' : 'Ouvrir'");
    expect(registre).toMatch(/<Menu\.Item onClick=\{\(\) => onDecision\(o, primary\)\}>/);
    expect(registre).toMatch(/Autres actions\s*<\/Button>,\s*usuelles,/);
  });
  it('séries récurrentes en lignes de tableau, commandes dans un menu', () => {
    const grc = lire('../src/pages/Grc.tsx');
    expect(grc).toContain('<DataTable label="Fiches du registre">');
    expect(grc).toContain('<Menu.Item onClick={() => onOpen(o)}>Ouvrir la fiche</Menu.Item>');
    expect(grc).not.toContain('<Card');
  });
});

describe('F59 : rampe des niveaux de risque, légende identique aux pastilles', () => {
  const methode = {
    name: 'Méthode fictive',
    levels: [
      { id: 'f', label: 'Faible', color: '#2f9e44', acceptability: 'acceptable' },
      { id: 'm', label: 'Modéré', color: '#f08c00', acceptability: 'conditional' },
      { id: 'e', label: 'Élevé', color: '#e03131', acceptability: 'unacceptable' },
    ],
    calculation: { kind: 'judgement' },
    dimensions: [],
    likelihood: [],
  } as unknown as RiskMethod;
  const remplissages = (html: string) => [...html.matchAll(/fill="(#[0-9a-f]{6})"/g)].map((m) => m[1]);

  it('la pastille d’un niveau dans la liste a la couleur de sa pastille dans la légende', () => {
    const legende = remplissages(rendu(createElement(LegendeEchelle, { methode })));
    expect(legende).toHaveLength(3);
    methode.levels.forEach((niveau, rang) => {
      const ligne = rendu(createElement(NiveauRisque, { libelle: niveau.label, niveau, rang, niveaux: 3 }));
      expect(remplissages(ligne)).toEqual([legende[rang]]);
      expect(legende[rang]).toBe(couleurRampe(niveau.color, rang, 3, 'clair').fond);
    });
    expect(lire('../src/grc/RegistreRisques.tsx')).toContain('rang={rangNiveau(residuel)}');
  });
});

describe('F61 : Kanban', () => {
  const taches = lire('../src/grc/Tasks.tsx');
  it('colonne vide écrite, état non répété sur la carte, puces d’état communes', () => {
    expect(taches).toContain('Aucune action dans cet état.');
    expect(taches).toContain('{colonne.map((o) => card(o, true))}');
    expect(taches).toContain('<StatusChip etat="erreur">En retard</StatusChip>');
    expect(taches).not.toContain('color="teal"');
  });
});

describe('F65 : tâches récurrentes', () => {
  it('en-têtes écrits en entier, « · » à contraste suffisant', () => {
    const occurrences = lire('../src/grc/TimelineOccurrences.tsx');
    expect(occurrences).toContain('<span className="frise-col-resp">Responsable</span>');
    expect(occurrences).not.toMatch(/'Proch\.'|'Dern\.'|>Resp\.</);
    const verre = lire('../../../packages/ui/src/verre.css');
    expect(verre).toMatch(/\.frise-resultats \.frise-resultats__sep \{\s*fill: var\(--verre-secondaire-2\);/);
  });
});

describe('F68, F69, F98, F104', () => {
  it('F68 : boutons de la configuration à la largeur de leur libellé', () => {
    expect(lire('../src/grc/BusinessPolicy.tsx')).toMatch(
      /<Group gap="xs">\s*<Button onClick=\{\(\) => void simulate\(\)\}>Simuler la politique métier<\/Button>/,
    );
    expect(lire('../src/grc/Publication.tsx')).toMatch(/<Group>\s*<Button\s+variant="light"/);
  });
  it('F69 : plus de légende des états dans la barre des filtres', () => {
    const objectifs = lire('../src/pilotage/ObjectifsProcessus.tsx');
    expect(objectifs).not.toContain('aria-label="Légende des états"');
  });
  it('F98 : rappels en lignes de tableau, message en texte secondaire', () => {
    const pilotage = lire('../src/pages/Pilotage.tsx');
    expect(pilotage).toContain('<DataTable label="Mes rappels">');
    expect(pilotage).toMatch(/<Text size="sm" c="dimmed">\s*\{n\.message\}/);
  });
  it('F104 : pas de ligne surlignée au survol de la matrice', () => {
    expect(lire('../src/grc/MatriceRisques.tsx')).toContain('highlightOnHover={false}');
  });
});
