import { Card, Group, Text } from '@mantine/core';

/** Bandeau de chiffres clés, une carte par chiffre : libellé, chiffre, précision (décision du RSSI du 08/12/2026). Les
    classes carte-chiffre* portent l'aspect « Verre » (verre-typo.css), sans dépendre de l'ordre des paragraphes. */
export function Chiffres({ items }: { items: { valeur: string | number; libelle: string; detail?: string }[] }) {
  return (
    <Group>
      {items.map((i) => (
        <Card key={i.libelle} withBorder padding="sm" className="carte-chiffre">
          <Text size="xs" c="dimmed" className="carte-chiffre__libelle">
            {i.libelle}
          </Text>
          <Text className="texte-appuye carte-chiffre__valeur" size="lg">
            {i.valeur}
          </Text>
          {i.detail && (
            <Text size="xs" className="carte-chiffre__detail">
              {i.detail}
            </Text>
          )}
        </Card>
      ))}
    </Group>
  );
}
