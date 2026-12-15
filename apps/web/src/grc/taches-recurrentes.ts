/* Tâches récurrentes (dessin TachesTimeline validé par le RSSI le 27/11/2026) : calculs purs des tuiles
   d'en-tête, du total de la Timeline (occurrences par période, récapitulatif) et de la ligne discrète « Résultats du
   mois · OK · KO ». Tout est calculé sur les fiches déjà chargées par la page : aucune occurrence, aucune date ni aucun
   résultat n'est créé ; une donnée absente reste absente (null, « — »). */
import { type BusinessPolicy, type GrcObject, pourcentage, pluriel } from '@suivi/shared';
import { classeResultat, enRetard, estOccurrence, validationDe } from './etat-action';
import { dateCourte } from './Timeline';
import { jour, type Placement } from './timeline-calendrier';

/** Vue d'ouverture de la page : les tâches récurrentes et le plan d'actions s'ouvrent sur la Timeline (décisions du RSSI
    du 27/11/2026, style unique « Verre » depuis le 15/12/2026, ADR 0121). La vue choisie reste dans l'adresse (« tvue »),
    prioritaire. */
export const VUE_PAR_DEFAUT = 'timeline';

/* ---------- Séries ---------- */

interface Recurrence {
  unit?: string;
  interval?: number;
  active?: boolean;
}
const recurrence = (s: GrcObject) => s.data.recurrence as Recurrence | undefined;

/** Séries actives (une série sans réglage lisible n'est pas comptée) et, parmi elles, les mensuelles (tous les mois). */
export function syntheseSeries(series: readonly GrcObject[]): { actives: number; mensuelles: number } {
  const actives = series.filter((s) => {
    const r = recurrence(s);
    return !!r && typeof r.unit === 'string' && r.active !== false;
  });
  return {
    actives: actives.length,
    mensuelles: actives.filter((s) => recurrence(s)?.unit === 'month' && (recurrence(s)?.interval ?? 1) === 1).length,
  };
}

/* ---------- Occurrences ---------- */

export interface SyntheseOccurrences {
  /** Occurrences dont l'échéance est passée, sans résultat enregistré (en retard comprises). */
  attendus: number;
  /** Occurrences en retard (même règle que la Timeline et les compteurs du serveur). */
  retards: number;
  /** Occurrence en retard la plus ancienne : nom de sa série et date courte de son échéance. */
  plusEnRetard: { nom: string; date: string } | null;
  /** Résultats des occurrences dont l'échéance tombe dans l'année. */
  ok: number;
  ko: number;
  /** Tenue des échéances : OK / (OK + KO) en pour cent, arrondi ; null sans aucun résultat OK ni KO dans l'année. */
  tenue: number | null;
  annee: number;
}

/** Synthèse des occurrences chargées : résultats attendus, retards, tenue des échéances sur `annee`. */
export function syntheseOccurrences(
  items: readonly GrcObject[],
  series: readonly GrcObject[],
  policy: BusinessPolicy,
  maintenant: number,
  annee: number,
): SyntheseOccurrences {
  const occurrences = items.filter(estOccurrence);
  const echeance = (o: GrcObject) => (typeof o.data.dueAt === 'string' ? Date.parse(o.data.dueAt) : Number.NaN);
  const attendus = occurrences.filter((o) => {
    const t = echeance(o);
    return Number.isFinite(t) && t < maintenant && !validationDe(o);
  }).length;
  const enRetards = occurrences
    .filter((o) => enRetard(o, policy, maintenant))
    .sort((a, b) => echeance(a) - echeance(b));
  const premier = enRetards[0];
  const nomSerie = (o: GrcObject) => series.find((s) => s.id === o.data.seriesId)?.name ?? o.name;
  const dansAnnee = occurrences.filter((o) => {
    const n = jour(o.data.dueAt);
    return Number.isFinite(n) && new Date(n).getUTCFullYear() === annee;
  });
  const ok = dansAnnee.filter((o) => classeResultat(o) === 'ok').length,
    ko = dansAnnee.filter((o) => classeResultat(o) === 'ko').length;
  return {
    attendus,
    retards: enRetards.length,
    plusEnRetard: premier
      ? { nom: nomSerie(premier), date: dateCourte(jour(premier.data.dueAt), new Date(maintenant).getUTCFullYear()) }
      : null,
    ok,
    ko,
    tenue: ok + ko ? Math.round((ok / (ok + ko)) * 100) : null,
    annee,
  };
}

