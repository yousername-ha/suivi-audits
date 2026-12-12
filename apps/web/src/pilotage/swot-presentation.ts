/* Matrice SWOT Studio (refonte Neon, lot 5) : adaptation de lecture uniquement. Les champs édités de la fiche priment sur
   les anciennes colonnes historiques (S, W, O, T) ; rien n'est recopié ni enregistré. Aucun processus, lien ou élément n'est
   fabriqué pour compléter la présentation. */
import {
  lignesSwot,
  type ElementSwot,
  type GrcObject,
  type Rattache,
  type SourceElementSwot,
  type SwotSynthese,
} from '@suivi/shared';

export const QUADRANTS_SWOT = [
  { key: 'S', field: 'strengths', label: 'Forces', nature: 'Interne', angle: 'Favorable', sign: '+', icon: 'bolt' },
  {
    key: 'W',
    field: 'weaknesses',
    label: 'Faiblesses',
    nature: 'Interne',
    angle: 'Défavorable',
    sign: '−',
    icon: 'adjust',
  },
  {
    key: 'O',
    field: 'opportunities',
    label: 'Opportunités',
    nature: 'Externe',
    angle: 'Favorable',
    sign: '+',
    icon: 'compass',
  },
  { key: 'T', field: 'threats', label: 'Menaces', nature: 'Externe', angle: 'Défavorable', sign: '−', icon: 'warning' },
] as const;
export type QuadrantSwot = (typeof QUADRANTS_SWOT)[number];

/** Valeur du choix du processus pour les analyses du registre, sans processus. */
export const REGISTRE_SWOT = '__registre__';

export interface ChoixSwot {
  ref: string;
  name: string;
}
/** Relation renvoyée par `GET /api/grc/:smsi/links` (champs lus par la matrice). */
export interface LienSwot {
  other: { ref: string; name: string; kind: string; archived?: boolean };
}

/** Éléments d'un quadrant : une ligne par élément (texte saisi) ou les éléments d'une liste historique. Un champ édité
    vide ou effacé masque l'ancienne colonne : il ne réaffiche jamais une valeur retirée (règle partagée avec l'API,
    `lignesSwot`). */
export function elementsSwot(data: Record<string, unknown>, quadrant: QuadrantSwot): string[] {
  return lignesSwot(data, quadrant.key);
}

/** Référence transverse d'une analyse : `legacy:swots:<id>` (registre historique) ou `object:<id>` (fiche du Pilotage). */
export const referenceSwot = (object: Pick<GrcObject, 'id'>) =>
  object.id.startsWith('legacy:') ? object.id : `object:${object.id}`;

/** Les analyses du registre historique relèvent du pilotage commun : l'API ne les sert pas sous un autre périmètre. */
export const analyseLisible = (ref: string, perimetreCommun: boolean) => perimetreCommun || !ref.startsWith('legacy:');

/** Analyses d'un processus : rattachements de la carte (champ de la fiche ou lien) puis relations transverses, dans les deux
    sens (déjà normalisées par l'API). Une même analyse n'apparaît qu'une fois ; les autres relations et les analyses
    archivées sont écartées, comme les analyses historiques hors du pilotage commun. */
export function choixSwot(
  rattaches: readonly Rattache[] | null | undefined,
  liens: readonly LienSwot[],
  perimetreCommun = true,
): ChoixSwot[] {
  const result = new Map<string, ChoixSwot>();
  for (const r of rattaches ?? [])
    if (analyseLisible(r.ref, perimetreCommun) && !result.has(r.ref)) result.set(r.ref, { ref: r.ref, name: r.name });
  for (const l of liens)
    if (
      l.other.kind === 'swot' &&
      !l.other.archived &&
      analyseLisible(l.other.ref, perimetreCommun) &&
      !result.has(l.other.ref)
    )
      result.set(l.other.ref, { ref: l.other.ref, name: l.other.name });
  return [...result.values()];
}

/** Repère court d'un processus : son identifiant métier (PR2…), jamais un identifiant technique illisible. */
export const codeProcessus = (id: string) => (id.length <= 12 ? id : 'Processus');

