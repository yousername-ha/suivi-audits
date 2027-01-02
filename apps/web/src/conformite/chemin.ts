/* « Conformité prouvée » (ADR 0128) : ce que la page conseille pour prouver une exigence, et les calculs d'affichage. */
import {
  jourFr,
  synthesePreuves,
  type DetailExigenceProuvee,
  type EtatPreuve,
  type ExigenceProuvee,
  type NaturePreuve,
} from '@suivi/shared';

/** Fiches que la page sait ouvrir, avec leur rubrique du Pilotage et le droit de lecture qui l'ouvre. */
export const FICHES = {
  mesure: { rubrique: 'mesures', module: 'audit' },
  controle: { rubrique: 'controles', module: 'pilotage' },
  tache: { rubrique: 'recurrences', module: 'ecarts' },
  preuve: { rubrique: 'preuves', module: 'documents' },
  action: { rubrique: 'actions', module: 'ecarts' },
  risque: { rubrique: 'risques', module: 'pilotage' },
  constat: { rubrique: 'amelioration', module: 'ecarts' },
} as const;
export type NatureFiche = keyof typeof FICHES;

export type Etape =
  | { faire: 'evaluer' | 'agir' | 'relier' | 'planifier'; bouton: string }
  | { faire: 'ouvrir'; bouton: string; nature: NatureFiche; id: string };
export interface Chemin {
  titre: string;
  texte: string;
  etape: Etape | null;
}
const evaluer = (bouton = 'Évaluer l’exigence'): Etape => ({ faire: 'evaluer', bouton });
const ouvrir = (nature: NatureFiche, id: string, bouton: string): Etape => ({ faire: 'ouvrir', nature, id, bouton });
const VOIR: Record<Exclude<NaturePreuve, 'test'>, string> = {
  preuve: 'Voir la preuve',
  controle: 'Voir le contrôle',
  tache: 'Voir la tâche',
};

/** Une seule étape proposée : celle qui rapproche le plus l'exigence d'une preuve à jour. */
export function chemin(d: DetailExigenceProuvee): Chemin {
  const suite = (texte: string, etape: Etape | null): Chemin => ({
    titre: 'Le plus court chemin pour la prouver',
    texte,
    etape,
  });
  const e = d.evaluation;
  const tache = d.taches.find((t) => t.prochaine) ?? d.taches[0];
  if (d.etat === 'exclue')
    return {
      titre: 'Exigence exclue',
      texte: e?.justification ? `Motif : ${e.justification}` : 'Aucun motif n’est écrit : un auditeur le demandera.',
      etape: null,
    };
  if (d.etat === 'prouvee' && d.preuve)
    return {
      titre: 'Rien à faire pour l’instant',
      texte: `La preuve reste valable jusqu’au ${jourFr(d.preuve.jusquau)}.`,
      etape:
        d.preuve.nature === 'test' || !d.preuve.id ? null : ouvrir(d.preuve.nature, d.preuve.id, VOIR[d.preuve.nature]),
    };
  if (!e || e.applicability === 'a_determiner')
    return suite('Dire d’abord si elle s’applique ici et ce qui est déjà fait.', evaluer());
  if (e.implementation !== 'complete') {
    if (d.action?.close)
      return suite(
        `L’action « ${d.action.nom} » est terminée : mettre la déclaration à jour si tout est en place.`,
        evaluer(),
      );
    if (d.action)
      return suite(
        'Terminer l’action prévue, puis déclarer la mise en œuvre complète.',
        ouvrir('action', d.action.id, 'Ouvrir l’action'),
      );
    return suite(
      e.implementation === 'aucune'
        ? 'Rien n’est mis en œuvre : prévoir une action, avec une échéance.'
        : 'La mise en œuvre est partielle : prévoir une action pour ce qui reste à faire.',
      { faire: 'agir', bouton: 'Créer l’action' },
    );
  }
  if (d.testNonConforme && !d.preuve)
    return suite(
      `Le test du ${jourFr(d.testNonConforme)} n’est pas conforme : corriger, puis refaire le test.`,
      evaluer('Enregistrer un nouveau test'),
    );
  if (d.etat === 'declaree') {
    const prevue = d.mesures.find((m) => !m.enPlace);
    return prevue
      ? suite(
          'La mesure reliée n’est pas encore en place : la terminer, puis le noter dans sa fiche.',
          ouvrir('mesure', prevue.id, 'Ouvrir la mesure'),
        )
      : suite('Relier la mesure qui répond à cette exigence.', { faire: 'relier', bouton: 'Relier une mesure' });
  }
  if (tache)
    return suite(
      tache.prochaine
        ? `Réaliser la tâche « ${tache.nom} », prévue le ${jourFr(tache.prochaine.le)}, et joindre une pièce ou un relevé.`
        : `Réaliser la tâche « ${tache.nom} » à sa prochaine échéance, et joindre une pièce ou un relevé.`,
      ouvrir('tache', tache.prochaine?.id ?? tache.id, 'Ouvrir la tâche'),
    );
  if (d.etat === 'perimee' && d.preuve?.nature === 'preuve' && d.preuve.id)
    return suite('Faire examiner une version à jour de la preuve.', ouvrir('preuve', d.preuve.id, 'Ouvrir la preuve'));
  if (d.etat === 'perimee' && d.preuve?.nature === 'controle' && d.preuve.id)
    return suite(
      'Refaire le contrôle et enregistrer son résultat.',
      ouvrir('controle', d.preuve.id, 'Ouvrir le contrôle'),
    );
  if (d.etat === 'perimee' && d.preuve?.nature === 'test')
    return suite('Refaire le test d’efficacité : il date de plus d’un an.', evaluer('Enregistrer un nouveau test'));
  const controle = d.mesures.find((m) => m.nature === 'controle');
  if (controle)
    return suite(
      'Réaliser le contrôle et enregistrer son résultat.',
      ouvrir('controle', controle.id, 'Ouvrir le contrôle'),
    );
  return suite('Prévoir un contrôle régulier : chaque réalisation avec sa pièce jointe devient une preuve.', {
    faire: 'planifier',
    bouton: 'Créer la tâche récurrente',
  });
}

