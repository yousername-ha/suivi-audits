/* Registre en fenêtre des pages Plan d'actions et Tâches récurrentes (demande du RSSI du 16/12/2026 : « un vrai registre,
   soigné ») : onglets comptés, recherche sans accents, bascule des occurrences récurrentes, tri par défaut et par colonne,
   attributs d'accessibilité, portée de la fenêtre. Données fictives, calcul pur et lecture des sources. */
import { businessDefaults, type GrcObject } from '@suivi/shared';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ariaSort,
  correspond,
  ligneAction,
  ligneSerie,
  triSuivant,
  vueActions,
  vueSeries,
  type LigneAction,
} from '../src/grc/registre-fiches';

const lire = (chemin: string) => readFileSync(new URL(chemin, import.meta.url), 'utf8');
const policy = businessDefaults();
const MAINTENANT = Date.parse('2026-12-16T10:00:00Z');

const action = (id: string, name: string, data: Record<string, unknown>) =>
  ({ id, name, kind: 'action', data: { status: 'todo', priority: 'normal', ...data } }) as unknown as GrcObject;
const lignes = (objets: GrcObject[]): LigneAction[] =>
  objets.map((o) => ligneAction(o, policy, MAINTENANT, o.registreId ? 'Registre fictif' : null, 'Équipe fictive'));

const ACTIONS = lignes([
  action('a1', 'Revoir la charte fictive', { dueAt: '2026-12-30T08:00:00Z', description: 'Relecture annuelle' }),
  action('a2', 'Corriger le pare-feu fictif', { dueAt: '2026-12-01T08:00:00Z', priority: 'urgent' }), // en retard
  action('a3', 'Archiver les journaux fictifs', { status: 'done', dueAt: '2026-11-01T08:00:00Z' }),
  action('a4', 'Contrôle mensuel fictif (déc.)', { dueAt: '2026-12-10T08:00:00Z', seriesId: 's1' }), // occurrence en retard
  action('a5', 'Écrire la procédure fictive', { priority: 'high' }), // sans échéance
  action('legacy:recurring:x1', 'Tâche historique fictive', { legacy: true, dueAt: '2027-01-05T08:00:00Z' }),
]);

describe('registre des actions : onglets, bascule et recherche', () => {
  it('lignes : origine (registre, outil historique) sinon description ; occurrence, retard, terminée', () => {
    const [a1, a2, a3, a4, , legacy] = ACTIONS;
    expect(a1!.sousTitre).toBe('Relecture annuelle');
    expect(legacy!.sousTitre).toBe('Outil historique');
    expect([a2!.retard, a3!.terminee, a4!.occurrence, a4!.retard]).toEqual([true, true, true, true]);
    expect(a2!.priorite.libelle).toBe('Urgente');
  });

  it('par défaut : ouvertes, occurrences masquées mais comptées', () => {
    const v = vueActions(ACTIONS, { recherche: '', onglet: 'ouvertes', occurrences: false, tri: null });
    expect(v.lignes.map((l) => l.objet.id)).toEqual(['a2', 'a1', 'legacy:recurring:x1', 'a5']);
    expect(v.comptes).toEqual({ ouvertes: 4, retard: 1, terminees: 1, toutes: 5 });
    expect(v.occurrences).toBe(1);
    expect(v.base).toBe(5);
  });

  it('bascule allumée : les occurrences rejoignent le registre et les comptes', () => {
    const v = vueActions(ACTIONS, { recherche: '', onglet: 'retard', occurrences: true, tri: null });
    expect(v.lignes.map((l) => l.objet.id)).toEqual(['a2', 'a4']);
    expect(v.comptes.toutes).toBe(6);
  });

  it('recherche sans casse ni accents, sur l’intitulé, l’origine et le responsable', () => {
    expect(correspond('ecrire PROCEDURE', ['Écrire la procédure fictive'])).toBe(true);
    expect(correspond('pare feu', ['Corriger le pare-feu fictif'])).toBe(true);
    expect(correspond('parefeu', ['Corriger le pare-feu fictif'])).toBe(false);
    const v = vueActions(ACTIONS, { recherche: 'historique', onglet: 'toutes', occurrences: false, tri: null });
    expect(v.lignes.map((l) => l.objet.id)).toEqual(['legacy:recurring:x1']);
    expect(vueActions(ACTIONS, { recherche: 'introuvable', onglet: 'toutes', occurrences: true, tri: null }).base).toBe(
      0,
    );
  });

  it('tri par colonne : intitulé, priorité, échéance (sans échéance toujours en dernier)', () => {
    const base = { recherche: '', onglet: 'toutes' as const, occurrences: false };
    const noms = vueActions(ACTIONS, { ...base, tri: { cle: 'nom', sens: 'asc' } }).lignes.map((l) => l.nom);
    expect(noms[0]).toBe('Archiver les journaux fictifs');
    expect(noms[1]).toBe('Corriger le pare-feu fictif');
    expect(noms[2]).toBe('Écrire la procédure fictive');
    const prio = vueActions(ACTIONS, { ...base, tri: { cle: 'priorite', sens: 'asc' } }).lignes.map((l) => l.objet.id);
    expect(prio.slice(0, 2)).toEqual(['a2', 'a5']);
    for (const sens of ['asc', 'desc'] as const) {
      const ids = vueActions(ACTIONS, { ...base, tri: { cle: 'echeance', sens } }).lignes.map((l) => l.objet.id);
      expect(ids.at(-1), sens).toBe('a5');
    }
  });

  it('aria-sort sur la seule colonne qui mène le tri ; croissant puis décroissant', () => {
    expect(ariaSort(null, 'nom')).toBeUndefined();
    expect(ariaSort({ cle: 'nom', sens: 'asc' }, 'nom')).toBe('ascending');
    expect(ariaSort({ cle: 'nom', sens: 'desc' }, 'nom')).toBe('descending');
    expect(ariaSort({ cle: 'nom', sens: 'asc' }, 'echeance')).toBeUndefined();
    expect(triSuivant(null, 'echeance')).toEqual({ cle: 'echeance', sens: 'asc' });
    expect(triSuivant({ cle: 'echeance', sens: 'asc' }, 'echeance')).toEqual({ cle: 'echeance', sens: 'desc' });
    expect(triSuivant({ cle: 'echeance', sens: 'desc' }, 'echeance')).toEqual({ cle: 'echeance', sens: 'asc' });
  });
});

