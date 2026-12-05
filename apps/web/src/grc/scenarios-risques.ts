/* Vue « Scénarios » de la carte des risques (ADR 0118, lot 3), logique pure : tri des lignes par niveau résiduel, mesures
   distinctes d'une ligne (mêmes chiffres dans la ligne repliée et dans son détail), étapes du mode opératoire et étape
   sans mesure en place, bloc « Reste à faire » avec l'échéance d'après l'action liée, recherche, étude par défaut. Aucune
   requête : les données viennent de GET /api/grc/:smsi/risk-studies/:id/scenarios. */
import {
  ETAT_MISE_EN_OEUVRE_LABELS,
  PHASES_MODE_OPERATOIRE,
  echeanceMesure,
  type LigneScenario,
  type MesureScenario,
  type NiveauScenario,
  type PhaseModeOperatoire,
} from '@suivi/shared';

/** Nombre de lignes montrées d'abord, puis à chaque « Afficher la suite ». */
export const PAS_LIGNES = 12;

/** État d'une mesure tel que la vue le dessine : forme ET mot, jamais la couleur seule. */
export type EtatVue = 'en-place' | 'en-cours' | 'prevue' | 'inconnu';
export const ETATS_VUE: readonly EtatVue[] = ['en-place', 'en-cours', 'prevue', 'inconnu'];
export const LIBELLES_ETAT: Record<EtatVue, string> = {
  'en-place': ETAT_MISE_EN_OEUVRE_LABELS.in_place,
  'en-cours': ETAT_MISE_EN_OEUVRE_LABELS.in_progress,
  prevue: ETAT_MISE_EN_OEUVRE_LABELS.planned,
  inconnu: 'État non renseigné',
};
export function etatVue(m: Pick<MesureScenario, 'etat'>): EtatVue {
  return m.etat === 'in_place'
    ? 'en-place'
    : m.etat === 'in_progress'
      ? 'en-cours'
      : m.etat === 'planned'
        ? 'prevue'
        : 'inconnu';
}
/** Mot de l'état dans une phrase (« en place », « prévue », « état non renseigné »). */
export const motEtat = (e: EtatVue) => LIBELLES_ETAT[e].toLowerCase();

type Mesures = Readonly<Record<string, MesureScenario>>;

/** Mesures distinctes d'une ligne, lisibles, dans l'ordre des étapes puis de la protection, sans doublon : c'est le même
    ensemble qui donne le compte de la ligne repliée et celui de son détail. */
export function mesuresDeLigne(ligne: LigneScenario, mesures: Mesures): MesureScenario[] {
  const vues = new Set<string>();
  const out: MesureScenario[] = [];
  for (const r of [...ligne.etapes.flatMap((e) => e.mesures), ...ligne.protection]) {
    const m = mesures[r];
    if (m && !vues.has(r)) {
      vues.add(r);
      out.push(m);
    }
  }
  return out;
}

export interface Comptage {
  total: number;
  'en-place': number;
  'en-cours': number;
  prevue: number;
  inconnu: number;
}
export function compterMesures(liste: readonly MesureScenario[]): Comptage {
  const c: Comptage = { total: liste.length, 'en-place': 0, 'en-cours': 0, prevue: 0, inconnu: 0 };
  for (const m of liste) c[etatVue(m)]++;
  return c;
}

export interface EtapeVue {
  phase: PhaseModeOperatoire;
  libelle: string;
  decrite: boolean;
  mesures: MesureScenario[];
  /** Aucune mesure « En place » ne coupe cette étape : tracée en pointillés. */
  ouverte: boolean;
}
/** Les quatre étapes, dans l'ordre Connaître, Rentrer, Trouver, Exploiter, avec leurs mesures lisibles. */
export function etapesDeLigne(ligne: LigneScenario, mesures: Mesures): EtapeVue[] {
  return PHASES_MODE_OPERATOIRE.map((phase) => {
    const e = ligne.etapes.find((x) => x.phase === phase.id);
    const liste = [...new Set(e?.mesures ?? [])].flatMap((r) => (mesures[r] ? [mesures[r]] : []));
    return {
      phase,
      libelle: e?.libelle ?? '',
      decrite: !!e?.libelle,
      mesures: liste,
      ouverte: !liste.some((m) => m.etat === 'in_place'),
    };
  });
}
/** Mode opératoire structuré : au moins une étape décrite. */
export const estStructure = (ligne: LigneScenario) => ligne.etapes.some((e) => !!e.libelle);

export interface ResteAFaire {
  mesure: MesureScenario;
  etat: 'en-cours' | 'prevue';
  echeance: { date: string; dAprèsAction: string | null } | null;
}
/** Mesures en cours ou prévues de la ligne (sans doublon), avec leur échéance : la leur, sinon celle de l'action liée
    ouverte la plus proche (`echeanceMesure`), présentée « d'après l'action ». Triées par échéance (sans échéance en
    dernier), puis en cours avant prévues, puis par nom. */
