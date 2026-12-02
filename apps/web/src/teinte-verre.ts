/* Essai du style « Nuit technique » de la refonte Verre (décision du RSSI du 02/12/2026, branche refonte-verre) : un
   bouton de l'en-tête, à côté de la goutte du fond bleu nuit (fond-verre.ts), bascule toute la plateforme entre le style
   actuel et le style Nuit technique, pour comparer : fond bleu nuit, dalles en verre bleu pétrole, un seul accent
   sarcelle à la place du violet, coins modérés, titres en Barlow Semi Condensed, identifiants et chiffres en JetBrains
   Mono ; mode clair prévu. Le choix est une commodité d'affichage propre au navigateur (stockage local), pas un réglage
   de l'instance ; il ne vaut qu'avec le style « Verre », en mode sombre comme en mode clair
   (packages/ui/src/verre-nuit.css, attribut data-teinte de <html>). */
import { useCallback, useEffect, useState } from 'react';

export type TeinteVerre = 'actuelle' | 'nuit';

const CLE = 'suivi.verre.teinte';

export function lireTeinte(stockage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): TeinteVerre {
  try {
    return stockage?.getItem(CLE) === 'nuit' ? 'nuit' : 'actuelle';
  } catch {
    return 'actuelle';
  }
}

export function ecrireTeinte(
  teinte: TeinteVerre,
  stockage: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage,
) {
  try {
    stockage?.setItem(CLE, teinte);
  } catch {
    /* Navigation privée ou stockage bloqué : le choix vaut pour la page ouverte seulement. */
  }
}

export function appliquerTeinte(html: HTMLElement, teinte: TeinteVerre) {
  if (teinte === 'nuit') html.dataset.teinte = 'nuit';
  else delete html.dataset.teinte;
}

export const teinteSuivante = (teinte: TeinteVerre): TeinteVerre => (teinte === 'nuit' ? 'actuelle' : 'nuit');

/** Teinte choisie et bascule ; l'attribut de <html> suit le choix. */
export function useTeinteVerre(): [TeinteVerre, () => void] {
  const [teinte, setTeinte] = useState<TeinteVerre>(() => lireTeinte());
  useEffect(() => appliquerTeinte(document.documentElement, teinte), [teinte]);
  const basculer = useCallback(
    () =>
      setTeinte((actuelle) => {
        const suivante = teinteSuivante(actuelle);
        ecrireTeinte(suivante);
        return suivante;
      }),
    [],
  );
  return [teinte, basculer];
}
