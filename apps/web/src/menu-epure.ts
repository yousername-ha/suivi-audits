/* Essai du menu épuré de la refonte Verre (décision du RSSI du 30/11/2026, « Menu épuré », variante A, branche
   refonte-verre) : un bouton de l'en-tête, après celui des fenêtres et icônes en verre (fenetres-verre.ts), bascule entre le
   menu complet et un menu épuré, pour comparer. Au repos, seule la famille de la page garde son libellé, son compteur et
   ses destinations ; les autres entrées ne montrent que leur icône, à la même place, et le menu garde sa largeur. Le
   survol du menu ou le focus clavier dedans rend le menu complet. Le choix est une commodité d'affichage propre au
   navigateur (stockage local), pas un réglage de l'instance ; il ne vaut qu'avec le style « Verre » en mode sombre, sur
   ordinateur (packages/ui/src/verre.css, attribut data-menu-verre de <html>). */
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
