/* « Trajectoire d'un risque » (ADR 0130) : étape conseillée, tracé sur la matrice, et page selon les droits. Données fictives. */
import { MantineProvider } from '@mantine/core';
import { methodTemplate, type AppreciationRisque, type TrajectoireRisque } from '@suivi/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axes, conseil, horsMatrice, reperes, resume, traces } from '../src/grc/trajectoire';
import { TrajectoireRisquePage } from '../src/grc/TrajectoireRisque';

const { permissions } = vi.hoisted(() => ({ permissions: new Set<string>() }));
vi.mock('../src/session', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useCan: () => (m: string, a: string) => permissions.has(`${m}:${a}`),
}));
beforeEach(() => {
  permissions.clear();
  for (const p of ['audit:lire', 'ecarts:lire', 'pilotage:lire']) permissions.add(p);
});

const definition = methodTemplate('custom');
const place = (i: number, v: number, niveau: string) => ({
  niveau,
  acceptabilite: niveau === 'Élevé' ? 'unacceptable' : 'conditional',
  gravite: `G${i}`,
  vraisemblance: `V${v}`,
  case: { impact: `impact_${i}`, vraisemblance: `likelihood_${v}` },
});
const appreciation = (revision: number, x: Partial<AppreciationRisque> = {}): AppreciationRisque => ({
  id: `e${revision}`,
  revision,
  le: `2026-0${revision}-10T10:00:00.000Z`,
  par: 'Compte fictif',
  validee: true,
  motif: 'Motif fictif',
  brut: place(4, 4, 'Élevé'),
  residuel: place(3, 2, 'Modéré'),
  ...x,
});
const action = (x: Partial<TrajectoireRisque['actions'][number]> = {}) => ({
  id: 'a',
  nom: 'Action fictive',
  echeance: '2027-02-01',
  etat: 'À faire',
  close: false,
  enRetard: false,
  ...x,
});
const mesure = (x: Partial<TrajectoireRisque['mesures'][number]> = {}): TrajectoireRisque['mesures'][number] => ({
  id: 'm',
  nom: 'Mesure fictive',
  miseEnOeuvre: 'in_place',
  tenue: { part: 90, etat: 'tient' },
  ...x,
});
const risque = (x: Partial<TrajectoireRisque> = {}): TrajectoireRisque => ({
  id: 'r',
  code: 'R-07',
  nom: 'Risque fictif',
  perimetre: { id: 's', nom: 'Site A' },
  proprietaire: '',
  strategie: 'reduce',
  revue: { le: '2027-06-30', enRetard: false },
  methode: { nom: definition.name, version: 1, definition },
  appreciations: [appreciation(2), appreciation(1, { residuel: place(4, 3, 'Élevé') })],
  changements: [],
  traitements: [],
  mesures: [],
  actions: [],
  acceptation: { etat: 'sans_objet', le: '', par: '', jusquau: '', remonte: false },
  tronque: false,
  peut: { apprecier: true, valider: true, decider: false, traiter: true },
  ...x,
});
const changement = {
  nature: 'action',
  id: 'a',
  nom: 'Action fictive',
  le: '2026-03-01',
  quoi: 'action_close',
} as const;

describe('étape conseillée', () => {
  const faire = (x: Partial<TrajectoireRisque>) => conseil(risque(x)).suite?.faire;
  it('le niveau d’abord : apprécier, tenir compte des changements, valider, revoir', () => {
    expect(faire({ appreciations: [] })).toBe('apprecier');
    expect(conseil(risque({ changements: [changement] }))).toEqual({
      texte: '1 changement depuis la dernière appréciation : le niveau affiché n’en tient pas compte.',
      suite: { faire: 'apprecier', bouton: 'Réapprécier le risque' },
    });
    expect(faire({ appreciations: [appreciation(2, { validee: false }), appreciation(1)] })).toBe('valider');
    expect(faire({ appreciations: [appreciation(1, { validee: false })] })).toBe('valider');
    expect(faire({ revue: { le: '2026-01-01', enRetard: true } })).toBe('apprecier');
  });
  it('puis la décision, puis le plan', () => {
    const a = risque().acceptation;
    expect(faire({ acceptation: { ...a, etat: 'a_decider' } })).toBe('decider');
    expect(faire({ acceptation: { ...a, etat: 'acceptee', remonte: true } })).toBe('decider');
    expect(conseil(risque({ actions: [action({ enRetard: true })] })).suite).toMatchObject({
      nature: 'action',
      id: 'a',
    });
    expect(conseil(risque({ mesures: [mesure({ tenue: { part: 10, etat: 'ne_tient_pas' } })] })).suite).toMatchObject({
      nature: 'mesure',
      id: 'm',
    });
    const haut = { appreciations: [appreciation(1, { residuel: place(4, 4, 'Élevé') })] };
    expect(faire(haut)).toBe('traiter');
    expect(faire({ ...haut, mesures: [mesure({ miseEnOeuvre: 'planned' })] })).toBeUndefined();
    expect(conseil(risque({ actions: [action()] })).texte).toContain('« Action fictive », le 01/02/2027');
    expect(conseil(risque()).texte).toBe('Rien à faire avant la revue du 30/06/2027.');
  });
});

