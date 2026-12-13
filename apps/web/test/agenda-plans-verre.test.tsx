import { MantineProvider } from '@mantine/core';
import { actionPlanVierge } from '@suivi/shared';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { Agenda } from '../src/pilotage/Plans';

const formation = { ...actionPlanVierge('formation', 'F1', ''), start: '2024-02-29', title: 'Atelier' };
const audit = {
  ...actionPlanVierge('audit', 'A1', ''),
  start: '2024-02-20',
  title: 'Contrôle',
  status: 'Réalisé' as const,
};
const rendu = (mois: number | null, filtre = 'all', modifier = false) =>
  renderToStaticMarkup(
    <MantineProvider>
      <Agenda
        annee={2024}
        mois={mois}
        filtre={filtre}
        choisir={() => {}}
        ouvrir={() => {}}
        occupe={false}
        ajouter={modifier ? () => {} : undefined}
        cocher={modifier ? async () => {} : undefined}
        d={{
          version: 1,
          annees: [2024],
          indicateurs: [],
          mesures: [],
          recurrences: [],
          plans: [formation, audit, { ...audit, id: 'A2', title: 'Retiré', status: 'Annulé' }],
        }}
      />
    </MantineProvider>,
  );
it('affiche la progression réelle du mois sans les actions annulées', () => {
  const h = rendu(null);
  expect(h).toContain('1 / 2 réalisé');
  expect(h).not.toContain('Retiré');
  expect(h).toContain('Réalisé · Contrôle');
  expect(h).toMatch(/type="checkbox"[^>]*disabled/);
});
it('permet de planifier le 29 février uniquement en écriture et filtre par type', () => {
  const h = rendu(1, 'formation', true);
  expect(h).toContain('Planifier le 29/02/2024');
  expect(h).not.toContain('Contrôle');
  expect(h).toContain('Atelier');
  expect(rendu(1)).not.toContain('Planifier le');
  expect(rendu(2)).not.toContain('Atelier');
});
