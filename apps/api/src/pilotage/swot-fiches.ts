/* SWOT d'un processus construit depuis les fiches du registre (ADR 0116, décisions du RSSI du 29/11/2026). Lecture seule et
   agrégée, à la source des données, sans copie ni enregistrement :
   - forces : indicateurs atteints et objectifs entièrement atteints (calculs du tableau de bord et de la revue de direction,
     `etatIndicateur`, `objectifAtteint`) ;
   - faiblesses : constats ouverts classés non-conformité majeure, mineure ou point sensible (`natureConstat`, statut autre
     que « clos » comme les compteurs d'écarts), puis indicateurs non atteints ;
   - opportunités : pistes de progrès ouvertes (constats de nature « opportunité »), puis enjeux externes favorables ;
   - menaces : risques, niveau résiduel le plus élevé d'abord selon l'échelle de la méthode d'appréciation, puis enjeux
     externes défavorables ; enjeux internes favorables en forces, défavorables en faiblesses ;
   - puis, en complément, les lignes saisies dans les analyses SWOT du processus.
   Enjeux (décisions du RSSI du 29/11/2026) : seul un enjeu dont le sens est réglé dans le registre des enjeux entre ; une
   ligne par enjeu, lue comme le PESTEL (doublons du périmètre commun fusionnés) ; rattachement par les processus de l'enjeu
   de la carte (`procs`) ou par une fiche de contexte rattachée au processus (lien transverse ou référence de la fiche). Un
   enjeu tiré de l'analyse SWOT du processus n'est pas repris : il y figure déjà comme ligne saisie.
   Synthèse (même lot) : nombre d'éléments par quadrant de chaque processus du périmètre, en une lecture groupée, pour les
   repères du rail.
   Rattachement au processus : objectifs par leur champ `processes` (et leurs indicateurs), comme les cartes des processus ;
   indicateurs, constats, risques et analyses aussi par un lien transverse dans un sens ou dans l'autre ; constats et risques
   par une référence de leur fiche (`grcReferences` : références, champs de liaison typés, valeurs des étapes).
   Porte de lecture (ADR 0083) : état historique rédigé pour le lecteur, module de chaque type, registres restreints masqués,
   périmètre vérifié ; un module illisible ne retire que ses éléments. */
import {
  CLES_QUADRANT_SWOT,
  ECART_CLASSIFICATION_LABELS,
  GRC_MODULES,
  etatIndicateur,
  formatValeurIndicateur,
  grcReferences,
  lienFicheSwot,
  lignesSwot,
  natureConstat,
  objectifAtteint,
  objectifsPilotage,
  valeurIndicateur,
  type ElementSwot,
  type FicheLiee,
  type GrcKind,
  type SwotFiches,
  type SwotSynthese,
} from '@suivi/shared';
import { isObject, type JsonObject } from '@suivi/shared/legacy';
import { sql } from 'kysely';
import type { SessionUser } from '../auth.js';
import { PorteeLecture } from '../acces/portee.js';
import { DEFAULT_SMSI, type Grc } from '../grc/core.js';
import { horsRegistresMasques } from '../grc/registres.js';
import { etatPilotageDe, perimetreDe } from '../historique/registre.js';
import { HttpError } from '../http/errors.js';
import type { Services } from '../services.js';
import { lireSens } from './enjeux-reglages.js';
import { PilotageLegacy } from './legacy.js';
import { PilotagePestel, type EnjeuFusionne } from './pestel.js';

type Obj = Record<string, unknown>;
const lignes = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter(isObject) : []);
const texte = (v: unknown) => (typeof v === 'string' ? v : '');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** Borne de chaque lecture de fiches du registre (comme les cartes des processus). */
const LIMITE = 2000;
/** Ordre des constats dans les faiblesses : majeures, mineures, points sensibles. */
const RANG_CONSTAT = { majeure: 0, mineure: 1, point_sensible: 2 } as const;

interface Niveau {
  libelle: string;
  rang: number;
  score: number | null;
}

/** Risques et pistes de progrès désignés par leur référence (`object:<uuid>`), tels que le lecteur peut les lire (porte de
    lecture : types lisibles, registres masqués du périmètre, prédicat de la porte) : fiches non archivées du périmètre ;
    un constat n'est rendu que s'il est une piste de progrès. Sert aux fiches rattachées aux enjeux du PESTEL
    (traçabilité 4.1 → 6.1, décision du RSSI du 29/11/2026). */
