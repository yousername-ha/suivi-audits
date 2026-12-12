/* PESTEL (ISO 9001:2015, 4.1) : présentation facultative des enjeux EXTERNES. La norme ne cite pas le PESTEL ; sa note 2
   donne comme aide l'environnement juridique, technologique, concurrentiel, commercial, culturel, social et économique.
   Les facteurs « politique » et « environnemental » vont donc au-delà de cette note. Les facteurs forment une nomenclature
   de l'organisme (politique métier, `catalogues.pestelFactors`) ; ceux-ci sont proposés tant qu'elle n'en définit pas. */
import { z } from 'zod';

export const PESTEL_PAR_DEFAUT = [
  { id: 'politique', label: 'Politique' },
  { id: 'economique', label: 'Économique' },
  { id: 'social', label: 'Social' },
  { id: 'technologique', label: 'Technologique' },
  { id: 'environnemental', label: 'Environnemental' },
  { id: 'legal', label: 'Légal' },
] as const;
export interface FacteurPestel {
  id: string;
  label: string;
}
/** Origine d'un élément du PESTEL (ADR 0116) : enjeu du contexte ou ligne saisie dans une analyse SWOT. Le PESTEL ne
    regroupe que des enjeux (ISO/IEC 27001:2022, 4.1 ; décision du RSSI du 29/11/2026) : les risques et les pistes de
    progrès n'y entrent pas comme éléments, ils se rattachent à l'enjeu dont ils découlent (traçabilité 4.1 → 6.1). */
export const SOURCES_PESTEL = ['enjeu', 'saisi'] as const;
export type SourcePestel = (typeof SOURCES_PESTEL)[number];

/** Sens d'un enjeu (ISO 9001:2015, 4.1, note 1 : facteurs positifs ou négatifs ; décision du RSSI du 29/11/2026). Dans le
    SWOT d'un processus, un enjeu externe favorable est une opportunité, un enjeu externe défavorable une menace ; un
    enjeu sans sens n'y entre pas. */
export const SENS_ENJEU = ['favorable', 'defavorable'] as const;
export type SensEnjeu = (typeof SENS_ENJEU)[number];
export const LIBELLES_SENS_ENJEU: Record<SensEnjeu, string> = { favorable: 'Favorable', defavorable: 'Défavorable' };

/** Fiche du registre rattachée à un enjeu (traçabilité 4.1 → 6.1, décision du RSSI du 29/11/2026) : risque ou piste de
    progrès, avec l'adresse de l'écran qui l'ouvre. Seules les fiches lisibles par le lecteur sont rendues. */
export interface FicheLiee {
  ref: string;
  intitule: string;
  source: 'risque' | 'piste';
  lien: string;
}

export interface EnjeuPestel {
  ref: string;
  label: string;
  /** Nature de l'enjeu (déduite ou corrigée sur la carte de contexte). Seuls les enjeux externes se classent. */
  nature: 'ext' | 'int';
  description: string;
  processus: string[];
  facteur: string | null;
  /** Origine (ADR 0116) ; absente : enjeu du contexte. */
  source?: SourcePestel;
  /** Sens réglé dans le registre des enjeux (enjeux du contexte seulement) ; absent ou nul : non renseigné. */
  sens?: SensEnjeu | null;
  /** Risques et pistes de progrès qui découlent de l'enjeu, lisibles par le lecteur ; absent : aucun. */
  fiches?: FicheLiee[];
}

/** Référence stable d'un élément classable dans le PESTEL : enjeu de la carte de contexte (`issue:…`) ou ligne d'une
    fiche du Pilotage (`swot:<id>:<O|T>:<n>`, `context:<id>:<n>`). */
export const REF_PESTEL = /^(issue:[0-9a-z]{1,16}|swot:[0-9a-f-]{36}:[OT]:\d{1,4}|context:[0-9a-f-]{36}:\d{1,4})$/;
/** Enjeu du contexte qui reçoit un sens : enjeu de la carte de contexte ou ligne d'une fiche de contexte. Une ligne saisie
    d'un SWOT porte déjà le sens de son quadrant (opportunité ou menace). */
