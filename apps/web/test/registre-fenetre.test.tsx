/* Registres en fenêtre des pages Plan d'actions et Tâches récurrentes (demandes du RSSI du 16/12/2026 : « un vrai registre,
   soigné », puis « un registre contient des actions ») : niveau 1, les registres de la famille (éléments, retards,
   avancement ou tenue, recherche, tri) ; niveau 2, le contenu d'un registre (onglets comptés, recherche sans accents, tri
   par défaut et par colonne), ajout dans ce registre, déplacement, attributs d'accessibilité, portée de la fenêtre.
   Données fictives, calcul pur et lecture des sources. */
import { businessDefaults, type GrcObject, type RegistreDto } from '@suivi/shared';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ariaSort,
  correspond,
  elementsDuRegistre,
  ligneAction,
  ligneRegistre,
  ligneSerie,
  parRegistre,
  triSuivant,
  vueActions,
  vueRegistres,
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

describe('niveau 1 : liste des registres de la famille', () => {
  const registre = (id: string, extra: Partial<RegistreDto>): RegistreDto =>
    ({
      id,
      kind: 'plan_actions',
      name: id,
      description: '',
      referenceId: 'p1',
      restreint: false,
      archived: false,
      parDefaut: false,
      version: 1,
      dateDebut: null,
      dateFin: null,
      statut: 'prevu',
      responsable: null,
      avancement: { total: 0, terminees: 0 },
      perimetres: [{ id: 'p1', name: 'Périmètre fictif' }],
      autresPerimetres: 0,
      role: null,
      peut: { lire: true, contribuer: true, gerer: true },
      peutAttribuer: false,
      peutArchiver: false,
      peutCreer: true,
      elements: 0,
      ...extra,
    }) as RegistreDto;

  it('éléments : les actions d’un plan ; les séries d’un registre de tâches (occurrences retirées du compte)', () => {
    expect(elementsDuRegistre(registre('r1', { elements: 5, avancement: { total: 5, terminees: 2 } }))).toBe(5);
    expect(
      elementsDuRegistre(
        registre('r2', { kind: 'recurrences', elements: 14, avancement: { total: 11, terminees: 4 } }),
      ),
    ).toBe(3);
    expect(elementsDuRegistre(registre('r3', { kind: 'recurrences', elements: 0 }))).toBe(0);
  });

  it('fiches rangées par registre, sans registre ignorées', () => {
    const avec = (id: string, registreId: string | null) => ({ objet: { id, registreId } as unknown as GrcObject });
    const m = parRegistre([avec('a', 'r1'), avec('b', 'r2'), avec('c', 'r1'), avec('legacy:x', null)]);
    expect([...m.keys()]).toEqual(['r1', 'r2']);
    expect(m.get('r1')!.map((l) => l.objet.id)).toEqual(['a', 'c']);
  });

  it('ligne : retards inconnus tant que les fiches ne sont pas lues, avancement du serveur, tenue des séries', () => {
    const plan = registre('r1', {
      name: 'Audit interne fictif',
      description: 'Actions de l’audit fictif',
      avancement: { total: 4, terminees: 1 },
      autresPerimetres: 2,
    });
    expect(ligneRegistre(plan, null, '—').retard).toBeNull();
    const l = ligneRegistre(plan, [{ retard: true }, { retard: false }, { retard: true }], 'Équipe fictive');
    expect([l.elements, l.retard, l.avancement]).toEqual([4, 2, { fait: 1, total: 4 }]);
    expect(l.perimetres).toBe('Périmètre fictif, + 2 non accessibles');
    expect(ligneRegistre(registre('r0', {}), [], '—').avancement).toBeNull();
    const taches = registre('r2', { kind: 'recurrences', elements: 6, avancement: { total: 4, terminees: 0 } });
    const t = ligneRegistre(
      taches,
      [
        { retard: false, ok: 3, ko: 1 },
        { retard: true, ok: 0, ko: 0 },
      ],
      '—',
    );
    expect([t.elements, t.retard, t.avancement]).toEqual([2, 1, { fait: 3, total: 4 }]);
    expect(ligneRegistre(taches, [{ retard: false, ok: 0, ko: 0 }], '—').avancement).toBeNull();
  });

  it('recherche (nom, description, responsable, périmètres) ; registre par défaut d’abord, puis tri par colonne', () => {
    const lignes = [
      ligneRegistre(
        registre('r1', { name: 'Revue de direction fictive', avancement: { total: 2, terminees: 2 } }),
        [{ retard: false }, { retard: false }],
        '—',
      ),
      ligneRegistre(
        registre('r2', {
          name: 'Plan d’actions — Périmètre fictif',
          parDefaut: true,
          avancement: { total: 5, terminees: 1 },
        }),
        [{ retard: true }],
        '—',
      ),
      ligneRegistre(
        registre('r3', {
          name: 'Audit interne fictif',
          description: 'Écarts de l’audit',
          avancement: { total: 3, terminees: 0 },
        }),
        [],
        'Équipe fictive',
      ),
    ];
    expect(vueRegistres(lignes, { recherche: '', tri: null }).map((l) => l.registre.id)).toEqual(['r2', 'r3', 'r1']);
    expect(vueRegistres(lignes, { recherche: 'ecarts AUDIT', tri: null }).map((l) => l.registre.id)).toEqual(['r3']);
    expect(vueRegistres(lignes, { recherche: 'equipe', tri: null }).map((l) => l.registre.id)).toEqual(['r3']);
    const ids = (cle: 'nom' | 'elements' | 'retard' | 'avancement', sens: 'asc' | 'desc') =>
      vueRegistres(lignes, { recherche: '', tri: { cle, sens } }).map((l) => l.registre.id);
    expect(ids('nom', 'asc')).toEqual(['r3', 'r2', 'r1']);
    expect(ids('elements', 'desc')).toEqual(['r2', 'r3', 'r1']);
    expect(ids('retard', 'desc')).toEqual(['r2', 'r3', 'r1']);
    expect(ids('avancement', 'desc')).toEqual(['r1', 'r2', 'r3']);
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
    // Échap ferme d'abord la fenêtre ouverte par-dessus (création d'un registre, déplacement), pas les deux à la fois.
    expect(source).toContain('closeOnEscape={!dessus}');
    expect(source).toContain('setDessus(creation > 0 || !!deplace);');
  });

  it('mêmes lectures et mêmes clés de cache que la page, toutes les pages lues, une seule fois pour les deux niveaux', () => {
    // Une seule lecture des fiches, partagée par la liste des registres et le contenu d'un registre.
    expect(source.match(/queryKey: \['grc', smsi, 'tasks-all', '', null, null\]/g)).toHaveLength(1);
    expect(source).toContain("queryKey: ['grc', smsi, 'objects', 'task_series', '']");
    expect(source).toMatch(/if \(hasNextPage && !isFetchingNextPage && !isError\) void fetchNextPage\(\);/);
    // Contenu d'un registre : les fiches lues, filtrées sur le registre ouvert.
    expect(source.match(/\.filter\(\(l\) => l\.objet\.registreId === r\.id\)/g)).toHaveLength(2);
  });

  it('niveau 1 : registres de la famille qui portent le périmètre affiché, archivés sur demande', () => {
    expect(source).toContain("queryKey: ['registres', 'fenetre', famille, smsi, archives]");
    expect(source).toContain(
      '`/api/registres?${new URLSearchParams({ kind: famille, perimetre: smsi, archives: String(archives) })}`',
    );
    expect(source).toContain("plan_actions: 'Registres d’actions'");
    expect(source).toContain("recurrences: 'Registres de tâches récurrentes'");
    expect(source).toContain("{series ? 'Registres de tâches' : 'Registres d’actions'}");
    expect(source).toMatch(/\{\.\.\.ficheCliquable\(\(\) => onEntrer\(r\), `Ouvrir le registre \$\{r\.name\}`\)\}/);
    expect(source).toContain("titre: 'Aucun registre',");
    expect(source).toContain("titre: 'Ce registre est vide',");
  });

  it('création d’un registre : formulaire commun, avec le droit de modifier, famille fixée et périmètre proposé', () => {
    expect(source).toContain("import { NouveauRegistre } from '../registres/NouveauRegistre';");
    expect(source).toContain("onCreer={can('ecarts', 'modifier') ? () => setCreation((n) => n + 1) : null}");
    expect(source).toMatch(/<NouveauRegistre[\s\S]*famille=\{famille\}[\s\S]*perimetre=\{smsi\}/);
    // Le registre créé s'ouvre aussitôt (niveau 2).
    expect(source).toMatch(/onCree=\{async \(cree\) => \{[\s\S]*setCourant\(cree\);/);
    // L'écran « Registres et droits » réutilise le même formulaire, sans copie.
    const registres = lire('../src/registres/Registres.tsx');
    expect(registres).not.toContain('function NouveauRegistre');
    expect(registres).toContain("import { KIND_OPTIONS, NouveauRegistre, usePerimetres } from './NouveauRegistre';");
    const formulaire = lire('../src/registres/NouveauRegistre.tsx');
    expect(formulaire).toContain("useState<string | null>(famille ?? 'plan_actions')");
    expect(formulaire).toContain('useState<string | null>(perimetre ?? null)');
    expect(formulaire).toContain('disabled={!!famille}');
  });

  it('niveau 2 : retour aux registres, gestion par la fiche existante, déplacement par la commande existante', () => {
    expect(source).toContain('<nav aria-label="Fil d’Ariane" className="registre-verre__fil">');
    expect(source).toContain('onRetour={() => setCourant(null)}');
    expect(source).toContain('to={`/registres/${r.id}`}');
    expect(source).toContain("import { DeplacerElement, peutEtreDeplace } from '../registres/Deplacement';");
    expect(source).toContain('const onDeplacer = r.peut.gerer && !r.archived ? setDeplace : null;');
    expect(source.match(/onDeplacer=\{onDeplacer && peutEtreDeplace\(o\) \? onDeplacer : undefined\}/g)).toHaveLength(
      2,
    );
    expect(source).toContain('smsi={objet.smsiId}');
    // La bascule « Occurrences récurrentes » disparaît : les occurrences vivent dans les registres de tâches récurrentes.
    expect(source).not.toContain('Occurrences récurrentes (');
    expect(source).toContain('vueActions(toutes, { recherche, onglet, occurrences: true, tri })');
  });

  it('recherche focalisée à l’ouverture, en-têtes triables avec aria-sort, ligne entière ouvrant la fiche', () => {
    expect(source).toContain('data-autofocus');
    expect(source).toContain('aria-sort={ariaSort(tri, cle)}');
    expect(source.match(/\{\.\.\.ficheCliquable\(\(\) => onOpen\(o\), `Afficher \$\{o\.name\}`\)\}/g)).toHaveLength(2);
    expect(source).toContain('Aucune fiche ne correspond');
    expect(source).toContain('Effacer la recherche et les filtres');
  });

  it('ajout dans le registre ouvert, s’il accepte des créations du périmètre affiché ; la fenêtre se ferme', () => {
    expect(source).toContain('const ajout = r.peutCreer && r.referenceId === smsi && (');
    expect(source).toContain('onClick={() => puisFermer(onCreate)(r.id)}');
    expect(lire('../src/main.tsx')).toContain("import '@suivi/ui/verre-registre.css';");
    // La page crée la fiche avec ce registre d'accueil préréglé ; l'éditeur le reprend, le sélecteur le propose.
    const pilotage = lire('../src/pages/Pilotage.tsx');
    expect(pilotage).toMatch(
      /onCreate=\{\(registreId\) =>\s*createDans\(section === 'recurrences' \? 'task_series' : 'action', registreId\)/,
    );
    expect(pilotage).toContain('setPreset({ registreId });');
    const editeur = lire('../src/grc/ObjectEditor.tsx');
    expect(editeur).toContain('if (!object) setRegistreId(preset?.registreId ?? null);');
    expect(lire('../src/registres/SelecteurRegistre.tsx')).toContain(
      '(r.peut.gerer || (r.id === value && r.peutCreer))',
    );
  });
});
