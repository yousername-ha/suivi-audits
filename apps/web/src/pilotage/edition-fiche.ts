/* Fiche du fournisseur en style « Verre » : suivi des modifications non enregistrées (critique de la fenêtre, lot 1, décision
   du RSSI du 13/12/2026). Chaque partie de la fiche qui garde une saisie en mémoire (brouillon de la matrice RACI,
   formulaire de contact en cours) se signale ici ; la fiche en déduit le repère « Modifications non enregistrées » du pied,
   l'état du bouton « Enregistrer la fiche » et la confirmation demandée avant toute sortie. Hors de la fiche « Verre »
   (aucun fournisseur de contexte), les fonctions ne font rien : les autres styles ne changent pas.
   Lot 2 : une partie enregistrée par son propre bouton (contact en cours) porte un repère, que le pied affiche à la place
   de « Modifications non enregistrées » quand rien d'autre n'est à enregistrer. */
import { createContext, useContext, useEffect, useRef } from 'react';

/** Une partie de la fiche : modifiée ou non ; `enregistrer` si le bouton du pied l'enregistre (sinon, elle compte seulement
    pour la confirmation de sortie) ; `valide` faux si sa saisie ne peut pas être enregistrée en l'état. */
export interface PartieModifiable {
  modifie: boolean;
  valide: boolean;
  enregistrer?: () => Promise<boolean>;
  /** Repère affiché au pied tant que la partie est modifiée (« Contact en cours de saisie »). */
  repere?: string;
}
export interface EditionFiche {
  signaler: (cle: string, partie: PartieModifiable | null) => void;
  /** Lance une action qui quitte la fenêtre, après confirmation s'il reste des modifications non enregistrées. */
  quitter: (action: () => void) => void;
  /** Vrai s'il reste des modifications non enregistrées dans la fiche. */
  modifiee: boolean;
}
export const EditionFicheContext = createContext<EditionFiche | null>(null);

/** Garde de sortie de la fiche « Verre » (null ailleurs). */
export const useEditionFiche = () => useContext(EditionFicheContext);

/** Signale l'état d'une partie de la fiche tant que le composant est affiché ; retire la partie à sa disparition. */
export function useSignalerModification(
  cle: string,
  modifie: boolean,
  {
    valide = true,
    enregistrer,
    repere,
  }: { valide?: boolean; enregistrer?: () => Promise<boolean>; repere?: string } = {},
) {
  const edition = useEditionFiche();
  const signaler = edition?.signaler;
  // La fonction d'enregistrement change à chaque rendu : elle est lue au moment du clic, sans nouveau signalement.
  const ref = useRef(enregistrer);
  useEffect(() => {
    ref.current = enregistrer;
  });
  const enregistrable = !!enregistrer;
  useEffect(() => {
    if (!signaler) return;
    signaler(cle, {
      modifie,
      valide,
      ...(enregistrable && { enregistrer: () => ref.current?.() ?? Promise.resolve(true) }),
      ...(repere && { repere }),
    });
  }, [signaler, cle, modifie, valide, enregistrable, repere]);
  useEffect(() => (signaler ? () => signaler(cle, null) : undefined), [signaler, cle]);
}

/** État d'ensemble des parties signalées : modifiées, enregistrables par le pied, toutes valides, repères des saisies
    en cours. */
export function etatParties(parties: Readonly<Record<string, PartieModifiable>>) {
  const liste = Object.values(parties).filter((p) => p.modifie);
  return {
    modifiee: liste.length > 0,
    aEnregistrer: liste.filter((p) => !!p.enregistrer),
    valides: liste.every((p) => p.valide),
    reperes: liste.flatMap((p) => (p.repere ? [p.repere] : [])),
  };
}
