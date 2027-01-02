/* Navigation de l'application : sept familles (ordre validé le 19/10/2026, Organisation avant Pilotage depuis le 30/10/2026) -> destinations -> rubriques.
   Chaque rubrique garde son adresse et son droit de lecture d'origine : réorganiser le menu ne crée aucune adresse
   et n'ouvre aucun accès. Les rubriques du Pilotage sont décrites dans pilotage-navigation.ts (libellé et module) ;
   ce fichier ne fait que les regrouper. Le test navigation.test.ts vérifie qu'aucune rubrique n'est perdue ni doublée.
   Exception : la « Configuration du pilotage » (`/pilotage/configuration`) n'est plus une rubrique du menu Pilotage mais une
   carte de la page Plateforme (administration-droits.ts, ADR 0081) ; son adresse et son droit restent ceux d'origine. De
   même, « Intégrations » est une carte de la page Plateforme (ADR 0076, addendum du 19/11/2026) ; /integrations y redirige.
   « Mes rappels » (`/pilotage/rappels`) s'ouvre par la cloche de l'en-tête depuis la 7.6.1. */
import type { Action, Module, OrdreMenu, Permission } from '@suivi/shared';
import { PILOTAGE_NAV } from './pilotage-navigation';

/** Rubriques du Pilotage ouvertes depuis l'en-tête plutôt que depuis le menu (7.6.1 : « Mes rappels », cloche à gauche
    du compte). Leur adresse et leur droit restent ceux d'origine. */
export const PILOTAGE_DANS_ENTETE = ['rappels'] as const;

export type FamilleId = 'pilotage' | 'organisation' | 'risques' | 'conformite' | 'actions' | 'resilience' | 'documents';

export interface Rubrique {
  /** Identifiant du Pilotage (`/pilotage/<id>`) ou, hors Pilotage, chemin sans barre initiale. */
  id: string;
  label: string;
  to: string;
  /** Droit de lecture du module ; absent : la rubrique est ouverte à toute personne connectée (l'API contrôle l'accès à
      chaque ressource, par exemple les registres attribués par droit). */
  module?: Module;
  action: Action;
  /** Second droit exigé (la cartographie des risques demande aussi la lecture du Pilotage). */
  aussi?: [Module, Action];
  /** Droit qui ouvre aussi la rubrique, à la place du droit de lecture (veille réglementaire : le droit réservé « DPO »). */
  ou?: Permission;
  /** Préfixe d'adresse qui désigne la rubrique (pages à sous-adresses) ; sinon l'adresse exacte. */
  prefixe?: boolean;
  /** Adresses supplémentaires qui désignent la même rubrique. */
  alias?: string[];
  /** Libellé court dans la rangée d'onglets de la destination (le libellé complet reste celui du menu et de la recherche). */
  onglet?: string;
}
export interface Destination {
  id: string;
  label: string;
  rubriques: Rubrique[];
}
export interface Famille {
  id: FamilleId;
  label: string;
  destinations: Destination[];
}

const pilotage = new Map(PILOTAGE_NAV.flatMap((g) => g.items.map((i) => [i.id, i] as const)));
/** 7.6.1 (demande du RSSI du 23/11/2026) : les vues des objectifs et indicateurs sont les onglets de la page, la vue
    compacte en premier (ouverte par défaut) ; plus de seconde rangée d'onglets dans la page. */
const ONGLETS_PILOTAGE: Record<string, string> = {
  indicateurs: 'Vue compacte',
  processus: 'Par processus',
  objectifs: 'Par objectif',
  boites: 'Boîtes de pilotage',
  metriques: 'Métriques',
};
/** Rubrique du Pilotage décrite dans pilotage-navigation.ts. */
const p = (id: string): Rubrique => {
  const i = pilotage.get(id);
  if (!i) throw new Error(`Rubrique du Pilotage inconnue : ${id}`);
  return {
    id,
    label: i.label,
    to: '/pilotage/' + id,
    module: i.module,
    action: 'lire',
    ...(id === 'carte' ? { aussi: ['pilotage', 'lire'] as [Module, Action] } : {}),
    ...(id === 'synthese' ? { alias: ['/pilotage'] } : {}),
    ...(ONGLETS_PILOTAGE[id] ? { onglet: ONGLETS_PILOTAGE[id] } : {}),
  };
};
const page = (
  id: string,
  label: string,
  to: string,
  module: Module,
  action: Action = 'lire',
  prefixe = false,
): Rubrique => ({ id, label, to, module, action, prefixe });
const dest = (id: string, label: string, rubriques: Rubrique[]): Destination => ({ id, label, rubriques });

