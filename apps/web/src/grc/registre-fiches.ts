/* Registre en fenêtre des pages Actions > Tâches récurrentes et Actions > Plan d'actions (refonte du 16/12/2026, demande
   du RSSI : « un vrai registre, soigné ») : lignes, onglets comptés, recherche et tri, calculés sur les fiches chargées.
   Calcul pur, sans requête : rien n'est créé ni deviné ; une donnée absente reste absente (« — » à l'écran). */
import type { BusinessPolicy, GrcObject, RegistreDto } from '@suivi/shared';
import { enRetard, estOccurrence } from './etat-action';
import type { EtatEcheance, SyntheseSerie } from './taches-recurrentes';

/* ---------- Recherche (côté client, sur les fiches chargées) ---------- */

/** Texte sans casse ni accents, pour une recherche tolérante. */
export const normaliser = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

/** Vrai si chaque mot de la recherche figure dans l'un des textes de la ligne. */
export function correspond(recherche: string, textes: readonly (string | null | undefined)[]): boolean {
  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  if (!mots.length) return true;
  const botte = normaliser(textes.filter(Boolean).join(' '));
  return mots.every((m) => botte.includes(m));
}

/* ---------- Tri ---------- */

export type Sens = 'asc' | 'desc';
export interface Tri<C extends string> {
  cle: C;
  sens: Sens;
}
const collator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true });
/** Comparaison des noms en français (accents et casse ignorés, nombres dans l'ordre). */
export const comparerNoms = (a: string, b: string) => collator.compare(a, b);
/** Comparaison de nombres, l'absence (NaN, null) toujours en dernier quel que soit le sens. */
export function comparerNombres(a: number | null, b: number | null, sens: Sens = 'asc'): number {
  const va = a !== null && Number.isFinite(a),
    vb = b !== null && Number.isFinite(b);
  if (!va || !vb) return va === vb ? 0 : va ? -1 : 1;
  return sens === 'asc' ? a! - b! : b! - a!;
}

/** Tri par défaut : en retard d'abord, puis échéance croissante (sans échéance à la fin), puis nom. */
export function comparerParDefaut(
  a: { retard: boolean; echeance: number | null; nom: string },
  b: { retard: boolean; echeance: number | null; nom: string },
): number {
  if (a.retard !== b.retard) return a.retard ? -1 : 1;
  return comparerNombres(a.echeance, b.echeance) || comparerNoms(a.nom, b.nom);
}

/** Valeur de l'attribut aria-sort d'un en-tête triable (absent si la colonne ne mène pas le tri). */
export function ariaSort<C extends string>(tri: Tri<C> | null, cle: C): 'ascending' | 'descending' | undefined {
  if (!tri || tri.cle !== cle) return undefined;
  return tri.sens === 'asc' ? 'ascending' : 'descending';
}
/** Tri suivant après un clic sur un en-tête : croissant, puis décroissant. */
export function triSuivant<C extends string>(tri: Tri<C> | null, cle: C): Tri<C> {
  return tri?.cle === cle && tri.sens === 'asc' ? { cle, sens: 'desc' } : { cle, sens: 'asc' };
}

/* ---------- Actions ---------- */

export type OngletAction = 'ouvertes' | 'retard' | 'terminees' | 'toutes';
export const ONGLETS_ACTIONS: readonly { cle: OngletAction; libelle: string }[] = [
  { cle: 'ouvertes', libelle: 'Ouvertes' },
  { cle: 'retard', libelle: 'En retard' },
  { cle: 'terminees', libelle: 'Terminées' },
  { cle: 'toutes', libelle: 'Toutes' },
];
export type CleTriAction = 'nom' | 'priorite' | 'echeance';

/** Priorités des actions (valeurs de la fiche), du plus pressant au moins pressant ; valeur inconnue montrée telle quelle. */
const PRIORITES: Record<string, { libelle: string; rang: number }> = {
  urgent: { libelle: 'Urgente', rang: 0 },
  high: { libelle: 'Haute', rang: 1 },
  normal: { libelle: 'Normale', rang: 2 },
  low: { libelle: 'Faible', rang: 3 },
};
export const prioriteAction = (p: unknown) =>
  PRIORITES[String(p)] ?? { libelle: p ? String(p) : '—', rang: Number.POSITIVE_INFINITY };

