/* « Fiche d'une mesure » (ADR 0129) : ce que la page conseille, et l'effet d'un arrêt de la mesure. */
import { accord, jourFr, pluriel, type FicheMesure } from '@suivi/shared';
import type { NatureFiche } from './chemin';

export type Ton = 'bon' | 'attention' | 'retard' | 'alerte' | 'suivi' | 'neutre';
export type Suite =
  | { faire: 'planifier' | 'modifier'; bouton: string }
  | { faire: 'ouvrir'; bouton: string; nature: NatureFiche; id: string };
export interface Conseil {
  texte: string;
  suite: Suite | null;
}
const plusTot = <T extends { le: string }>(l: T[]) => [...l].sort((a, b) => a.le.localeCompare(b.le))[0];

/** Une seule étape conseillée : ce qui fera le plus vite tenir la mesure, ou la prochaine échéance. */
export function conseil(f: FicheMesure): Conseil {
  if (f.miseEnOeuvre === 'planned' || f.miseEnOeuvre === 'in_progress')
    return {
      texte: 'Cette mesure n’est pas encore en place : elle ne couvre aucune exigence pour l’instant.',
      suite: { faire: 'modifier', bouton: 'Mettre son état à jour' },
    };
  const attendues = plusTot(
    f.taches.flatMap((t) => (t.prochaine?.enRetard ? [{ nom: t.nom, id: t.prochaine.id, le: t.prochaine.le }] : [])),
  );
  if (attendues)
    return {
      texte: `La tâche « ${attendues.nom} » attend une réponse depuis le ${jourFr(attendues.le)}.`,
      suite: { faire: 'ouvrir', nature: 'tache', id: attendues.id, bouton: 'Ouvrir la tâche' },
    };
  const controle = plusTot(f.controles.filter((c) => c.enRetard).map((c) => ({ ...c, le: c.echeance })));
  if (controle)
    return {
      texte: `Le contrôle « ${controle.nom} » devait être réalisé le ${jourFr(controle.le)}.`,
      suite: { faire: 'ouvrir', nature: 'controle', id: controle.id, bouton: 'Ouvrir le contrôle' },
    };
  if (!f.taches.some((t) => t.active) && !f.controles.length)
    return {
      texte: f.partiel
        ? 'Aucun contrôle régulier visible avec vos droits.'
        : 'Rien ne vérifie cette mesure : prévoir un contrôle régulier.',
      suite: { faire: 'planifier', bouton: 'Créer la tâche récurrente' },
    };
  const prochaine = plusTot([
    ...f.taches.flatMap((t) => (t.prochaine ? [{ nom: t.nom, le: t.prochaine.le }] : [])),
    ...f.controles.flatMap((c) => (c.echeance ? [{ nom: c.nom, le: c.echeance }] : [])),
  ]);
  return {
    texte: prochaine
      ? `Rien à faire pour l’instant. Prochain contrôle : « ${prochaine.nom} », le ${jourFr(prochaine.le)}.`
      : 'Rien à faire pour l’instant.',
    suite: null,
  };
}

/** Exigences dont l'état baisserait sans la mesure. */
export const exigencesPerdues = (f: FicheMesure) => f.exigences.filter((e) => e.etat !== null && e.etat !== e.sansElle);

const liste = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l.at(-1)!}` : (l[0] ?? ''));
export function resume(f: FicheMesure, arret: boolean): string {
  if (!arret) {
    const couvertes = f.exigences.filter((e) => e.couverte).length;
    const roles = [
      ...(couvertes ? [`répond à ${pluriel(couvertes, 'exigence')}`] : []),
      ...(f.risques.length ? [`réduit ${pluriel(f.risques.length, 'risque')}`] : []),
      ...(f.constats.length ? [`corrige ${pluriel(f.constats.length, 'constat')}`] : []),
    ];
    return roles.length
      ? `Cette mesure ${liste(roles)}.`
      : 'Cette mesure n’est reliée à aucune exigence, aucun risque ni aucun constat.';
  }
  const e = exigencesPerdues(f).length;
  const effets = [
    ...(e ? [`${pluriel(e, 'exigence')} ${accord(e, 'perdrait', 'perdraient')} leur état actuel`] : []),
    ...(f.risques.length
      ? [`${pluriel(f.risques.length, 'risque')} ${accord(f.risques.length, 'serait', 'seraient')} à réapprécier`]
      : []),
  ].map((x) => (e === 1 ? x.replace('leur état', 'son état') : x));
  return `Simulation : sans cette mesure, ${effets.length ? liste(effets) : 'aucun état ne changerait'}. Rien n’est enregistré.`;
}