/** Mises en œuvre dites en clair dans le détail. */
export function declaration(d: DetailExigenceProuvee): string {
  const e = d.evaluation;
  if (d.etat === 'exclue') return 'Exclue';
  if (!e || e.applicability === 'a_determiner') return 'À évaluer';
  return { aucune: 'Non mise en œuvre', partielle: 'Partielle', complete: 'Mise en œuvre' }[e.implementation];
}

/** Parts d'exigences applicables, arrondies ; la part prouvée n'atteint 100 % que si tout est prouvé. */
export function parts(etats: readonly (EtatPreuve | null)[]) {
  const s = synthesePreuves(etats);
  const part = (n: number) =>
    !s.applicables ? 0 : n === s.applicables ? 100 : Math.min(99, Math.round((n / s.applicables) * 100));
  return { ...s, declare: part(s.declarees), couvert: part(s.couvertes), prouve: part(s.prouvees) };
}

const simple = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘]/g, "'")
    .toLowerCase();
/** Lignes affichées : au moins un périmètre dans l'état choisi, code ou intitulé qui contient la recherche. */
export function lignesVisibles(
  exigences: readonly ExigenceProuvee[],
  etat: EtatPreuve | null,
  recherche: string,
): ExigenceProuvee[] {
  const r = simple(recherche.trim());
  return exigences.filter((e) => (!etat || e.etats.includes(etat)) && (!r || simple(`${e.code} ${e.nom}`).includes(r)));
}

/** Case ouverte à l'arrivée : la première qui n'est ni prouvée ni exclue, sinon la première. */
export function premiereCase(lignes: readonly ExigenceProuvee[], etat: EtatPreuve | null) {
  const trouver = (ok: (e: EtatPreuve | null) => boolean) => {
    for (const l of lignes) {
      const i = l.etats.findIndex(ok);
      if (i >= 0) return { exigence: l.id, site: i };
    }
    return null;
  };
  return (
    (etat ? trouver((e) => e === etat) : trouver((e) => !!e && e !== 'prouvee' && e !== 'exclue')) ??
    trouver((e) => e !== null)
  );
}