export async function fichesLisibles(
  g: Grc,
  smsi: string,
  user: SessionUser,
  refs: Iterable<string>,
): Promise<Map<string, FicheLiee>> {
  const ids = [
    ...new Set([...refs].flatMap((r) => (r.startsWith('object:') && UUID.test(r.slice(7)) ? [r.slice(7)] : []))),
  ];
  const out = new Map<string, FicheLiee>();
  if (!ids.length) return out;
  const portee = PorteeLecture.pour(g, user);
  const types = new Set(await portee.typesLisibles());
  const kinds = (['risk', 'nonconformity'] as const).filter((k) => types.has(k));
  if (!kinds.length) return out;
  const lisible = await portee.predicatObjet();
  const masques = await portee.masquesDuPerimetre(smsi);
  const rows = await g.db.k
    .selectFrom('grc_objects')
    .select(['id', 'kind', 'name', 'data', 'registre_id'])
    .where('smsi_id', '=', smsi)
    .where(sql<boolean>`id = any(${ids}::uuid[])`)
    .where('kind', 'in', kinds)
    .where('archived', '=', false)
    .where(horsRegistresMasques(masques))
    .orderBy(sql`lower(name)`)
    .orderBy('id')
    .execute();
  for (const o of rows) {
    if (!lisible({ kind: o.kind as GrcKind, registre_id: o.registre_id })) continue;
    const ref = `object:${o.id}`;
    const source = o.kind === 'risk' ? 'risque' : natureConstat(o.data as Obj) === 'piste' ? ('piste' as const) : null;
    if (!source) continue;
    out.set(ref, {
      ref,
      intitule: o.name,
      source,
      lien: lienFicheSwot(smsi, source === 'risque' ? 'risque' : 'constat', ref)!,
    });
  }
  return out;
}

/** Processus dont on construit le SWOT : référence et identifiant dans l'outil de suivi (nul pour une fiche du Pilotage). */
interface ProcessusCible {
  ref: string;
  idHistorique: string | null;
}
type Rattache = { id: string; kind: GrcKind; name: string; data: Obj; refs: string[] };

export class PilotageSwotFiches {
  constructor(
    private readonly g: Grc,
    /** Services : lecture des enjeux de la carte de contexte (comme le PESTEL) ; sans eux, ces enjeux ne sont pas lus. */
    private readonly svc?: Services,
  ) {}

  /** Droits, état rédigé et lecteur : communs à une lecture et à la synthèse. */
  private async socle(smsi: string, user: SessionUser) {
    await this.g.access(smsi, user);
    await this.g.permission(user, GRC_MODULES.swot, 'lire');
    const portee = PorteeLecture.pour(this.g, user);
    const etat = await portee.etatHistorique();
    return { smsi, user, portee, etat };
  }

  async lire(smsi: string, processusRef: string, user: SessionUser): Promise<SwotFiches> {
    const socle = await this.socle(smsi, user);
    // Processus : de l'outil de suivi (périmètre porté par la fiche, BUG-055) ou fiche du Pilotage (lecture unitaire).
    let nom: string,
      idHistorique: string | null = null;
    if (processusRef.startsWith('legacy:processes:')) {
      const id = processusRef.slice('legacy:processes:'.length);
      const p = lignes(socle.etat.data.processes).find(
        (x) => texte(x.id) === id && perimetreDe(x as JsonObject) === smsi,
      );
      if (!p) throw new HttpError(404, 'Processus introuvable dans ce périmètre.');
      nom = texte(p.name) || id;
      idHistorique = id;
    } else {
      const o = await this.g.object(smsi, processusRef.slice('object:'.length), user);
      if (o.kind !== 'process' || o.archived) throw new HttpError(404, 'Processus introuvable dans ce périmètre.');
      nom = o.name;
    }
    const { parProcessus, tronque } = await this.construire(socle, [{ ref: processusRef, idHistorique }], true);
    return { processus: { ref: processusRef, nom }, elements: parProcessus.get(processusRef) ?? [], tronque };
  }