/** Année affichée par la Timeline : celle du début de période choisi (adresse « tdebut »), sinon l'année en cours. */
export function anneeAffichee(debut: string, maintenant: number): number {
  const n = jour(debut);
  return new Date(Number.isFinite(n) ? n : maintenant).getUTCFullYear();
}

/** Tuiles d'en-tête : titre, valeur affichée, ligne secondaire, ton (couleur du grand chiffre) et texte lu. */
export interface TuileRecurrence {
  cle: string;
  titre: string;
  valeur: string;
  detail: string;
  ton: 'neutre' | 'orange' | 'rouge' | 'vert';
  /** Part réalisée, de 0 à 1 (barre de progression fine de « Tenue des échéances », refonte du 15/12/2026) ; absente sans
      résultat : aucune barre n'est inventée. */
  part?: number;
}
export function tuilesRecurrences(
  s: { actives: number; mensuelles: number },
  o: SyntheseOccurrences,
): TuileRecurrence[] {
  return [
    {
      cle: 'series',
      titre: 'Séries actives',
      valeur: String(s.actives),
      detail: s.mensuelles ? `dont ${pluriel(s.mensuelles, 'mensuelle', 'mensuelles')}` : 'aucune mensuelle',
      ton: 'neutre',
    },
    {
      cle: 'attendus',
      titre: 'Résultat attendu',
      valeur: String(o.attendus),
      // « Échues sans résultat » comprend les occurrences en retard (tuile suivante) : le lien est écrit.
      detail: o.retards
        ? `échue${o.attendus > 1 ? 's' : ''} sans résultat, dont ${o.retards} en retard`
        : o.attendus === 1
          ? 'occurrence échue sans résultat'
          : 'occurrences échues sans résultat',
      ton: o.attendus ? 'orange' : 'neutre',
    },
    {
      cle: 'retard',
      titre: 'En retard',
      valeur: String(o.retards),
      detail: o.plusEnRetard ? `${o.plusEnRetard.nom} · ${o.plusEnRetard.date}` : 'aucune échéance dépassée',
      ton: o.retards ? 'rouge' : 'neutre',
    },
    {
      cle: 'tenue',
      titre: 'Tenue des échéances',
      valeur: o.tenue === null ? '—' : pourcentage(o.tenue),
      detail:
        o.tenue === null
          ? `aucune occurrence réalisée ou non réalisée en ${o.annee}`
          : `${pluriel(o.ok, 'réalisée')} sur ${pluriel(o.ok + o.ko, 'résultat', 'résultats')} en ${o.annee}`,
      ton: o.tenue === null ? 'neutre' : 'vert',
      ...(o.ok + o.ko ? { part: o.ok / (o.ok + o.ko) } : {}),
    },
  ];
}

/* ---------- Registre des séries (refonte visuelle du 15/12/2026) ---------- */

/** État de la prochaine échéance d'une série : en retard, résultat attendu (échue sans résultat, pas en retard) ou à
    venir. */
export type EtatEcheance = 'retard' | 'attendu' | 'avenir';
export const LIBELLES_ECHEANCE: Record<EtatEcheance, string> = {
  retard: 'En retard',
  attendu: 'Résultat attendu',
  avenir: 'À venir',
};

export interface SyntheseSerie {
  /** Prochaine occurrence sans résultat (actions closes exclues) : échéance (jour, ms) et état. */
  prochaine: { echeance: number; etat: EtatEcheance } | null;
  /** Résultats enregistrés sur les occurrences chargées de la série. */
  ok: number;
  ko: number;
}

/** Synthèse d'une série sur les occurrences chargées (mêmes règles que la Timeline) : rien n'est créé ni deviné ; une
    série sans occurrence chargée n'a ni prochaine échéance ni résultat. */
