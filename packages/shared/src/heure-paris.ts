/* Jour et heure civils de Paris, fuseau de l'organisation, pour l'interface et le serveur (même résultat quel que soit le
   fuseau du navigateur ou du conteneur). Un `Date` désigne un instant : `toISOString()` en donne l'heure UTC, fausse d'une
   heure (hiver) ou de deux (été) pour « aujourd'hui » ou « maintenant » à Paris. Fondé sur `Intl.DateTimeFormat`, sans
   dépendance. */

/** Fuseau des jours et heures civils de l'organisation. */
export const FUSEAU_PARIS = 'Europe/Paris';

const FORMAT = new Intl.DateTimeFormat('en-CA', {
  timeZone: FUSEAU_PARIS,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const parties = (d: Date): Record<string, string> => {
  if (Number.isNaN(d.getTime())) throw new RangeError('Date invalide.');
  return Object.fromEntries(FORMAT.formatToParts(d).map((p) => [p.type, p.value]));
};

/** Jour civil de Paris (AAAA-MM-JJ) de l'instant `d` (maintenant par défaut). Lève une `RangeError` si `d` est invalide. */
export function jourParis(d: Date = new Date()): string {
  const p = parties(d);
  return `${p.year}-${p.month}-${p.day}`;
}

/** Date et heure civiles de Paris de l'instant `d` (maintenant par défaut), au format d'un champ « datetime-local »
    (AAAA-MM-JJThh:mm, sans fuseau). Lève une `RangeError` si `d` est invalide. */
export function maintenantLocalParis(d: Date = new Date()): string {
  const p = parties(d);
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** Valeur d'un champ « date et heure » (`datetime-local`, AAAA-MM-JJThh:mm, heure de Paris) pour un instant ISO enregistré
    en UTC ; vide si la valeur est absente ou invalide (critique Verre, constat F7 : la saisie n'est plus en UTC). */
export function champDateHeureParis(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : maintenantLocalParis(d);
}

/** Instant ISO (UTC) d'une saisie « date et heure » lue à l'heure de Paris (AAAA-MM-JJThh:mm) ; null si la saisie est vide
    ou invalide. Réciproque de `champDateHeureParis`. Aux changements d'heure, l'heure en double (2 h à 3 h, fin octobre) est
    lue à l'heure d'hiver et l'heure qui n'existe pas (2 h à 3 h, fin mars) une heure plus tard. */
export function instantDepuisChampParis(valeur: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(valeur);
  if (!m) return null;
  const naif = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
  if (!Number.isFinite(naif) || new Date(naif).toISOString().slice(0, 16) !== valeur) return null;
  // Décalage de Paris (1 h ou 2 h) à l'instant cherché : deux passes suffisent autour d'un changement d'heure.
  const decalage = (t: number) => {
    const p = parties(new Date(t));
    return Date.UTC(+p.year!, +p.month! - 1, +p.day!, +p.hour!, +p.minute!) - t;
  };
  let t = naif - decalage(naif);
  t = naif - decalage(t);
  return new Date(t).toISOString();
}

/** Valeur d'un champ « date » (AAAA-MM-JJ) : un jour se garde tel quel, un instant ISO donne son jour civil à Paris (et non
    son jour UTC, faux d'un jour entre minuit et 1 h ou 2 h à Paris) ; vide sinon. */
export function jourDuChamp(v: unknown): string {
  if (typeof v !== 'string' || !v) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  const d = new Date(v);
  return /^\d{4}-\d{2}-\d{2}T/.test(v) && !Number.isNaN(d.getTime()) ? jourParis(d) : '';
}

/** Dernière milliseconde du jour civil `jour` (AAAA-MM-JJ) à Paris, en instant ISO (UTC) : borne « état au … » d'une date
    saisie. Null si le jour est invalide. */
export function finDuJourParis(jour: string): string | null {
  const debut = instantDepuisChampParis(`${jour}T23:59`);
  return debut === null ? null : new Date(Date.parse(debut) + 59_999).toISOString();
}
