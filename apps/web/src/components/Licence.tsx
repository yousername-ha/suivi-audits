/** Mention discrète commune à la connexion et à l’application, disponible sans privilège. */
import { Anchor, Group, Text } from '@mantine/core';

export function Licence() {
  return (
    <Group component="footer" gap="xs" justify="center" py="sm" aria-label="Licence et code source">
      <Text size="xs" c="dimmed">
        suivi-audits · © 2026 yousername-ha ·{' '}
        <Anchor href="/legal/LICENSE" size="xs" target="_blank" rel="noopener noreferrer">
          AGPL-3.0-only
        </Anchor>{' '}
        · sans garantie
      </Text>
      <Anchor href="/legal/AUTHORS.md" size="xs" target="_blank" rel="noopener noreferrer">
        Crédits
      </Anchor>
      <Anchor href="/legal/source.tgz" size="xs" download="suivi-audits-source.tgz">
        Code source
      </Anchor>
    </Group>
  );
}
