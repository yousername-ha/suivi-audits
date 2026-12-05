/* Rampe graduée des niveaux de risque du style « Verre » (critique Impeccable du 05/12/2026, constat F3) : deux niveaux
   voisins d'une matrice, d'une dalle ou d'une pastille se distinguent par leur clarté, pas seulement par leur teinte.
   La teinte de chaque niveau reste celle de la méthode (champ `color`, donnée de l'organisation) ; seule sa luminance est
   imposée par le rang du niveau dans l'échelle : contraste d'au moins 1,5:1 entre deux niveaux voisins (jusqu'à six
   niveaux) et d'au moins 3:1 entre le niveau le plus élevé et le fond, en mode sombre comme en mode clair, fond « Verre »
   ou bleu nuit. En sombre, le niveau monte du foncé vers le clair ; en clair, du clair vers le foncé. Le texte posé sur
   une case est blanc ou encre selon le meilleur contraste (4,5:1 au moins). Fonctions pures (aucun style en ligne : la
   couleur passe par un attribut SVG ou une classe, ADR 0006). */

import { contrast, luminance } from './tokens.ts';

export type ModeRampe = 'sombre' | 'clair';

const canaux = (hex: string): [number, number, number] =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];

/** Encre posée sur une case claire (contraste 4,5:1 au moins sur toute case dont la luminance dépasse 0,183). */
export const ENCRE_RAMPE = '#0b0d14';
export const BLANC_RAMPE = '#ffffff';

/** Bornes de la rampe, en luminance + 0,05 (l'unité du contraste) : jusqu'à quatre niveaux, puis jusqu'à six. Au-delà de
    six niveaux, l'écart entre voisins descend sous 1,5:1 (aucune rampe lisible ne tient : l'étiquette du niveau reste
    écrite). */
function bornes(niveaux: number, mode: ModeRampe): [number, number] {
  if (mode === 'sombre') return niveaux <= 4 ? [0.085, 0.33] : [0.065, 0.55];
  return niveaux <= 4 ? [0.85, 0.2] : [1.05, 0.13];
}
/** Zone où ni le blanc ni l'encre n'atteignent 4,5:1 : la cible en sort par le bord le plus proche. */
const ZONE: [number, number] = [0.2333, 0.2525];

/** Cran de la rampe commune à quatre crans (0 à 3) d'un niveau d'une échelle de quatre niveaux au plus : le plus faible
    au cran 0, le plus élevé au cran 3, le niveau du milieu d'une échelle à trois au cran 1. Même répartition que les
    quatre teintes de chaleur de la dalle « Niveau de risque » du tableau de bord (teinteNiveau, apps/web). */
export function cranRampe(rang: number, niveaux: number): 0 | 1 | 2 | 3 {
  if (niveaux <= 1 || rang >= niveaux - 1) return 3;
  if (rang <= 0) return 0;
  return niveaux === 3 ? 1 : (Math.min(2, 1 + Math.floor(((rang - 1) * 2) / (niveaux - 2))) as 1 | 2);
}

/** Luminance (+ 0,05) visée pour le niveau de rang `rang` (0 : le plus faible) d'une échelle de `niveaux` niveaux :
    jusqu'à quatre niveaux, l'un des quatre crans de la rampe commune ; au-delà, une rampe propre à l'échelle. */
export function cibleRampe(rang: number, niveaux: number, mode: ModeRampe): number {
  const [a, b] = bornes(niveaux, mode);
  const t = niveaux <= 4 ? cranRampe(rang, niveaux) / 3 : Math.min(1, Math.max(0, rang / (niveaux - 1)));
  let v = a * (b / a) ** t;
  if (v > ZONE[0] && v < ZONE[1]) v = v - ZONE[0] < ZONE[1] - v ? ZONE[0] : ZONE[1];
  return v;
}

/* Conversions HSL : la teinte et la saturation de la méthode sont gardées, seule la clarté est cherchée. */
function versHsl(hex: string): [number, number, number] {
  const [r, g, b] = canaux(hex);
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    l = (max + min) / 2,
    d = max - min;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function depuisHsl(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s,
    x = c * (1 - Math.abs(((h / 60) % 2) - 1)),
    m = l - c / 2;
  const [r, g, b] =
    h < 60
      ? [c, x, 0]
      : h < 120
        ? [x, c, 0]
        : h < 180
          ? [0, c, x]
          : h < 240
            ? [0, x, c]
            : h < 300
              ? [x, 0, c]
              : [c, 0, x];
  return `#${[r, g, b]
    .map((v) =>
      Math.round((v + m) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

/** Couleur de la teinte `couleur` dont la luminance + 0,05 vaut `cible` (recherche par dichotomie sur la clarté HSL,
    monotone à teinte et saturation fixées). */
export function aLuminance(couleur: string, cible: number): string {
  const [h, s] = versHsl(/^#[0-9a-f]{6}$/i.test(couleur) ? couleur : '#808080');
  let bas = 0,
    haut = 1;
  for (let i = 0; i < 30; i++) {
    const milieu = (bas + haut) / 2;
    if (luminance(depuisHsl(h, s, milieu)) + 0.05 < cible) bas = milieu;
    else haut = milieu;
  }
  return depuisHsl(h, s, (bas + haut) / 2);
}

/** Case ou pastille d'un niveau : fond gradué et texte lisible posé dessus. */
export function couleurRampe(
  couleur: string,
  rang: number,
  niveaux: number,
  mode: ModeRampe,
): { fond: string; texte: 'clair' | 'fonce' } {
  const fond = aLuminance(couleur, cibleRampe(rang, niveaux, mode));
  return { fond, texte: contrast(fond, BLANC_RAMPE) >= contrast(fond, ENCRE_RAMPE) ? 'clair' : 'fonce' };
}
