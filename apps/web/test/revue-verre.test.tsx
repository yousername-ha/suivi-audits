import { MantineProvider } from '@mantine/core';
import { ENTREES_REVUE } from '@suivi/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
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
