/* Registres, périmètres hérités et droits par ressource (ADR 0043). Accès « auth » : l'autorisation réelle (droits de module,
   périmètres, droits attribués) est évaluée par le service, jamais par l'affichage. */
import {
  CommentaireElementBody,
  ContributionAction,
  DeplacementBody,
  DroitBody,
  REGISTRE_KINDS,
  ReouvertureOccurrenceBody,
  ValidationOccurrenceBody,
  RegistreBody,
  RegistrePerimetresBody,
  RegistreUpdate,
  OrdreBody,
  PreuveElementBody,
} from '@suivi/shared';
import { z } from 'zod';
import type { Session } from '../auth.js';
import { requireIfMatch, setEtag } from '../http/concurrency.js';
import { route } from '../http/route.js';

const base = { tags: ['Registres'], access: 'auth' as const };
const registre = z.object({ id: z.uuid() });
const ressource = z.object({ type: z.enum(['registre', 'objet']), id: z.uuid() });
const objet = z.object({ smsi: z.uuid(), id: z.uuid() });

export const registresRoutes = [
  route({
    ...base,
    method: 'GET',
    url: '/api/registres',
    summary: 'Registres accessibles, avec le rôle et les droits de l’utilisateur',
    query: z
      .object({
        perimetre: z.uuid().optional(),
        kind: z.enum(REGISTRE_KINDS).optional(),
        archives: z.enum(['true', 'false']).default('false'),
      })
      .strict(),
    handler: async ({ svc, s, query }) => ({
      items: await svc.grc.registres.list((s as Session).user, {
        perimetre: query.perimetre,
        kind: query.kind,
        archives: query.archives === 'true',
      }),
    }),
  }),
  route({
    ...base,
    method: 'POST',
    url: '/api/registres',
    summary: 'Créer un registre portant un ou plusieurs périmètres',
    body: RegistreBody,
    status: 201,
    handler: async ({ svc, s, body, ip, reply }) => {
      const r = await svc.grc.registres.create(body, (s as Session).user, ip);
      setEtag(reply, r.version);
      return r;
    },
  }),
  route({
    ...base,
    method: 'GET',
    url: '/api/registres/mes-elements',
    summary: 'Éléments attribués à l’utilisateur (« Attribuer à ») ou placés dans un registre qui lui est attribué',
    query: z
      .object({
        search: z.string().max(200).default(''),
        offset: z.coerce.number().int().min(0).max(1000000).default(0),
      })
      .strict(),
    handler: async ({ svc, s, query }) =>
      svc.grc.registres.mesElements((s as Session).user, query.search, query.offset),
  }),
  route({
    ...base,
    method: 'GET',
    url: '/api/registres/elements',
    summary: 'Éléments des registres d’un périmètre, filtrés par registres choisis (sans doublon)',
    query: z
      .object({
        perimetre: z.uuid(),
        registres: z.string().max(2000).default(''),
        kind: z.enum(['action', 'nonconformity', 'task_series']).optional(),
        search: z.string().max(200).default(''),
        offset: z.coerce.number().int().min(0).max(1000000).default(0),
      })
      .strict(),
    handler: async ({ svc, s, query }) => {
      const registres = query.registres ? query.registres.split(',').map((x) => z.uuid().parse(x.trim())) : [];
      return svc.grc.registres.elementsFiltres((s as Session).user, { ...query, registres });
    },
  }),
  route({
    ...base,
    method: 'GET',
    url: '/api/registres/:id',
    summary: 'Consulter un registre',
    params: registre,
    handler: async ({ svc, s, params, reply }) => {
      const r = await svc.grc.registres.get(params.id, (s as Session).user);
      setEtag(reply, r.version);
      return r;
    },
  }),
  route({
    ...base,
    method: 'PATCH',
    url: '/api/registres/:id',
    summary: 'Renommer, décrire ou restreindre un registre',
    params: registre,
    body: RegistreUpdate,
    handler: async ({ svc, s, params, body, ip, req, reply }) => {
      const r = await svc.grc.registres.update(params.id, body, requireIfMatch(req), (s as Session).user, ip);
      setEtag(reply, r.version);
      return r;
    },
  }),
  route({
    ...base,
    method: 'PUT',
    url: '/api/registres/:id/perimetres',
    summary: 'Changer les périmètres d’un registre (aperçu de l’impact, puis commande atomique)',
    params: registre,
    body: RegistrePerimetresBody,
    handler: async ({ svc, s, params, body, ip, req }) =>
      svc.grc.registres.setPerimetres(params.id, body, body.apercu ? 0 : requireIfMatch(req), (s as Session).user, ip),
  }),
  route({
    ...base,
    method: 'PUT',
    url: '/api/registres/:id/ordre',
    summary: 'Ordonner les actions d’un plan d’actions',
    params: registre,
    body: OrdreBody,
    handler: async ({ svc, s, params, body, ip, req, reply }) => {
      const r = await svc.grc.registres.ordonner(params.id, body, requireIfMatch(req), (s as Session).user, ip);
      setEtag(reply, r.version);
      return r;
    },
  }),
  route({
    ...base,
    method: 'POST',
    url: '/api/registres/:id/archivage',
    summary: 'Archiver un registre sans toucher à ses éléments',
    params: registre,
    handler: async ({ svc, s, params, ip, req }) =>
      svc.grc.registres.archive(params.id, requireIfMatch(req), (s as Session).user, ip),
  }),
  route({
    ...base,
    method: 'POST',
    url: '/api/registres/:id/desarchivage',
    summary: 'Désarchiver un registre (gestionnaire du registre)',
    params: registre,
    handler: async ({ svc, s, params, ip, req }) =>
      svc.grc.registres.desarchive(params.id, requireIfMatch(req), (s as Session).user, ip),
  }),
  route({
    ...base,
    method: 'GET',
    url: '/api/registres/:id/elements',
    summary: 'Éléments d’un registre (périmètres hérités du registre)',
    params: registre,
    query: z
      .object({
        kind: z.enum(['action', 'nonconformity', 'task_series']).optional(),
        search: z.string().max(200).default(''),
        offset: z.coerce.number().int().min(0).max(1000000).default(0),
      })
      .strict(),
    handler: async ({ svc, s, params, query }) =>
      svc.grc.registres.elements(params.id, (s as Session).user, query.kind, query.search, query.offset),
  }),
  route({
    ...base,
    method: 'GET',
    url: '/api/registres/elements/:id/acces',
    summary: 'Accès effectif de l’utilisateur à un élément (lecture, contribution, gestion)',
    params: registre,
    handler: async ({ svc, s, params }) => svc.grc.registres.accesElement(params.id, (s as Session).user),
  }),
  route({
    tags: ['Registres'],
    access: 'administration:lire' as const,
    method: 'GET',
    url: '/api/droits/sujets/:type/:id/registres',
    summary:
      'Vue des accès d’une personne ou d’un groupe : rôle par registre, origine et droits effectifs (calculés par le serveur)',
    params: z.object({ type: z.enum(['utilisateur', 'groupe']), id: z.uuid() }),
    query: z
      .object({
        q: z.string().max(100).default(''),
        limite: z.coerce.number().int().min(1).max(100).default(25),
        decalage: z.coerce.number().int().min(0).max(100_000).default(0),
      })
      .strict(),
    handler: async ({ svc, params, query }) =>
      svc.grc.registres.accesDuSujet(params.type, params.id, {
        q: query.q,
        limite: query.limite,
        decalage: query.decalage,
      }),
  }),
  route({
    ...base,
    method: 'GET',
    url: '/api/droits/:type/:id',
    summary: 'Droits attribués sur un registre ou un élément (gestionnaires)',
    params: ressource,
    handler: async ({ svc, s, params }) => ({
      items: await svc.grc.registres.droits(params.type, params.id, (s as Session).user),
    }),
  }),
  route({
    ...base,
    method: 'GET',
    url: '/api/droits/:type/:id/titulaires',
    summary: 'Utilisateurs et groupes proposables pour un droit (gestionnaires de la ressource)',
    params: ressource,
    query: z.object({ q: z.string().max(100).default('') }).strict(),
    handler: async ({ svc, s, params, query }) =>
      svc.grc.registres.titulaires(params.type, params.id, (s as Session).user, query.q),
  }),
  route({
    ...base,
    method: 'PUT',
    url: '/api/droits/:type/:id',
    summary: 'Attribuer ou modifier le rôle d’un utilisateur ou d’un groupe',
    params: ressource,
    body: DroitBody,
    handler: async ({ svc, s, params, body, ip }) =>
      body.apercu
        ? svc.grc.registres.apercuDroit(params.type, params.id, body, (s as Session).user)
        : svc.grc.registres.accorder(params.type, params.id, body, (s as Session).user, ip),
  }),
  route({
    ...base,
    method: 'DELETE',
    url: '/api/droits/:type/:id/:droitId',
    summary: 'Retirer un droit',
    params: ressource.extend({ droitId: z.uuid() }),
    handler: async ({ svc, s, params, ip }) => {
      await svc.grc.registres.retirer(params.type, params.id, params.droitId, (s as Session).user, ip);
    },
  }),
  route({
    ...base,
    method: 'POST',
    url: '/api/grc/:smsi/objects/:id/contribution',
    summary: 'Contribuer à une action : avancement seulement (rôle de contributeur suffisant)',
    params: objet,
    body: ContributionAction,
    handler: async ({ svc, s, params, body, ip, req, reply }) => {
      const o = await svc.grc.contribuer(params.smsi, params.id, body, requireIfMatch(req), (s as Session).user, ip);
      setEtag(reply, o.version);
      return o;
    },
  }),
  route({
    ...base,
    method: 'GET',
    url: '/api/grc/:smsi/objects/:id/validations',
    summary: 'Journal de validation d’une occurrence récurrente et son état',
    params: objet,
    handler: async ({ svc, s, params }) => svc.grc.validations.historique(params.smsi, params.id, (s as Session).user),
  }),
  route({
    ...base,
    method: 'POST',
    url: '/api/grc/:smsi/objects/:id/validations',
    summary: 'Valider une occurrence (OK, KO ou NA) : journal immuable, commande idempotente par requestId',
    params: objet,
    body: ValidationOccurrenceBody,
    status: 201,
    handler: async ({ svc, s, params, body, ip }) =>
      svc.grc.validations.valider(params.smsi, params.id, body, (s as Session).user, ip),
  }),
  route({
    ...base,
    method: 'POST',
    url: '/api/grc/:smsi/objects/:id/validations/reouverture',
    summary: 'Rouvrir une occurrence validée, avec motif (gestionnaires)',
    params: objet,
    body: ReouvertureOccurrenceBody,
    status: 201,
    handler: async ({ svc, s, params, body, ip }) =>
      svc.grc.validations.rouvrir(params.smsi, params.id, body, (s as Session).user, ip),
  }),
  route({
    ...base,
    method: 'GET',
    url: '/api/grc/:smsi/objects/:id/contributions',
    summary: 'Commentaires et preuves joints à une action par ses collaborateurs',
    params: objet,
    handler: async ({ svc, s, params }) => svc.grc.contributions.lister(params.smsi, params.id, (s as Session).user),
  }),
  route({
    ...base,
    method: 'POST',
    url: '/api/grc/:smsi/objects/:id/contributions/commentaire',
    summary: 'Commenter une action (rôle de contributeur) : journal immuable, commande idempotente par requestId',
    params: objet,
    body: CommentaireElementBody,
    status: 201,
    handler: async ({ svc, s, params, body, ip }) =>
      svc.grc.contributions.commenter(params.smsi, params.id, body, (s as Session).user, ip),
  }),
  route({
    ...base,
    method: 'POST',
    url: '/api/grc/:smsi/objects/:id/contributions/preuve',
    summary: 'Joindre une preuve lisible à une action (rôle de contributeur) : journal immuable, idempotent',
    params: objet,
    body: PreuveElementBody,
    status: 201,
    handler: async ({ svc, s, params, body, ip }) =>
      svc.grc.contributions.joindrePreuve(params.smsi, params.id, body, (s as Session).user, ip),
  }),
  route({
    ...base,
    method: 'POST',
    url: '/api/grc/:smsi/objects/:id/deplacement',
    summary: 'Déplacer un élément vers un autre registre de la même famille (aperçu d’impact, puis commande motivée)',
    params: objet,
    body: DeplacementBody,
    handler: async ({ svc, s, params, body, req, ip }) =>
      svc.grc.registres.deplacer(
        params.smsi,
        params.id,
        body,
        body.apercu ? 0 : requireIfMatch(req),
        (s as Session).user,
        ip,
      ),
  }),
  route({
    ...base,
    method: 'GET',
    url: '/api/grc/:smsi/responsables',
    summary: 'Responsables proposables dans un périmètre : personnes, groupes et fonctions',
    params: z.object({ smsi: z.uuid() }),
    handler: async ({ svc, s, params }) => svc.grc.annuaires.proposables(params.smsi, (s as Session).user),
  }),
  route({
    ...base,
    method: 'GET',
    url: '/api/mon-travail',
    summary: 'Ce qui attend une réponse de la personne, tous périmètres confondus (ADR 0125)',
    handler: async ({ svc, s }) => svc.grc.monTravail.lister((s as Session).user),
  }),
  route({
    ...base,
    method: 'GET',
    url: '/api/mon-travail/:smsi/:id',
    summary: 'Origine d’un élément de « Mon travail » et réponses possibles',
    params: objet,
    handler: async ({ svc, s, params }) => svc.grc.monTravail.detail(params.smsi, params.id, (s as Session).user),
  }),
  route({
    ...base,
    method: 'PUT',
    url: '/api/mon-travail/:smsi/:id/prise-en-charge',
    summary: '« Je m’en charge » : un membre du groupe prend l’élément, ou le rend au groupe',
    params: objet,
    body: z.object({ pris: z.boolean() }).strict(),
    handler: async ({ svc, s, params, body, ip }) =>
      svc.grc.monTravail.prendreEnCharge(params.smsi, params.id, body.pris, (s as Session).user, ip),
  }),
];
