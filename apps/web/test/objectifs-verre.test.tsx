import { MantineProvider } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { expect, it, vi } from 'vitest';
import { ObjectifsProcessus } from '../src/pilotage/ObjectifsProcessus';

vi.mock(import('../src/session'), async (original) => ({
  ...(await original()),
  useStyleVerre: () => true,
  useCan: () => () => false,
}));

it.each(['objectif', 'processus', 'compacte', 'boites'] as const)(
  'Vue %s en lecture seule, sans indicateur fictif',
  (vue) => {
    const client = new QueryClient();
    client.setQueryData(['grc', 'demo', 'legacy-objectifs'], {
      objectives: [
        { id: 'OBJ1', name: 'Réduire les délais', processes: ['PR1'] },
        { id: 'OBJ2', name: 'Sensibiliser les équipes', processes: [] },
      ],
      processes: [
        { id: 'PR1', name: 'Assistance' },
        { id: 'PR2', name: 'Direction' },
      ],
      indicators: [
        { id: 'IND1', name: 'Temps de réponse', obj: 'OBJ1', dir: '<=', target: 3, processes: ['PR1', 'PR2'] },
      ],
    });
    client.setQueryData(
      ['grc', 'demo', 'legacy-objectifs', 'boites'],
      [{ ref: 'legacy:processes:PR1', actionsOuvertes: 2, risques: 1, series: 0 }],
    );
    const html = renderToStaticMarkup(
      <QueryClientProvider client={client}>
        <MantineProvider>
          <MemoryRouter>
            <ObjectifsProcessus smsi="demo" vue={vue} />
          </MemoryRouter>
        </MantineProvider>
      </QueryClientProvider>,
    );
    if (vue === 'processus' || vue === 'boites') {
      expect(html).toContain('Suivi du processus');
      expect(html).toContain('Actions ouvertes');
      expect(html.match(/class="vb-direct"/g)).toHaveLength(1);
      expect(html).not.toContain('boite-pilotage');
    } else {
      expect(html).not.toContain('Suivi du processus');
    }
    expect(html).toContain('vb-bilan');
    expect(html).toContain('Réduire les délais');
    expect(html).toContain('Sensibiliser les équipes');
    expect(html).toContain('Temps de réponse');
    expect(html).toContain('Aucun indicateur');
    expect(html.match(/<progress /g)).toHaveLength(1);
    expect(html).not.toContain('0/0');
    expect(html).not.toContain('+ Ajouter');
  },
);
