import { MantineProvider } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { expect, it, vi } from 'vitest';
import { FicheObjectif } from '../src/pilotage/FichesObjectifs';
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
        {
          id: 'IND1',
          name: 'Temps de réponse',
          obj: 'OBJ1',
          dir: '≤',
          target: 3,
          values: [{ date: '2026-01-01', v: 5 }],
          processes: ['PR1', 'PR2'],
        },
        {
          id: 'IND2',
          name: 'Satisfaction',
          obj: 'OBJ1',
          dir: '≥',
          target: 0.85,
          values: [{ date: '2026-01-01', v: 0.8 }],
        },
        {
          id: 'IND3',
          name: 'Seuil atteint',
          obj: 'OBJ1',
          dir: '≥',
          target: 0.85,
          values: [{ date: '2026-01-01', v: 0.85 }],
        },
        { id: 'IND4', name: 'Sans mesure', obj: 'OBJ1', dir: '≥', target: 0.85 },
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
    expect(html.match(/class="vb-mesure" data-resultat="ko"/g)).toHaveLength(2);
    expect(html).toContain('class="vb-mesure" data-resultat="ok"');
    expect(html).toContain('class="vb-mesure" data-resultat="na"');
    expect(html).toContain('data-bilan="ko"');
    expect(html).toContain('1/4 · Hors cible');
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

it.each([
  [80, 'ko', '0/1 · Hors cible'],
  [85, 'ok', '1/1 · Atteint'],
  [undefined, 'incomplet', '0/1 · À compléter'],
] as const)('Barre pour une mesure de %s et un minimum de 85', (v, bilan, libelle) => {
  const client = new QueryClient();
  client.setQueryData(['grc', 'demo', 'legacy-objectifs'], {
    objectives: [{ id: 'OBJ', name: 'Disponibilité' }],
    indicators: [
      {
        id: 'IND',
        name: 'Taux',
        obj: 'OBJ',
        dir: '≥',
        target: 85,
        values: v === undefined ? [] : [{ date: '2026-01-01', v }],
      },
    ],
  });
  const html = renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <MantineProvider>
        <MemoryRouter>
          <ObjectifsProcessus smsi="demo" vue="objectif" />
        </MemoryRouter>
      </MantineProvider>
    </QueryClientProvider>,
  );
  expect(html).toContain(`data-bilan="${bilan}"`);
  expect(html).toContain(libelle);
});

it.each([true, false])('affiche seulement les associations de la fiche avant ajout, modification %s', (modifiable) => {
  const client = new QueryClient();
  const html = renderToStaticMarkup(
    <MantineProvider theme={{ components: { Modal: { defaultProps: { withinPortal: false } } } }}>
      <QueryClientProvider client={client}>
        <FicheObjectif
          smsi="demo"
          objectif={{
            id: 'OBJ1',
            name: 'Réduire les délais',
            processes: ['PR1'],
            enjeux: ['Accueil'],
            plan: 'Former les équipes',
            resources: 'Deux jours',
            evaluation: 'Enquête',
          }}
          enjeuxConnus={['Accueil', 'Continuité']}
          processus={[
            { id: 'PR1', name: 'Assistance' },
            { id: 'PR2', name: 'Direction' },
          ]}
          indicateurs={[]}
          modifiable={modifiable}
          onClose={vi.fn()}
          onOpenIndicateur={vi.fn()}
        />
      </QueryClientProvider>
    </MantineProvider>,
  );
  expect(html).toContain('PR1 · Assistance');
  expect(html).not.toContain('PR2 · Direction');
  expect(html).toContain('Accueil');
  expect(html).not.toContain('Continuité');
  for (const texte of ['Former les équipes', 'Deux jours', 'Enquête']) expect(html).toContain(texte);
  for (const action of ['Associer un processus', 'Associer un enjeu', 'Ajouter une action', 'Dissocier PR1'])
    expect(html.includes(action)).toBe(modifiable);
  client.clear();
});
