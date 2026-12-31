/* Typographie française des textes affichés (critique Verre, 11/12/2026) : nombres et pluriels accordés (constat F36, plus de
   « (s) » ni de « 1 incidents »), pourcentages au seul format français (constat F67 : « 60 % » avec une espace fine insécable,
   jamais « 60% ») et date du jour en jj/mm/aaaa, sans heure par défaut (constat F38). Fonctions pures, sans
   dépendance, pour l'interface et le serveur. */
import { jourParis } from './heure-paris.js';

const NOMBRE = new Intl.NumberFormat('fr-FR');

/** Nombre au format français : milliers séparés par une espace fine insécable, virgule décimale (« 1 234,5 »). */
export const nombreFr = (n: number): string => NOMBRE.format(n);

/** Forme du mot accordée au nombre : singulier pour 0 et 1 (règle française), pluriel à partir de 2. Le pluriel par défaut
    ajoute un « s » ; le donner pour les autres formes (« nouveau » → « nouveaux », « risque critique » → « risques
    critiques »). */
export const accord = (n: number, un: string, plusieurs = `${un}s`): string => (Math.abs(n) >= 2 ? plusieurs : un);

/** Nombre suivi du mot accordé : « 0 incident », « 1 incident », « 2 incidents », « 1 234 machines ». */
export const pluriel = (n: number, un: string, plusieurs = `${un}s`): string =>
  `${nombreFr(n)} ${accord(n, un, plusieurs)}`;

const POURCENTS = new Map<number, Intl.NumberFormat>();

/** Pourcentage au format français, pour une valeur exprimée en pour cent (60 → « 60 % »), arrondie à `decimales` chiffres
    après la virgule (0 par défaut). Le nombre vient de `Intl.NumberFormat` ; l'espace avant « % » est toujours une espace
    fine insécable (U+202F), quelle que soit la version des données de langue du navigateur ou du serveur (certaines donnent
    une espace insécable pleine). */
export function pourcentage(valeur: number, decimales = 0): string {
  let f = POURCENTS.get(decimales);
  if (!f) {
    f = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: decimales });
    POURCENTS.set(decimales, f);
  }
  return `${f.format(valeur)}\u202f%`;
}

/** Date seule au format jj/mm/aaaa. Un jour « AAAA-MM-JJ » se lit tel quel (aucun fuseau, aucune heure par défaut) ; un
    instant ISO (avec heure) donne son jour civil à Paris. Vide si la valeur est absente ou illisible. */
export function jourFr(v: string | null | undefined): string {
  if (!v) return '';
  const jour = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (jour) return `${jour[3]}/${jour[2]}/${jour[1]}`;
  const d = new Date(v);
  if (!/^\d{4}-\d{2}-\d{2}T/.test(v) || Number.isNaN(d.getTime())) return '';
  return jourParis(d).split('-').reverse().join('/');
}
