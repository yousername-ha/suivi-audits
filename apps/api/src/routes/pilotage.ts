import { z } from 'zod';
import {
  jourParis,
  GrcRef,
  GRC_MODULES,
  MatriceDecisionsBody,
  MatriceDecisionsReponse,
  MetriqueBody,
  PilotageRecord,
  Recurrence,
  SuppressionBody,
  FichesEnjeuBody,
  SensEnjeuxBody,
  SwotFiches,
  SwotFichesQuery,
  SwotSynthese,
} from '@suivi/shared';
import type { Session } from '../auth.js';
import { Pilotage } from '../pilotage/service.js';
import { PilotageObjectifs } from '../pilotage/objectifs.js';
import { PilotageBoites } from '../pilotage/boites.js';
import { PilotageProcessusCartes } from '../pilotage/processus-cartes.js';
import { PilotagePestel } from '../pilotage/pestel.js';
import { PilotageRevue } from '../pilotage/revue.js';
import { PilotageSwotFiches } from '../pilotage/swot-fiches.js';
import { PorteeLecture } from '../acces/portee.js';
import { horsRegistresMasques } from '../grc/registres.js';
import { HttpError } from '../http/errors.js';
import { route } from '../http/route.js';
import { requireIfMatch, setEtag } from '../http/concurrency.js';
import { classeur, docx, pptx } from '../export/office.js';
import { modeleRevue } from '../export/revue.js';
const base = { tags: ['Pilotage'], access: 'metier' as const };
const scope = z.object({ smsi: z.uuid() });
const cleObjectifs = z.enum(['processes', 'objectives', 'indicators']);
const recordBody = z.object({ ref: GrcRef, decision: PilotageRecord }).strict();
export const pilotageRoutes = [
  /* Matrice « Qui décide quoi » des rôles et responsabilités (ADR 0115) : une par périmètre, vide au départ. */
  route({
    tags: ['Pilotage'],
    access: 'pilotage:lire' as const,
    method: 'GET',
    url: '/api/grc/:smsi/pilotage/responsabilites/raci',
    params: scope,
    response: MatriceDecisionsReponse,
    summary:
      'Matrice « Qui décide quoi » du périmètre (décisions × rôles du registre) et contrôle de la règle « un A, au moins un R »',
    handler: async ({ svc, s, params, reply }) => {
      const r = await svc.grc.raciDecisions.lire(params.smsi, (s as Session).user);
      if (r.matrice) setEtag(reply, r.matrice.version);
      return r;
    },
  }),
  route({
    tags: ['Pilotage'],
    access: 'pilotage:modifier' as const,
    method: 'PUT',
    url: '/api/grc/:smsi/pilotage/responsabilites/raci',
    params: scope,
    body: MatriceDecisionsBody,
    response: MatriceDecisionsReponse,
    summary:
      'Créer (If-Match "0") ou remplacer la matrice « Qui décide quoi » du périmètre ; la règle est signalée, jamais bloquante',
    handler: async ({ svc, s, params, body, req, reply, ip }) => {
      const r = await svc.grc.raciDecisions.enregistrer(
        params.smsi,
        body,
        requireIfMatch(req),
        (s as Session).user,
        ip,
      );
      setEtag(reply, r.matrice.version);
      return r;
    },
  }),
  route({
    ...base,
    method: 'GET',
    url: '/api/grc/:smsi/pilotage/revue/entrees',
    params: scope,
    summary:
      'Entrées de la revue de direction (ISO/IEC 27001:2022, 9.3.2) préparées à partir des données, sans interprétation',
    handler: async ({ svc, s, params }) => new PilotageRevue(svc.grc).entrees(params.smsi, (s as Session).user),
  }),
  route({
    ...base,
    method: 'GET',
    url: '/api/grc/:smsi/pilotage/revue/:id/export',
    params: scope.extend({ id: z.uuid() }),
    query: z.object({ format: z.enum(['docx', 'pptx', 'xlsx']) }),
    summary: 'Exporter une revue de direction : compte rendu Word, support PowerPoint ou classeur Excel',
    handler: async ({ svc, s, params, query, ip, reply }) => {
      const u = (s as Session).user;
      const fiche = await svc.grc.object(params.smsi, params.id, u);
      if (fiche.kind !== 'management_review') throw new HttpError(404, 'Objet introuvable.');
      await svc.grc.permission(u, GRC_MODULES.management_review, 'exporter');
      const modele = modeleRevue({ name: fiche.name, data: fiche.data });
      const fichier = { docx, pptx, xlsx: classeur }[query.format](modele);
      await svc.db.audit(u, ip, 'grc.revue.export', params.id, { format: query.format });
      const jour = jourParis();
      return reply
        .header('Cache-Control', 'no-store')
        .header(
          'Content-Type',
          {
            docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
            xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          }[query.format],
        )
        .header('Content-Disposition', `attachment; filename="revue-de-direction-${jour}.${query.format}"`)
        .send(fichier);
    },
  }),
  route({
    ...base,
    method: 'GET',
    url: '/api/grc/:smsi/pilotage/pestel',
    params: scope,
    summary: 'Enjeux du contexte regroupés selon le PESTEL (enjeux externes) et enjeux internes',
    handler: async ({ svc, s, params }) => new PilotagePestel(svc.grc, svc).lire(params.smsi, (s as Session).user),
  }),
  route({
    ...base,
    method: 'PUT',
    url: '/api/grc/:smsi/pilotage/pestel',
    params: scope,
    body: z.record(z.string(), z.unknown()),
    summary: 'Classer des enjeux externes dans les facteurs du PESTEL',
    handler: async ({ svc, s, params, body, ip }) =>
      new PilotagePestel(svc.grc, svc).affecter(params.smsi, body, (s as Session).user, ip),
  }),
  /* Registre des enjeux (ADR 0116, décisions du RSSI du 29/11/2026) : sens de chaque enjeu du contexte, et risques et pistes
     de progrès qui découlent de chaque enjeu (traçabilité 4.1 → 6.1). */
  route({
    ...base,
    method: 'PUT',
    url: '/api/grc/:smsi/pilotage/pestel/sens',
    params: scope,
    body: SensEnjeuxBody,
    summary: 'Régler le sens (favorable, défavorable) d’enjeux externes du contexte',
    handler: async ({ svc, s, params, body, ip }) =>
      new PilotagePestel(svc.grc, svc).orienter(params.smsi, body, (s as Session).user, ip),
  }),
  route({
    ...base,
    method: 'PUT',
    url: '/api/grc/:smsi/pilotage/pestel/fiches',
    params: scope,
    body: FichesEnjeuBody,
    summary: 'Rattacher à un enjeu externe les risques et pistes de progrès qui en découlent, ou les en détacher',
    handler: async ({ svc, s, params, body, ip }) =>
      new PilotagePestel(svc.grc, svc).relier(params.smsi, body, (s as Session).user, ip),
  }),
  /* SWOT d'un processus construit depuis les fiches du registre (ADR 0116), lignes saisies des analyses en complément. */
  route({
    tags: ['Pilotage'],
    access: 'pilotage:lire' as const,
    method: 'GET',
    url: '/api/grc/:smsi/pilotage/swot/fiches',
    params: scope,
    query: SwotFichesQuery,
    response: SwotFiches,
    summary:
      'SWOT d’un processus construit depuis les fiches : indicateurs et objectifs atteints, constats ouverts, indicateurs non atteints, pistes de progrès, risques, puis lignes saisies des analyses',
    handler: async ({ svc, s, params, query }) =>
      new PilotageSwotFiches(svc.grc, svc).lire(params.smsi, query.processus, (s as Session).user),
  }),
  /* Synthèse du SWOT de tous les processus du périmètre (repères du rail, ADR 0116), en une lecture groupée. */
  route({
    tags: ['Pilotage'],
    access: 'pilotage:lire' as const,
    method: 'GET',
    url: '/api/grc/:smsi/pilotage/swot/synthese',
    params: scope,
    response: SwotSynthese,
    summary: 'Nombre d’éléments par quadrant du SWOT construit depuis les fiches, pour chaque processus du périmètre',
    handler: async ({ svc, s, params }) =>
      new PilotageSwotFiches(svc.grc, svc).synthese(params.smsi, (s as Session).user),
  }),
  route({
    ...base,
    method: 'GET',
    url: '/api/grc/:smsi/pilotage/boites',
    params: scope,
    summary: 'Boîtes de pilotage par processus : actions, risques et séries rattachés, prochaine échéance récurrente',
    handler: async ({ svc, s, params }) => new PilotageBoites(svc.grc).lister(params.smsi, (s as Session).user),
  }),
  route({
    ...base,
    method: 'GET',
    url: '/api/grc/:smsi/pilotage/processus-cartes',
    params: scope,
    summary:
      'Processus en cartes : types du registre, processus et leurs rattachements (objectifs, indicateurs, SWOT, risques, fournisseurs), éléments rattachables',
    handler: async ({ svc, s, params }) => ({
      types: await svc.typesProcessus.lister(),
      ...(await new PilotageProcessusCartes(svc.grc).lire(params.smsi, (s as Session).user)),
    }),
  }),
  /* Métriques du périmètre (ADR 0123) : chiffres bruts relevés par les tâches récurrentes, utilisés dans les formules. */
  route({
    tags: ['Pilotage'],
    access: 'pilotage:lire' as const,
    method: 'GET',
    url: '/api/grc/:smsi/pilotage/metriques',
    params: scope,
    summary:
      'Métriques du périmètre : dernier relevé, tâches récurrentes qui les relèvent, indicateurs qui les utilisent',
    handler: async ({ svc, s, params }) => ({
      items: await svc.grc.metriques.lister(params.smsi, (s as Session).user),
    }),
  }),
  route({
    tags: ['Pilotage'],
    access: 'pilotage:lire' as const,
    method: 'GET',
    url: '/api/grc/:smsi/pilotage/metriques/:id/releves',
    params: scope.extend({ id: z.uuid() }),
    summary: 'Évolution d’une métrique : tous ses relevés, du plus ancien au plus récent',
    handler: async ({ svc, s, params }) => svc.grc.metriques.evolution(params.smsi, params.id, (s as Session).user),
  }),
  route({
    tags: ['Pilotage'],
    access: 'pilotage:modifier' as const,
    method: 'POST',
    url: '/api/grc/:smsi/pilotage/metriques',
    params: scope,
    body: MetriqueBody,
    status: 201,
    summary: 'Créer une métrique (nom et unité)',
    handler: async ({ svc, s, params, body, ip }) =>
      svc.grc.metriques.creer(params.smsi, body, (s as Session).user, ip),
  }),
  route({
    tags: ['Pilotage'],
    access: 'pilotage:modifier' as const,
    method: 'PUT',
    url: '/api/grc/:smsi/pilotage/metriques/:id',
    params: scope.extend({ id: z.uuid() }),
    body: MetriqueBody,
    summary: 'Renommer une métrique ou changer son unité',
    handler: async ({ svc, s, params, body, ip }) =>
      svc.grc.metriques.modifier(params.smsi, params.id, body, (s as Session).user, ip),
  }),
  route({
    tags: ['Pilotage'],
    access: 'pilotage:supprimer' as const,
    method: 'DELETE',
    url: '/api/grc/:smsi/pilotage/metriques/:id',
    params: scope.extend({ id: z.uuid() }),
    query: SuppressionBody,
    summary: 'Supprimer une métrique et ses relevés (refusé si un indicateur l’utilise)',
    handler: async ({ svc, s, params, ip }) =>
      svc.grc.metriques.supprimer(params.smsi, params.id, (s as Session).user, ip),
  }),
  route({
    ...base,
    method: 'POST',
    url: '/api/grc/:smsi/pilotage/objectifs/:cle',
    params: scope.extend({ cle: cleObjectifs }),
    body: z.record(z.string(), z.unknown()),
    summary: 'Créer un processus, un objectif ou un indicateur dans l’état de l’outil de suivi',
    handler: async ({ svc, s, params, body, ip }) =>
      new PilotageObjectifs(svc.grc).creer(params.smsi, params.cle, body, (s as Session).user, ip),
  }),
  route({
    ...base,
    method: 'PATCH',
    url: '/api/grc/:smsi/pilotage/objectifs/:cle/:id',
    params: scope.extend({ cle: cleObjectifs, id: z.string().min(1).max(60) }),
    body: z.record(z.string(), z.unknown()),
    summary: 'Modifier un processus, un objectif ou un indicateur (champs présents seulement)',
    handler: async ({ svc, s, params, body, ip }) =>
      new PilotageObjectifs(svc.grc).modifier(params.smsi, params.cle, params.id, body, (s as Session).user, ip),
  }),
  route({
    ...base,
    method: 'DELETE',
    url: '/api/grc/:smsi/pilotage/objectifs/:cle/:id',
    params: scope.extend({ cle: cleObjectifs, id: z.string().min(1).max(60) }),
    query: SuppressionBody,
    summary: 'Supprimer un processus, un objectif (et ses indicateurs) ou un indicateur',
    handler: async ({ svc, s, params, ip }) =>
      new PilotageObjectifs(svc.grc).supprimer(params.smsi, params.cle, params.id, (s as Session).user, ip),
  }),
  route({
    ...base,
    method: 'POST',
    url: '/api/grc/:smsi/pilotage/objectifs/indicators/:id/values',
    params: scope.extend({ id: z.string().min(1).max(60) }),
    body: z.record(z.string(), z.unknown()),
    summary: 'Ajouter une mesure à un indicateur',
    handler: async ({ svc, s, params, body, ip }) =>
      new PilotageObjectifs(svc.grc).ajouterValeur(params.smsi, params.id, body, (s as Session).user, ip),
  }),
  route({
    ...base,
    method: 'DELETE',
    url: '/api/grc/:smsi/pilotage/objectifs/indicators/:id/values/:rang',
    params: scope.extend({ id: z.string().min(1).max(60), rang: z.coerce.number().int().min(0).max(10000) }),
    summary: 'Supprimer une mesure d’un indicateur',
    handler: async ({ svc, s, params, ip }) =>
      new PilotageObjectifs(svc.grc).supprimerValeur(params.smsi, params.id, params.rang, (s as Session).user, ip),
  }),
  route({
    ...base,
    method: 'GET',
    url: '/api/grc/:smsi/pilotage/export',
    params: scope,
    query: z.object({
      kind: z.enum([
        'continuity_plan',
        'continuity_exercise',
        'evidence',
        'control',
        'nonconformity',
        'journey',
        'management_review',
      ]),
    }),
    summary: 'Exporter le registre et ses décisions selon les droits du demandeur',
    handler: async ({ svc, s, params, query, ip }) => {
      const user = (s as Session).user,
        g = svc.grc;
      await g.access(params.smsi, user);
      await g.permission(user, 'import_export', 'exporter');
      await g.permission(user, GRC_MODULES[query.kind], 'exporter');
      await g.permission(user, GRC_MODULES[query.kind], 'lire');
      // Les éléments d'un registre restreint que la personne ne peut pas lire ne sortent pas dans l'export.
      const portee = PorteeLecture.pour(g, user);
      const masques = await portee.masquesDuPerimetre(params.smsi);
      const objects = await svc.db.k
        .selectFrom('grc_objects')
        .select(['id', 'name', 'kind', 'data', 'version', 'created_by', 'updated_by', 'created_at', 'updated_at'])
        .where('smsi_id', '=', params.smsi)
        .where('kind', '=', query.kind)
        .where('archived', '=', false)
        .where(horsRegistresMasques(masques))
        .orderBy('id')
        .limit(1000)
        .execute();
      const refs = objects.map((o) => 'object:' + o.id);
      const key = query.kind === 'evidence' ? 'evidences' : query.kind === 'management_review' ? 'reviews' : null;
      const legacy = [];
      if (
        key &&
        params.smsi === '00000000-0000-4000-8000-000000000001' &&
        (key !== 'evidences' || user.rights.can('pilotage', 'lire'))
      ) {
        const adapter = new Pilotage(g).legacy;
        const state = await portee.etatHistorique();
        for (const row of adapter.rows(state.data, key).slice(0, 1000)) {
          const o = adapter.dto(params.smsi, key, row, state.version);
          legacy.push(o);
          refs.push(o.id);
        }
      }
      const decisionsBrutes = refs.length
        ? await svc.db.k
            .selectFrom('pilotage_decisions')
            .selectAll()
            .where('source_ref', 'in', refs)
            .orderBy('created_at', 'desc')
            .limit(1000)
            .execute()
        : [];
      // Les décisions citent des éléments qui peuvent être illisibles pour ce demandeur : filtrées comme l'historique.
      const decisions = await new Pilotage(g).pourLecteur(params.smsi, decisionsBrutes, user);
      await svc.db.audit(user, ip, 'pilotage.register.exported', params.smsi, {
        kind: query.kind,
        objects: objects.length + legacy.length,
      });
      return {
        format: 'pilotage-register-v1',
        kind: query.kind,
        generatedAt: new Date().toISOString(),
        objects,
        legacy,
        decisions,
        limits: { objects: 1000, legacy: 1000, decisions: 1000 },
        note: 'Export borné des données et décisions disponibles ; aucune attestation de conformité.',
      };
    },
  }),
  route({
    ...base,
    method: 'GET',
    url: '/api/grc/:smsi/pilotage/history',
    params: scope,
    query: z.object({ ref: GrcRef, before: z.iso.datetime().optional() }),
    summary: 'Décisions de pilotage immuables, filtrées par les droits',
    handler: async ({ svc, s, params, query }) =>
      new Pilotage(svc.grc).history(params.smsi, query.ref, (s as Session).user, query.before),
  }),
  route({
    ...base,
    method: 'POST',
    url: '/api/grc/:smsi/pilotage/decisions',
    params: scope,
    body: recordBody,
    summary: 'Enregistrer une réalisation, vérification ou validation tracée',
    handler: async ({ svc, s, params, body, req, ip }) =>
      new Pilotage(svc.grc).record(params.smsi, body.ref, body.decision, requireIfMatch(req), (s as Session).user, ip),
  }),
  route({
    ...base,
    method: 'GET',
    url: '/api/grc/:smsi/pilotage/legacy/:key',
    params: scope.extend({ key: z.string().max(64) }),
    query: z.object({
      search: z.string().max(200).default(''),
      offset: z.coerce.number().int().min(0).max(1000000).default(0),
    }),
    summary: 'Registre historique paginé sans copie',
    handler: async ({ svc, s, params, query }) =>
      new Pilotage(svc.grc).legacy.list(params.smsi, params.key, (s as Session).user, query.search, query.offset),
  }),
  route({
    ...base,
    method: 'GET',
    url: '/api/grc/:smsi/pilotage/legacy/:key/:id',
    params: scope.extend({ key: z.string().max(64), id: z.string().max(200) }),
    summary: 'Lire une fiche historique dans son format métier',
    handler: async ({ svc, s, params }) =>
      (await new Pilotage(svc.grc).legacy.get(params.smsi, params.key, params.id, (s as Session).user)).object,
  }),
  route({
    ...base,
    method: 'PUT',
    url: '/api/grc/:smsi/pilotage/legacy/:key/:id',
    params: scope.extend({ key: z.string().max(64), id: z.string().max(200) }),
    body: z
      .object({
        name: z.string().trim().min(1).max(200),
        data: z.record(z.string(), z.unknown()),
        sourceSha: z.string().regex(/^[a-f0-9]{64}$/),
      })
      .strict(),
    summary: 'Modifier la source historique en préservant les champs non modélisés',
    handler: async ({ svc, s, params, body, req, ip }) =>
      new Pilotage(svc.grc).legacy.update(
        params.smsi,
        params.key,
        params.id,
        body,
        requireIfMatch(req),
        (s as Session).user,
        ip,
      ),
  }),
  route({
    ...base,
    method: 'POST',
    url: '/api/grc/:smsi/pilotage/controls/:id/schedule',
    params: scope.extend({ id: z.uuid() }),
    body: z.object({ recurrence: Recurrence }).strict(),
    summary: 'Planifier un contrôle via le moteur partagé de récurrences',
    handler: async ({ svc, s, params, body, req, ip }) =>
      new Pilotage(svc.grc).schedule(
        params.smsi,
        'object:' + params.id,
        body.recurrence,
        requireIfMatch(req),
        (s as Session).user,
        ip,
      ),
  }),
  route({
    ...base,
    method: 'GET',
    url: '/api/grc/:smsi/pilotage/journeys/:id',
    params: scope.extend({ id: z.uuid() }),
    summary: 'Reprendre un parcours guidé avec critères et validations historisées',
    handler: async ({ svc, s, params }) => new Pilotage(svc.grc).journey(params.smsi, params.id, (s as Session).user),
  }),
  route({
    ...base,
    method: 'GET',
    url: '/api/grc/:smsi/pilotage/improvement-indicators',
    params: scope,
    summary: 'Indicateurs d’amélioration basés sur les dates et données disponibles',
    handler: async ({ svc, s, params }) => new Pilotage(svc.grc).indicators(params.smsi, (s as Session).user),
  }),
];