  /** Synthèse pour le rail (décision du RSSI du 29/11/2026) : nombre d'éléments par quadrant du SWOT de CHAQUE processus du
      périmètre (processus de l'outil de suivi du périmètre, fiches de processus du Pilotage lisibles), en une lecture
      groupée : mêmes règles et même porte que la lecture d'un processus, sans le niveau des risques (inutile au compte). */
  async synthese(smsi: string, user: SessionUser): Promise<SwotSynthese> {
    const socle = await this.socle(smsi, user);
    const cibles: ProcessusCible[] = lignes(socle.etat.data.processes)
      .filter((x) => texte(x.id) && perimetreDe(x as JsonObject) === smsi)
      .map((x) => ({ ref: `legacy:processes:${texte(x.id)}`, idHistorique: texte(x.id) }));
    if ((await socle.portee.typesLisibles()).includes('process')) {
      const lisible = await socle.portee.predicatObjet();
      const masques = await socle.portee.masquesDuPerimetre(smsi);
      const natifs = await this.g.db.k
        .selectFrom('grc_objects')
        .select(['id', 'kind', 'registre_id'])
        .where('smsi_id', '=', smsi)
        .where('kind', '=', 'process')
        .where('archived', '=', false)
        .where(horsRegistresMasques(masques))
        .orderBy('id')
        .limit(LIMITE)
        .execute();
      for (const o of natifs)
        if (lisible({ kind: 'process', registre_id: o.registre_id }))
          cibles.push({ ref: `object:${o.id}`, idHistorique: null });
    }
    const { parProcessus, tronque } = await this.construire(socle, cibles, false);
    return {
      processus: cibles.map((p) => {
        const elements = parProcessus.get(p.ref) ?? [];
        const compte = (q: (typeof CLES_QUADRANT_SWOT)[number]) => elements.filter((e) => e.quadrant === q).length;
        return { ref: p.ref, quadrants: { S: compte('S'), W: compte('W'), O: compte('O'), T: compte('T') } };
      }),
      tronque,
    };
  }

