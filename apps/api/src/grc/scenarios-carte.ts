/* Vue « Scénarios » de la carte des risques (ADR 0118, lot 3) : lecture assemblée d'une étude EBIOS RM, en un nombre
   borné de requêtes (aucune par ligne). Une ligne par scénario opérationnel, et une par scénario stratégique encore sans
   scénario opérationnel (« mode opératoire à décrire », décision 6). Chaque ligne réunit source et objectif visé, parties
   prenantes, biens supports, événements redoutés et valeurs métier, cotation du scénario (gravité, vraisemblance), niveaux
   brut et résiduel des risques liés, étapes du mode opératoire avec leurs mesures de prévention, mesures de protection ;
   les mesures portent leur état, leur échéance, leur porteur (libellé résolu) et leurs actions liées ouvertes.
   Porte de lecture (ADR 0083) : l'étude est lue par `Grc.object` (périmètre, droit du module) ; toute autre fiche passe par
   le prédicat de la portée (module du type lisible, registre non masqué) et les actions par `filtrerObjets` (périmètre
   lisible, registre restreint masqué) : une fiche illisible ou archivée est absente, une mesure illisible n'est ni montrée
   ni comptée, une action illisible ne donne pas son échéance. Lecture seule. */
import {
  ECHELLE_GRAVITE,
  ECHELLE_VRAISEMBLANCE,
  PHASES_MODE_OPERATOIRE,
  CHAMP_MESURES_PROTECTION,
  valeursRef,
  type EchelonScenario,
  type GrcKind,
  type LigneScenario,
  type MesureScenario,
  type NiveauScenario,
  type ResponsableRef,
  type ScenariosEtudeOut,
} from '@suivi/shared';
import { sql } from 'kysely';
import { PorteeLecture } from '../acces/portee.js';
import type { SessionUser } from '../auth.js';
import { HttpError } from '../http/errors.js';
import { nomAffiche } from './annuaires.js';
import type { Grc } from './core.js';
import { libellesEchellesScenario, libellesGravite } from './registre-risques.js';

/** Types des fiches d'une étude que la vue relit. */
const TYPES_ETUDE: GrcKind[] = [
  'operational_scenario',
  'strategic_scenario',
  'sr_ov',
  'risk_source',
  'ecosystem_party',
  'support_asset',
  'feared_event',
  'business_asset',
];
/** Borne de la lecture des fiches de l'étude (comme la vue par atelier). */
const BORNE = 2000;

interface Fiche {
  id: string;
  kind: GrcKind;
  name: string;
  data: Record<string, unknown>;
  registre_id: string | null;
}
const idDe = (ref: string) => (ref.startsWith('object:') ? ref.slice(7) : null);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const texte = (v: unknown) => (typeof v === 'string' ? v : '');

/** Références d'une fiche vers d'autres fiches de l'étude (champs suivis par la vue). */
function suivies(f: Fiche): string[] {
  const champs: Partial<Record<GrcKind, string[]>> = {
    operational_scenario: ['strategicScenarioRef', 'supportAssetRefs'],
    strategic_scenario: ['srOvRef', 'fearedEventRefs', 'partyRefs'],
    sr_ov: ['sourceRef'],
    feared_event: ['businessAssetRef'],
  };
  return (champs[f.kind] ?? []).flatMap((c) => valeursRef(f.data[c]));
}

/** Niveau enregistré d'une appréciation (brut ou résiduel), avec son rang dans l'échelle de la méthode. */
function niveau(
  resultat: Record<string, { label?: string; color?: string; level?: string }> | null | undefined,
  base: 'gross' | 'residual',
  niveaux: readonly { id: string }[],
): NiveauScenario | null {
  const r = resultat?.[base];
  if (!r?.label) return null;
  const rang = niveaux.findIndex((l) => l.id === r.level);
  return { libelle: r.label, couleur: r.color ?? '', rang: rang < 0 ? null : rang, niveaux: niveaux.length };
}

