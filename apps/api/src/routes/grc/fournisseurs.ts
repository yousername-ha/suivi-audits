import { z } from 'zod';
import {
  ContactFournisseur,
  ContactFournisseurBody,
  ContactFournisseurModification,
  ContactsFournisseurReponse,
  LOGO_OCTETS_MAX,
  LogoFournisseur,
  LogosFournisseursReponse,
  MatriceRaciBody,
  MatriceRaciReponse,
  SupplierBody,
  SupplierCriterionBody,
  SupplierCriterionLinksBody,
  SupplierEvaluationBody,
  SupplierFollowUpBody,
  SupplierUpdateBody,
} from '@suivi/shared';
import type { Session } from '../../auth.js';
import { route } from '../../http/route.js';
import { empreinteIfMatch, requireIfMatch, setEtag } from '../../http/concurrency.js';
import { base, scope, supplierParam, criterionParam } from './commun.js';

const contactParam = supplierParam.extend({ contactId: z.uuid() });

export const fournisseursRoutes = [
  route({
    ...base,
    access: 'fournisseurs:lire' as const,
    method: 'GET',
    url: '/api/suppliers',
    summary: 'Fournisseurs de l’organisation avec leur évaluation courante',
    handler: async ({ svc, s }) => svc.grc.suppliers.list((s as Session).user),
  }),
  route({
    ...base,
    access: 'fournisseurs:modifier' as const,
    method: 'POST',
    url: '/api/suppliers',
    summary: 'Ajouter un fournisseur au registre de l’organisation',
    body: SupplierBody,
    handler: async ({ svc, s, body, ip }) => svc.grc.suppliers.create(body, (s as Session).user, ip),
  }),
  route({
    ...base,
    access: 'fournisseurs:modifier' as const,
    method: 'PATCH',
    url: '/api/suppliers/:id',
    summary:
      'Modifier un fournisseur du registre (MFA, SSO, criticité, HDS, certificats, contrôles…) ; If-Match facultatif = sourceSha de la fiche lue',
    params: z.object({ id: z.string().min(1).max(60) }),
    body: SupplierUpdateBody,
    handler: async ({ svc, s, params, body, req, reply, ip }) => {
      const r = await svc.grc.suppliers.update(params.id, body, (s as Session).user, ip, empreinteIfMatch(req));
      setEtag(reply, r.sourceSha);
      return r;
    },
  }),
  route({
    ...base,
    access: 'fournisseurs:lire' as const,
    method: 'GET',
    url: '/api/suppliers/criteria',
    summary: 'Critères d’évaluation des fournisseurs définis par l’organisme',
    query: z.object({ archived: z.enum(['true', 'false']).default('false') }),
    handler: async ({ svc, s, query }) => svc.grc.suppliers.criteria((s as Session).user, query.archived === 'true'),
  }),
  route({
    ...base,
    access: 'fournisseurs:administrer' as const,
    method: 'POST',
    url: '/api/suppliers/criteria',
    summary: 'Définir un critère d’évaluation des fournisseurs',
    body: SupplierCriterionBody,
    handler: async ({ svc, s, body, ip }) => svc.grc.suppliers.createCriterion(body, (s as Session).user, ip),
  }),
  route({
    ...base,
    access: 'fournisseurs:administrer' as const,
    method: 'PUT',
    url: '/api/suppliers/criteria/:id',
    summary: 'Modifier un critère (nouvelle version, instantané conservé)',
    params: criterionParam,
    body: SupplierCriterionBody,
    handler: async ({ svc, s, params, body, req, ip }) =>
      svc.grc.suppliers.updateCriterion(params.id, body, requireIfMatch(req), (s as Session).user, ip),
  }),
  route({
    ...base,
    access: 'fournisseurs:administrer' as const,
    method: 'POST',
    url: '/api/suppliers/criteria/:id/archive',
    summary: 'Retirer un critère des nouvelles évaluations',
    params: criterionParam,
    body: z.object({ reason: z.string().trim().min(5).max(2000), confirm: z.literal('RETIRER') }).strict(),
    handler: async ({ svc, s, params, body, req, ip }) =>
      svc.grc.suppliers.archiveCriterion(params.id, requireIfMatch(req), body.reason, (s as Session).user, ip),
  }),
  route({
    ...base,
    access: 'fournisseurs:administrer' as const,
    method: 'POST',
    url: '/api/suppliers/criteria/:id/suppliers',
    summary: 'Rattacher et détacher des fournisseurs à un critère, en une seule opération (ADR 0098)',
    params: criterionParam,
    body: SupplierCriterionLinksBody,
    handler: async ({ svc, s, params, body, ip }) =>
      svc.grc.suppliers.linkCriterion(params.id, body, (s as Session).user, ip),
  }),
  route({
    ...base,
    access: 'fournisseurs:modifier' as const,
    method: 'PUT',
    url: '/api/suppliers/:id/criteria/:criterionId',
    summary: 'Rattacher un critère d’évaluation au fournisseur (ADR 0098)',
    params: supplierParam.extend({ criterionId: z.uuid() }),
    handler: async ({ svc, s, params, ip }) =>
      svc.grc.suppliers.attachCriterion(params.id, params.criterionId, (s as Session).user, ip),
  }),
  route({
    ...base,
    access: 'fournisseurs:modifier' as const,
    method: 'DELETE',
    url: '/api/suppliers/:id/criteria/:criterionId',
    summary: 'Détacher un critère du fournisseur (ses évaluations sont conservées)',
    params: supplierParam.extend({ criterionId: z.uuid() }),
    handler: async ({ svc, s, params, ip }) =>
      svc.grc.suppliers.detachCriterion(params.id, params.criterionId, (s as Session).user, ip),
  }),
  route({
    ...base,
    access: 'fournisseurs:lire' as const,
    method: 'GET',
    url: '/api/suppliers/:id/evaluations',
    summary: 'Évaluations d’un fournisseur (la plus récente est la courante)',
    params: supplierParam,
    handler: async ({ svc, s, params }) => svc.grc.suppliers.evaluations(params.id, (s as Session).user),
  }),
  route({
    ...base,
    access: 'fournisseurs:modifier' as const,
    method: 'POST',
    url: '/api/suppliers/:id/evaluations',
    summary: 'Enregistrer une évaluation immuable, indépendante des périmètres',
    params: supplierParam,
    body: SupplierEvaluationBody,
    handler: async ({ svc, s, params, body, ip }) =>
      svc.grc.suppliers.evaluate(params.id, body, (s as Session).user, ip),
  }),
  route({
    ...base,
    access: 'fournisseurs:modifier' as const,
    method: 'POST',
    url: '/api/suppliers/:id/evaluations/:evaluationId/follow-up',
    summary: 'Créer, dans un périmètre choisi, une action ou une série de réévaluation à la suite d’une évaluation',
    params: supplierParam.extend({ evaluationId: z.uuid() }),
    body: SupplierFollowUpBody,
    handler: async ({ svc, s, params, body, ip }) =>
      svc.grc.suppliers.followUp(params.id, params.evaluationId, body, (s as Session).user, ip),
  }),
  /* Matrice RACI du fournisseur (ADR 0113) : une au plus, absente tant qu'elle n'a pas été créée. */
  route({
    ...base,
    access: 'fournisseurs:lire' as const,
    method: 'GET',
    url: '/api/suppliers/:id/raci',
    summary: 'Matrice RACI du fournisseur (activités × acteurs) et contrôle de la règle « un A, au moins un R »',
    params: supplierParam,
    response: MatriceRaciReponse,
    handler: async ({ svc, s, params, reply }) => {
      const r = await svc.grc.raciFournisseurs.lire(params.id, (s as Session).user);
      if (r.matrice) setEtag(reply, r.matrice.version);
      return r;
    },
  }),
  route({
    ...base,
    access: 'fournisseurs:modifier' as const,
    method: 'PUT',
    url: '/api/suppliers/:id/raci',
    summary:
      'Créer (If-Match "0") ou remplacer la matrice RACI du fournisseur ; la règle est signalée, jamais bloquante',
    params: supplierParam,
    body: MatriceRaciBody,
    response: MatriceRaciReponse,
    handler: async ({ svc, s, params, body, req, reply, ip }) => {
      const r = await svc.grc.raciFournisseurs.enregistrer(
        params.id,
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
    access: 'fournisseurs:supprimer' as const,
    method: 'DELETE',
    url: '/api/suppliers/:id/raci',
    summary: 'Supprimer la matrice RACI du fournisseur (droit « supprimer », ADR 0068)',
    params: supplierParam,
    handler: async ({ svc, s, params, req, ip }) =>
      svc.grc.raciFournisseurs.supprimer(params.id, requireIfMatch(req), (s as Session).user, ip),
  }),
  /* Logo du fournisseur (ADR 0119) : PNG ou JPEG, 256 Ko au plus, mêmes règles que le logo de l'organisation. */
  route({
    ...base,
    access: 'fournisseurs:lire' as const,
    method: 'GET',
    url: '/api/suppliers/logos',
    summary: 'Logos des fournisseurs du registre (identifiant, type, taille, version), sans leur contenu',
    response: LogosFournisseursReponse,
    handler: async ({ svc, s }) => svc.grc.logosFournisseurs.liste((s as Session).user),
  }),
  route({
    ...base,
    access: 'fournisseurs:lire' as const,
    method: 'GET',
    url: '/api/suppliers/:id/logo',
    summary: 'Logo du fournisseur (image PNG ou JPEG) ; 404 sans logo',
    params: supplierParam,
    handler: async ({ svc, s, params, reply }) => {
      const r = await svc.grc.logosFournisseurs.image(params.id, (s as Session).user);
      reply
        .header('Content-Type', r.type)
        .header('Cache-Control', 'no-cache')
        .header('Content-Security-Policy', "default-src 'none'; sandbox");
      // X-Content-Type-Options: nosniff est posé sur toutes les réponses (http/security.ts).
      return reply.send(r.contenu);
    },
  }),
  route({
    ...base,
    access: 'fournisseurs:modifier' as const,
    method: 'PUT',
    url: '/api/suppliers/:id/logo',
    summary: 'Déposer ou remplacer le logo du fournisseur (PNG ou JPEG, 256 Ko au plus)',
    params: supplierParam,
    raw: true,
    bodyLimit: LOGO_OCTETS_MAX,
    response: LogoFournisseur,
    handler: async ({ svc, s, params, body, ip }) =>
      svc.grc.logosFournisseurs.deposer(params.id, body, (s as Session).user, ip),
  }),
  route({
    ...base,
    access: 'fournisseurs:supprimer' as const,
    method: 'DELETE',
    url: '/api/suppliers/:id/logo',
    summary: 'Retirer le logo du fournisseur (droit « supprimer », ADR 0068)',
    params: supplierParam,
    handler: async ({ svc, s, params, ip }) => svc.grc.logosFournisseurs.retirer(params.id, (s as Session).user, ip),
  }),
  /* Contacts du fournisseur (ADR 0120) : plusieurs contacts typés ; modification et retrait avec If-Match. */
  route({
    ...base,
    access: 'fournisseurs:lire' as const,
    method: 'GET',
    url: '/api/suppliers/:id/contacts',
    summary: 'Contacts du fournisseur (type, nom, prénom, rôle, e-mail, téléphone), dans leur ordre',
    params: supplierParam,
    response: ContactsFournisseurReponse,
    handler: async ({ svc, s, params }) => svc.grc.contactsFournisseurs.liste(params.id, (s as Session).user),
  }),
  route({
    ...base,
    access: 'fournisseurs:modifier' as const,
    method: 'POST',
    url: '/api/suppliers/:id/contacts',
    summary: 'Ajouter un contact au fournisseur (au moins un nom ou un e-mail ; 50 contacts au plus)',
    params: supplierParam,
    body: ContactFournisseurBody,
    response: ContactFournisseur,
    status: 201,
    handler: async ({ svc, s, params, body, reply, ip }) => {
      const r = await svc.grc.contactsFournisseurs.creer(params.id, body, (s as Session).user, ip);
      setEtag(reply, r.version);
      return r;
    },
  }),
  route({
    ...base,
    access: 'fournisseurs:modifier' as const,
    method: 'PATCH',
    url: '/api/suppliers/:id/contacts/:contactId',
    summary: 'Modifier un contact du fournisseur (If-Match = version du contact)',
    params: contactParam,
    body: ContactFournisseurModification,
    response: ContactFournisseur,
    handler: async ({ svc, s, params, body, req, reply, ip }) => {
      const r = await svc.grc.contactsFournisseurs.modifier(
        params.id,
        params.contactId,
        body,
        requireIfMatch(req),
        (s as Session).user,
        ip,
      );
      setEtag(reply, r.version);
      return r;
    },
  }),
  route({
    ...base,
    access: 'fournisseurs:supprimer' as const,
    method: 'DELETE',
    url: '/api/suppliers/:id/contacts/:contactId',
    summary: 'Retirer un contact du fournisseur (droit « supprimer », ADR 0068 ; If-Match = version du contact)',
    params: contactParam,
    handler: async ({ svc, s, params, req, ip }) =>
      svc.grc.contactsFournisseurs.retirer(params.id, params.contactId, requireIfMatch(req), (s as Session).user, ip),
  }),
  route({
    ...base,
    method: 'GET',
    url: '/api/grc/:smsi/suppliers',
    summary: 'Fournisseurs rattachés au périmètre et leur évaluation courante (lecture, sans copie)',
    params: scope,
    handler: async ({ svc, s, params }) => svc.grc.suppliers.forScope(params.smsi, (s as Session).user),
  }),
  route({
    ...base,
    method: 'PUT',
    url: '/api/grc/:smsi/suppliers/:supplierId',
    summary: 'Rattacher un fournisseur au périmètre (sans donnée d’évaluation)',
    params: scope.extend({ supplierId: z.string().min(1).max(200) }),
    handler: async ({ svc, s, params, ip }) =>
      svc.grc.suppliers.attach(params.smsi, params.supplierId, (s as Session).user, ip),
  }),
  route({
    ...base,
    method: 'DELETE',
    url: '/api/grc/:smsi/suppliers/:supplierId',
    summary: 'Retirer le rattachement (le fournisseur et ses évaluations sont conservés)',
    params: scope.extend({ supplierId: z.string().min(1).max(200) }),
    handler: async ({ svc, s, params, ip }) =>
      svc.grc.suppliers.detach(params.smsi, params.supplierId, (s as Session).user, ip),
  }),
];
