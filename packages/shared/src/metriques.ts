/* Métriques, relevés et formules (ADR 0123). Trois notions distinctes, décidées par le RSSI le 31/12/2026 :
   - la métrique est un chiffre brut : un nom et une unité facultative ;
   - la tâche récurrente choisit les métriques à relever, saisies quand elle est déclarée réalisée ;
   - l'indicateur porte la formule sur ces métriques, et la cible.
   Règles pures, partagées par le serveur (seul juge) et par l'interface. Dans une formule enregistrée, une métrique est
   désignée par son identifiant entre accolades (« {id} ») : la renommer ne casse rien. */
import { z } from 'zod';
import { jourParis } from './heure-paris.js';

/** Nom sans crochets ni accolades : l'interface écrit « [Nom] » dans une formule. */
export const MetriqueBody = z
  .object({
    nom: z
      .string()
      .trim()
      .min(1, 'Donnez un nom à la métrique.')
      .max(120)
      .regex(/^[^[\]{}\p{Cc}]+$/u, 'Le nom ne peut contenir ni crochets ni accolades.'),
    unite: z
      .string()
      .trim()
      .max(20)
      .regex(/^[^[\]{}\p{Cc}\d]*$/u, 'L’unité ne peut contenir ni chiffre, ni crochets, ni accolades.')
      .default(''),
  })
  .strict();
export type MetriqueBody = z.infer<typeof MetriqueBody>;

export interface Metrique {
  id: string;
  nom: string;
  unite: string;
}
/** Une métrique du périmètre, qui la relève et qui s'en sert. */
export interface MetriqueDto extends Metrique {
  releves: number;
  /** Relevé le plus récent (date de l'échéance, AAAA-MM-JJ) ; null sans relevé. */
  dernier: { valeur: number; date: string } | null;
  /** Tâches récurrentes qui la relèvent ; vide : elle ne sera jamais remplie. */
  taches: { id: string; nom: string }[];
  indicateurs: { id: string; nom: string }[];
  cible: CibleSuivie | null;
}
/** Réponse de « Voir l'évolution » : tous les relevés d'une métrique, du plus ancien au plus récent. */
export interface EvolutionMetrique {
  points: { date: string; valeur: number }[];
}

/* ---------------------------------------------------------------- Cible à une date */

/** Cible chiffrée d'un indicateur : « au plus » ou « au moins ». */
export interface CibleChiffree {
  dir: '≤' | '≥';
  target: number;
}
/** Cible remplacée : elle juge encore les mesures antérieures à `avant` (AAAA-MM-JJ). */
export interface CiblePassee extends CibleChiffree {
  avant: string;
}
/** Cible d'une métrique : celle de l'indicateur dont la formule est cette seule métrique ; null sans un tel indicateur. */
export interface CibleSuivie extends CibleChiffree {
  ciblesPassees: CiblePassee[];
}
type AvecCible = Record<string, unknown>;
const chiffree = (x: AvecCible): CibleChiffree | null =>
  (x.dir === '≤' || x.dir === '≥') && typeof x.target === 'number' ? { dir: x.dir, target: x.target } : null;
const ciblesPassees = (x: AvecCible): CiblePassee[] =>
  (Array.isArray(x.ciblesPassees) ? (x.ciblesPassees as unknown[]) : []).flatMap((p) => {
    const o = (p ?? {}) as AvecCible;
    const c = chiffree(o);
    return c && typeof o.avant === 'string' ? [{ avant: o.avant, ...c }] : [];
  });
/** Cible chiffrée de l'indicateur, avec les cibles qu'elle a remplacées. */
export function cibleSuivie(ind: AvecCible): CibleSuivie | null {
  const c = chiffree(ind);
  return c && { ...c, ciblesPassees: ciblesPassees(ind) };
}
/** Cible qui juge une mesure à sa date. Choix provisoire (ADR 0123, 31/12/2026) : les mois passés gardent la cible en
    vigueur à leur date. Pour juger tout le passé avec la cible actuelle, rendre `chiffree(ind)` : c'est le seul endroit. */
export function cibleALaDate(ind: AvecCible, date: string): CibleChiffree | null {
  const passee = ciblesPassees(ind).find((p) => date < p.avant);
  return passee ? { dir: passee.dir, target: passee.target } : chiffree(ind);
}
export const horsCible = (c: CibleChiffree | null, v: number): boolean =>
  !!c && (c.dir === '≤' ? v > c.target : v < c.target);

/** Cibles passées d'un indicateur après sa modification. L'ancienne cible est gardée pour les mesures qui précèdent la
    dernière ; la dernière mesure, qui donne l'état de l'indicateur, suit la nouvelle. Changer la formule ou l'unité change ce
    qui est mesuré : l'historique repart de zéro. */
