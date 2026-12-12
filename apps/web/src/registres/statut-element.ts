/* Statut d'un élément de registre, en toutes lettres (critique « Verre » du 08/12/2026, F6, tous styles) : la fiche d'un
   registre affichait la valeur technique (`todo`, `progress`, `open`, `closed`). Une action prend le libellé de la politique
   métier de son périmètre (libelleStatut, comme le plan d'actions), à défaut la politique par défaut ; un écart ou un autre
   élément prend le libellé des fiches du Pilotage (comme sa liste). Teinte de l'étiquette d'état (StatusChip), toujours
   doublée du texte. */
import { businessDefaults, type BusinessPolicy, type GrcObject } from '@suivi/shared';
import type { Etat } from '@suivi/ui';
import { libelleStatut, tonStatut, type TonTache } from '../grc/etat-action';
import { libelleEtatFiche } from '../pilotage/etats-fiches';

const POLITIQUE_PAR_DEFAUT = businessDefaults();

const ETAT_DU_TON: Record<TonTache, Etat> = {
  amber: 'attention',
  blue: 'info',
  teal: 'succes',
  red: 'erreur',
  muted: 'neutre',
};
const SUCCES = new Set(['closed', 'validated', 'done', 'completed', 'effective', 'pass', 'realised', 'accepted']);
const ERREUR = new Set(['rejected', 'fail', 'ineffective']);
const ATTENTION = new Set(['open', 'draft']);

export interface StatutElement {
  libelle: string;
  etat: Etat;
}

/** Statut affichable d'un élément ; null s'il n'en a pas (série de tâches, élément sans statut). */
export function statutElement(o: GrcObject, politique?: BusinessPolicy | null): StatutElement | null {
  const statut = o.data.status;
  if (typeof statut !== 'string' || !statut) return null;
  if (o.kind === 'action') {
    const p = politique ?? POLITIQUE_PAR_DEFAUT;
    return { libelle: libelleStatut(p, o), etat: ETAT_DU_TON[tonStatut(p, statut)] };
  }
  if (o.kind === 'nonconformity' && o.data.effectiveness === 'effective' && statut !== 'closed')
    return { libelle: 'Efficacité vérifiée', etat: 'succes' };
  return {
    libelle: libelleEtatFiche(statut),
    etat: SUCCES.has(statut) ? 'succes' : ERREUR.has(statut) ? 'erreur' : ATTENTION.has(statut) ? 'attention' : 'info',
  };
}

/** Teinte de l'état d'une fiche du Pilotage, statut ou, à défaut, résultat du dernier contrôle (colonne « État » de la
    liste, critique Verre, constat F40, 11/12/2026) : même lecture que la fiche d'un registre ; sans état, neutre. */
export function etatFiche(o: Pick<GrcObject, 'kind' | 'data'>): Etat {
  if (o.kind === 'nonconformity' && o.data.effectiveness === 'effective' && o.data.status !== 'closed') return 'succes';
  const v = String(o.data.status ?? o.data.result ?? '');
  if (!v) return 'neutre';
  return SUCCES.has(v) ? 'succes' : ERREUR.has(v) ? 'erreur' : ATTENTION.has(v) ? 'attention' : 'info';
}
