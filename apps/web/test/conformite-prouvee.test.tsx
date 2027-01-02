/* « Conformité prouvée » (ADR 0128) : étape conseillée selon l'état, calculs d'affichage et rendu de la page. Données fictives,
   rendu statique sans réseau. */
import { MantineProvider } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  Action,
  ConformiteProuvee,
  DetailExigenceProuvee,
  EvaluationExigence,
  ExigenceProuvee,
  Module,
} from '@suivi/shared';
import type * as session from '../src/session';
import { chemin, declaration, lignesVisibles, parts, premiereCase } from '../src/conformite/chemin';
import { ConformiteProuveePage } from '../src/conformite/ConformiteProuvee';

const permissions = new Set<string>();
vi.mock('../src/session', async (original) => ({
  ...(await original<typeof session>()),
  useCan: () => (m: Module, a: Action) => permissions.has(`${m}:${a}`),
}));
beforeEach(() => permissions.clear());

const evaluation = (x: Partial<EvaluationExigence> = {}): EvaluationExigence => ({
  version: 1,
  applicability: 'applicable',
  justification: '',
  implementation: 'complete',
  implementationNote: '',
  testedAt: null,
  testResult: null,
  testNote: '',
  testRef: '',
  validatedAt: null,
  validatedBy: null,
  validationNote: '',
  reason: '',
  createdBy: '',
  createdAt: '',
  ...x,
});
const detail = (x: Partial<DetailExigenceProuvee> = {}): DetailExigenceProuvee => ({
  id: 'A-5.18',
  title: '5.18 — Droits d’accès',
  etat: 'couverte',
  obligatoire: false,
  evaluation: evaluation(),
  documentCite: '',
  ref: 'requirement:f:1:A-5.18',
  mesures: [{ id: 'm', nom: 'Revue fictive', nature: 'mesure', enPlace: true }],
  taches: [],
  preuve: null,
  testNonConforme: null,
  action: null,
  partiel: false,
  peut: { evaluer: true, agir: true, relier: true, planifier: true },
  ...x,
});
const preuve = { id: 'p', nom: 'Preuve fictive', le: '2026-01-02', jusquau: '2027-01-02' };

describe('étape conseillée', () => {
  const etape = (x: Partial<DetailExigenceProuvee>) => chemin(detail(x)).etape;
  it('évaluer d’abord, puis prévoir l’action, l’ouvrir, et mettre la déclaration à jour quand elle est close', () => {
    expect(etape({ etat: 'rien', evaluation: null })).toMatchObject({ faire: 'evaluer' });
    const partielle = { etat: 'declaree' as const, evaluation: evaluation({ implementation: 'partielle' }) };
    expect(etape(partielle)).toMatchObject({ faire: 'agir' });
    expect(etape({ ...partielle, action: { id: 'a', nom: 'Action', close: false } })).toMatchObject({
      faire: 'ouvrir',
      nature: 'action',
      id: 'a',
    });
    expect(etape({ ...partielle, action: { id: 'a', nom: 'Action', close: true } })).toMatchObject({
      faire: 'evaluer',
    });
  });
  it('déclarée : relier une mesure, ou terminer celle qui est prévue', () => {
    expect(etape({ etat: 'declaree', mesures: [] })).toMatchObject({ faire: 'relier' });
    expect(
      etape({ etat: 'declaree', mesures: [{ id: 'm', nom: 'Prévue', nature: 'mesure', enPlace: false }] }),
    ).toMatchObject({ faire: 'ouvrir', nature: 'mesure', id: 'm' });
  });
  it('couverte : créer la tâche, ou réaliser celle qui existe', () => {
    expect(etape({})).toMatchObject({ faire: 'planifier' });
    const c = chemin(detail({ taches: [{ id: 't', nom: 'Revue', prochaine: { id: 'o', le: '2027-02-03' } }] }));
    expect(c.texte).toContain('prévue le 03/02/2027');
    expect(c.etape).toMatchObject({ nature: 'tache', id: 'o' });
    expect(etape({ taches: [{ id: 't', nom: 'Revue', prochaine: null }] })).toMatchObject({ nature: 'tache', id: 't' });
  });
  it('périmée : refaire ce qui servait de preuve', () => {
    expect(etape({ etat: 'perimee', preuve: { ...preuve, nature: 'preuve' } })).toMatchObject({ nature: 'preuve' });
    expect(etape({ etat: 'perimee', preuve: { ...preuve, nature: 'controle' } })).toMatchObject({ nature: 'controle' });
    expect(etape({ etat: 'perimee', preuve: { ...preuve, nature: 'test', id: null } })).toMatchObject({
      faire: 'evaluer',
    });
  });
  it('test non conforme, exigence exclue, exigence prouvée', () => {
    expect(chemin(detail({ testNonConforme: '2026-12-01' })).texte).toContain('01/12/2026');
    expect(chemin(detail({ etat: 'exclue', evaluation: evaluation({ applicability: 'exclue' }) })).texte).toContain(
      'Aucun motif',
    );
    const p = chemin(detail({ etat: 'prouvee', preuve: { ...preuve, nature: 'preuve' } }));
    expect(p.titre).toBe('Rien à faire pour l’instant');
    expect(p.etape).toMatchObject({ bouton: 'Voir la preuve' });
  });
  it('déclaration dite en clair', () => {
    expect(declaration(detail({ evaluation: null }))).toBe('À évaluer');
    expect(declaration(detail({ evaluation: evaluation({ implementation: 'partielle' }) }))).toBe('Partielle');
  });
});