export const REF_ENJEU_ORIENTABLE = /^(issue:[0-9a-z]{1,16}|context:[0-9a-f-]{36}:\d{1,4})$/;
/** Sens propre à une ligne saisie d'un SWOT : celui du quadrant où elle a été saisie. */
export function sensDeLigneSwot(ref: string): SensEnjeu | null {
  const m = /^swot:[0-9a-f-]{36}:([OT]):\d{1,4}$/.exec(ref);
  return m ? (m[1] === 'O' ? 'favorable' : 'defavorable') : null;
}

/** Corps du classement PESTEL : facteur par référence (vide : retirer le classement), 1 000 au plus. */
export const PestelBody = z
  .object({
    assignments: z
      .record(z.string().regex(REF_PESTEL), z.string().max(40))
      .refine((a) => Object.keys(a).length <= 1000),
  })
  .strict();
/** Corps du réglage du sens : sens par référence d'enjeu (vide : non renseigné), 1 000 au plus. */
export const SensEnjeuxBody = z
  .object({
    sens: z
      .record(z.string().regex(REF_ENJEU_ORIENTABLE), z.enum(['', ...SENS_ENJEU]))
      .refine((a) => Object.keys(a).length <= 1000),
  })
  .strict();
/** Référence d'une fiche rattachable à un enjeu : risque ou constat (piste de progrès) du registre. */
const REF_FICHE = z.string().regex(/^object:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
/** Corps du rattachement des fiches à un enjeu : ajouts et retraits (jamais une liste complète, pour ne pas effacer les
    rattachements que le lecteur ne voit pas). */
export const FichesEnjeuBody = z
  .object({
    enjeu: z.string().regex(REF_PESTEL),
    ajouter: z.array(REF_FICHE).max(200),
    retirer: z.array(REF_FICHE).max(200),
  })
  .strict();
/** Nombre maximal de fiches rattachées à un enjeu. */
export const FICHES_PAR_ENJEU_MAX = 200;

/** Mention « N risques liés » d'un enjeu : risques, puis pistes de progrès ; vide sans fiche. */
export function libelleFichesLiees(fiches: readonly Pick<FicheLiee, 'source'>[] | undefined): string {
  const r = (fiches ?? []).filter((f) => f.source === 'risque').length;
  const p = (fiches ?? []).filter((f) => f.source === 'piste').length;
  const risques = `${r} risque${r > 1 ? 's' : ''}`;
  const pistes = `${p} piste${p > 1 ? 's' : ''} de progrès`;
  if (r && p) return `${risques} et ${pistes} liés`;
  if (r) return `${risques} lié${r > 1 ? 's' : ''}`;
  if (p) return `${pistes} liée${p > 1 ? 's' : ''}`;
  return '';
}

/** Lignes d'enjeux d'une fiche de contexte (champ « Enjeux internes et externes ») : une ligne non vide par enjeu, rang
    parmi ces lignes (référence `context:<id>:<rang>`), préfixe « Internes : » pour un enjeu interne, sinon externe. */
// Les rangs retirés sont réservés pour ne jamais réattribuer les liens PESTEL d'un enjeu supprimé.
export function lignesContexte(
  issues: unknown,
  retraits?: unknown,
): { rang: number; label: string; nature: 'ext' | 'int' }[] {
  const reserves = new Set(Array.isArray(retraits) ? retraits : []);
  let prochain = 0;
  return (typeof issues === 'string' ? issues : '')
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)
    .map((t) => {
      while (reserves.has(prochain)) prochain++;
      return {
        rang: prochain++,
        label: t.replace(/^(externes?|internes?)\s*:\s*/i, ''),
        nature: /^internes?\b/i.test(t) ? ('int' as const) : ('ext' as const),
      };
    });
}
export interface VuePestel {
  facteurs: FacteurPestel[];
  /** Enjeux externes par facteur (dans l'ordre des facteurs). */
  parFacteur: { facteur: FacteurPestel; enjeux: EnjeuPestel[] }[];
  nonClasses: EnjeuPestel[];
  /** Enjeux internes : hors PESTEL (note 3 de 4.1 : valeurs, culture, connaissances, performance). */
  internes: EnjeuPestel[];
}