/** Date ISO (aaaa-mm-jj…) en jj/mm/aaaa ; vide si absente. */
export const dateSwot = (v: unknown) =>
  typeof v === 'string' && v ? v.slice(0, 10).split('-').reverse().join('/') : '';

/** Ligne d'information de l'analyse : date et version de l'analyse, sinon version de la fiche. */
export function metaAnalyse(object: Pick<GrcObject, 'data' | 'version'>) {
  return [
    dateSwot(object.data.date),
    object.data.version !== undefined && object.data.version !== null && object.data.version !== ''
      ? `Version ${String(object.data.version)}`
      : `Fiche version ${object.version}`,
  ]
    .filter(Boolean)
    .join(' / ');
}

/** Processus affiché sans choix explicite : le premier qui a une analyse rattachée, sinon le premier de la liste. */
export function processusParDefaut<P extends { rattaches?: readonly unknown[] | null }>(
  processus: readonly P[],
): P | undefined {
  return processus.find((p) => p.rattaches?.length) ?? processus[0];
}

/* ---------------------------------------------------------------- Vue compacte du style « Verre » (décision du RSSI du
   28/11/2026) : rail des processus, analyses du processus et accès au registre. Lecture seule, sans requête de plus : les
   données viennent des cartes des processus, des fiches déjà chargées par le registre et de l'analyse affichée. */

/** Quadrants renseignés d'une analyse : vrai si le quadrant compte au moins un élément. */
export type PastillesSwot = Record<QuadrantSwot['key'], boolean>;
export function pastillesSwot(data: Record<string, unknown>): PastillesSwot {
  return Object.fromEntries(QUADRANTS_SWOT.map((q) => [q.key, elementsSwot(data, q).length > 0])) as PastillesSwot;
}

/** Repère d'un processus dans le rail : quadrants renseignés de l'analyse affichée quand ses données sont déjà là ; sinon
    le nombre d'analyses rattachées ; « aucune » sans analyse ; rien quand les rattachements ne sont pas connus sans requête
    de plus (processus natif autre que celui affiché). */
export type IndicateurRail =
  | { type: 'pastilles'; pastilles: PastillesSwot; synthese?: boolean }
  | { type: 'nombre'; nombre: number }
  | { type: 'aucune' }
  | null;
export function indicateurRail(
  choix: readonly ChoixSwot[] | null,
  affichee: string | undefined,
  donnees: (ref: string) => Record<string, unknown> | undefined,
): IndicateurRail {
  if (!choix) return null;
  if (!choix.length) return { type: 'aucune' };
  const ref = choix.some((c) => c.ref === affichee) ? affichee! : choix[0]!.ref;
  const data = donnees(ref);
  return data ? { type: 'pastilles', pastilles: pastillesSwot(data) } : { type: 'nombre', nombre: choix.length };
}

/** Libellé lu par les aides techniques pour le repère du rail. */
export function libelleIndicateur(indicateur: IndicateurRail): string {
  if (!indicateur) return '';
  if (indicateur.type === 'aucune') return 'Aucune analyse SWOT';
  if (indicateur.type === 'nombre') return `${indicateur.nombre} analyse${indicateur.nombre > 1 ? 's' : ''} SWOT`;
  const noms = (renseigne: boolean) =>
    QUADRANTS_SWOT.filter((q) => indicateur.pastilles[q.key] === renseigne).map((q) => q.label);
  const pleins = noms(true),
    vides = noms(false);
  // Synthèse groupée (processus non affiché) : SWOT construit depuis les fiches et les analyses du processus.
  const objet = indicateur.synthese ? 'SWOT du processus' : 'Analyse affichée';
  if (!vides.length) return `${objet} : quatre quadrants renseignés`;
  if (!pleins.length) return `${objet} : aucun quadrant renseigné`;
  return `${objet} : ${pleins.join(', ')} renseignés ; ${vides.join(', ')} vides`;
}

/** Ligne secondaire d'une analyse dans la liste du processus : date et auteur, quand la fiche est déjà chargée. */
export function detailAnalyse(data: Record<string, unknown> | undefined): string {
  if (!data) return '';
  const auteur = typeof data.author === 'string' ? data.author.trim() : '';
  return [dateSwot(data.date), auteur].filter(Boolean).join(' · ');
}