describe('tracé', () => {
  const a = axes(definition)!;
  const t = (x: Partial<TrajectoireRisque> = {}) =>
    traces(
      risque(x),
      a.impacts.map((i) => i.id),
      a.vraisemblances.map((v) => v.id),
    );
  it('va du brut de départ au résiduel retenu, en passant par les appréciations validées', () => {
    expect(t()).toEqual({ parcouru: 'M35 5L25 5L15 15', propose: '' });
    expect(reperes(risque()).map((r) => [r.type, r.texte])).toEqual([
      ['depart', 'Départ'],
      ['passage', '01/2026'],
      ['actuel', 'Aujourd’hui'],
    ]);
  });
  it('une proposition est à part ; un risque immobile n’a pas de trait', () => {
    const propose = [appreciation(3, { validee: false, residuel: place(1, 1, 'Faible') }), ...risque().appreciations];
    expect(t({ appreciations: propose })).toEqual({ parcouru: 'M35 5L25 5L15 15', propose: 'M15 15L5 35' });
    expect(t({ appreciations: [appreciation(1, { residuel: place(4, 4, 'Élevé') })] }).parcouru).toBe('');
  });
  it('une appréciation hors de l’échelle affichée est dite, pas placée', () => {
    const hors = appreciation(1, { residuel: { ...place(4, 3, 'Élevé'), case: null } });
    expect(horsMatrice(risque({ appreciations: [appreciation(2), hors] }))).toContain(
      '1 appréciation n’est pas placée',
    );
    expect(horsMatrice(risque())).toBe('');
  });
  it('le résumé ne promet rien : il cite les niveaux enregistrés', () => {
    expect(resume(risque())).toBe('Le risque est passé de Élevé à Modéré, en 2 appréciations depuis le 10/01/2026.');
    expect(resume(risque({ appreciations: [appreciation(1, { residuel: place(4, 4, 'Élevé') })] }))).toBe(
      'Le risque reste au niveau Élevé, en 1 appréciation, le 10/01/2026.',
    );
    expect(resume(risque({ appreciations: [] }))).toContain('Aucune appréciation');
  });
});

describe('page', () => {
  const page = (x: Partial<TrajectoireRisque> = {}) => {
    const client = new QueryClient();
    client.setQueryData(['grc', 's', 'trajectoire-risque', 'r'], risque(x));
    return renderToStaticMarkup(
      <QueryClientProvider client={client}>
        <MantineProvider>
          <MemoryRouter initialEntries={['/pilotage/risques/s/r']}>
            <Routes>
              <Route path="/pilotage/risques/:smsi/:id" element={<TrajectoireRisquePage />} />
            </Routes>
          </MemoryRouter>
        </MantineProvider>
      </QueryClientProvider>,
    );
  };
  it('montre le chemin, le plan et un seul bouton pour l’étape conseillée', () => {
    const h = page({
      changements: [changement],
      mesures: [mesure()],
      actions: [action({ close: true, etat: 'Terminée' })],
    });
    expect(h).toContain('R-07 Risque fictif');
    expect(h).toContain('d="M35 5L25 5L15 15"');
    expect(h).toContain('Action close');
    expect(h).toContain('Elle tient');
    expect(h).toContain('/pilotage/mesures/s/m?retour=');
    expect(h).toContain('/pilotage/actions?perimetre=s&amp;ouvrir=a');
    expect(h.match(/Réapprécier/g)).toHaveLength(1);
  });
  it('sans droit d’agir : pas de bouton mort ; sans matrice : les niveaux seuls', () => {
    const h = page({
      changements: [changement],
      peut: { apprecier: false, valider: false, decider: false, traiter: false },
      methode: { nom: 'x', version: 1, definition: { ...definition, calculation: { kind: 'judgement' } } },
    });
    expect(h).not.toContain('Réapprécier');
    expect(h).not.toContain('Ajouter un traitement');
    expect(h).toContain('n’a pas de matrice');
    expect(h).toContain('Modéré');
  });
});
