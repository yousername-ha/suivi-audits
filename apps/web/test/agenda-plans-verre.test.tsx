import { MantineProvider } from '@mantine/core';
import { actionPlanVierge } from '@suivi/shared';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { Agenda, FichesPlans, LecturePlan } from '../src/pilotage/Plans';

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

const fiches = (filtre = 'all', annee?: number) =>
  renderToStaticMarkup(
    <MantineProvider>
      <FichesPlans
        filtre={filtre}
        annee={annee}
        ouvrir={() => {}}
        occupe={false}
        plans={[
          { ...formation, planned: '6', attended: '5', duration: '7 h' },
          { ...audit, items: ['A1', 'A2'], auditor: 'Cabinet fictif' },
          { ...actionPlanVierge('sensi', 'S1', ''), participation: '82,5 %', success: 'Non mesuré', title: 'Campagne' },
          {
            ...actionPlanVierge('exo', 'E1', ''),
            start: '2025-03-10',
            status: 'Annulé',
            title: 'Restauration',
            findings: ['EC1'],
          },
        ]}
      />
    </MantineProvider>,
  );

it('conserve les fiches sans date et la sélection annuelle, avec les mesures propres au plan', () => {
  const h = fiches('all', 2024);
  expect(h).toContain('À programmer');
  expect(h).toContain('Cabinet fictif');
  expect(h).toContain('5 / 6');
  expect(h).toContain('7 h');
  expect(h).not.toContain('Restauration');
  expect(fiches('exo')).toContain('Restauration');
  expect(fiches('exo')).toMatch(/type="checkbox"[^>]*disabled/);
});
it('présente les taux sans convertir les données absentes ou textuelles en zéro', () => {
  const h = fiches('sensi');
  expect(h).toContain('Non mesuré');
  expect(h).toContain('value="82.5"');
  expect(h.match(/<progress/g)).toHaveLength(1);
  expect(h).not.toContain('Atelier');
  expect(fiches('formation', 2025)).toContain('Aucune action');
});

it('présente la formation et sa preuve sans champ de saisie ni commande de suppression', () => {
  const h = renderToStaticMarkup(
    <MantineProvider>
      <LecturePlan
        p={{ ...formation, attended: '5', planned: '6', proof: 'https://example.org/attestation' }}
        d={{ version: 1, annees: [], mesures: [], indicateurs: [], plans: [], recurrences: [] }}
      />
    </MantineProvider>,
  );
  expect(h).toContain('5 / 6');
  expect(h).toContain('29/02/2024');
  expect(h).toContain('href="https://example.org/attestation"');
  expect(h).not.toMatch(/<input|<textarea|<button|Supprimer|Notes/);
});
