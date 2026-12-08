import { jourParis } from '@suivi/shared';
import type { SessionUser } from '../auth.js';
import type { Grc } from './core.js';
export async function dashboard(g: Grc, smsi: string, user: SessionUser) {
  await g.access(smsi, user);
  const policy = (await g.policy(smsi, user)).definition,
    sections: Record<string, unknown> = {};
  if (policy.dashboard.cards.includes('tasks') && user.rights.can('ecarts', 'lire'))
    sections.tasks = await g.tasks.dashboard(smsi, user);
  // Cartes de synthèse (FILTER, CTE, chemins jsonb) : SQL paramétré (ADR 0062 § 5).
  if (policy.dashboard.cards.includes('risks') && user.rights.can('pilotage', 'lire'))
    sections.risks = await g.db.one(
      `SELECT count(*)::int total,count(*) FILTER(WHERE NOT EXISTS(SELECT 1 FROM grc_risk_evaluations e WHERE e.risk_id=o.id AND e.decision='approved'))::int AS "awaitingReview",count(*) FILTER(WHERE data->>'reviewAt'<$2)::int overdue FROM grc_objects o WHERE smsi_id=$1 AND kind='risk' AND NOT archived`,
      [smsi, jourParis()],
    );
  for (const [card, kind, module] of [
    ['controls', 'control', 'pilotage'],
    ['evidence', 'evidence', 'documents'],
  ] as const)
    if (policy.dashboard.cards.includes(card) && user.rights.can(module, 'lire')) {
      const summary = await g.db.one<{ total: number; awaitingReview: number; pending: number; overdue: number }>(
        `SELECT count(*)::int total,count(*) FILTER(WHERE kind='evidence' AND COALESCE(data->>'status','draft')<>'validated')::int AS "awaitingReview",count(*) FILTER(WHERE kind='control' AND COALESCE(data->>'status','draft')<>'paused' AND COALESCE(data->>'performedAt','')='')::int pending,count(*) FILTER(WHERE COALESCE(data->>'status','draft')<>'paused' AND NULLIF(COALESCE(data->>'dueAt',data->>'validUntil'),'')<$3 AND (kind='evidence' OR COALESCE(data->>'performedAt','')<COALESCE(data->>'dueAt','')))::int overdue FROM grc_objects WHERE smsi_id=$1 AND kind=$2 AND NOT archived`,
        [smsi, kind, jourParis()],
      );
      sections[card] = summary && {
        total: summary.total,
        overdue: summary.overdue,
        ...(kind === 'control' ? { pending: summary.pending } : { awaitingReview: summary.awaitingReview }),
      };
    }
  /* Référentiels actifs du périmètre, des deux sources que lit déjà la recherche d'exigences (sources.ts) : les publications
     propres au périmètre (ancien modèle) et les référentiels appliqués et actifs de la Bibliothèque (ADR 0082 : copie du
     périmètre ou de l'ancêtre détenteur, comme la couverture). La carte ne lisait que la première : elle restait vide alors
     que des référentiels étaient rattachés depuis la Bibliothèque (critique « Verre » du 08/12/2026, F18). */
  if (policy.dashboard.cards.includes('frameworks') && user.rights.can('conformite', 'lire')) {
    const publies = (
      await g.db.q<{ id: string; name: string; version: number; requirements: number }>(
        `WITH publications AS(SELECT DISTINCT ON(framework_id) framework_id,version,definition FROM grc_framework_versions WHERE smsi_id=$1 ORDER BY framework_id,version DESC) SELECT o.id,o.name,p.version,jsonb_array_length(p.definition->'requirements') requirements FROM grc_objects o JOIN publications p ON p.framework_id=o.id WHERE o.smsi_id=$1 AND NOT o.archived AND o.data->>'enabled'='true'`,
        [smsi],
      )
    ).rows;
    const bibliotheque = [...(await g.copies.effectives(smsi)).values()].map((e) => ({
      id: e.effectif.frameworkId,
      name: e.definition.name,
      version: e.effectif.version,
      requirements: e.definition.requirements.length,
    }));
    const ids = new Set(bibliotheque.map((f) => f.id));
    sections.frameworks = [...bibliotheque, ...publies.filter((f) => !ids.has(f.id))].sort(
      (a, b) => a.name.localeCompare(b.name, 'fr') || a.id.localeCompare(b.id),
    );
  }
  return { sections, display: policy.dashboard };
}
