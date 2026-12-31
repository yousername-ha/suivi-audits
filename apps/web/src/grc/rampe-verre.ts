/* Rampe graduée des niveaux de risque (critique du 05/12/2026, constat F3) : mode de la rampe selon le thème (sombre ou
   clair). Voir packages/ui/src/rampe-niveaux.ts. */
import { useComputedColorScheme } from '@mantine/core';
import { couleurRampe, type ModeRampe } from '@suivi/ui';

export function useRampeVerre(): ModeRampe {
  return useComputedColorScheme('light') === 'dark' ? 'sombre' : 'clair';
}

/** Palette de présentation sans modifier les niveaux de la méthode publiée. */
export function niveauxAffiches<T extends { color: string }>(niveaux: readonly T[], mode: ModeRampe) {
  return niveaux.map((n, rang) => ({ ...n, color: couleurRampe(n.color, rang, niveaux.length, mode).fond }));
}
