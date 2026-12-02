/* Explications d'écran (décision du RSSI du 02/12/2026, « moins de texte, moins de vide », style « Verre ») : hors du style
   « Verre », le paragraphe reste tel quel (rendu inchangé des styles « Sauge » et « Clair bleuté ») ; sous le style
   « Verre », il devient l'aide « ? » (APropos, data-aide), nommée par son libellé, dont le texte s'ouvre au clic. Rien
   n'est retiré : le texte reste atteignable. */
import { Group, Text, type TextProps } from '@mantine/core';
import { APropos } from '@suivi/ui';
import type { ReactNode } from 'react';
import { useStyleVerre } from '../session';

/** Paragraphe d'explication ; sous le style « Verre », aide « ? » à sa place. */
export function Explication({ libelle, children, ...texte }: TextProps & { libelle: string; children: ReactNode }) {
  if (useStyleVerre()) return <APropos label={libelle}>{children}</APropos>;
  return <Text {...texte}>{children}</Text>;
}

/** Titre de bloc suivi de son explication (texte discret) ; sous le style « Verre », l'aide « ? » se place à droite du
    titre. */
export function TitreExplique({
  titre,
  libelle,
  children,
}: {
  titre: ReactNode;
  libelle: string;
  children: ReactNode;
}) {
  if (useStyleVerre())
    return (
      <Group gap="xs" wrap="nowrap" className="titre-explique">
        {titre}
        <APropos label={libelle}>{children}</APropos>
      </Group>
    );
  return (
    <>
      {titre}
      <Text size="sm" c="dimmed">
        {children}
      </Text>
    </>
  );
}