/** Nombre de fiches du registre complet, pour le lien qui y descend. */
export const nombreFiches = (n: number) => `${n} fiche${n > 1 ? 's' : ''}`;

/* ---------------------------------------------------------------- SWOT construit depuis les fiches (ADR 0116, décisions du
   RSSI du 29/11/2026) : style « Verre », processus affiché. Les éléments venus des fiches précèdent les lignes saisies de
   l'analyse affichée, marquées « saisi ». */

/** Pictogramme de chaque source d'un élément venu d'une fiche (swot-icones.tsx). */
export const ICONE_SOURCE_SWOT: Record<SourceElementSwot, string> = {
  indicateur: 'gauge',
  objectif: 'target',
  constat: 'flag',
  risque: 'shield',
  enjeu: 'compass',
  saisi: 'edit',
};

/** Éléments venus des fiches pour un quadrant, dans l'ordre rendu par l'API (les lignes saisies viennent de l'analyse). */
export const elementsFiches = (elements: readonly ElementSwot[] | undefined, quadrant: QuadrantSwot): ElementSwot[] =>
  (elements ?? []).filter((e) => e.quadrant === quadrant.key && e.source !== 'saisi');

/** Quadrants renseignés du SWOT affiché : éléments des fiches, puis lignes saisies de l'analyse affichée. */
export function pastillesFiches(
  elements: readonly ElementSwot[],
  data: Record<string, unknown> | undefined,
): PastillesSwot {
  return Object.fromEntries(
    QUADRANTS_SWOT.map((q) => [
      q.key,
      elementsFiches(elements, q).length > 0 || (!!data && elementsSwot(data, q).length > 0),
    ]),
  ) as PastillesSwot;
}

/** Repère d'un processus non affiché d'après la synthèse groupée (décision du RSSI du 29/11/2026) : quadrants renseignés
    par ses fiches ou les lignes saisies de ses analyses ; nul si la synthèse n'est pas lue ou si son SWOT est vide (le
    rail retombe alors sur ses analyses : « aucune », nombre). */
export function pastillesSynthese(synthese: SwotSynthese | undefined, ref: string): PastillesSwot | null {
  const q = synthese?.processus.find((p) => p.ref === ref)?.quadrants;
  if (!q || !(q.S || q.W || q.O || q.T)) return null;
  return { S: q.S > 0, W: q.W > 0, O: q.O > 0, T: q.T > 0 };
}

/** Adresse d'un élément, avec le retour vers la page du SWOT (`?retour=`, chemin interne). */
export const lienAvecRetour = (lien: string, retour: string) =>
  `${lien}${lien.includes('?') ? '&' : '?'}${new URLSearchParams({ retour })}`;

export interface EditionSwot {
  quadrant: QuadrantSwot;
  index?: number;
  supprimer?: boolean;
}

/** L'index affiché ne compte pas les lignes vides. Préserver les autres lignes et leurs séparateurs. */
export function modifierSwot(
  data: Record<string, unknown>,
  { quadrant, index, supprimer }: EditionSwot,
  texte: string,
) {
  const champ = quadrant.field;
  const brut = data[champ] === undefined ? data[quadrant.key] : data[champ];
  const source = typeof brut === 'string' ? brut : elementsSwot(data, quadrant).join('\n');
  const valeur = texte.trim();
  if (index === undefined) {
    const fin = !source || source.endsWith('\n') ? '' : source.includes('\r\n') ? '\r\n' : '\n';
    return { ...data, [champ]: source + fin + valeur };
  }
  const lignes = source.split('\n');
  const rang = lignes.map((ligne, i) => (ligne.trim() ? i : -1)).filter((i) => i >= 0)[index];
  if (rang === undefined) return data;
  if (supprimer) lignes.splice(rang, 1);
  else lignes[rang] = valeur + (lignes[rang]?.endsWith('\r') ? '\r' : '');
  return { ...data, [champ]: lignes.join('\n') };
}