export const FAMILLES: Famille[] = [
  {
    id: 'organisation',
    label: 'Organisation',
    destinations: [
      dest('contexte', 'Contexte', [p('contexte'), p('parties'), p('swot'), p('pestel')]),
      dest('perimetres', 'Périmètres', [p('perimetres')]),
      dest('processus', 'Processus', [p('processus-cartes')]),
      dest('responsabilites', 'Rôles et responsabilités', [p('responsabilites')]),
      dest('cartographie', 'Cartographie du SMSI', [
        page('cartographie', 'Cartographie du SMSI', '/cartographie', 'cartographie', 'lire', true),
      ]),
      dest('fournisseurs', 'Fournisseurs', [
        p('fournisseurs'),
        p('criteres-fournisseurs'),
        p('fournisseurs-perimetre'),
        p('evaluations-clausier'),
      ]),
      dest('plans', 'Plans annuels', [
        p('plans-calendrier'),
        p('plans-planning'),
        p('plans-formation'),
        p('plans-sensibilisation'),
      ]),
    ],
  },
  {
    id: 'pilotage',
    label: 'Pilotage',
    destinations: [
      dest('synthese', 'Synthèse', [p('synthese')]),
      dest('parcours', 'Parcours guidé', [p('parcours-iso'), p('parcours')]),
      dest('objectifs', 'Objectifs et indicateurs', [
        p('indicateurs'),
        p('processus'),
        p('objectifs'),
        p('boites'),
        p('metriques'),
      ]),
      dest('revues', 'Revues de direction', [p('revues')]),
      // 7.6.1 (demande du RSSI du 23/11/2026) : « Mes rappels » n'est plus au menu ; la cloche de l'en-tête
      // (ClocheRappels.tsx) y mène, à la même adresse et avec le même droit.
      // Module Intégrations (ADR 0076) : plus de rubrique du Pilotage depuis l'addendum du 19/11/2026 ; les connecteurs se
      // configurent dans la carte « Intégrations » de la page Plateforme (administration-droits.ts).
    ],
  },
  {
    id: 'risques',
    label: 'Risques',
    destinations: [
      dest('risques', 'Gestion des risques', [{ ...p('risques'), prefixe: true }, p('etudes'), p('carte')]),
      // Module Vulnérabilités (ADR 0100) : produits surveillés (lot V1), veille sur les sources publiques (lots V2 et V3),
      // failles détectées par Tenable et machines (lot V5), surface externe lue dans AlgoLightHouse (lot ALH1), seuils de
      // priorité (lot V4a), mots à ne pas masquer par le masque de l'assistant (V31, droit d'administrer le module).
      // Lot PC1 : « Vue d'ensemble » (poste de commandement), premier onglet et adresse d'accueil du module.
      dest('vulnerabilites', 'Vulnérabilités', [
        page('vulnerabilites-vue', 'Vue d’ensemble', '/vulnerabilites/vue', 'vulnerabilites'),
        page('vulnerabilites-produits', 'Produits surveillés', '/vulnerabilites/produits', 'vulnerabilites'),
        page('vulnerabilites-veille', 'Veille', '/vulnerabilites/veille', 'vulnerabilites'),
        page('vulnerabilites-failles', 'Failles détectées', '/vulnerabilites/failles', 'vulnerabilites'),
        page('vulnerabilites-machines', 'Machines', '/vulnerabilites/machines', 'vulnerabilites'),
        // Lot PC3 : poste de commandement vu par périmètre (cartes, détail par ligne ou au global).
        page('vulnerabilites-perimetres', 'Périmètres', '/vulnerabilites/perimetres', 'vulnerabilites'),
        page('vulnerabilites-surface', 'Surface externe', '/vulnerabilites/surface-externe', 'vulnerabilites'),
        // Lot AD-1 : rapport de l'Active Directory (ADS de l'ANSSI) ; noms des objets réservés à un droit à part.
        page('vulnerabilites-annuaire', 'Active Directory', '/vulnerabilites/annuaire', 'vulnerabilites'),
        // Lot V6 : alertes décidées par la plateforme (critique : P1 ; simple : P2), prise en compte avec `modifier`.
        page('vulnerabilites-alertes', 'Alertes', '/vulnerabilites/alertes', 'vulnerabilites'),
        // Lot S1 : délais de correction et exceptions à échéance (mesure, exceptions des failles lues).
        page('vulnerabilites-delais', 'Délais et exceptions', '/vulnerabilites/delais', 'vulnerabilites'),
        // Lot S2 : tendances (instantanés quotidiens) et rapport de pilotage imprimable (direction, audit).
        page('vulnerabilites-tendances', 'Tendances', '/vulnerabilites/tendances', 'vulnerabilites'),
        page('vulnerabilites-rapport', 'Rapport de pilotage', '/vulnerabilites/rapport', 'vulnerabilites'),
        page('vulnerabilites-priorite', 'Seuils de priorité', '/vulnerabilites/priorite', 'vulnerabilites'),
        page(
          'vulnerabilites-masque',
          'Mots à ne pas masquer',
          '/vulnerabilites/masque',
          'vulnerabilites',
          'administrer',
        ),
      ]),
    ],
  },
  {
    id: 'conformite',
    label: 'Conformité et audits',
    destinations: [
      // ADR 0128 : vue de tous les périmètres, donc hors du Pilotage (qui n'en montre qu'un).
      dest('conformite-prouvee', 'Conformité prouvée', [
        page('conformite-prouvee', 'Conformité prouvée', '/conformite-prouvee', 'conformite'),
      ]),
      dest('referentiels', 'Bibliothèque de référentiels', [p('bibliotheque')]),
      dest('applicabilite', 'Applicabilité et mesures', [
        p('dda-iso'),
        p('dda-annexe-a'),
        p('dda-hds'),
        p('applicabilite'),
        // La fiche d'une mesure (ADR 0129) est une sous-adresse du registre.
        { ...p('mesures'), prefixe: true },
      ]),
      dest('audits', 'Gestion de l’audit', [
        p('audit-pronostic'),
        p('audit-couverture'),
        p('audit-deroule'),
        p('audit-planning'),
        p('audit-participants'),
        p('audits'),
      ]),
      dest('preuves', 'Preuves et contrôles', [p('preuves'), p('controles')]),
      // Veille réglementaire (ADR 0110) : publications des autorités (RGPD, sécurité, santé), qualifiées par le RSSI et le DPO.
      // Rangée avec la conformité plutôt qu'avec la veille des vulnérabilités (choix à confirmer par le RSSI).
      dest('veille-reglementaire', 'Veille réglementaire', [
        // Lecture du module, ou le droit réservé « DPO » à lui seul (ADR 0110).
        {
          ...page('veille-reglementaire', 'Veille réglementaire', '/veille-reglementaire', 'veille_reglementaire'),
          ou: 'veille_reglementaire:dpo',
        },
      ]),
    ],
  },
  {
    id: 'actions',
    label: 'Actions',
    destinations: [
      // ADR 0125 : ouvert à toute personne connectée, comme les registres ; l'API ne rend que ce qui attend cette personne.
      dest('mon-travail', 'Mon travail', [
        { id: 'mon-travail', label: 'Mon travail', to: '/mon-travail', action: 'lire' },
      ]),
      dest('amelioration', 'Amélioration continue', [p('amelioration')]),
      dest('plan-actions', 'Plan d’actions', [p('actions')]),
      dest('recurrences', 'Tâches récurrentes', [p('recurrences')]),
      dest('registres', 'Registres et droits', [
        { id: 'registres', label: 'Registres et droits', to: '/registres', action: 'lire', prefixe: true },
      ]),
    ],
  },
  {
    id: 'resilience',
    label: 'Résilience',
    destinations: [
      dest('continuite', 'Continuité d’activité', [p('continuite'), p('exercices')]),
      dest('incidents', 'Incidents et crise', [
        p('incidents-registre'),
        p('crise-cellule'),
        p('crise-contacts'),
        p('crise-scenarios'),
      ]),
    ],
  },
  {
    id: 'documents',
    label: 'Documents',
    destinations: [
      dest('documents', 'Documents et liens', [
        page('documents', 'Documents et liens', '/documents', 'documents', 'lire', true),
      ]),
      dest('echanges', 'Imports et exports', [
        p('imports'),
        page('exports', 'Exports Excel', '/exports', 'import_export', 'exporter'),
      ]),
    ],
  },
];

