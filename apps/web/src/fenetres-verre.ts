/* Essai des fenêtres et icônes « verre 2 » de la refonte Verre (décision du RSSI du 29/11/2026, branche refonte-verre) :
   un bouton de l'en-tête, à côté de la goutte du fond bleu nuit (fond-verre.ts), bascule entre le rendu actuel et le
   nouveau rendu sur toute la plateforme, pour comparer : fenêtres en bleu nuit profond à halos, blocs et champs teintés de
   bleu, icônes du menu et des en-têtes de fiche en tuiles de verre dépoli. Le choix est une commodité d'affichage propre
   au navigateur (stockage local), pas un réglage de l'instance ; il ne vaut qu'avec le style « Verre » en mode sombre
   (packages/ui/src/verre.css, attribut data-fenetres-verre de <html>). L'attribut data-fenetres est déjà pris par le
   style des fenêtres de l'instance (fenetres.ts, Plateforme > Apparence) : l'essai en porte un autre. */
import { useCallback, useEffect, useState } from 'react';

export type FenetresVerre = 'actuel' | 'verre2';

const CLE = 'suivi.verre.fenetres';

export function lireFenetres(stockage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): FenetresVerre {
  try {
    return stockage?.getItem(CLE) === 'verre2' ? 'verre2' : 'actuel';
  } catch {
    return 'actuel';
  }
}

export function ecrireFenetres(
  fenetres: FenetresVerre,
  stockage: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage,
) {
  try {
    stockage?.setItem(CLE, fenetres);
  } catch {
    /* Navigation privée ou stockage bloqué : le choix vaut pour la page ouverte seulement. */
  }
}

export function appliquerFenetres(html: HTMLElement, fenetres: FenetresVerre) {
  if (fenetres === 'verre2') html.dataset.fenetresVerre = 'verre2';
  else delete html.dataset.fenetresVerre;
}

export const fenetresSuivantes = (fenetres: FenetresVerre): FenetresVerre =>
  fenetres === 'verre2' ? 'actuel' : 'verre2';

/** Rendu choisi et bascule ; l'attribut de <html> suit le choix. */
export function useFenetresVerre(): [FenetresVerre, () => void] {
  const [fenetres, setFenetres] = useState<FenetresVerre>(() => lireFenetres());
  useEffect(() => appliquerFenetres(document.documentElement, fenetres), [fenetres]);
  const basculer = useCallback(
    () =>
      setFenetres((actuel) => {
        const suivant = fenetresSuivantes(actuel);
        ecrireFenetres(suivant);
        return suivant;
      }),
    [],
  );
  return [fenetres, basculer];
}
