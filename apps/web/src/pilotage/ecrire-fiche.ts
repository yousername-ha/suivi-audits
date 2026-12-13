import type { GrcKind, GrcObject } from '@suivi/shared';
import { api } from '../api';

/** Écriture versionnée commune aux fiches et aux lignes de la matrice SWOT. */
export async function ecrireFiche(
  smsi: string,
  kind: GrcKind,
  object: GrcObject | null,
  contenu: Record<string, unknown>,
  intitule: string,
  registreId?: string | null,
) {
  const clean = { ...contenu };
  delete clean.sourceSha;
  delete clean.legacy;
  delete clean.ownerLabel;
  if (object?.id.startsWith('legacy:')) {
    const [, key, ...ids] = object.id.split(':');
    await api('PUT', `/api/grc/${smsi}/pilotage/legacy/${key}/${encodeURIComponent(ids.join(':'))}`, {
      ifMatch: object.version,
      body: { name: intitule, data: clean, sourceSha: object.data.sourceSha },
    });
  } else
    await api(object ? 'PUT' : 'POST', `/api/grc/${smsi}/objects${object ? '/' + object.id : ''}`, {
      ifMatch: object?.version,
      body: { kind, name: intitule, data: clean, ...(!object && registreId ? { registreId } : {}) },
    });
}
