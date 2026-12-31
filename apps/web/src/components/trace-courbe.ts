/* Tracé des courbes de métriques et d'indicateurs (ADR 0123) : calculs purs, sans React ni DOM. Repris du prototype vu avec
   le RSSI le 31/12/2026 : tracé lissé de la dalle Incidents, axe qui part de zéro, rouge coupé exactement au seuil, pic isolé
   sorti de l'échelle. Les valeurs sont celles qu'on affiche (un taux vaut 88, avec l'unité « % »). */
import { formatNombreUnite, horsCible, type CibleChiffree } from '@suivi/shared';

export interface PointCourbe {
  date: string;
  v: number;
}
export interface Echelle {
  bas: number;
  haut: number;
  graduations: number[];
}

/** Un pic isolé (plus de 4 fois le niveau habituel et la cible) sort de l'échelle au lieu d'écraser le reste. */
const FOIS_PIC = 4;
export function echelle(valeurs: readonly number[], unite: string, cibles: readonly number[] = []): Echelle {
  const tri = [...valeurs].sort((a, b) => a - b);
  const repere = Math.max(tri[(tri.length - 1) >> 1] ?? 0, ...cibles);
  const sages = valeurs.filter((v) => v <= repere * FOIS_PIC);
  return bornes([...(repere > 0 && sages.length > 1 ? sages : valeurs), ...cibles], unite);
}
/** L'axe part de zéro, sauf pour des pourcentages resserrés, où ses graduations montrent son départ. */
function bornes(valeurs: readonly number[], unite: string): Echelle {
  const max = Math.max(...valeurs, 0),
    min = valeurs.length ? Math.min(...valeurs) : 0;
  const resserre = unite === '%' && min > max * 0.6;
  const etendue = (resserre ? max - min : max - Math.min(min, 0)) || (resserre ? 3 : 1);
  const p = 10 ** Math.floor(Math.log10(etendue / 3));
  const pas = [1, 2, 2.5, 5, 10].map((x) => x * p).find((x) => x >= etendue / 3 - 1e-9 * p) ?? 10 * p;
  const net = (x: number) => Number(x.toPrecision(12));
  const plancher = (x: number) => net(Math.floor(x / pas + 1e-9) * pas);
  let bas = resserre ? plancher(min) : plancher(Math.min(min, 0));
  let haut = net(Math.ceil(max / pas - 1e-9) * pas);
  if (resserre && min - bas < pas * 0.3) bas = net(bas - pas);
  if (haut <= bas) haut = net(bas + pas);
  if (resserre && max <= 100) haut = Math.min(haut, 100);
  const graduations: number[] = [];
  for (let k = 0; net(bas + k * pas) <= haut; k++) graduations.push(net(bas + k * pas));
  return { bas, haut, graduations };
}

export interface Cadre {
  largeur: number;
  hauteur: number;
  marge: { gauche: number; droite: number; haut: number; bas: number };
  /** Écart minimal entre deux dates écrites sous la courbe. */
  ecartDates: number;
}
export interface PointTrace extends PointCourbe {
  x: number;
  y: number;
  hors: boolean;
  /** Au-dessus de l'échelle : marqué d'une flèche et de sa valeur. */
  pic: boolean;
  cible: CibleChiffree | null;
}
export interface Trace {
  echelle: Echelle;
  graduations: { v: number; y: number }[];
  points: PointTrace[];
  ligne: string;
  aire: string;
  /** Bandes verticales : la courbe y est entièrement dans la cible, ou entièrement hors cible. */
  tranches: { x: number; largeur: number; hors: boolean }[];
  /** Un segment par cible en vigueur, et la zone où cette cible est manquée. */
  seuils: { x1: number; x2: number; y: number; target: number; zone: { y: number; hauteur: number } }[];
  dates: { x: number; texte: string }[];
}

const JOUR = 864e5;
const temps = (d: string) => Date.parse(`${d}T00:00:00Z`) / JOUR;
const rond = (n: number) => Math.round(n * 10) / 10;
/** Abscisse sur la courbe lissée entre deux points d'écart `dx`, au paramètre `t` ; l'ordonnée y suit t²(3 − 2t). */
const avance = (dx: number, t: number) => dx * (1.5 * (1 - t) ** 2 * t + 1.5 * (1 - t) * t * t + t ** 3);

