/* « Mon travail » (ADR 0125) : classement, réponses proposées, champs exigés, et rendu de la page. Données fictives, rendu
   statique sans réseau : aucune réponse en cache vaut chargement. */
import { MantineProvider } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  jourParis,
  type Action,
  type DetailTravail,
  type ElementTraite,
  type ElementTravail,
  type EtatProposable,
  type Module,
  type MonTravail,
} from '@suivi/shared';
import { MonTravailPage } from '../src/travail/MonTravail';
import {
  aideTexte,
  brouillonVide,
  finsPlusTard,
  jusquauMax,
  manque,
  quand,
  regles,
  reponsesPossibles,
  suivant,
  visibles,
} from '../src/travail/reponses';

const permissions = new Set<string>();
vi.mock('../src/session', async (original) => ({
  ...(await original<Record<string, unknown>>()),
  useCan: () => (m: Module, a: Action) => permissions.has(`${m}:${a}`),
}));
beforeEach(() => permissions.clear());

const JOUR = '2027-01-15';
const element = (p: Partial<ElementTravail> = {}): ElementTravail => ({
  id: 'a',
  nature: 'action',
  smsiId: 's',
  nom: 'Action fictive',
  lieu: 'Site fictif',
  echeance: null,
  etat: 'À faire',
  equipe: null,
  fermeeLe: null,
  peutGerer: false,
  ...p,
});
const ETATS: EtatProposable[] = [
  { id: 'todo', label: 'À faire', terminal: false, permis: true },
  { id: 'in_progress', label: 'En cours', terminal: false, permis: true },
  { id: 'blocked', label: 'Bloquée', terminal: false, permis: true },
  { id: 'done', label: 'Terminée', terminal: true, permis: false },
];

describe('classement', () => {
  it('retards, puis 7 jours, puis le reste ; sans échéance en dernier groupe', () => {
    const items = [
      element({ id: 'sans' }),
      element({ id: 'loin', echeance: '2027-01-23' }),
      element({ id: 'sept', echeance: '2027-01-22', nature: 'tache' }),
      element({ id: 'retard', echeance: '2027-01-14' }),
    ];
    expect(visibles(items, 'tout', JOUR).map((i) => i.id)).toEqual(['retard', 'sept', 'sans', 'loin']);
    expect(visibles(items, 'tache', JOUR).map((i) => i.id)).toEqual(['sept']);
  });
  it('échéance dite en jours, au jour de Paris', () => {
    const dit = (echeance: string | null) => quand({ echeance }, JOUR);
    expect(dit(null)).toBe('sans échéance');
    expect(dit('2027-01-12')).toBe('3 j de retard');
    // 23 h 30 UTC le 14 : déjà le 15 à Paris.
    expect(dit('2027-01-14T23:30:00.000Z')).toBe('aujourd’hui');
    expect(dit('2027-01-16')).toBe('demain');
    expect(dit('2027-01-20')).toBe('dans 5 jours');
  });
  it('élément suivant, puis retour au premier qui reste', () => {
    const l = [{ id: '1' }, { id: '2' }, { id: '3' }];
    expect(suivant(l, '1')).toBe('2');
    expect(suivant(l, '3')).toBe('1');
    expect(suivant([{ id: '1' }], '1')).toBeNull();
  });
});

describe('réponses et champs exigés', () => {
  const verifier = (
    nature: ElementTravail['nature'],
    b: Partial<ReturnType<typeof brouillonVide>>,
    etat: string | null = null,
    mesurees = true,
  ) => manque(nature, { ...brouillonVide(nature), ...b }, { etats: ETATS }, etat, mesurees, JOUR);

  it('tâche : métriques exigées si réalisée, explication sinon', () => {
    expect(verifier('tache', {})).toBeNull();
    expect(verifier('tache', {}, null, false)).toContain('métrique');
    expect(verifier('tache', { reponse: 'ko' }, null, false)).toContain('10 caractères');
    expect(verifier('tache', { reponse: 'na', texte: 'Serveur arrêté' }, null, false)).toBeNull();
  });
  it('action : seuls les états permis, une clôture et un blocage s’expliquent', () => {
    expect(reponsesPossibles('action', ETATS).map((r) => r.label)).toEqual(['À faire', 'En cours', 'Bloquée']);
    expect(finsPlusTard('action', ETATS)).toBe('« Terminée » se choisit à l’étape suivante.');
    expect(
      finsPlusTard('action', [...ETATS, { id: 'cancelled', label: 'Annulée', terminal: true, permis: false }]),
    ).toBe('« Terminée » et « Annulée » se choisissent à l’étape suivante.');
    expect(
      finsPlusTard(
        'action',
        ETATS.map((e) => ({ ...e, permis: true })),
      ),
    ).toBeNull();
    expect(verifier('action', { reponse: 'todo' }, 'todo')).toContain('Rien de nouveau');
    expect(verifier('action', { reponse: 'todo', preuve: 'p' }, 'todo')).toBeNull();
    expect(verifier('action', { reponse: 'in_progress' }, 'todo')).toBeNull();
    expect(verifier('action', { reponse: 'blocked' }, 'todo')).toContain('Ce qui bloque');
    expect(verifier('action', { reponse: 'done' }, 'in_progress')).toContain('10 caractères');
    expect([regles('action', 'done', ETATS).reste, regles('action', 'blocked', ETATS).reste]).toEqual([false, true]);
  });
  it('décision : rien de choisi d’avance, motif, date future d’un an au plus', () => {
    const texte = 'Risque résiduel faible';
    expect(verifier('decision', {})).toContain('décision');
    expect(verifier('decision', { reponse: 'rejected', texte })).toBeNull();
    expect(verifier('decision', { reponse: 'rejected' })).toContain('10 caractères');
    expect(verifier('decision', { reponse: 'accepted', texte })).toContain('date');
    expect(verifier('decision', { reponse: 'accepted', texte, jusquau: JOUR })).toContain('date');
    expect(verifier('decision', { reponse: 'accepted', texte, jusquau: '2028-01-16' })).toContain('date');
    expect(verifier('decision', { reponse: 'accepted', texte, jusquau: jusquauMax(JOUR) })).toBeNull();
  });
  it('le nombre de caractères restants est dit', () => {
    expect(aideTexte(false, '')).toBe('Facultatif.');
    expect(aideTexte(true, ' 123456789 ')).toBe('Encore 1 caractère au moins.');
    expect(aideTexte(true, '1234567890')).toBe('✓ Suffisant');
  });
});

