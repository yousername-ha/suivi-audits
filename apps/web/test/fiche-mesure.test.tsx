/* « Fiche d'une mesure » (ADR 0129) : étape conseillée, effet d'un arrêt, et page selon les droits. Données fictives. */
import { MantineProvider } from '@mantine/core';
import { tenueMesure, type FicheMesure } from '@suivi/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FicheMesurePage } from '../src/conformite/FicheMesure';
import { conseil, exigencesPerdues, resume } from '../src/conformite/tenue';

const { permissions } = vi.hoisted(() => ({ permissions: new Set<string>() }));
vi.mock('../src/session', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useCan: () => (m: string, a: string) => permissions.has(`${m}:${a}`),
}));
beforeEach(() => {
  permissions.clear();
  for (const p of ['audit:lire', 'conformite:lire', 'ecarts:lire', 'pilotage:lire']) permissions.add(p);
});

const exigence = (id: string, x: Partial<FicheMesure['exigences'][number]> = {}) => ({
  ref: `requirement:f:1:${id}`,
  code: id,
  nom: 'Exigence fictive',
  referentiel: 'Référentiel fictif',
  etat: 'prouvee' as const,
  sansElle: 'declaree' as const,
  couverte: true,
  ...x,
});
const fiche = (x: Partial<FicheMesure> = {}): FicheMesure => ({
  id: 'm',
  nom: 'Revue des comptes',
  description: '',
  perimetre: { id: 's', nom: 'Site A' },
  porteur: '',
  miseEnOeuvre: 'in_place',
  tenue: tenueMesure(
    [
      { jour: '2026-12-10', issue: 'a_temps' },
      { jour: '2026-11-10', issue: 'a_temps' },
      { jour: '2026-10-10', issue: 'manquant' },
    ],
    '2027-01-02',
  ),
  taches: [
    {
      id: 't',
      nom: 'Revue mensuelle',
      frequence: 'Mensuel',
      active: true,
      prochaine: { id: 'o', le: '2027-01-10', enRetard: false },
    },
  ],
  controles: [],
  indicateurs: [],
  actions: [],
  exigences: [exigence('A.1'), exigence('A.2', { sansElle: 'prouvee' }), exigence('A.3', { couverte: false })],
  risques: [{ id: 'r', code: 'R03', nom: 'Risque fictif', niveau: 'Modéré' }],
  constats: [],
  partiel: false,
  peut: { modifier: true, planifier: true },
  ...x,
});
const controle = { id: 'c', nom: 'Contrôle', echeance: '2026-12-01', enRetard: true, resultat: '' };

describe('étape conseillée', () => {
  it('mettre en place, puis répondre au plus ancien retard, puis prévoir un contrôle', () => {
    expect(conseil(fiche({ miseEnOeuvre: 'planned' })).suite?.faire).toBe('modifier');
    const enRetard = { ...fiche().taches[0]!, prochaine: { id: 'o', le: '2026-12-20', enRetard: true } };
    expect(conseil(fiche({ taches: [enRetard], controles: [controle] })).suite).toMatchObject({
      nature: 'tache',
      id: 'o',
    });
    expect(conseil(fiche({ controles: [controle] })).suite).toMatchObject({ nature: 'controle', id: 'c' });
    expect(conseil(fiche({ taches: [] })).suite?.faire).toBe('planifier');
    expect(conseil(fiche({ taches: [{ ...fiche().taches[0]!, active: false, prochaine: null }] })).suite?.faire).toBe(
      'planifier',
    );
  });
  it('sinon, rien à faire avant la prochaine échéance', () => {
    expect(conseil(fiche())).toEqual({
      texte: 'Rien à faire pour l’instant. Prochain contrôle : « Revue mensuelle », le 10/01/2027.',
      suite: null,
    });
  });
});

describe('effet d’un arrêt', () => {
  it('compte les exigences dont l’état change, et n’estime pas les risques', () => {
    const f = fiche({ exigences: [exigence('A.1'), exigence('A.2', { sansElle: 'prouvee' })] });
    expect(exigencesPerdues(f).map((e) => e.code)).toEqual(['A.1']);
    expect(resume(f, true)).toBe(
      'Simulation : sans cette mesure, 1 exigence perdrait son état actuel et 1 risque serait à réapprécier. Rien n’est enregistré.',
    );
    expect(resume(fiche(), true)).toContain('2 exigences perdraient leur état actuel');
    expect(resume(fiche({ exigences: [], risques: [] }), true)).toContain('aucun état ne changerait');
  });
  it('en temps normal, dit ce que la mesure protège, sans compter une simple citation', () => {
    expect(resume(fiche(), false)).toBe('Cette mesure répond à 2 exigences et réduit 1 risque.');
    expect(resume(fiche({ exigences: [], risques: [] }), false)).toContain('n’est reliée à aucune exigence');
  });
});

describe('page', () => {
  const page = (x: Partial<FicheMesure> = {}, adresse = '/pilotage/mesures/s/m') => {
    const client = new QueryClient();
    client.setQueryData(['grc', 's', 'fiche-mesure', 'm'], fiche(x));
    return renderToStaticMarkup(
      <QueryClientProvider client={client}>
        <MantineProvider>
          <MemoryRouter initialEntries={[adresse]}>
            <Routes>
              <Route path="/pilotage/mesures/:smsi/:id" element={<FicheMesurePage />} />
            </Routes>
          </MemoryRouter>
        </MantineProvider>
      </QueryClientProvider>,
    );
  };
  it('tenue, détail par mois et liens vers chaque fiche', () => {
    const h = page();
    expect(h).toContain('66\u202f%');
    expect(h).toContain('Elle est fragile');
    expect(h).toContain('2 contrôles réalisés à temps sur 3 attendus depuis 12 mois.');
    expect(h).toContain('octobre 2026 : 0 sur 1 à temps');
    expect(h).toContain('/pilotage/recurrences?perimetre=s&amp;ouvrir=o');
    expect(h).toContain('/conformite-prouvee?referentiel=f&amp;site=s&amp;exigence=A.1');
    expect(h).toContain('seulement citée, non couverte par la mesure');
    expect(h).toContain('Modifier la mesure');
    expect(h).toContain('Toutes les mesures');
  });
  it('sans droit d’agir : pas de bouton mort ; retour vers la page d’origine seulement si elle est interne', () => {
    permissions.delete('ecarts:lire');
    const h = page({ taches: [], partiel: true, peut: { modifier: false, planifier: false } });
    expect(h).not.toContain('Modifier la mesure');
    expect(h).not.toContain('Créer la tâche récurrente');
    expect(h).toContain('ne sont pas comptés');
    expect(page({}, '/pilotage/mesures/s/m?retour=%2Fconformite-prouvee')).toContain('href="/conformite-prouvee"');
    expect(page({}, '/pilotage/mesures/s/m?retour=https%3A%2F%2Fexample.invalid')).not.toContain('href="https:');
  });
  it('une longue liste se déplie', () => {
    const h = page({ exigences: ['1', '2', '3', '4', '5', '6'].map((i) => exigence(i)) });
    expect(h).toContain('Voir les 2 autres');
    expect(page({ exigences: ['1', '2', '3', '4', '5'].map((i) => exigence(i)) })).toContain('Voir l’autre');
  });
});