type Can = (module: Module, action: Action) => boolean;

/** Droit « module:action » interrogé par `can`, droit réservé compris (useCan lit la liste des droits de la session). */
const canPermission = (can: Can, p: Permission) => {
  const [m, a] = p.split(':') as [Module, Action];
  return can(m, a);
};
const rubriqueVisible = (r: Rubrique, can: Can) =>
  (!r.module || can(r.module, r.action) || (!!r.ou && canPermission(can, r.ou))) &&
  (!r.aussi || can(r.aussi[0], r.aussi[1]));

/** Rubriques affichables d'une destination, dans l'ordre du menu. */
export const rubriquesVisibles = (d: Destination, can: Can) => d.rubriques.filter((r) => rubriqueVisible(r, can));

/** Classe des éléments selon l'ordre choisi ; ceux qu'il ne cite pas (ajoutés depuis) suivent, dans l'ordre d'origine. */
function classer<T extends { id: string }>(elements: T[], ordre: readonly string[] | undefined): T[] {
  if (!ordre?.length) return elements;
  const rang = (x: T, i: number) => {
    const r = ordre.indexOf(x.id);
    return r >= 0 ? r : ordre.length + i;
  };
  return elements
    .map((x, i) => [x, rang(x, i)] as const)
    .sort((a, b) => a[1] - b[1])
    .map(([x]) => x);
}

