/* Échéances réglementaires datées d'un incident (critique du 06/12/2026, constat F3) : bandeau en tête de la fiche et mention
   courte sur la ligne du registre. Fonction pure, calculée à l'affichage à partir des données existantes, sans horloge qui
   tourne.

   - Départ des délais : la qualification horodatée de l'incident (`qualifiedAt`, premier passage à « Incident de sécurité »,
     corrigeable par le RSSI), retenue par le RSSI comme point de départ des délais de déclaration (ADR 0105, décision 2). C'est
     le moment où l'établissement a une certitude raisonnable d'un incident de sécurité, ce que le RGPD (article 33) et NIS 2
     (article 23) appellent la prise de connaissance. Le bloc « Déclarations », les rappels et ce bandeau partagent ainsi la
     même date.
   - Notification CNIL, 72 heures (RGPD, article 33) : incident de sécurité touchant des données personnelles (réponse « oui »
     de la qualification guidée, comme la ligne « RGPD » des obligations) ; faite quand cette obligation est cochée.
   - NIS 2, alerte précoce (24 heures) et notification (72 heures) : quand une déclaration NIS 2 de l'étape existe et n'est
     pas écartée « non requise » (proposée à la qualification pour une entité essentielle ou importante, ou ouverte par le
     RSSI) ; échéance calculée par le serveur, faite à l'envoi.
   - Santé, signalement « sans délai » (article L. 1111-8-2 du code de la santé publique) : quand la déclaration existe et
     n'est pas écartée ; aucune heure limite, dû dès la qualification. */
import { dateHeureParis, obligationsIncident, type DeclarationIncidentDto, type Incident } from '@suivi/shared';

const HEURE = 3_600_000;
export const DELAI_CNIL_HEURES = 72;
/** Une échéance à moins de ce délai est signalée sur la ligne du registre. */
export const SEUIL_MENTION_HEURES = 24;
const SECURITE = 'Incident de sécurité';

export type CleEcheance = 'cnil' | 'nis2_alerte' | 'nis2_notification' | 'sante';
/** `ouverte` : délai encore ouvert ; `depassee` : heure limite passée sans que la déclaration soit faite ; `sans_delai` :
    signalement dû dès la qualification ; `a_dater` : départ inconnu (date de qualification non enregistrée). */
export type EtatEcheanceIncident = 'faite' | 'ouverte' | 'depassee' | 'sans_delai' | 'a_dater';

export interface EcheanceReglementaire {
  cle: CleEcheance;
  /** « Notification CNIL (RGPD, art. 33) ». */
  libelle: string;
  /** Libellé court de la ligne du registre : « CNIL », « NIS 2 alerte »… */
  court: string;
  /** « 72 h », « 24 h », « sans délai ». */
  delai: string;
  /** Date et heure limites (ISO), null sans heure limite. */
  limite: string | null;
  etat: EtatEcheanceIncident;
  /** Date (ISO) à laquelle la déclaration a été marquée faite. */
  faiteLe: string | null;
  /** « reste 21 h », « dépassée de 3 j », « faite le 02/12/2026 à 10:15 », « dès que possible »… */
  ecart: string;
  /** À signaler sur la ligne du registre : dépassée, due sans délai, ou à moins de 24 heures. */
  urgente: boolean;
}

/** Durée lisible et courte : « 12 min », « 21 h » (moins de 48 heures), « 2 j 22 h » ou « 3 j » au-delà. */
export function dureeCourte(ms: number): string {
  const min = Math.max(0, Math.floor(ms / 60_000));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 48) return `${h} h`;
  return h % 24 ? `${Math.floor(h / 24)} j ${h % 24} h` : `${Math.floor(h / 24)} j`;
}

const instant = (v: string | null | undefined) => {
  if (!v) return null;
  const t = Date.parse(v);
  return Number.isFinite(t) ? t : null;
};

type Declaration = Pick<DeclarationIncidentDto, 'regime' | 'etape' | 'statut' | 'echeance' | 'envoi'>;

function datee(
  base: Omit<EcheanceReglementaire, 'etat' | 'ecart' | 'urgente' | 'limite' | 'faiteLe'>,
  limite: number | null,
  faiteLe: string | null,
  maintenant: Date,
): EcheanceReglementaire {
  const iso = limite === null ? null : new Date(limite).toISOString();
  if (faiteLe)
    return {
      ...base,
      limite: iso,
      faiteLe,
      etat: 'faite',
      ecart: `faite le ${dateHeureParis(faiteLe)}`,
      urgente: false,
    };
  if (limite === null)
    return {
      ...base,
      limite: null,
      faiteLe: null,
      etat: 'a_dater',
      ecart: 'date de qualification à renseigner',
      urgente: false,
    };
  const reste = limite - maintenant.getTime();
  if (reste <= 0)
    return {
      ...base,
      limite: iso,
      faiteLe: null,
      etat: 'depassee',
      ecart: `dépassée de ${dureeCourte(-reste)}`,
      urgente: true,
    };
  return {
    ...base,
    limite: iso,
    faiteLe: null,
    etat: 'ouverte',
    ecart: `reste ${dureeCourte(reste)}`,
    urgente: reste < SEUIL_MENTION_HEURES * HEURE,
  };
}