export function syntheseSerie(
  serieId: string,
  items: readonly GrcObject[],
  policy: BusinessPolicy,
  maintenant: number,
): SyntheseSerie {
  const occurrences = items.filter((o) => estOccurrence(o) && o.data.seriesId === serieId);
  const echeance = (o: GrcObject) => (typeof o.data.dueAt === 'string' ? Date.parse(o.data.dueAt) : Number.NaN);
  const terminale = (o: GrcObject) => !!policy.statuses.find((s) => s.id === o.data.status)?.terminal;
  const suivante = occurrences
    .filter((o) => !validationDe(o) && !terminale(o) && Number.isFinite(echeance(o)))
    .sort((a, b) => echeance(a) - echeance(b))[0];
  return {
    prochaine: suivante
      ? {
          echeance: echeance(suivante),
          etat: enRetard(suivante, policy, maintenant)
            ? 'retard'
            : echeance(suivante) < maintenant
              ? 'attendu'
              : 'avenir',
        }
      : null,
    ok: occurrences.filter((o) => classeResultat(o) === 'ok').length,
    ko: occurrences.filter((o) => classeResultat(o) === 'ko').length,
  };
}

/* ---------- Total et résultats par période (Timeline) ---------- */

export interface RecapPeriode {
  total: number;
  faites: number;
  ok: number;
  ko: number;
  na: number;
  retards: number;
  /** Sans résultat et pas en retard : à venir, ou échue sans résultat d'une action close. */
  aVenir: number;
}
/** Récapitulatif des occurrences placées dans la période affichée. */
export function recapPeriode(visibles: readonly Placement[], policy: BusinessPolicy, maintenant: number): RecapPeriode {
  const r: RecapPeriode = { total: visibles.length, faites: 0, ok: 0, ko: 0, na: 0, retards: 0, aVenir: 0 };
  for (const { objet } of visibles) {
    const c = classeResultat(objet);
    if (c !== 'attente') {
      r.faites++;
      r[c]++;
    } else if (enRetard(objet, policy, maintenant)) r.retards++;
    else r.aVenir++;
  }
  return r;
}
/** « 49 sur l'année · 40 faites (36 réalisées, 3 non réalisées, 1 non applicable) · 8 à venir ou attendues », « · 1 en
    retard » s'il y a lieu. */
export function libelleRecap(r: RecapPeriode, surAnnee: boolean): string {
  return [
    `${r.total} sur ${surAnnee ? 'l’année' : 'la période'}`,
    `${pluriel(r.faites, 'faite', 'faites')} (${pluriel(r.ok, 'réalisée')}, ${pluriel(r.ko, 'non réalisée', 'non réalisées')}, ${pluriel(r.na, 'non applicable', 'non applicables')})`,
    `${r.aVenir} à venir ou attendue${r.aVenir > 1 ? 's' : ''}`,
    ...(r.retards ? [`${r.retards} en retard`] : []),
  ].join(' · ');
}

/** Nombre de résultats OK et KO de chaque colonne (échéance dans la colonne). */
export function resultatsParColonne(
  colonnes: readonly { debut: number; fin: number }[],
  visibles: readonly Placement[],
): { ok: number; ko: number }[] {
  return colonnes.map((c) => {
    const dedans = visibles.filter((e) => e.fin >= c.debut && e.fin < c.fin).map((e) => classeResultat(e.objet));
    return { ok: dedans.filter((x) => x === 'ok').length, ko: dedans.filter((x) => x === 'ko').length };
  });
}

/** Filet d'une colonne : longueur verte (OK) et rose (KO), proportionnelles, sur `largeur` ; rien sans résultat. */
export function filetResultats(r: { ok: number; ko: number }, largeur: number): { ok: number; ko: number } {
  const n = r.ok + r.ko;
  return n ? { ok: (r.ok / n) * largeur, ko: (r.ko / n) * largeur } : { ok: 0, ko: 0 };
}

/** Index de la colonne qui contient `n` (aujourd'hui), ou -1. */
export const colonneCourante = (colonnes: readonly { debut: number; fin: number }[], n: number) =>
  colonnes.findIndex((c) => n >= c.debut && n < c.fin);