export async function scenariosEtude(g: Grc, smsi: string, id: string, user: SessionUser): Promise<ScenariosEtudeOut> {
  const etude = await g.object(smsi, id, user);
  if (etude.kind !== 'risk_study') throw new HttpError(422, 'Étude EBIOS RM attendue.');
  const portee = PorteeLecture.pour(g, user);
  const lisible = await portee.predicatObjet();
  const k = g.db.k;
  const colonnes = ['id', 'kind', 'name', 'data', 'registre_id'] as const;

  // 1) Fiches de l'étude, puis celles qu'elles citent hors de l'étude (source de la bibliothèque, scénario stratégique
  //    d'une autre étude du périmètre…), par lots : trois tours au plus, une requête par tour.
  const brutes = (await k
    .selectFrom('grc_objects')
    .select(colonnes)
    .where('smsi_id', '=', smsi)
    .where('archived', '=', false)
    .where('kind', 'in', TYPES_ETUDE)
    .where(sql<string>`data->>'studyRef'`, '=', 'object:' + id)
    .orderBy('name')
    .orderBy('id')
    .limit(BORNE)
    .execute()) as unknown as Fiche[];
  const tronque = brutes.length >= BORNE;
  const parRef = new Map<string, Fiche>();
  const vues = new Set<string>();
  let lot = brutes;
  for (let tour = 0; tour < 4 && lot.length; tour++) {
    for (const f of lot) {
      vues.add(f.id);
      if (lisible(f)) parRef.set('object:' + f.id, f);
    }
    if (tour === 3) break;
    const manquants = [
      ...new Set(
        lot.flatMap(suivies).flatMap((r) => {
          const i = idDe(r);
          return i && UUID.test(i) && !vues.has(i) ? [i] : [];
        }),
      ),
    ];
    for (const i of manquants) vues.add(i);
    lot = manquants.length
      ? ((await k
          .selectFrom('grc_objects')
          .select(colonnes)
          .where('smsi_id', '=', smsi)
          .where('archived', '=', false)
          .where('kind', 'in', TYPES_ETUDE)
          .where('id', 'in', manquants)
          .execute()) as unknown as Fiche[])
      : [];
  }
  const fiche = (ref: unknown, kind: GrcKind) => {
    const f = typeof ref === 'string' ? parRef.get(ref) : undefined;
    return f && f.kind === kind ? f : null;
  };
  const fiches = (refs: unknown, kind: GrcKind) =>
    valeursRef(refs).flatMap((r) => {
      const f = fiche(r, kind);
      return f ? [f] : [];
    });

  const propres = brutes.filter((f) => parRef.has('object:' + f.id));
  const operationnels = propres.filter((f) => f.kind === 'operational_scenario');
  const strategiques = propres.filter((f) => f.kind === 'strategic_scenario');

  // 2) Risques liés aux scénarios opérationnels et leur appréciation retenue (validée d'abord, puis la plus récente).
  const refsOp = operationnels.map((o) => 'object:' + o.id);
  const risques = refsOp.length
    ? (
        (await k
          .selectFrom('grc_objects')
          .select(colonnes)
          .where('smsi_id', '=', smsi)
          .where('archived', '=', false)
          .where('kind', '=', 'risk')
          .where(sql<string>`data->>'scenarioRef'`, 'in', refsOp)
          .orderBy('name')
          .orderBy('id')
          .limit(BORNE)
          .execute()) as unknown as Fiche[]
      ).filter(lisible)
    : [];
  const appreciations = new Map(
    (risques.length
      ? await k
          .selectFrom('grc_risk_evaluations as e')
          .innerJoin('grc_method_versions as m', 'm.id', 'e.method_version_id')
          .distinctOn('e.risk_id')
          .select(['e.risk_id as risque', 'e.result as resultat', 'm.definition as definition'])
          .where('e.smsi_id', '=', smsi)
          .where(
            'e.risk_id',
            'in',
            risques.map((r) => r.id),
          )
          .orderBy('e.risk_id')
          .orderBy(sql`(e.decision = 'approved')`, 'desc')
          .orderBy('e.revision', 'desc')
          .execute()
      : []
    ).map((e) => [e.risque, e] as const),
  );
  const risquesDe = new Map<string, LigneScenario['risques']>();
  for (const r of risques) {
    const e = appreciations.get(r.id);
    const resultat = e?.resultat as Parameters<typeof niveau>[0];
    const niveaux = ((e?.definition as { levels?: { id: string }[] } | undefined)?.levels ?? []).filter(
      (l) => typeof l?.id === 'string',
    );
    const cle = texte(r.data.scenarioRef);
    risquesDe.set(cle, [
      ...(risquesDe.get(cle) ?? []),
      {
        id: r.id,
        nom: r.name,
        code: texte(r.data.code),
        brut: niveau(resultat, 'gross', niveaux),
        residuel: niveau(resultat, 'residual', niveaux),
      },
    ]);
  }

  // 3) Mesures citées (prévention et protection), lisibles seulement (module Audit), puis leurs actions liées lisibles.
  const champsMesures = [...PHASES_MODE_OPERATOIRE.map((p) => p.mesures), CHAMP_MESURES_PROTECTION];
  const idsMesures = [
    ...new Set(
      operationnels.flatMap((o) =>
        champsMesures.flatMap((c) =>
          valeursRef(o.data[c]).flatMap((r) => {
            const i = idDe(r);
            return i && UUID.test(i) ? [i] : [];
          }),
        ),
      ),
    ),
  ];
  const mesuresLues = idsMesures.length
    ? (
        (await k
          .selectFrom('grc_objects')
          .select(colonnes)
          .where('smsi_id', '=', smsi)
          .where('archived', '=', false)
          .where('kind', '=', 'measure')
          .where('id', 'in', idsMesures)
          .execute()) as unknown as Fiche[]
      ).filter(lisible)
    : [];
  const refsMesures = mesuresLues.map((m) => 'object:' + m.id);
  const liens = refsMesures.length
    ? await k
        .selectFrom('grc_links')
        .select(['source_ref', 'target_ref'])
        .where('smsi_id', '=', smsi)
        .where((eb) => eb.or([eb('source_ref', 'in', refsMesures), eb('target_ref', 'in', refsMesures)]))
        .limit(5000)
        .execute()
    : [];
  const ensembleMesures = new Set(refsMesures);
  const actionsDe = new Map<string, Set<string>>();
  for (const l of liens) {
    for (const [mesure, autre] of [
      [l.source_ref, l.target_ref],
      [l.target_ref, l.source_ref],
    ] as const) {
      const i = idDe(autre);
      if (ensembleMesures.has(mesure) && i && UUID.test(i))
        actionsDe.set(mesure, (actionsDe.get(mesure) ?? new Set()).add(i));
    }
  }
  const idsActions = [...new Set([...actionsDe.values()].flatMap((s) => [...s]))];
  const actions = new Map(
    (idsActions.length
      ? await (
          await portee.filtrerObjets(
            k
              .selectFrom('grc_objects')
              .select(['id', 'name', 'data'])
              .where('kind', '=', 'action')
              .where('archived', '=', false)
              .where('id', 'in', idsActions),
          )
        ).execute()
      : []
    ).map((a) => [a.id, a] as const),
  );
  const terminaux = new Set(
    actions.size ? (await g.politiqueDe(smsi)).definition.statuses.filter((s) => s.terminal).map((s) => s.id) : [],
  );

  // 4) Porteurs : libellés résolus en trois requêtes au plus (personnes, groupes, fonctions).
  const designation = (data: Record<string, unknown>): ResponsableRef | null => {
    const r = data.responsable as ResponsableRef | null | undefined;
    if (r && typeof r === 'object' && typeof r.id === 'string' && UUID.test(r.id)) return r;
    return typeof data.ownerId === 'string' && UUID.test(data.ownerId)
      ? { type: 'utilisateur', id: data.ownerId }
      : null;
  };
  const demandes = { utilisateur: new Set<string>(), groupe: new Set<string>(), fonction: new Set<string>() };
  for (const m of mesuresLues) {
    const d = designation(m.data);
    if (d && demandes[d.type]) demandes[d.type].add(d.id);
  }
  const libelles = new Map<string, string>();
  if (demandes.utilisateur.size)
    for (const u of await k
      .selectFrom('users as u')
      .select(['u.id', nomAffiche.as('l')])
      .where('u.id', 'in', [...demandes.utilisateur])
      .execute())
      libelles.set('utilisateur:' + u.id, u.l);
  if (demandes.groupe.size)
    for (const x of await k
      .selectFrom('groups')
      .select(['id', 'name'])
      .where('id', 'in', [...demandes.groupe])
      .execute())
      libelles.set('groupe:' + x.id, x.name);
  if (demandes.fonction.size)
    for (const x of await k
      .selectFrom('fonctions')
      .select(['id', 'name'])
      .where('id', 'in', [...demandes.fonction])
      .execute())
      libelles.set('fonction:' + x.id, x.name);

  const mesures: Record<string, MesureScenario> = {};
  for (const m of mesuresLues) {
    const ref = 'object:' + m.id;
    const d = designation(m.data);
    const etat = texte(m.data.implementationState);
    mesures[ref] = {
      ref,
      id: m.id,
      nom: m.name,
      etat: (['in_place', 'in_progress', 'planned'] as const).find((e) => e === etat) ?? '',
      dueAt: texte(m.data.dueAt),
      porteur: d ? { type: d.type, libelle: libelles.get(`${d.type}:${d.id}`) ?? 'Porteur archivé' } : null,
      actions: [...(actionsDe.get(ref) ?? [])].flatMap((i) => {
        const a = actions.get(i);
        if (!a) return [];
        const data = a.data as Record<string, unknown>;
        const statut = texte(data.status);
        return [
          {
            id: a.id,
            nom: a.name,
            dueAt: typeof data.dueAt === 'string' ? data.dueAt : null,
            ouverte: !terminaux.has(statut) && statut !== 'done',
          },
        ];
      }),
    };
  }

  // 5) Cotations : échelles épinglées par l'étude, sinon échelle par défaut à quatre niveaux.
  const echelles = await libellesEchellesScenario(g, etude.data.configuration);
  const gravitesCatalogue = await libellesGravite(g, etude.data.configuration);
  const echelon = (
    niveauNum: unknown,
    niveauCatalogue: unknown,
    noms: Map<string, string>,
    rangs: Map<string, number>,
    defaut: readonly string[],
  ): EchelonScenario | null => {
    if (typeof niveauCatalogue === 'string' && noms.has(niveauCatalogue))
      return { libelle: noms.get(niveauCatalogue)!, rang: rangs.get(niveauCatalogue) ?? null };
    if (typeof niveauNum === 'number' && niveauNum >= 1 && niveauNum <= defaut.length)
      return { libelle: defaut[niveauNum - 1]!, rang: niveauNum };
    if (typeof niveauNum === 'string' && niveauNum.trim())
      return { libelle: niveauNum.trim().slice(0, 80), rang: null };
    return null;
  };
  const sansRang = new Map<string, number>();

  const resume = (strat: Fiche | null) => {
    const couple = strat ? fiche(strat.data.srOvRef, 'sr_ov') : null;
    const source = couple ? fiche(couple.data.sourceRef, 'risk_source') : null;
    return {
      strategiqueId: strat?.id ?? null,
      source:
        source || couple ? { nom: source?.name ?? couple!.name, objectif: texte(couple?.data.objective).trim() } : null,
      partiesPrenantes: strat ? fiches(strat.data.partyRefs, 'ecosystem_party').map((p) => p.name) : [],
      evenements: strat
        ? fiches(strat.data.fearedEventRefs, 'feared_event').map((e) => ({
            nom: e.name,
            valeurMetier: fiche(e.data.businessAssetRef, 'business_asset')?.name ?? null,
            gravite: echelon(e.data.gravity, e.data.severityLevel, gravitesCatalogue, sansRang, ECHELLE_GRAVITE),
            consequences: texte(e.data.consequences).trim(),
          }))
        : [],
      gravite: strat
        ? echelon(strat.data.gravity, strat.data.severityLevel, echelles.gravite, echelles.rangGravite, ECHELLE_GRAVITE)
        : null,
    };
  };
  const lisibles = (refs: unknown) => valeursRef(refs).filter((r) => r in mesures);
  const lignes: LigneScenario[] = operationnels.map((o) => {
    const strat = fiche(o.data.strategicScenarioRef, 'strategic_scenario');
    return {
      id: o.id,
      type: 'operationnel' as const,
      nom: o.name,
      ...resume(strat),
      biensSupports: fiches(o.data.supportAssetRefs, 'support_asset').map((b) => b.name),
      vraisemblance: echelon(
        o.data.likelihood,
        o.data.likelihoodLevel,
        echelles.vraisemblance,
        echelles.rangVraisemblance,
        ECHELLE_VRAISEMBLANCE,
      ),
      risques: risquesDe.get('object:' + o.id) ?? [],
      etapes: PHASES_MODE_OPERATOIRE.map((p) => ({
        phase: p.id,
        libelle: texte(o.data[p.etape]).trim(),
        mesures: lisibles(o.data[p.mesures]),
      })),
      protection: lisibles(o.data[CHAMP_MESURES_PROTECTION]),
      sequence: texte(o.data.attackSequence).trim(),
    };
  });
  // Scénario stratégique sans scénario opérationnel lisible : « mode opératoire à décrire » (ADR 0118, décision 6).
  const declines = new Set(operationnels.map((o) => texte(o.data.strategicScenarioRef)));
  for (const s of strategiques)
    if (!declines.has('object:' + s.id))
      lignes.push({
        id: s.id,
        type: 'strategique',
        nom: s.name,
        ...resume(s),
        biensSupports: [],
        vraisemblance: null,
        risques: [],
        etapes: PHASES_MODE_OPERATOIRE.map((p) => ({ phase: p.id, libelle: '', mesures: [] })),
        protection: [],
        sequence: texte(s.data.attackPath).trim(),
      });
  return {
    etude: {
      id: etude.id,
      nom: etude.name,
      assessedAt: texte(etude.data.assessedAt),
      reviewAt: texte(etude.data.reviewAt),
    },
    lignes,
    mesures,
    tronque,
  };
}
