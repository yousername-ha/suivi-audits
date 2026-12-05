/* Rampe graduée des niveaux de risque (critique du 05/12/2026, constat F3) : mode de la rampe dans le style « Verre »
   (sombre ou clair, fond « Verre » ou bleu nuit), null dans les autres styles, qui gardent les couleurs de la méthode
   telles quelles. Voir packages/ui/src/rampe-niveaux.ts. */
import { useComputedColorScheme } from '@mantine/core';
import type { ModeRampe } from '@suivi/ui';
import { useStyleVerre } from '../session';

export function useRampeVerre(): ModeRampe | null {
  const verre = useStyleVerre();
  const schema = useComputedColorScheme('light');
  return verre ? (schema === 'dark' ? 'sombre' : 'clair') : null;
}