/** Une action est terminée si son statut est terminal dans la politique publiée (ou historique déjà réalisée). */
export function actionTerminee(o: GrcObject, policy: BusinessPolicy): boolean {
  return (
    !!policy.statuses.find((s) => s.id === o.data.status)?.terminal || (!!o.data.legacy && o.data.status === 'done')
  );
}

export interface LigneAction {
  objet: GrcObject;
  nom: string;
  /** Origine (registre ou outil historique), sinon description ; null si aucune. */
  sousTitre: string | null;
  occurrence: boolean;
  terminee: boolean;
  retard: boolean;
  echeance: number | null;
  priorite: { libelle: string; rang: number };
  responsable: string;
}

export function ligneAction(
  o: GrcObject,
  policy: BusinessPolicy,
  maintenant: number,
  origine: string | null,
  responsable: string,
): LigneAction {
  const due = typeof o.data.dueAt === 'string' && o.data.dueAt ? Date.parse(o.data.dueAt) : Number.NaN;
  const description = typeof o.data.description === 'string' && o.data.description.trim() ? o.data.description : null;
  return {
    objet: o,
    nom: o.name,
    sousTitre: (o.id.startsWith('legacy:') ? 'Outil historique' : origine) ?? description,
    occurrence: estOccurrence(o),
    terminee: actionTerminee(o, policy),
    retard: enRetard(o, policy, maintenant),
    echeance: Number.isFinite(due) ? due : null,
    priorite: prioriteAction(o.data.priority),
    responsable,
  };
}

export const dansOngletAction = (l: LigneAction, onglet: OngletAction) =>
  onglet === 'toutes' ||
  (onglet === 'ouvertes' && !l.terminee) ||
  (onglet === 'retard' && l.retard) ||
  (onglet === 'terminees' && l.terminee);

export interface VueActions {
  /** Lignes affichées : recherche, bascule des occurrences et onglet appliqués, triées. */
  lignes: LigneAction[];
  /** Compte de chaque onglet (recherche et bascule des occurrences appliquées). */
  comptes: Record<OngletAction, number>;
  /** Occurrences de séries correspondant à la recherche (montrées ou non). */
  occurrences: number;
  /** Lignes avant l'onglet (recherche et bascule appliquées) : le « M » de « N affichées sur M ». */
  base: number;
}

export function vueActions(
  toutes: readonly LigneAction[],
  {
    recherche,
    onglet,
    occurrences,
    tri,
  }: { recherche: string; onglet: OngletAction; occurrences: boolean; tri: Tri<CleTriAction> | null },
): VueActions {
  const trouvees = toutes.filter((l) => correspond(recherche, [l.nom, l.sousTitre, l.responsable]));
  const base = trouvees.filter((l) => occurrences || !l.occurrence);
  const comptes = Object.fromEntries(
    ONGLETS_ACTIONS.map((o) => [o.cle, base.filter((l) => dansOngletAction(l, o.cle)).length]),
  ) as Record<OngletAction, number>;
  const lignes = base.filter((l) => dansOngletAction(l, onglet));
  lignes.sort((a, b) => {
    if (!tri) return comparerParDefaut(a, b);
    const s = tri.sens === 'asc' ? 1 : -1;
    if (tri.cle === 'nom') return s * comparerNoms(a.nom, b.nom);
    if (tri.cle === 'priorite')
      return comparerNombres(a.priorite.rang, b.priorite.rang, tri.sens) || comparerParDefaut(a, b);
    return comparerNombres(a.echeance, b.echeance, tri.sens) || comparerNoms(a.nom, b.nom);
  });
  return { lignes, comptes, occurrences: trouvees.filter((l) => l.occurrence).length, base: base.length };
}