describe('registre des tâches récurrentes : onglets, inactivité, tenue', () => {
  const serie = (id: string, name: string, active = true) =>
    ({
      id,
      name,
      kind: 'task_series',
      data: { recurrence: { unit: 'month', interval: 1, active } },
    }) as unknown as GrcObject;
  const SERIES = [
    ligneSerie(
      serie('s1', 'Sauvegardes fictives'),
      { prochaine: { echeance: MAINTENANT - 9e7, etat: 'retard' }, ok: 1, ko: 3 },
      'Mensuel',
      'Équipe fictive',
    ),
    ligneSerie(
      serie('s2', 'Comptes fictifs'),
      { prochaine: { echeance: MAINTENANT + 9e8, etat: 'avenir' }, ok: 4, ko: 0 },
      'Mensuel',
      '—',
    ),
    ligneSerie(serie('s3', 'Certificats fictifs', false), { prochaine: null, ok: 0, ko: 0 }, 'Mensuel · En pause', '—'),
  ];

  it('pastille « Inactive » plutôt que « En pause » répété dans le rythme ; tenue en part réalisée', () => {
    expect(SERIES[2]!.inactive).toBe(true);
    expect(SERIES[2]!.rythme).toBe('Mensuel');
    expect([SERIES[0]!.tenue, SERIES[1]!.tenue, SERIES[2]!.tenue]).toEqual([0.25, 1, null]);
  });

  it('onglets Toutes, En retard, À jour ; en retard d’abord par défaut', () => {
    const v = vueSeries(SERIES, { recherche: '', onglet: 'toutes', tri: null });
    expect(v.comptes).toEqual({ toutes: 3, retard: 1, ajour: 2 });
    expect(v.lignes.map((l) => l.objet.id)).toEqual(['s1', 's2', 's3']);
    expect(vueSeries(SERIES, { recherche: '', onglet: 'ajour', tri: null }).lignes.map((l) => l.objet.id)).toEqual([
      's2',
      's3',
    ]);
  });

  it('tri par tenue : sans résultat toujours en dernier', () => {
    const asc = vueSeries(SERIES, { recherche: '', onglet: 'toutes', tri: { cle: 'tenue', sens: 'asc' } });
    expect(asc.lignes.map((l) => l.objet.id)).toEqual(['s1', 's2', 's3']);
    const desc = vueSeries(SERIES, { recherche: '', onglet: 'toutes', tri: { cle: 'tenue', sens: 'desc' } });
    expect(desc.lignes.map((l) => l.objet.id)).toEqual(['s2', 's1', 's3']);
  });
});

describe('fenêtre : portée, accessibilité et données', () => {
  const source = lire('../src/grc/RegistreFenetre.tsx');

  it('feuille propre posée sur la fenêtre elle-même, sans enveloppe de page ; CSP stricte', () => {
    expect(source).toContain("root: 'registre-verre'");
    expect(source).toContain('lockScroll={false}');
    expect(source).not.toMatch(/style=\{/);
    expect(source).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
    expect(source).toContain("closeButtonProps={{ 'aria-label': 'Fermer le registre' }}");
  });

  it('mêmes lectures et mêmes clés de cache que la page, toutes les pages lues', () => {
    expect(source.match(/queryKey: \['grc', smsi, 'tasks-all', '', null, null\]/g)).toHaveLength(2);
    expect(source).toContain("queryKey: ['grc', smsi, 'objects', 'task_series', '']");
    expect(source).toMatch(/if \(hasNextPage && !isFetchingNextPage && !isError\) void fetchNextPage\(\);/);
  });

  it('recherche focalisée à l’ouverture, en-têtes triables avec aria-sort, ligne entière ouvrant la fiche', () => {
    expect(source).toContain('data-autofocus');
    expect(source).toContain('aria-sort={ariaSort(tri, cle)}');
    expect(source.match(/\{\.\.\.ficheCliquable\(\(\) => onOpen\(o\), `Afficher \$\{o\.name\}`\)\}/g)).toHaveLength(2);
    expect(source).toContain('Aucune fiche ne correspond');
    expect(source).toContain('Effacer la recherche et les filtres');
  });

  it('bouton d’ajout seulement avec le droit de modifier, qui ferme la fenêtre', () => {
    expect(source).toMatch(/ajout: can\('ecarts', 'modifier'\) &&/);
    expect(source).toContain('onClick={puisFermer<unknown>(() => onCreate())}');
    expect(lire('../src/main.tsx')).toContain("import '@suivi/ui/verre-registre.css';");
  });
});