  /** Éléments du SWOT de chaque processus, lus en une fois : liens, fiches rattachées, indicateurs et objectifs, enjeux. */
  private async construire(
    socle: Awaited<ReturnType<PilotageSwotFiches['socle']>>,
    cibles: readonly ProcessusCible[],
    detail: boolean,
  ): Promise<{ parProcessus: Map<string, ElementSwot[]>; tronque: boolean }> {
    const { smsi, user, portee, etat } = socle;
    const parProcessus = new Map<string, ElementSwot[]>();
    if (!cibles.length) return { parProcessus, tronque: false };
    const refs = cibles.map((p) => p.ref);
    const borne = LIMITE * Math.min(cibles.length, 10);

    // Liens transverses des processus, dans un sens ou dans l'autre : références des éléments reliés à chacun.
    const liens = await this.g.db.k
      .selectFrom('grc_links')
      .select(['source_ref', 'target_ref'])
      .where('smsi_id', '=', smsi)
      .where((eb) => eb.or([eb('source_ref', 'in', refs), eb('target_ref', 'in', refs)]))
      .limit(borne + 1)
      .execute();
    let tronque = liens.length > borne;
    const relies = new Map(refs.map((r) => [r, new Set<string>()]));
    for (const l of liens) {
      relies.get(l.source_ref)?.add(l.target_ref);
      relies.get(l.target_ref)?.add(l.source_ref);
    }

    // Fiches du registre rattachées : constats, risques, analyses SWOT et fiches de contexte, selon les droits du lecteur.
    const lisible = await portee.predicatObjet();
    const types = new Set(await portee.typesLisibles());
    const kinds = (['nonconformity', 'risk', 'swot', 'context'] as const).filter((k) => types.has(k));
    const idsRelies = [
      ...new Set(
        [...relies.values()].flatMap((set) =>
          [...set].flatMap((r) => (r.startsWith('object:') && UUID.test(r.slice(7)) ? [r.slice(7)] : [])),
        ),
      ),
    ];
    const masques = await portee.masquesDuPerimetre(smsi);
    const objets = kinds.length
      ? await this.g.db.k
          .selectFrom('grc_objects')
          .select(['id', 'kind', 'name', 'data', 'registre_id'])
          .where('smsi_id', '=', smsi)
          .where('kind', 'in', kinds)
          .where('archived', '=', false)
          .where(horsRegistresMasques(masques))
          // Présélection : relié par un lien, ou référence d'un des processus quelque part dans la fiche (valeurs liées,
          // chemin fixe) ; la règle exacte (`grcReferences`) est appliquée ensuite.
          .where((eb) =>
            eb.or([
              ...(idsRelies.length ? [eb(sql<boolean>`id = any(${idsRelies}::uuid[])`, '=', true)] : []),
              eb(
                sql<boolean>`jsonb_path_exists(data, '$.** ? (@ == $refs[*])', jsonb_build_object('refs', to_jsonb(${refs}::text[])))`,
                '=',
                true,
              ),
            ]),
          )
          .orderBy(sql`lower(name)`)
          .orderBy('id')
          .limit(borne + 1)
          .execute()
      : [];
    if (objets.length > borne) tronque = true;
    const fiches: Rattache[] = objets
      .slice(0, borne)
      .map((o) => ({ ...o, kind: o.kind as GrcKind, data: o.data as Obj }))
      .filter((o) => lisible(o))
      .map((o) => ({ id: o.id, kind: o.kind, name: o.name, data: o.data, refs: grcReferences(o.data) }));

    // Indicateurs et objectifs de l'outil de suivi du périmètre (même modèle que le tableau de bord et la revue).
    const etatObj = etatPilotageDe(etat.data, [smsi]);
    const tousObjectifs = objectifsPilotage(etatObj);
    const indicateursEtat = lignes(etatObj.indicators);
    // Enjeux orientés, une ligne par enjeu (lecture du PESTEL, doublons du périmètre commun fusionnés).
    const enjeux = (await this.enjeuxOrientes(smsi, user)).filter((e) => e.sens);
    // Niveau résiduel des risques (lecture détaillée seulement) : une requête pour tous.
    const niveaux = detail
      ? await this.niveauxResiduels(
          smsi,
          fiches.filter((o) => o.kind === 'risk').map((o) => o.id),
        )
      : new Map<string, Niveau>();

    for (const p of cibles) {
      const lies = relies.get(p.ref)!;
      const rattaches = fiches.filter(
        (o) => lies.has(`object:${o.id}`) || (o.kind !== 'swot' && o.refs.includes(p.ref)),
      );
      parProcessus.set(
        p.ref,
        this.elements(smsi, etat, etatObj, tousObjectifs, indicateursEtat, p, lies, rattaches, enjeux, niveaux),
      );
    }
    return { parProcessus, tronque };
  }

  /** Enjeux du périmètre avec leur sens, lus comme le PESTEL (fusion des doublons du périmètre commun) ; sans services,
      seules les fiches de contexte du périmètre sont lues. */
  private async enjeuxOrientes(smsi: string, user: SessionUser): Promise<EnjeuFusionne[]> {
    if (!this.svc) return [];
    const sens = await lireSens(this.g.db.k, smsi);
    if (!Object.keys(sens).length) return [];
    return (await new PilotagePestel(this.g, this.svc).enjeuxFusionnes(smsi, user)).enjeux;
  }