export function ciblesApres(avant: AvecCible, apres: AvecCible): CiblePassee[] {
  if ((avant.formule ?? '') !== (apres.formule ?? '') || (avant.unite ?? '') !== (apres.unite ?? '')) return [];
  const passees = ciblesPassees(avant);
  const [a, b] = [chiffree(avant), chiffree(apres)];
  if (!a || (b && a.dir === b.dir && a.target === b.target)) return passees;
  const dates = (Array.isArray(avant.values) ? (avant.values as AvecCible[]) : [])
    .filter((v) => v && typeof v === 'object' && !v.hist && typeof v.v === 'number' && typeof v.date === 'string')
    .map((v) => (v.date as string).slice(0, 10))
    .sort();
  const derniere = dates.at(-1);
  const debut = passees.at(-1)?.avant ?? '';
  // Aucune mesure antérieure jugée par cette cible : rien à garder.
  if (!derniere || !dates.some((d) => d < derniere && d >= debut)) return passees;
  return [...passees, { avant: derniere, ...a }];
}

/* ---------------------------------------------------------------- Valeurs */

/** Nombre à la française, avec son unité : « 1 250 », « 7,11 % ». */
export function formatNombreUnite(v: number, unite = ''): string {
  const n = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(v);
  return unite ? `${n}\u00a0${unite}` : n;
}

/** Valeur saisie d'une métrique : un nombre, avec ou sans séparateur de milliers et unité. « 1 250 » vaut 1250 ; un nombre
    suivi d'un autre texte est refusé au lieu d'être tronqué. */
export function lireReleve(saisie: string, unite = ''): { valeur: number } | { erreur: string } {
  let brut = saisie.trim();
  if (!brut) return { erreur: 'Saisissez une valeur.' };
  if (unite && brut.toLocaleLowerCase('fr').endsWith(unite.toLocaleLowerCase('fr')))
    brut = brut.slice(0, brut.length - unite.length).trim();
  const compact = brut.replace(/^\u2212/, '-').replace(/(?<=\d)[\s\u00a0\u202f](?=\d{3}(?!\d))/g, '');
  if (!/^[-+]?\d{1,15}(?:[.,]\d{1,10})?$/.test(compact))
    return { erreur: 'Un nombre est attendu (par exemple 1250 ou 12,5).' };
  return { valeur: Number(compact.replace(',', '.')) };
}

/** Date d'un relevé : jour de l'échéance à Paris, le même pour toutes les métriques relevées ensemble. */
export const dateReleve = (dueAt: unknown): string =>
  jourParis(typeof dueAt === 'string' && !Number.isNaN(Date.parse(dueAt)) ? new Date(dueAt) : new Date());

/* ---------------------------------------------------------------- Formule */

type Operateur = '+' | '-' | '*' | '/';
export type Expression =
  | { type: 'nombre'; valeur: number }
  | { type: 'metrique'; id: string }
  | { type: 'operation'; operateur: Operateur; gauche: Expression; droite: Expression };

export const FORMULE_MAX = 1000;
const ELEMENTS = /\{[^{}]*\}|\d+(?:[.,]\d+)?|\S/g;

/** Lit une formule : nombres, métriques, + - * / et parenthèses. L'erreur est écrite pour la personne qui la saisit. */
export function lireFormule(formule: string): { expression: Expression } | { erreur: string } {
  if (formule.length > FORMULE_MAX) return { erreur: 'La formule est trop longue.' };
  const elements = formule.match(ELEMENTS) ?? [];
  let k = 0;
  const refuser = (message: string): never => {
    throw new SyntaxError(message);
  };
  const base = (): Expression => {
    const e = elements[k++];
    if (e === undefined) return refuser('La formule est incomplète.');
    if (e === '(') {
      const x = somme();
      if (elements[k++] !== ')') refuser('Il manque une parenthèse fermante.');
      return x;
    }
    if (e === '-') return { type: 'operation', operateur: '*', gauche: { type: 'nombre', valeur: -1 }, droite: base() };
    if (e.length > 2 && e.startsWith('{')) return { type: 'metrique', id: e.slice(1, -1) };
    if (/^\d/.test(e)) return { type: 'nombre', valeur: Number(e.replace(',', '.')) };
    return refuser(
      /^[()+*/]$/.test(e)
        ? `« ${e} » est mal placé dans la formule.`
        : `« ${e} » n’est pas reconnu : une formule contient des métriques, des nombres et + - * / ( ).`,
    );
  };
  const suite = (operateurs: string, suivant: () => Expression) => (): Expression => {
    let x = suivant();
    while (k < elements.length && operateurs.includes(elements[k]!))
      x = { type: 'operation', operateur: elements[k++] as Operateur, gauche: x, droite: suivant() };
    return x;
  };
  const produit = suite('*/', base);
  const somme: () => Expression = suite('+-', produit);
  try {
    const expression = somme();
    if (k < elements.length)
      refuser(
        elements[k] === ')'
          ? 'Il y a une parenthèse fermante en trop.'
          : 'Il manque un opérateur entre deux éléments de la formule.',
      );
    if (!metriquesDe(expression).length) refuser('La formule doit utiliser au moins une métrique.');
    return { expression };
  } catch (e) {
    if (e instanceof SyntaxError) return { erreur: e.message };
    throw e;
  }
}