/** Regroupe les enjeux par facteur. Un enjeu dont le facteur n'existe plus dans la nomenclature redevient non classé. */
export function regrouperPestel(enjeux: EnjeuPestel[], facteurs: readonly FacteurPestel[]): VuePestel {
  const ids = new Set(facteurs.map((f) => f.id));
  const externes = enjeux.filter((e) => e.nature === 'ext');
  const classe = (e: EnjeuPestel) => (e.facteur && ids.has(e.facteur) ? e.facteur : null);
  return {
    facteurs: [...facteurs],
    parFacteur: facteurs.map((f) => ({ facteur: f, enjeux: externes.filter((e) => classe(e) === f.id) })),
    nonClasses: externes.filter((e) => !classe(e)),
    internes: enjeux.filter((e) => e.nature === 'int'),
  };
}

/** Séries récurrentes proposées par le cadrage 9001 (§ 4.7) : tirées du texte de la norme, jamais planifiées d'office et
    sans fréquence (la norme fixe des « intervalles planifiés » sans en donner la valeur). */
export interface SerieProposee {
  id: string;
  titre: string;
  article: string;
  description: string;
}
export const SERIES_PROPOSEES: readonly SerieProposee[] = [
  {
    id: 'audits',
    titre: 'Programme d’audits internes',
    article: '9.2.1',
    description: 'Auditer le système de management à des intervalles planifiés.',
  },
  {
    id: 'revue-direction',
    titre: 'Revue de direction',
    article: '9.3.1',
    description: 'Revoir le système de management à des intervalles planifiés.',
  },
  {
    id: 'contexte',
    titre: 'Revue des enjeux et des parties intéressées',
    article: '4.1, 4.2',
    description: 'Surveiller et revoir les enjeux externes et internes et les exigences des parties intéressées.',
  },
  {
    id: 'indicateurs',
    titre: 'Surveillance, mesure et analyse des indicateurs',
    article: '9.1.1',
    description: 'Mesurer les indicateurs et analyser les résultats aux moments déterminés.',
  },
  {
    id: 'prestataires',
    titre: 'Réévaluation des prestataires externes',
    article: '8.4.1',
    description: 'Réévaluer les prestataires externes selon les critères déterminés.',
  },
  {
    id: 'etalonnage',
    titre: 'Étalonnage ou vérification des équipements de mesure',
    article: '7.1.5.2',
    description: 'Étalonner ou vérifier les équipements de mesure à intervalles spécifiés.',
  },
  {
    id: 'risques',
    titre: 'Revue des risques et des opportunités',
    article: '6.1',
    description: 'Revoir les risques et opportunités et l’efficacité des actions menées.',
  },
  {
    id: 'efficacite',
    titre: 'Vérification de l’efficacité des actions correctives',
    article: '10.2.1',
    description: 'Vérifier l’efficacité des actions correctives mises en œuvre.',
  },
];

/** Chiffres clés des parties intéressées (ISO 9001:2015, 4.2 ; vue « Parties intéressées » de l'outil de suivi). */
export function syntheseParties(
  parties: { addressed?: unknown; reviewed?: unknown }[],
  aujourdhui: string,
): { total: number; traitees: number; partielles: number; nonRevues: number } {
  const limite = new Date(new Date(aujourdhui + 'T00:00:00Z').getTime() - 365 * 864e5).toISOString().slice(0, 10);
  const revue = (p: { reviewed?: unknown }) => (typeof p.reviewed === 'string' ? p.reviewed.slice(0, 10) : '');
  return {
    total: parties.length,
    traitees: parties.filter((p) => p.addressed === 'Oui').length,
    partielles: parties.filter((p) => p.addressed === 'Partiel' || p.addressed === 'Non').length,
    nonRevues: parties.filter((p) => !revue(p) || revue(p) < limite).length,
  };
}
