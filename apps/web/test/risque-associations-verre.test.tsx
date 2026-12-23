import { MantineProvider } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { ChampLien } from '../src/pilotage/Fields';
import { RISK_REF_KINDS } from '@suivi/shared';

it.each([true, false])('affiche les actifs associés et respecte la lecture seule (%s)', (readonly) => {
  const client = new QueryClient();
  const cibles = RISK_REF_KINDS.risk!.assetRefs!;
  client.setQueryData(['grc', 'demo', 'sources', 'cibles', cibles.join(','), ''], {
    items: [
      { ref: 'legacy:processes:PR1', name: 'Assistance' },
      { ref: 'legacy:processes:PR2', name: 'Direction' },
    ],
  });
  const html = renderToStaticMarkup(
    <MantineProvider>
      <QueryClientProvider client={client}>
        <ChampLien
          smsi="demo"
          f={{ key: 'assetRefs', label: 'Actifs ou processus concernés', type: 'refs', cibles }}
          ajout="Associer un actif ou un processus"
          value={['legacy:processes:PR1']}
          onChange={vi.fn()}
          readonly={readonly}
        />
      </QueryClientProvider>
    </MantineProvider>,
  );
  expect(html).toContain('Assistance');
  expect(html).not.toContain('Direction');
  expect(html.includes('Associer un actif ou un processus')).toBe(!readonly);
  expect(html.includes('Dissocier Assistance')).toBe(!readonly);
  client.clear();
});