  /** Éléments du SWOT d'un processus, dans l'ordre de la matrice. */
  private elements(
    smsi: string,
    etat: { version: number; data: JsonObject },
    etatObj: JsonObject,
    tousObjectifs: ReturnType<typeof objectifsPilotage>,
    indicateursEtat: Obj[],
    p: ProcessusCible,
    relies: ReadonlySet<string>,
    rattaches: readonly Rattache[],
    enjeux: readonly EnjeuFusionne[],
    niveaux: ReadonlyMap<string, Niveau>,
  ): ElementSwot[] {
    const idHistorique = p.idHistorique;
    const elements: ElementSwot[] = [];
    const fiche = (e: Omit<ElementSwot, 'lien' | 'analyse'>): ElementSwot => ({
      ...e,
      lien: lienFicheSwot(smsi, e.source, e.ref),
      analyse: null,
    });

    const objectifs = tousObjectifs.filter((o) => idHistorique && o.processus.includes(idHistorique));
    const indicateursDesObjectifs = new Set(objectifs.flatMap((o) => o.indicateurs.map((i) => i.id)));
    const indicateurs = indicateursEtat.filter(
      (i) =>
        texte(i.id) && (indicateursDesObjectifs.has(texte(i.id)) || relies.has(`legacy:indicators:${texte(i.id)}`)),
    );
    const atteints: ElementSwot[] = [],
      nonAtteints: ElementSwot[] = [];
    for (const i of indicateurs) {
      const e = etatIndicateur(i, etatObj);
      if (e !== 'ok' && e !== 'ko') continue;
      const cible = `${texte(i.dir)} ${formatValeurIndicateur(i, i.target)}`.trim();
      const element = fiche({
        quadrant: e === 'ok' ? 'S' : 'W',
        source: 'indicateur',
        ref: `legacy:indicators:${texte(i.id)}`,
        intitule: texte(i.name) || texte(i.id),
        detail: `${formatValeurIndicateur(i, valeurIndicateur(i, etatObj).v)} · cible ${cible}`,
      });
      (e === 'ok' ? atteints : nonAtteints).push(element);
    }
    elements.push(...atteints);
    for (const o of objectifs.filter(objectifAtteint))
      elements.push(
        fiche({
          quadrant: 'S',
          source: 'objectif',
          ref: `legacy:objectives:${o.id}`,
          intitule: o.nom || o.id,
          detail: `${o.atteints}/${o.indicateurs.length} indicateur${o.indicateurs.length > 1 ? 's' : ''} atteint${o.atteints > 1 ? 's' : ''}`,
        }),
      );

    // Faiblesses : constats ouverts classés ; puis indicateurs non atteints. Opportunités : pistes de progrès ouvertes.
    const constats = rattaches.filter((o) => o.kind === 'nonconformity' && texte(o.data.status) !== 'closed');
    const ecarts = constats
      .map((o) => ({ o, nature: natureConstat(o.data) }))
      .filter((x): x is { o: (typeof constats)[number]; nature: keyof typeof RANG_CONSTAT } => x.nature in RANG_CONSTAT)
      .sort((a, b) => RANG_CONSTAT[a.nature] - RANG_CONSTAT[b.nature]);
    for (const { o, nature } of ecarts)
      elements.push(
        fiche({
          quadrant: 'W',
          source: 'constat',
          ref: `object:${o.id}`,
          intitule: o.name,
          detail: ECART_CLASSIFICATION_LABELS[nature],
        }),
      );
    elements.push(...nonAtteints);
    for (const o of constats.filter((x) => natureConstat(x.data) === 'piste'))
      elements.push(
        fiche({
          quadrant: 'O',
          source: 'constat',
          ref: `object:${o.id}`,
          intitule: o.name,
          detail: 'Piste de progrès',
        }),
      );

    // Menaces : risques, niveau résiduel retenu (appréciation validée d'abord, sinon la plus récente, comme le registre).
    const risques = rattaches.filter((o) => o.kind === 'risk');
    const sansNiveau: Niveau = { libelle: 'Non apprécié', rang: -1, score: null };
    risques
      .map((r) => ({ r, n: niveaux.get(r.id) ?? sansNiveau }))
      .sort((a, b) => b.n.rang - a.n.rang || (b.n.score ?? -1) - (a.n.score ?? -1))
      .forEach(({ r, n }) =>
        elements.push(
          fiche({ quadrant: 'T', source: 'risque', ref: `object:${r.id}`, intitule: r.name, detail: n.libelle }),
        ),
      );

    // Enjeux orientés dans le registre des enjeux : externe favorable → opportunité, externe défavorable → menace, interne
    // favorable → force, interne défavorable → faiblesse (décisions du RSSI du 29/11/2026). Rattachement : processus de
    // l'enjeu de la carte (hors analyse SWOT du processus, déjà présente en lignes saisies) ou fiche de contexte rattachée.
    const contextes = new Set(rattaches.filter((o) => o.kind === 'context').map((o) => o.id));
    const deContexte = (r: string) => /^context:([0-9a-f-]{36}):\d+$/.exec(r)?.[1];
    enjeux
      .filter(
        (e) =>
          (idHistorique && e.processus.includes(idHistorique) && !e.swotProcs.includes(idHistorique)) ||
          [e.ref, ...e.alias].some((r) => contextes.has(deContexte(r) ?? '')),
      )
      .sort((a, b) => a.label.localeCompare(b.label, 'fr') || a.ref.localeCompare(b.ref))
      .forEach((e) => {
        const favorable = e.sens === 'favorable';
        const externe = e.nature === 'ext';
        elements.push(
          fiche({
            quadrant: externe ? (favorable ? 'O' : 'T') : favorable ? 'S' : 'W',
            source: 'enjeu',
            ref: e.ref,
            intitule: e.label,
            detail: `Enjeu ${externe ? 'externe' : 'interne'} ${favorable ? 'favorable' : 'défavorable'}`,
          }),
        );
      });

    // Complément : lignes saisies dans les analyses du processus (fiche historique « par processus » et analyses reliées).
    for (const a of this.analyses(smsi, etat, idHistorique, relies, rattaches))
      for (const q of CLES_QUADRANT_SWOT)
        lignesSwot(a.data, q).forEach((t, n) =>
          elements.push({
            quadrant: q,
            source: 'saisi',
            ref: `${a.ref}:${q}:${n}`,
            intitule: t,
            detail: '',
            lien: null,
            analyse: a.ref,
          }),
        );

    // Ordre de la matrice : quadrant par quadrant, éléments des fiches avant les lignes saisies (ordre d'ajout conservé).
    const rang = (e: ElementSwot) => CLES_QUADRANT_SWOT.indexOf(e.quadrant) * 2 + (e.source === 'saisi' ? 1 : 0);
    const tries = elements.map((e, i) => ({ e, i })).sort((a, b) => rang(a.e) - rang(b.e) || a.i - b.i);
    return tries.map((x) => x.e);
  }

