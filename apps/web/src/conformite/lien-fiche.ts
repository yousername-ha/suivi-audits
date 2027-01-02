/* Adresses des fiches ouvertes depuis « Conformité prouvée » et « Fiche d'une mesure », avec le retour vers la page. */
import { useLocation } from 'react-router';
import { useCan } from '../session';
import { FICHES, type NatureFiche } from './chemin';

export function useLienFiche() {
  const can = useCan();
  const { pathname, search } = useLocation();
  const retour = pathname + search;
  /** Adresse de la fiche dans sa rubrique ; nulle si la personne ne peut pas ouvrir la rubrique. */
  const lien = (smsi: string, nature: NatureFiche, id: string) =>
    can(FICHES[nature].module, 'lire')
      ? `/pilotage/${FICHES[nature].rubrique}?${new URLSearchParams({ perimetre: smsi, ouvrir: id, retour }).toString()}`
      : null;
  /** Fiche de lecture d'une mesure (ADR 0129). */
  const mesure = (smsi: string, id: string) =>
    can('audit', 'lire') ? `/pilotage/mesures/${smsi}/${id}?${new URLSearchParams({ retour }).toString()}` : null;
  /** Trajectoire d'un risque (ADR 0130). */
  const risque = (smsi: string, id: string) =>
    can('pilotage', 'lire') ? `/pilotage/risques/${smsi}/${id}?${new URLSearchParams({ retour }).toString()}` : null;
  return Object.assign(lien, { mesure, risque });
}