/** Familles et destinations dans l'ordre choisi par la personne (préférence `menu`), sinon dans l'ordre par défaut. */
export function ordonnerMenu(ordre: OrdreMenu | undefined): Famille[] {
  return classer(FAMILLES, ordre?.familles).map((f) => ({
    ...f,
    destinations: classer(f.destinations, ordre?.destinations?.[f.id]),
  }));
}

/** Place `id` avant `cible` (ou après), dans une liste d'identifiants. */
export function placer(ids: readonly string[], id: string, cible: string, apres = false): string[] {
  if (id === cible || !ids.includes(id) || !ids.includes(cible)) return [...ids];
  const reste = ids.filter((x) => x !== id);
  const i = reste.indexOf(cible) + (apres ? 1 : 0);
  return [...reste.slice(0, i), id, ...reste.slice(i)];
}

/** Ordre du menu après le déplacement d'une famille (sans `famille`) ou d'une destination de `famille`, avant ou après
    une cible. */
export function deplacerDansMenu(
  ordre: OrdreMenu | undefined,
  element: { famille?: FamilleId; id: string },
  cible: string,
  apres = false,
): OrdreMenu {
  const menu = ordonnerMenu(ordre);
  if (!element.famille)
    return {
      ...ordre,
      familles: placer(
        menu.map((f) => f.id),
        element.id,
        cible,
        apres,
      ),
    };
  const ids = menu.find((f) => f.id === element.famille)?.destinations.map((d) => d.id) ?? [];
  return {
    ...ordre,
    destinations: { ...ordre?.destinations, [element.famille]: placer(ids, element.id, cible, apres) },
  };
}