export function resteAFaire(ligne: LigneScenario, mesures: Mesures): ResteAFaire[] {
  const out: ResteAFaire[] = [];
  for (const m of mesuresDeLigne(ligne, mesures)) {
    const etat = etatVue(m);
    if (etat !== 'en-cours' && etat !== 'prevue') continue;
    const e = echeanceMesure(m, m.actions);
    out.push({
      mesure: m,
      etat,
      echeance: e
        ? {
            date: e.date,
            dAprèsAction:
              e.origine === 'action' ? (m.actions.find((a) => a.id === e.actionId)?.nom ?? 'action liée') : null,
          }
        : null,
    });
  }
  return out.sort(
    (a, b) =>
      (a.echeance ? 0 : 1) - (b.echeance ? 0 : 1) ||
      (a.echeance && b.echeance ? a.echeance.date.localeCompare(b.echeance.date) : 0) ||
      (a.etat === b.etat ? 0 : a.etat === 'en-cours' ? -1 : 1) ||
      a.mesure.nom.localeCompare(b.mesure.nom, 'fr'),
  );
}

/** Position d'un niveau dans son échelle, de 0 (le plus faible) à 1 (le plus fort) ; -1 sans niveau. */
export function poids(n: NiveauScenario | null | undefined): number {
  if (!n || n.rang === null) return -1;
  return n.niveaux > 1 ? n.rang / (n.niveaux - 1) : 1;
}
/** Niveau affiché d'une ligne : celui du risque lié au résiduel le plus fort (puis au brut le plus fort). */
export function niveauDeLigne(ligne: LigneScenario) {
  const risques = [...ligne.risques].sort(
    (a, b) => poids(b.residuel) - poids(a.residuel) || poids(b.brut) - poids(a.brut),
  );
  const r = risques.find((x) => x.brut || x.residuel) ?? null;
  return { risque: r, brut: r?.brut ?? null, residuel: r?.residuel ?? null, autres: Math.max(0, risques.length - 1) };
}
/** Tri de la vue : niveau résiduel décroissant, puis brut décroissant ; les lignes non appréciées et les scénarios
    stratégiques encore sans scénario opérationnel en dernier ; à égalité, par nom. */
export function trierLignes(lignes: readonly LigneScenario[]): LigneScenario[] {
  return [...lignes].sort((a, b) => {
    const na = niveauDeLigne(a),
      nb = niveauDeLigne(b);
    return (
      poids(nb.residuel) - poids(na.residuel) ||
      poids(nb.brut) - poids(na.brut) ||
      (a.type === b.type ? 0 : a.type === 'operationnel' ? -1 : 1) ||
      a.nom.localeCompare(b.nom, 'fr')
    );
  });
}

const normaliser = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
/** Recherche de la carte appliquée aux lignes : nom, source et objectif, parties prenantes, biens supports, événements
    redoutés et valeurs métier, étapes, séquence et mesures citées. */
export function filtrerLignes(lignes: readonly LigneScenario[], mesures: Mesures, recherche: string) {
  const q = normaliser(recherche.trim());
  if (!q) return [...lignes];
  return lignes.filter((l) =>
    normaliser(
      [
        l.nom,
        l.source?.nom,
        l.source?.objectif,
        ...l.partiesPrenantes,
        ...l.biensSupports,
        ...l.evenements.flatMap((e) => [e.nom, e.valeurMetier]),
        ...l.etapes.map((e) => e.libelle),
        l.sequence,
        ...mesuresDeLigne(l, mesures).map((m) => m.nom),
        ...l.risques.flatMap((r) => [r.nom, r.code]),
      ]
        .filter(Boolean)
        .join('\n'),
    ).includes(q),
  );
}

/** Étude montrée d'abord : la plus récemment évaluée, sinon la première par nom. */
export function etudeParDefaut<T extends { id: string; name: string; data: Record<string, unknown> }>(
  etudes: readonly T[],
): T | null {
  const date = (e: T) => (typeof e.data.assessedAt === 'string' ? e.data.assessedAt : '');
  return [...etudes].sort((a, b) => date(b).localeCompare(date(a)) || a.name.localeCompare(b.name, 'fr'))[0] ?? null;
}

/** Date AAAA-MM-JJ en JJ/MM/AAAA (vide si illisible). */
export function dateFr(d: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d ?? '');
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}
/** Une seule ligne ouverte à la fois : ouvrir une ligne referme la précédente ; la rouvrir la referme. */
export const basculerLigne = (ouverte: string | null, id: string): string | null => (ouverte === id ? null : id);

/** Pluriel simple. */
export const pluriel = (n: number, un: string, plusieurs: string) => `${n} ${n > 1 ? plusieurs : un}`;
