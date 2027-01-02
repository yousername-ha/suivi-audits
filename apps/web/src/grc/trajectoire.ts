/* « Trajectoire d'un risque » (ADR 0130) : le tracé sur la matrice, la phrase de résumé et l'étape conseillée. Calculs
   d'affichage : aucun niveau n'est déduit, ils viennent tous des appréciations enregistrées. */
import {
  accord,
  jourFr,
  parcoursRisque,
  pluriel,
  type CaseRisque,
  type RiskMethod,
  type TrajectoireRisque,
} from '@suivi/shared';
import type { NatureFiche } from '../conformite/chemin';

type Nature = Extract<NatureFiche, 'action' | 'mesure'>;
export type Suite =
  | { faire: 'apprecier' | 'valider' | 'decider' | 'traiter'; bouton: string }
  | { faire: 'ouvrir'; bouton: string; nature: Nature; id: string };
export interface Conseil {
  texte: string;
  suite: Suite | null;
}

/** Une seule étape conseillée, de la plus structurante (apprécier) à la plus courante (suivre le plan). */
export function conseil(t: TrajectoireRisque): Conseil {
  const { retenue, proposee } = parcoursRisque(t.appreciations);
  if (!retenue)
    return {
      texte: 'Ce risque n’a jamais été apprécié : son niveau est inconnu.',
      suite: { faire: 'apprecier', bouton: 'Apprécier le risque' },
    };
  const n = t.changements.length;
  if (n)
    return {
      texte: `${pluriel(n, 'changement')} depuis la dernière appréciation : le niveau affiché n’en tient pas compte.`,
      suite: { faire: 'apprecier', bouton: 'Réapprécier le risque' },
    };
  const attend = proposee ?? (retenue.validee ? null : retenue);
  if (attend)
    return {
      texte: `L’appréciation du ${jourFr(attend.le)} (${attend.residuel.niveau}) n’est pas validée.`,
      suite: { faire: 'valider', bouton: 'Relire et valider' },
    };
  if (t.revue?.enRetard)
    return {
      texte: `La revue était prévue le ${jourFr(t.revue.le)}.`,
      suite: { faire: 'apprecier', bouton: 'Réapprécier le risque' },
    };
  const a = t.acceptation;
  if (a.remonte || ['a_decider', 'refusee', 'echue'].includes(a.etat))
    return {
      texte: a.remonte
        ? 'Le risque est remonté depuis son acceptation : la décision est à reprendre.'
        : {
            a_decider: 'L’option choisie est d’accepter ce risque : la décision reste à prendre.',
            refusee: 'L’acceptation a été refusée : revoir la décision, ou changer l’option de traitement.',
            echue: `L’acceptation a pris fin le ${jourFr(a.jusquau)} : la décision est à reprendre.`,
          }[a.etat as 'a_decider' | 'refusee' | 'echue'],
      suite: { faire: 'decider', bouton: 'Décider de l’acceptation' },
    };
  const ouvertes = t.actions.filter((x) => !x.close);
  const retard = ouvertes.find((x) => x.enRetard);
  if (retard)
    return {
      texte: `L’action « ${retard.nom} » devait être terminée le ${jourFr(retard.echeance)}.`,
      suite: { faire: 'ouvrir', nature: 'action', id: retard.id, bouton: 'Ouvrir l’action' },
    };
  const faible = t.mesures.find((m) => m.tenue.etat === 'ne_tient_pas');
  if (faible)
    return {
      texte: `La mesure « ${faible.nom} » n’est plus contrôlée à temps : le risque peut être plus haut qu’affiché.`,
      suite: { faire: 'ouvrir', nature: 'mesure', id: faible.id, bouton: 'Voir la mesure' },
    };
  const prevue = t.mesures.find((m) => m.miseEnOeuvre === 'planned' || m.miseEnOeuvre === 'in_progress');
  if (retenue.residuel.acceptabilite === 'unacceptable' && !ouvertes.length && !prevue && a.etat !== 'acceptee')
    return {
      texte: 'Le niveau dépasse le seuil d’acceptation et rien n’est prévu pour le réduire.',
      suite: { faire: 'traiter', bouton: 'Ajouter un traitement' },
    };
  const prochaine = ouvertes.find((x) => x.echeance);
  if (prochaine)
    return {
      texte: `Prochaine échéance du plan : « ${prochaine.nom} », le ${jourFr(prochaine.echeance)}.`,
      suite: null,
    };
  return {
    texte: t.revue
      ? `Rien à faire avant la revue du ${jourFr(t.revue.le)}.`
      : 'Rien à faire pour l’instant. Une date de revue serait utile.',
    suite: null,
  };
}