/* ---------- Tâches récurrentes (séries) ---------- */

export type OngletSerie = 'toutes' | 'retard' | 'ajour';
export const ONGLETS_SERIES: readonly { cle: OngletSerie; libelle: string }[] = [
  { cle: 'toutes', libelle: 'Toutes' },
  { cle: 'retard', libelle: 'En retard' },
  { cle: 'ajour', libelle: 'À jour' },
];
export type CleTriSerie = 'nom' | 'echeance' | 'tenue';

export interface LigneSerie {
  objet: GrcObject;
  nom: string;
  description: string | null;
  rythme: string;
  inactive: boolean;
  responsable: string;
  prochaine: { echeance: number; etat: EtatEcheance } | null;
  ok: number;
  ko: number;
  retard: boolean;
  echeance: number | null;
  /** Part réalisée (0 à 1) des résultats enregistrés ; null sans résultat. */
  tenue: number | null;
}

export function ligneSerie(o: GrcObject, synthese: SyntheseSerie, rythme: string, responsable: string): LigneSerie {
  const r = o.data.recurrence as { active?: boolean } | undefined;
  const description = typeof o.data.description === 'string' && o.data.description.trim() ? o.data.description : null;
  const n = synthese.ok + synthese.ko;
  return {
    objet: o,
    nom: o.name,
    description,
    // La pastille « Inactive » dit la pause : le rythme n'a pas à la répéter.
    rythme: rythme.replace(/ · En pause$/, ''),
    inactive: r?.active === false,
    responsable,
    prochaine: synthese.prochaine,
    ok: synthese.ok,
    ko: synthese.ko,
    retard: synthese.prochaine?.etat === 'retard',
    echeance: synthese.prochaine?.echeance ?? null,
    tenue: n ? synthese.ok / n : null,
  };
}

export const dansOngletSerie = (l: LigneSerie, onglet: OngletSerie) =>
  onglet === 'toutes' || (onglet === 'retard' ? l.retard : !l.retard);

export function vueSeries(
  toutes: readonly LigneSerie[],
  { recherche, onglet, tri }: { recherche: string; onglet: OngletSerie; tri: Tri<CleTriSerie> | null },
): { lignes: LigneSerie[]; comptes: Record<OngletSerie, number>; base: number } {
  const base = toutes.filter((l) => correspond(recherche, [l.nom, l.description, l.rythme, l.responsable]));
  const comptes = Object.fromEntries(
    ONGLETS_SERIES.map((o) => [o.cle, base.filter((l) => dansOngletSerie(l, o.cle)).length]),
  ) as Record<OngletSerie, number>;
  const lignes = base.filter((l) => dansOngletSerie(l, onglet));
  lignes.sort((a, b) => {
    if (!tri) return comparerParDefaut(a, b);
    const s = tri.sens === 'asc' ? 1 : -1;
    if (tri.cle === 'nom') return s * comparerNoms(a.nom, b.nom);
    if (tri.cle === 'tenue') return comparerNombres(a.tenue, b.tenue, tri.sens) || comparerNoms(a.nom, b.nom);
    return comparerNombres(a.echeance, b.echeance, tri.sens) || comparerNoms(a.nom, b.nom);
  });
  return { lignes, comptes, base: base.length };
}

/* ---------- Registres (niveau 1 de la fenêtre) ---------- */
/* Correction du RSSI (16/12/2026) : « un registre contient des actions ». La fenêtre liste d'abord les registres de la
   famille (plan d'actions ou tâches récurrentes), puis le contenu de celui qu'on ouvre. Les nombres d'éléments et
   l'avancement viennent du serveur (RegistreDto) ; les retards et la tenue, des fiches déjà lues par la page. */

/** Nombre d'éléments affichés d'un registre : ses actions (plan d'actions) ou ses tâches récurrentes (séries). Dans un
    registre de tâches récurrentes, le serveur compte séries et occurrences (`elements`) et, à part, les actions
    (`avancement.total`), qui n'y sont que des occurrences (registreKindOf) : la différence donne les séries. */
