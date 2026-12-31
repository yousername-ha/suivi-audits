/* Concurrence optimiste par enregistrement : ETag = "<version>", PATCH avec If-Match.
   Une réponse 412 n'est renvoyée que si CET enregistrement a changé ; elle contient sa version courante. */
import type { FastifyReply, FastifyRequest } from 'fastify';
import { HttpError } from './errors.js';

/** Version attendue lue dans If-Match ("3", W/"3" ou 3). Lève 428 si l'en-tête est absent ou illisible. */
export function requireIfMatch(req: FastifyRequest): number {
  const raw = String(req.headers['if-match'] ?? '').trim();
  const m = /^(?:W\/)?"?(\d+)"?$/.exec(raw);
  if (!m) {
    throw new HttpError(
      428,
      'Version attendue manquante (en-tête If-Match) : rechargez l’élément avant de le modifier.',
      {
        reason: 'precondition_required',
      },
    );
  }
  return parseInt(m[1] as string, 10);
}

/** Empreinte attendue (If-Match "<sha256>") d'un enregistrement sans version propre, comme la fiche d'un fournisseur du
    registre historique (empreinte de son enregistrement, même calcul que sourceSha). null si l'en-tête est absent : la
    modification n'est alors pas contrôlée (clients antérieurs, édition d'un seul champ dans la liste) ; 428 s'il est
    illisible. */
export function empreinteIfMatch(req: FastifyRequest): string | null {
  const raw = String(req.headers['if-match'] ?? '').trim();
  if (!raw) return null;
  const m = /^(?:W\/)?"?([a-f0-9]{64})"?$/.exec(raw);
  if (!m) {
    throw new HttpError(
      428,
      'Empreinte attendue illisible (en-tête If-Match) : rechargez la fiche avant de la modifier.',
      {
        reason: 'precondition_required',
      },
    );
  }
  return m[1] as string;
}

export const etag = (version: number | string) => `"${version}"`;

export function setEtag(reply: FastifyReply, version: number | string) {
  reply.header('ETag', etag(version));
}

/** Conflit : l'enregistrement a été modifié depuis sa lecture par le client. */
export function conflict(current: Record<string, unknown> & { version: number; updated_by?: string }): HttpError {
  return new HttpError(
    412,
    `Cet élément a été modifié par ${current.updated_by || 'un autre utilisateur'} depuis son ouverture. Rechargez-le pour voir la version actuelle.`,
    { reason: 'conflict', current },
  );
}
