import { MantineProvider } from '@mantine/core';
import type { Synthese } from '@suivi/shared';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';
import { CartesPilotage } from '../src/components/Synthese';

const rendu = (s: Partial<Synthese>, autorise = true) =>
  renderToStaticMarkup(
    <MantineProvider>
      <MemoryRouter>
        <CartesPilotage s={s as Synthese} verre liens={{ pilotage: autorise, ecarts: false }} />
      </MemoryRouter>
    </MantineProvider>,
  );
it('affiche la mise en œuvre totale sur les seules exigences applicables', () => {
  const h = rendu({
    conformite: [
      { libelle: 'ISO', exigences: 10, applicables: 8, total: 6, partiel: 1, insuffisant: 1, nonRenseigne: 0 },
      { libelle: 'HDS', exigences: 2, applicables: 0, total: 0, partiel: 0, insuffisant: 0, nonRenseigne: 0 },
    ],
  } as unknown as Synthese);
  expect(h).toMatch(/75\s*%/);
  expect(h).toContain('Non applicable');
  expect(h).not.toMatch(/NaN|Infinity/);
  expect(h).toContain('href="/pilotage/applicabilite"');
});
it('indique le nombre réalisé sur le total et respecte les droits de navigation', () => {
  const s = {
    plans: { annee: 2026, types: [{ libelle: 'Formation', realises: 2, aVenir: 1, enRetard: 1 }] },
  } as unknown as Synthese;
  expect(rendu(s)).toContain('2 / 4');
  expect(rendu(s)).toContain('En retard 1');
  expect(rendu(s, false)).not.toContain('href=');
  expect(rendu({})).not.toContain('sp-barres');
});