/** Une phrase : d'où vient le risque, où il en est. */
export function resume(t: TrajectoireRisque): string {
  const { depart, retenue } = parcoursRisque(t.appreciations);
  if (!depart || !retenue) return 'Aucune appréciation : la trajectoire commencera avec la première.';
  const n = t.appreciations.length;
  const [de, a] = [depart.brut.niveau, retenue.residuel.niveau];
  const chemin = de === a ? `Le risque reste au niveau ${a}` : `Le risque est passé de ${de} à ${a}`;
  return `${chemin}, en ${pluriel(n, 'appréciation')}${n > 1 ? ` depuis le ${jourFr(depart.le)}` : `, le ${jourFr(depart.le)}`}.`;
}

export interface Repere {
  case: CaseRisque;
  type: 'depart' | 'passage' | 'actuel' | 'propose';
  texte: string;
}
/** Repères posés sur la matrice ; les passages d'une même case sont réunis. Une position hors de la matrice est omise. */
export function reperes(t: TrajectoireRisque): Repere[] {
  const { depart, passages, retenue, proposee } = parcoursRisque(t.appreciations);
  const out: Repere[] = [];
  const poser = (c: CaseRisque | null | undefined, type: Repere['type'], texte: string) => {
    if (c) out.push({ case: c, type, texte });
  };
  poser(depart?.brut.case, 'depart', 'Départ');
  const parCase = new Map<string, { case: CaseRisque; dates: string[] }>();
  for (const p of passages) {
    const c = p.residuel.case;
    if (!c) continue;
    const cle = `${c.impact}/${c.vraisemblance}`;
    parCase.set(cle, { case: c, dates: [...(parCase.get(cle)?.dates ?? []), jourFr(p.le).slice(3)] });
  }
  for (const { case: c, dates } of parCase.values())
    poser(c, 'passage', dates.length > 1 ? `${dates.length} passages` : dates[0]!);
  poser(retenue?.residuel.case, 'actuel', 'Aujourd’hui');
  poser(proposee?.residuel.case, 'propose', 'Proposé');
  return out;
}

export const COTE = 10;
/** Tracés SVG, d'un centre de case à l'autre : chemin parcouru, puis déplacement proposé. Vides si rien ne bouge. */
export function traces(t: TrajectoireRisque, impacts: readonly string[], vraisemblances: readonly string[]) {
  const { depart, passages, retenue, proposee } = parcoursRisque(t.appreciations);
  const ligne = (cases: (CaseRisque | null | undefined)[]) => {
    const points = cases.flatMap((c) =>
      c
        ? [`${(vraisemblances.indexOf(c.vraisemblance) + 0.5) * COTE} ${(impacts.indexOf(c.impact) + 0.5) * COTE}`]
        : [],
    );
    const utiles = points.filter((p, i) => p !== points[i - 1]);
    return utiles.length > 1 ? 'M' + utiles.join('L') : '';
  };
  return {
    parcouru: ligne([depart?.brut.case, ...passages.map((p) => p.residuel.case), retenue?.residuel.case]),
    propose: proposee ? ligne([retenue?.residuel.case, proposee.residuel.case]) : '',
  };
}

/** Axes de la matrice : gravité décroissante de haut en bas, vraisemblance croissante de gauche à droite. */
export function axes(m: RiskMethod | undefined) {
  const calcul = m?.calculation;
  if (!m || calcul?.kind !== 'matrix') return null;
  const dimension = m.dimensions.find((d) => d.id === calcul.dimension);
  if (!dimension) return null;
  return {
    gravite: dimension.label,
    impacts: [...dimension.levels].sort((a, b) => b.value - a.value),
    vraisemblances: [...m.likelihood].sort((a, b) => a.value - b.value),
    niveau: (impact: string, vraisemblance: string) => {
      const c = calcul.cells.find((x) => x.impact === impact && x.likelihood === vraisemblance);
      const rang = m.levels.findIndex((l) => l.id === c?.level);
      return rang < 0 ? null : { ...m.levels[rang]!, rang };
    },
  };
}

/** Appréciations qui ne se lisent pas sur la matrice affichée. */
export const horsMatrice = (t: TrajectoireRisque) => {
  const n = t.appreciations.filter((a) => !a.residuel.case).length;
  return n
    ? `${pluriel(n, 'appréciation')} ${accord(n, 'n’est pas placée', 'ne sont pas placées')} : l’échelle de la méthode a changé depuis.`
    : '';
};
