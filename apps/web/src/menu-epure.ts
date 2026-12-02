/* Essai du menu épuré de la refonte Verre, variante B (demande du RSSI du 02/12/2026, « il a beau être épuré, il reste
   ouvert en grand » ; planches MenuEpureB et MenuEpureBSurvol du 30/11/2026, branche refonte-verre ; remplace la variante A
   du 30/11/2026, qui gardait la largeur du menu). Un bouton de l'en-tête, après ceux des autres essais, bascule entre le
   menu complet et le menu épuré, pour comparer. Au repos, le menu devient un rail fin de 76 px (pictogramme de la marque,
   loupe, icônes centrées, famille de la page marquée, alertes en point sur l'icône, boutons de « Compte et
   administration » empilés, bascule du thème) et la page récupère la place ; le survol du rail ou le focus clavier dedans
   ouvre le menu complet par-dessus la page, sans la déplacer. Le choix est une commodité d'affichage propre au navigateur
   (stockage local), pas un réglage de l'instance ; il vaut avec le style « Verre », en mode sombre comme en mode clair, avec
   ou sans l'essai « Nuit technique », sur ordinateur (packages/ui/src/verre.css, attribut data-menu-verre de <html>). */
import { useCallback, useEffect, useState } from 'react';

export type MenuVerre = 'complet' | 'epure';

const CLE = 'suivi.verre.menu';

export function lireMenu(stockage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): MenuVerre {
  try {
    return stockage?.getItem(CLE) === 'epure' ? 'epure' : 'complet';
  } catch {
    return 'complet';
  }
}

export function ecrireMenu(menu: MenuVerre, stockage: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage) {
  try {
    stockage?.setItem(CLE, menu);
  } catch {
    /* Navigation privée ou stockage bloqué : le choix vaut pour la page ouverte seulement. */
  }
}

export function appliquerMenu(html: HTMLElement, menu: MenuVerre) {
  if (menu === 'epure') html.dataset.menuVerre = 'epure';
  else delete html.dataset.menuVerre;
}

export const menuSuivant = (menu: MenuVerre): MenuVerre => (menu === 'epure' ? 'complet' : 'epure');

/** Menu choisi et bascule ; l'attribut de <html> suit le choix. */
export function useMenuEpure(): [MenuVerre, () => void] {
  const [menu, setMenu] = useState<MenuVerre>(() => lireMenu());
  useEffect(() => appliquerMenu(document.documentElement, menu), [menu]);
  const basculer = useCallback(
    () =>
      setMenu((actuel) => {
        const suivant = menuSuivant(actuel);
        ecrireMenu(suivant);
        return suivant;
      }),
    [],
  );
  return [menu, basculer];
}