const exigence = (id: string, etats: ExigenceProuvee['etats'], nom = `Exigence ${id}`): ExigenceProuvee => ({
  id,
  code: id,
  nom,
  domaine: 'd',
  etats,
});
describe('calculs d’affichage', () => {
  it('100 % seulement quand tout est établi ; rien d’applicable donne 0', () => {
    const presque = [...Array<'prouvee'>(399).fill('prouvee'), 'couverte' as const];
    expect(parts(presque)).toMatchObject({ declare: 100, couvert: 100, prouve: 99 });
    expect(parts(['exclue', null])).toMatchObject({ applicables: 0, declare: 0 });
  });
  it('recherche sans accents ni casse, et filtre par état', () => {
    const l = [exigence('A', ['rien', 'prouvee'], 'Droits d’accès'), exigence('B', ['prouvee', null])];
    expect(lignesVisibles(l, null, "D'ACCES").map((e) => e.id)).toEqual(['A']);
    expect(lignesVisibles(l, 'rien', '').map((e) => e.id)).toEqual(['A']);
  });
  it('s’ouvre sur la première exigence à traiter, sinon sur la première', () => {
    expect(premiereCase([exigence('A', ['prouvee', 'exclue']), exigence('B', [null, 'couverte'])], null)).toEqual({
      exigence: 'B',
      site: 1,
    });
    expect(premiereCase([exigence('A', [null, 'prouvee'])], null)).toEqual({ exigence: 'A', site: 1 });
    expect(premiereCase([], null)).toBeNull();
  });
});

describe('page', () => {
  const page = (x: Partial<ConformiteProuvee> = {}, d?: Partial<DetailExigenceProuvee>) => {
    const client = new QueryClient();
    client.setQueryData(['grc', 'conformite-prouvee', 'liste', ''], {
      referentiels: [{ id: 'f', nom: 'Référentiel fictif' }],
      referentielId: 'f',
      perimetres: [
        { id: 's1', nom: 'Site A' },
        { id: 's2', nom: 'Site B' },
      ],
      domaines: [{ id: 'd', nom: 'Domaine fictif' }],
      exigences: [exigence('A-5.18', ['prouvee', 'couverte'], 'Droits d’accès')],
      partiel: false,
      ...x,
    } satisfies ConformiteProuvee);
    if (d) client.setQueryData(['grc', 'conformite-prouvee', 'detail', 's2', 'f', 'A-5.18'], detail(d));
    return renderToStaticMarkup(
      <QueryClientProvider client={client}>
        <MantineProvider>
          <MemoryRouter initialEntries={['/conformite-prouvee']}>
            <ConformiteProuveePage />
          </MemoryRouter>
        </MantineProvider>
      </QueryClientProvider>,
    );
  };
  it('synthèse, écart, état de chaque case dit en toutes lettres, et case à traiter ouverte', () => {
    const h = page({}, {});
    expect(h).toContain('50 points d’écart');
    expect(h).toContain('aria-label="A-5.18 Droits d’accès, Site A : Prouvée"');
    expect(h).toMatch(/Site B : Couverte par une mesure"[^>]*aria-pressed="true"|aria-pressed="true"[^>]*Site B/);
    expect(h).toContain('Créer la tâche récurrente');
    expect(h).toContain('ni des taux de');
  });
  it('sans droit d’agir ni d’ouvrir la fiche : pas de bouton mort, et la page le dit', () => {
    const rien = { evaluer: false, agir: false, relier: false, planifier: false };
    const h = page({}, { peut: rien });
    expect(h).not.toContain('Créer la tâche récurrente');
    expect(h).toContain('Un pilote de ce périmètre peut le faire.');
    expect(h).toContain('Voir l’évaluation');
    expect(h).not.toContain('/pilotage/mesures');
    expect(h).not.toContain('Préparer l’audit');
    permissions.add('audit:lire');
    const avec = page({}, { peut: rien });
    expect(avec).toContain('/pilotage/mesures?perimetre=s2&amp;ouvrir=m&amp;retour=%2Fconformite-prouvee');
    expect(avec).toContain('/pilotage/audit-pronostic');
  });
  it('dit quand des éléments ne sont pas comptés, et quand aucun référentiel n’est appliqué', () => {
    expect(page({ partiel: true }, {})).toContain('ne sont pas comptés');
    expect(page({ referentielId: null, referentiels: [], perimetres: [], exigences: [] })).toContain(
      'Aucun référentiel n’est appliqué',
    );
  });
});
