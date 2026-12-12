/* Focus sur le titre de la page ouverte (critique Verre, constat F24, 11/12/2026) : après une page choisie dans la
   recherche du menu, le curseur ne reste pas sur un champ vidé ni sur le corps du document ; il va sur le titre (h1) de la
   nouvelle page, que les lecteurs d'écran annoncent. Le titre reçoit tabindex="-1" : focalisable par le script, hors de
   l'ordre du clavier. Une page qui charge encore n'a pas de titre : on l'attend un moment. */

/** Délai avant la première tentative : une fenêtre qui se ferme (le tiroir du menu, sur téléphone) rend le focus à son
    bouton une dizaine de millisecondes après sa fermeture ; le titre passe après. */
export const DELAI_FOCUS_TITRE_MS = 30;
/** Attente maximale du titre d'une page encore en chargement. */
export const ATTENTE_TITRE_MS = 5000;

type Titre = Pick<HTMLElement, 'focus' | 'hasAttribute' | 'setAttribute'>;
type Zone = { querySelector(selecteur: string): Titre | null } & Partial<Pick<Node, 'nodeType'>>;

/** Place le focus sur le premier titre de niveau 1 de la zone principale, dès qu'il existe. Renvoie de quoi abandonner
    l'attente (nouvelle navigation, démontage). */
export function focaliserTitre(zone: Zone | null, attente = ATTENTE_TITRE_MS): () => void {
  if (!zone) return () => undefined;
  let fini = false;
  let observateur: MutationObserver | undefined;
  let limite: ReturnType<typeof setTimeout> | undefined;
  const arreter = () => {
    fini = true;
    observateur?.disconnect();
    clearTimeout(limite);
    clearTimeout(depart);
  };
  const essayer = () => {
    if (fini) return true;
    // Une fenêtre ouverte par la page (carte de Plateforme ou de Système, par exemple) a déjà pris le focus : le titre,
    // derrière elle, hors de son piège à focus, ne doit pas le lui reprendre (revue de code du 11/12/2026).
    if (typeof document !== 'undefined' && document.querySelector('[role="dialog"], [role="alertdialog"]')) {
      arreter();
      return true;
    }
    const titre = zone.querySelector('h1');
    if (!titre) return false;
    if (!titre.hasAttribute('tabindex')) titre.setAttribute('tabindex', '-1');
    titre.focus();
    arreter();
    return true;
  };
  // `arreter` ne s'appelle qu'une fois `depart` posé (dans son rappel, ou par l'appelant après le retour).
  const depart = setTimeout(() => {
    if (essayer()) return;
    if (typeof MutationObserver === 'undefined' || !zone.nodeType) return;
    observateur = new MutationObserver(() => void essayer());
    observateur.observe(zone as unknown as Node, { childList: true, subtree: true });
    limite = setTimeout(arreter, attente);
  }, DELAI_FOCUS_TITRE_MS);
  return arreter;
}
