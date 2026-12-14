import { MantineProvider } from '@mantine/core';
import { etapesAffichees } from '@suivi/shared';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { expect, it, vi } from 'vitest';
import { ListeEtapes } from '../src/parcours-iso/ListeEtapes';

vi.mock(import('../src/session'), async (original) => ({ ...(await original()), useCan: () => () => false }));

it.each([false, true])('Verre présente une seule fiche et les étapes du périmètre (HDS %s)', (hds) => {
  const etapes = etapesAffichees(hds);
  const html = renderToStaticMarkup(
    <MantineProvider>
      <MemoryRouter>
        <ListeEtapes verre hds={hds} smsi="demo" travaux={{}} onOuvrirEtape={vi.fn()} />
      </MemoryRouter>
    </MantineProvider>,
  );
  expect(html.match(/data-etape="/g)).toHaveLength(etapes.length);
  expect(html.match(/aria-current="step"/g)).toHaveLength(1);
  expect(html.match(/data-etape-fiche="/g)).toHaveLength(1);
  expect(html).toContain(`data-etape-fiche="${etapes[0]!.id}"`);
  expect(html).not.toContain('Ouvrir la fiche');
});