export function tracer(
  serie: readonly PointCourbe[],
  unite: string,
  cibleDe: (date: string) => CibleChiffree | null,
  { largeur, hauteur, marge, ecartDates }: Cadre,
): Trace {
  const cibles = serie.map((p) => cibleDe(p.date));
  const e = echelle(
    serie.map((p) => p.v),
    unite,
    cibles.flatMap((c) => (c ? [c.target] : [])),
  );
  const [gauche, droite, base] = [marge.gauche, largeur - marge.droite, hauteur - marge.bas];
  const t0 = serie.length ? temps(serie[0]!.date) : 0,
    duree = serie.length ? temps(serie.at(-1)!.date) - t0 : 0;
  const X = (k: number) =>
    duree ? gauche + ((temps(serie[k]!.date) - t0) / duree) * (droite - gauche) : (gauche + droite) / 2;
  const borne = (v: number) => Math.min(v, e.haut);
  const Y = (v: number) => marge.haut + ((e.haut - borne(v)) / (e.haut - e.bas)) * (base - marge.haut);
  const points = serie.map((p, k): PointTrace => {
    const cible = cibles[k]!;
    return { ...p, x: rond(X(k)), y: rond(Y(p.v)), hors: horsCible(cible, p.v), pic: p.v > e.haut, cible };
  });
  // Tangentes horizontales : la courbe ne dépasse jamais les deux mesures qu'elle relie.
  const ligne = points
    .map((p, k) => {
      const a = points[k - 1];
      if (!a) return `M${p.x} ${p.y}`;
      const m = rond((a.x + p.x) / 2);
      return `C${m} ${a.y} ${m} ${p.y} ${p.x} ${p.y}`;
    })
    .join(' ');
  const aire = points.length > 1 ? `${ligne} L${points.at(-1)!.x} ${base} L${points[0]!.x} ${base} Z` : '';

  // La cible change à mi-chemin entre deux mesures : chacune reste du côté de la sienne.
  const memeCible = (a: CibleChiffree | null, b: CibleChiffree | null) => a?.dir === b?.dir && a?.target === b?.target;
  const seuils: Trace['seuils'] = [];
  let debut = gauche;
  points.forEach((p, k) => {
    const suivant = points[k + 1];
    if (suivant && memeCible(p.cible, suivant.cible)) return;
    const fin = suivant ? (p.x + suivant.x) / 2 : droite;
    if (p.cible) {
      const y = rond(Y(p.cible.target));
      const zone = p.cible.dir === '≤' ? { y: marge.haut, hauteur: y - marge.haut } : { y, hauteur: base - y };
      seuils.push({ x1: rond(debut), x2: rond(fin), y, target: p.cible.target, zone });
    }
    debut = fin;
  });

  // Limite de couleur : l'endroit exact où la courbe lissée franchit le seuil.
  const limites: { x: number; hors: boolean }[] = points.length ? [{ x: 0, hors: points[0]!.hors }] : [];
  const noter = (x: number, hors: boolean) => {
    if (limites.at(-1)!.hors !== hors) limites.push({ x, hors });
  };
  for (let k = 1; k < points.length; k++) {
    const [a, b] = [points[k - 1]!, points[k]!];
    const [va, vb] = [borne(a.v), borne(b.v)];
    const valeur = (t: number) => va + (vb - va) * t * t * (3 - 2 * t);
    const change = !memeCible(a.cible, b.cible);
    for (const [cible, de, a1] of change
      ? ([
          [a.cible, 0, 0.5],
          [b.cible, 0.5, 1],
        ] as const)
      : ([[a.cible, 0, 1]] as const)) {
      const [avant, apres] = [horsCible(cible, valeur(de)), horsCible(cible, valeur(a1))];
      noter(a.x + avance(b.x - a.x, de), avant);
      if (avant === apres) continue;
      let [bas, haut] = [de, a1] as [number, number];
      for (let n = 0; n < 24; n++) {
        const t = (bas + haut) / 2;
        if (horsCible(cible, valeur(t)) === avant) bas = t;
        else haut = t;
      }
      noter(a.x + avance(b.x - a.x, haut), apres);
    }
  }
  const tranches = limites.map((l, k) => ({
    x: rond(l.x),
    largeur: rond((limites[k + 1]?.x ?? largeur) - l.x),
    hors: l.hors,
  }));

  const mois = new Set(serie.map((p) => p.date.slice(0, 7)));
  // Mois et année ; jour et mois quand deux mesures tombent dans le même mois.
  const parMois = mois.size === serie.length;
  const dates: Trace['dates'] = [];
  for (let k = points.length - 1; k >= 0; k--) {
    const { x, date } = points[k]!;
    if (dates.length && dates[0]!.x - x < ecartDates) continue;
    const [a, m, j] = date.split('-') as [string, string, string];
    dates.unshift({ x, texte: parMois ? `${m}/${a.slice(2)}` : `${j}/${m}` });
  }
  return {
    echelle: e,
    graduations: e.graduations.map((v) => ({ v, y: rond(Y(v)) })),
    points,
    ligne,
    aire,
    tranches,
    seuils,
    dates,
  };
}

export const dateLongue = (d: string) =>
  new Date(`${d}T00:00:00Z`)
    .toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    .replace(/^1 /, '1er ');
export const libelleSeuil = (c: CibleChiffree, unite: string) =>
  `${c.dir === '≤' ? 'au plus' : 'au moins'} ${formatNombreUnite(c.target, unite)}`;
/** « ▲ +60 », « ▼ −60 » ou « Stable ». */
export const ecartLisible = (avant: number, v: number) => {
  const d = v - avant;
  return d ? `${d > 0 ? '▲ +' : '▼ −'}${formatNombreUnite(Math.abs(d))}` : 'Stable';
};

/** Lignes de la bulle d'une mesure : cible atteinte ou non, écart depuis la précédente, sortie de l'échelle. */
export function detailsPoint(points: readonly PointTrace[], k: number, unite: string): string[] {
  const p = points[k]!,
    avant = points[k - 1];
  return [
    ...(p.cible ? [`Cible ${p.hors ? 'non atteinte' : 'atteinte'} (${libelleSeuil(p.cible, unite)})`] : []),
    ...(avant ? [`${ecartLisible(avant.v, p.v)} depuis le ${dateLongue(avant.date)}`] : []),
    ...(p.pic ? ['Pic isolé, au-dessus de l’échelle'] : []),
  ];
}