export function elementsDuRegistre(r: RegistreDto): number {
  return r.kind === 'recurrences' ? Math.max(0, r.elements - r.avancement.total) : r.avancement.total;
}

/** Range des lignes par registre (identifiant), dans l'ordre reçu ; une fiche sans registre n'est rangée nulle part. */
export function parRegistre<L extends { objet: GrcObject }>(lignes: readonly L[]): Map<string, L[]> {
  const out = new Map<string, L[]>();
  for (const l of lignes) {
    const id = l.objet.registreId;
    if (!id) continue;
    const liste = out.get(id);
    if (liste) liste.push(l);
    else out.set(id, [l]);
  }
  return out;
}

export type CleTriRegistre = 'nom' | 'elements' | 'retard' | 'avancement';

export interface LigneRegistre {
  registre: RegistreDto;
  nom: string;
  description: string | null;
  elements: number;
  /** Éléments en retard parmi les fiches lues ; null tant qu'elles ne sont pas toutes lues. */
  retard: number | null;
  /** Plan d'actions : actions terminées sur actions suivies (serveur). Tâches récurrentes : résultats réalisés sur
      résultats enregistrés (fiches lues). Null sans donnée. */
  avancement: { fait: number; total: number } | null;
  /** Noms des périmètres lisibles, puis le nombre des autres. */
  perimetres: string;
  /** Texte du responsable (plan d'actions), pour la recherche ; « — » sans responsable. */
  responsable: string;
}

export function ligneRegistre(
  r: RegistreDto,
  contenu: { retard: boolean; ok?: number; ko?: number }[] | null,
  responsable: string,
): LigneRegistre {
  const description = r.description.trim() ? r.description : null;
  let avancement: LigneRegistre['avancement'] = null;
  if (r.kind === 'plan_actions')
    avancement = r.avancement.total ? { fait: r.avancement.terminees, total: r.avancement.total } : null;
  else if (contenu) {
    const ok = contenu.reduce((n, l) => n + (l.ok ?? 0), 0),
      ko = contenu.reduce((n, l) => n + (l.ko ?? 0), 0);
    avancement = ok + ko ? { fait: ok, total: ok + ko } : null;
  }
  return {
    registre: r,
    nom: r.name,
    description,
    elements: elementsDuRegistre(r),
    retard: contenu ? contenu.filter((l) => l.retard).length : null,
    avancement,
    perimetres: [
      ...r.perimetres.map((p) => p.name),
      ...(r.autresPerimetres ? [`+ ${r.autresPerimetres} non accessible${r.autresPerimetres > 1 ? 's' : ''}`] : []),
    ].join(', '),
    responsable,
  };
}

/** Recherche (nom, description, responsable, périmètres) et tri ; par défaut, le registre par défaut d'abord, puis le nom. */
export function vueRegistres(
  toutes: readonly LigneRegistre[],
  { recherche, tri }: { recherche: string; tri: Tri<CleTriRegistre> | null },
): LigneRegistre[] {
  const lignes = toutes.filter((l) => correspond(recherche, [l.nom, l.description, l.responsable, l.perimetres]));
  const part = (l: LigneRegistre) => (l.avancement ? l.avancement.fait / l.avancement.total : null);
  lignes.sort((a, b) => {
    if (!tri) {
      if (a.registre.parDefaut !== b.registre.parDefaut) return a.registre.parDefaut ? -1 : 1;
      return comparerNoms(a.nom, b.nom);
    }
    const s = tri.sens === 'asc' ? 1 : -1;
    if (tri.cle === 'nom') return s * comparerNoms(a.nom, b.nom);
    if (tri.cle === 'elements') return s * (a.elements - b.elements) || comparerNoms(a.nom, b.nom);
    if (tri.cle === 'retard') return comparerNombres(a.retard, b.retard, tri.sens) || comparerNoms(a.nom, b.nom);
    return comparerNombres(part(a), part(b), tri.sens) || comparerNoms(a.nom, b.nom);
  });
  return lignes;
}