  /** Analyses SWOT du processus : fiches historiques du périmètre commun saisies pour ce processus ou reliées, et fiches du
      Pilotage reliées (déjà filtrées par la porte), dans cet ordre, chacune une fois. */
  private analyses(
    smsi: string,
    etat: { version: number; data: JsonObject },
    idHistorique: string | null,
    relies: ReadonlySet<string>,
    rattaches: readonly { id: string; kind: GrcKind; name: string; data: Obj }[],
  ): { ref: string; data: Obj }[] {
    const out: { ref: string; data: Obj }[] = [];
    // Les analyses du registre historique relèvent du pilotage commun : servies sous ce seul périmètre (comme leur fiche).
    if (smsi === DEFAULT_SMSI) {
      const adaptateur = new PilotageLegacy(this.g);
      for (const s of lignes(etat.data.swots)) {
        const ref = `legacy:swots:${texte(s.id)}`;
        if (texte(s.id) && ((idHistorique && texte(s.process) === idHistorique) || relies.has(ref)))
          out.push({ ref, data: adaptateur.dto(smsi, 'swots', s as JsonObject, etat.version).data });
      }
    }
    for (const o of rattaches) if (o.kind === 'swot') out.push({ ref: `object:${o.id}`, data: o.data });
    return out;
  }

  /** Niveau résiduel de chaque risque et son rang dans l'échelle des niveaux de la méthode (du plus faible au plus élevé). */
  private async niveauxResiduels(smsi: string, ids: string[]): Promise<Map<string, Niveau>> {
    if (!ids.length) return new Map();
    const rows = await this.g.db.k
      .selectFrom('grc_risk_evaluations as e')
      .innerJoin('grc_method_versions as mv', 'mv.id', 'e.method_version_id')
      .distinctOn('e.risk_id')
      .select(['e.risk_id', 'e.result', 'mv.definition'])
      .where('e.smsi_id', '=', smsi)
      .where('e.risk_id', 'in', ids)
      .orderBy('e.risk_id')
      .orderBy(sql`(e.decision = 'approved')`, 'desc')
      .orderBy('e.revision', 'desc')
      .execute();
    const out = new Map<string, Niveau>();
    for (const r of rows) {
      const residuel = isObject(r.result) && isObject(r.result.residual) ? (r.result.residual as Obj) : null;
      if (!residuel) continue;
      const niveaux = isObject(r.definition) && Array.isArray(r.definition.levels) ? r.definition.levels : [];
      const rang = niveaux.findIndex((l) => isObject(l) && l.id === residuel.level);
      out.set(r.risk_id, {
        libelle: texte(residuel.label) || texte(residuel.level) || 'Non apprécié',
        rang,
        score: typeof residuel.score === 'number' ? residuel.score : null,
      });
    }
    return out;
  }
}