/** Échéances réglementaires d'un incident, dans l'ordre CNIL, NIS 2 (alerte précoce, notification), santé. `declarations` :
    celles du bloc « Déclarations » (null tant qu'elles ne sont pas chargées : seule l'échéance CNIL est alors calculée). */
export function echeancesIncident(
  i: Pick<Incident, 'kind' | 'answers' | 'notified' | 'qualifiedAt'>,
  declarations: readonly Declaration[] | null,
  categorieEntite: string,
  maintenant: Date,
): EcheanceReglementaire[] {
  const l: EcheanceReglementaire[] = [];
  const depart = instant(i.qualifiedAt);
  if (i.kind === SECURITE && i.answers.dcp === 'oui') {
    // Rang de la ligne « RGPD » dans les obligations affichées (même calcul que la liste de la fiche).
    const k = obligationsIncident(i.answers, i.kind, categorieEntite).findIndex(([t]) => t === 'RGPD');
    l.push(
      datee(
        { cle: 'cnil', libelle: 'Notification CNIL (RGPD, art. 33)', court: 'CNIL', delai: `${DELAI_CNIL_HEURES} h` },
        depart === null ? null : depart + DELAI_CNIL_HEURES * HEURE,
        k >= 0 ? (i.notified[String(k)] ?? null) : null,
        maintenant,
      ),
    );
  }
  const suivie = (regime: string, etape: string) =>
    (declarations ?? []).find((d) => d.regime === regime && d.etape === etape && d.statut !== 'non_requise');
  for (const [etape, cle, libelle, court, delai] of [
    ['alerte_precoce', 'nis2_alerte', 'Alerte précoce NIS 2 (art. 23)', 'NIS 2 alerte', '24 h'],
    ['notification', 'nis2_notification', 'Notification NIS 2 (art. 23)', 'NIS 2 notification', '72 h'],
  ] as const) {
    const d = suivie('nis2', etape);
    if (d)
      l.push(
        datee(
          { cle, libelle, court, delai },
          instant(d.echeance),
          d.statut === 'envoyee' ? (d.envoi?.le ?? null) : null,
          maintenant,
        ),
      );
  }
  const sante = suivie('sante', 'signalement');
  if (sante) {
    const base = {
      cle: 'sante' as const,
      libelle: 'Signalement santé (CSP, art. L. 1111-8-2)',
      court: 'Santé',
      delai: 'sans délai',
      limite: null,
    };
    const faite = sante.statut === 'envoyee' ? (sante.envoi?.le ?? null) : null;
    l.push(
      faite
        ? { ...base, faiteLe: faite, etat: 'faite', ecart: `fait le ${dateHeureParis(faite)}`, urgente: false }
        : {
            ...base,
            faiteLe: null,
            etat: 'sans_delai',
            ecart:
              depart === null
                ? 'dès que possible'
                : `dès que possible, en attente depuis ${dureeCourte(maintenant.getTime() - depart)}`,
            urgente: true,
          },
    );
  }
  return l;
}

/** Mention courte de la ligne du registre : l'échéance la plus pressante parmi celles qui sont dépassées, dues sans délai
    ou à moins de 24 heures (« CNIL dépassée de 3 j », « NIS 2 alerte : reste 5 h »), et le nombre des autres ; null sinon. */
export function mentionEcheances(l: readonly EcheanceReglementaire[]): { texte: string; depassee: boolean } | null {
  const rang = (e: EcheanceReglementaire) =>
    e.etat === 'depassee' ? 0 : e.etat === 'sans_delai' ? 1 : 2 + (instant(e.limite) ?? 0) / 1e15;
  const urgentes = l.filter((e) => e.urgente).sort((a, b) => rang(a) - rang(b));
  const e = urgentes[0];
  if (!e) return null;
  const texte =
    e.etat === 'depassee'
      ? `${e.court} ${e.ecart}`
      : e.etat === 'sans_delai'
        ? `${e.court} : à signaler sans délai`
        : `${e.court} : ${e.ecart}`;
  return {
    texte: urgentes.length > 1 ? `${texte} (+${urgentes.length - 1})` : texte,
    depassee: e.etat === 'depassee' || e.etat === 'sans_delai',
  };
}