/** Menu réduit à ce que la personne peut lire : une destination ou une famille sans rubrique lisible disparaît. L'ordre
    est celui de la personne (`ordre`), sinon l'ordre par défaut. */
export function famillesVisibles(
  can: Can,
  ordre?: OrdreMenu,
): { famille: Famille; destinations: (Destination & { to: string })[] }[] {
  return ordonnerMenu(ordre).flatMap((famille) => {
    const destinations = famille.destinations.flatMap((d) => {
      const visibles = rubriquesVisibles(d, can);
      return visibles.length ? [{ ...d, rubriques: visibles, to: visibles[0]!.to }] : [];
    });
    return destinations.length ? [{ famille, destinations }] : [];
  });
}

const correspond = (r: Rubrique, chemin: string) => {
  const adresses = [r.to, ...(r.alias ?? [])];
  return adresses.some((a) => (r.prefixe ? chemin === a || chemin.startsWith(a + '/') : chemin === a));
};

/** Famille, destination et rubrique désignées par une adresse (indéfini hors menu : compte, aide, paramètres…). */
export function localiser(chemin: string) {
  for (const famille of FAMILLES)
    for (const destination of famille.destinations) {
      const rubrique = destination.rubriques.find((r) => correspond(r, chemin));
      if (rubrique) return { famille, destination, rubrique };
    }
  return undefined;
}

/** Famille nommée en surtitre d'une page : une famille du menu, ou l'un des deux groupes de pages hors familles. */
export interface FamilleEntete {
  id: FamilleId | 'espace' | 'compte';
  label: string;
}
/** Groupes des pages hors familles du menu : les mêmes libellés que la recherche du menu (Layout.tsx). */
export const ESPACE_DE_TRAVAIL: FamilleEntete = { id: 'espace', label: 'Espace de travail' };
export const COMPTE_ET_ADMINISTRATION: FamilleEntete = { id: 'compte', label: 'Compte et administration' };
const RESILIENCE: FamilleEntete = { id: 'resilience', label: FAMILLES.find((f) => f.id === 'resilience')!.label };

/** Surtitre des pages hors menu (décision du RSSI du 08/12/2026, « Surtitre partout ») : adresse (exacte, ou suivie de
    sous-adresses) et famille nommée au-dessus du titre. Table d'en-tête seulement : elle n'ajoute aucune entrée au menu,
    ne déplie ni ne met en surbrillance aucune famille et n'ouvre aucun accès. */
export const FAMILLES_HORS_MENU: readonly (readonly [adresse: string, famille: FamilleEntete])[] = [
  ['/', ESPACE_DE_TRAVAIL],
  ['/assistant', ESPACE_DE_TRAVAIL],
  ['/retex', RESILIENCE],
  ['/account', COMPTE_ET_ADMINISTRATION],
  ['/admin', COMPTE_ET_ADMINISTRATION],
  ['/parametres', COMPTE_ET_ADMINISTRATION],
  ['/plateforme', COMPTE_ET_ADMINISTRATION],
  ['/systeme', COMPTE_ET_ADMINISTRATION],
  ['/aide', COMPTE_ET_ADMINISTRATION],
  ['/installation/flux-externes', COMPTE_ET_ADMINISTRATION],
  ['/pilotage/rappels', COMPTE_ET_ADMINISTRATION],
  ['/pilotage/configuration', COMPTE_ET_ADMINISTRATION],
];

/** Famille affichée en surtitre de la page : celle du menu, sinon celle de la table des pages hors menu (indéfinie pour
    une adresse inconnue). */
export function familleEntete(chemin: string): FamilleEntete | undefined {
  const lieu = localiser(chemin);
  if (lieu) return { id: lieu.famille.id, label: lieu.famille.label };
  return FAMILLES_HORS_MENU.find(([a]) => chemin === a || (a !== '/' && chemin.startsWith(a + '/')))?.[1];
}