/** Identifiants des métriques d'une formule, sans doublon, dans l'ordre d'apparition. */
export function metriquesDe(x: Expression): string[] {
  if (x.type === 'nombre') return [];
  if (x.type === 'metrique') return [x.id];
  return [...new Set([...metriquesDe(x.gauche), ...metriquesDe(x.droite)])];
}

/** Résultat pour un jeu de valeurs ; null si une valeur manque ou en cas de division par zéro. Arrondi au milliardième,
    pour que 0,1 + 0,2 atteigne une cible de 0,3. */
export function evaluerFormule(x: Expression, valeurs: ReadonlyMap<string, number>): number | null {
  const calcul = (e: Expression): number => {
    if (e.type === 'nombre') return e.valeur;
    if (e.type === 'metrique') return valeurs.get(e.id) ?? NaN;
    const a = calcul(e.gauche),
      b = calcul(e.droite);
    return e.operateur === '+' ? a + b : e.operateur === '-' ? a - b : e.operateur === '*' ? a * b : b ? a / b : NaN;
  };
  const v = calcul(x);
  return Number.isFinite(v) ? Math.round(v * 1e9) / 1e9 : null;
}

export interface Releve {
  metriqueId: string;
  date: string;
  valeur: number;
}
/** Un point par date où toutes les métriques de la formule ont un relevé. `releves` est lu dans l'ordre donné : à date
    égale, le dernier l'emporte. */
export function serieFormule(x: Expression, releves: readonly Releve[]): { date: string; valeur: number }[] {
  const parDate = new Map<string, Map<string, number>>();
  for (const r of releves) {
    const v = parDate.get(r.date) ?? new Map<string, number>();
    parDate.set(r.date, v.set(r.metriqueId, r.valeur));
  }
  return [...parDate]
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([date, valeurs]) => {
      const valeur = evaluerFormule(x, valeurs);
      return valeur === null ? [] : [{ date, valeur }];
    });
}

/** Unité déduite de la formule et mélanges douteux. Les alertes n'empêchent pas d'enregistrer. */
export function uniteFormule(x: Expression, uniteDe: (id: string) => string): { unite: string; alertes: string[] } {
  const alertes: string[] = [];
  const nom = (u: string) => (u ? `« ${u} »` : '« sans unité »');
  // null : nombre écrit dans la formule, qui ne porte aucune unité.
  const lire = (e: Expression): string | null => {
    if (e.type === 'nombre') return null;
    if (e.type === 'metrique') return uniteDe(e.id);
    const a = lire(e.gauche),
      b = lire(e.droite);
    if (e.operateur === '+' || e.operateur === '-') {
      if (a !== null && b !== null && a !== b)
        alertes.push(
          `Vous ${e.operateur === '+' ? 'additionnez' : 'soustrayez'} ${nom(a)} et ${nom(b)} : le résultat n’aura pas de sens.`,
        );
      return a ?? b;
    }
    if (a === null) return e.operateur === '/' && b ? `1/${b}` : b;
    if (b === null) return a;
    if (e.operateur === '/') return a === b ? '' : b === '' ? a : `${a || 'nombre'}/${b}`;
    if (a && b) alertes.push(`Vous multipliez ${nom(a)} par ${nom(b)} : vérifiez que c’est voulu.`);
    return a || b;
  };
  const cent = (e: Expression) => e.type === 'nombre' && e.valeur === 100;
  const rapport = (e: Expression) => e.type === 'operation' && e.operateur === '/';
  const pourcentage =
    x.type === 'operation' &&
    ((x.operateur === '*' && ((rapport(x.gauche) && cent(x.droite)) || (cent(x.gauche) && rapport(x.droite)))) ||
      (x.operateur === '/' &&
        x.gauche.type === 'operation' &&
        x.gauche.operateur === '*' &&
        (cent(x.gauche.gauche) || cent(x.gauche.droite))));
  const unite = lire(x) ?? '';
  return { unite: unite === '' && pourcentage ? '%' : unite, alertes: [...new Set(alertes)] };
}

/** Formule enregistrée → texte lisible : « [Exploitables] / [Total] * 100 ». */
export const formuleLisible = (formule: string, metriques: readonly Metrique[]): string =>
  formule.replace(
    /\{([^{}]*)\}/g,
    (_, id: string) => `[${metriques.find((m) => m.id === id)?.nom ?? 'métrique supprimée'}]`,
  );
/** Texte saisi → formule à enregistrer ; un nom inconnu est signalé. */
export function coderFormule(texte: string, metriques: readonly Metrique[]): { formule: string } | { erreur: string } {
  let inconnu = '';
  const cle = (s: string) => s.trim().toLocaleLowerCase('fr');
  const formule = texte.trim().replace(/\[([^[\]]*)\]/g, (z, nom: string) => {
    const m = metriques.find((x) => cle(x.nom) === cle(nom));
    if (!m) inconnu ||= nom.trim();
    return m ? `{${m.id}}` : z;
  });
  return inconnu ? { erreur: `La métrique « ${inconnu} » n’existe pas dans ce périmètre.` } : { formule };
}
