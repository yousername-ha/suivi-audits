/* Essais retirés de la refonte Verre (décision du RSSI du 06/12/2026 : seule la teinte « Verre violet » est gardée, en
   mode clair comme en mode sombre). La teinte « Nuit technique » (clé suivi.verre.teinte, attribut data-teinte de <html>)
   et le fond « bleu nuit » (clé suivi.verre.fond, attribut data-fond de <html>) n'existent plus : un navigateur qui avait
   gardé l'un de ces choix les oublie au démarrage (main.tsx, avant le premier rendu, sans script en ligne : ADR 0006) et
   retombe sur Verre violet. Aucune autre clé n'est touchée (fenêtres et menu épuré restent à l'essai). */

/** Clés du stockage local des deux essais retirés. */
export const CLES_ESSAIS_RETIRES = ['suivi.verre.teinte', 'suivi.verre.fond'] as const;

/** Efface les clés des essais retirés et les attributs qu'ils posaient sur <html>. Sans effet si le stockage est
    bloqué (navigation privée) : plus rien ne lit ces clés. */
export function oublierEssaisRetires(
  html: Pick<HTMLElement, 'removeAttribute'> | undefined = globalThis.document?.documentElement,
  stockage: Pick<Storage, 'removeItem'> | undefined = globalThis.localStorage,
) {
  for (const cle of CLES_ESSAIS_RETIRES) {
    try {
      stockage?.removeItem(cle);
    } catch {
      /* Stockage bloqué : rien à effacer. */
    }
  }
  html?.removeAttribute('data-teinte');
  html?.removeAttribute('data-fond');
}
