/* Module Vulnérabilités : petites règles de typographie et de langue des textes affichés (critique Verre, 11/12/2026). */

/** Espace fine insécable (U+202F), à l'intérieur des guillemets français. */
const FINE = ' ';

/** Constat F92 : guillemets français tenus à leur mot (« Silène, import de fichier ») : l'espace qui suit « et celle qui
    précède » deviennent des espaces fines insécables, pour qu'aucun guillemet ne reste seul en fin ou en début de ligne. */
export function guillemetsInsecables(texte: string): string {
  return texte.replace(/«\s+/g, `«${FINE}`).replace(/\s+»/g, `${FINE}»`);
}

/** Lettres et signes propres au français écrit (accents, cédille, apostrophe typographique, guillemets, ligatures) et
    espace avant une ponctuation double, absents des textes en anglais des sources (intitulés de Tenable, de la NVD). */
const MARQUES_FRANCAIS = /[àâçéèêëîïôûùüÿœæ’«»]|\s[:;?!]/i;

/** Constat F108 : langue d'un texte repris d'une source. Les sources écrivent en anglais (Tenable, NVD), mais un intitulé
    peut être en français (constat saisi en français, jeu de démonstration) : un texte qui porte une marque du français
    n'est pas annoncé en anglais aux lecteurs d'écran (il garde la langue de la page). */
export function langueSource(texte: string | null | undefined): 'en' | undefined {
  return texte && !MARQUES_FRANCAIS.test(texte) ? 'en' : undefined;
}