describe('page', () => {
  const page = (data: Partial<MonTravail>, detail?: Partial<DetailTravail>) => {
    const client = new QueryClient();
    client.setQueryData(['grc', 'mon-travail'], { items: [], traites: [], decide: false, tronque: false, ...data });
    const id = data.items?.[0]?.id;
    if (id && detail)
      client.setQueryData(['grc', 'mon-travail', 'detail', id], {
        id,
        version: 1,
        etat: 'todo',
        description: '',
        origine: [],
        etats: ETATS,
        dernier: null,
        niveauResiduel: null,
        ...detail,
      } satisfies DetailTravail);
    return renderToStaticMarkup(
      <QueryClientProvider client={client}>
        <MantineProvider>
          <MemoryRouter>
            <MonTravailPage />
          </MemoryRouter>
        </MantineProvider>
      </QueryClientProvider>,
    );
  };
  const traite: ElementTraite = { ...element({ id: 't', nom: 'Déjà traitée' }), reponse: 'Terminée', le: JOUR };

  it('ouvre le plus urgent, avec son origine et l’effet de la réponse', () => {
    const h = page(
      { items: [element({ echeance: jourParis() })], traites: [traite] },
      {
        origine: [{ type: 'Exigence', nom: 'Exigence fictive' }],
        dernier: { texte: 'Devis reçu', par: 'Camille', le: JOUR },
      },
    );
    for (const t of [
      'Où en est cette action ?',
      'Exigence fictive',
      'Devis reçu',
      'Dans les 7 jours',
      '1 traité sur 2',
    ])
      expect(h).toContain(t);
    expect(h).toContain('Enregistrer et ouvrir le suivant');
    expect(h).toContain('Voir les éléments traités (1)');
  });
  it('sans droit de décider, ni filtre « Décisions » ni lien vers une fiche interdite', () => {
    const items = [element()];
    const sans = page({ items }, {});
    expect(sans).not.toContain('Décisions');
    expect(sans).not.toContain('Ouvrir la fiche');
    permissions.add('ecarts:lire');
    const avec = page({ items, decide: true }, {});
    expect(avec).toContain('Décisions');
    expect(avec).toContain('/pilotage/actions?perimetre=s&amp;ouvrir=a&amp;retour=%2Fmon-travail');
  });
  it('élément de groupe : « Je m’en charge », ou le nom de qui s’en charge', () => {
    const equipe = (prisPar: NonNullable<ElementTravail['equipe']>['prisPar']) =>
      page({ items: [element({ equipe: { nom: 'Équipe réseau', prisPar } })] }, {});
    expect(equipe(null)).toContain('Je m’en charge');
    const autre = equipe({ nom: 'Camille', moi: false });
    expect(autre).toContain('Camille s’en charge');
    expect(autre).not.toContain('Rendre au groupe');
    expect(equipe({ nom: 'Camille', moi: true })).toContain('Rendre au groupe');
  });
  it('fenêtre fermée : expliquée, sans bouton d’enregistrement', () => {
    const h = page({ items: [element({ fermeeLe: '2027-01-10T12:00:00.000Z' })] }, {});
    expect(h).toContain('La validation n’est plus possible');
    expect(h).not.toContain('ouvrir le suivant');
  });
  it('liste vide : tout est à jour', () => {
    expect(page({})).toContain('Tout est à jour');
  });
});
