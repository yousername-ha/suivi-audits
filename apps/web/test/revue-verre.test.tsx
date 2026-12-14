import { MantineProvider } from '@mantine/core';
import { ENTREES_REVUE } from '@suivi/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { ListeRevue } from '../src/pilotage/ListeRevue';
import { PreparationRevue } from '../src/pilotage/PreparationRevue';

const autorisation = vi.hoisted(() => ({ modifier: false }));
vi.mock(import('../src/session'), async (original) => ({
  ...(await original()),
  useStyleVerre: () => true,
  useCan: () => () => autorisation.modifier,
}));

it.each([true, false])('affiche les dix points et respecte le droit de modification (%s)', (modifier) => {
  autorisation.modifier = modifier;
  const client = new QueryClient();
  client.setQueryData(['grc', 'demo', 'revue-entrees'], {
    precedente: null,
    entrees: ENTREES_REVUE.map((e, i) => ({ ...e, faits: i ? ['2 actions'] : [], aSaisir: !i })),
  });
  const html = renderToStaticMarkup(
    <MantineProvider>
      <QueryClientProvider client={client}>
        <PreparationRevue smsi="demo" onCreer={vi.fn()} />
      </QueryClientProvider>
    </MantineProvider>,
  );
  expect(html.match(/<details/g)).toHaveLength(10);
  expect(html).toContain('Aucun fait disponible');
  expect(html.includes('Préparer la revue')).toBe(modifier);
  client.clear();
});

it.each([true, false])('conserve les anciennes lignes sans découper les virgules, lecture seule %s', (readonly) => {
  const client = new QueryClient();
  const html = renderToStaticMarkup(
    <MantineProvider>
      <QueryClientProvider client={client}>
        <ListeRevue
          smsi="demo"
          label="Participants"
          participants
          value={'Camille, direction\r\nAlex, invité'}
          onChange={vi.fn()}
          readonly={readonly}
        />
      </QueryClientProvider>
    </MantineProvider>,
  );
  expect(html.match(/class="rd-ligne"/g)).toHaveLength(2);
  expect(html).toContain('Camille, direction');
  expect(html).toContain('Alex, invité');
  expect(html).not.toContain('<input');
  expect(html.includes('Ajouter un participant')).toBe(!readonly);
  expect(html.includes('Retirer Alex')).toBe(!readonly);
  client.clear();
});
