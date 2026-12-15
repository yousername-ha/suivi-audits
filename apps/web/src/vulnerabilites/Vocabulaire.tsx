/* Module Vulnérabilités, refonte visuelle du 15/12/2026 (demande du RSSI, images de référence d'une console de sécurité) :
   petit vocabulaire commun aux pages du module. Mini-barre à côté d'un nombre, barre segmentée, puce d'évolution, carte
   « inventaire » ; leur habillage est dans packages/ui/src/verre-vulnerabilites.css (jetons de la
   charte, clair et sombre).
   CSP stricte (ADR 0006) : aucune longueur ni couleur en ligne. Les longueurs proportionnelles passent par des attributs de
   présentation SVG (x1, x2), comme les barres « Failles par secteur » d'avant ; les teintes, par des classes. Les dessins
   sont décoratifs (aria-hidden) : le nombre, le libellé et le sens restent écrits, jamais portés par la seule couleur. */
import { VisuallyHidden } from '@mantine/core';
import type { NiveauPriorite } from '@suivi/shared';
import type { ReactNode } from 'react';

/** Teintes du vocabulaire : rose = critique ou dépassement, jaune = élevé ou attention, cyan = en règle, bleu = neutre,
    gris = faible. */
export type TeinteVx = 'rose' | 'jaune' | 'cyan' | 'bleu' | 'gris';
export const TEINTES_VX: readonly TeinteVx[] = ['rose', 'jaune', 'cyan', 'bleu', 'gris'];

/** Teinte d'une priorité (le libellé P1 à P4 reste écrit à côté). */
export const TEINTE_VX_PRIORITE: Record<NiveauPriorite, TeinteVx> = { P1: 'rose', P2: 'jaune', P3: 'bleu', P4: 'gris' };

/** Teinte d'un score EPSS (probabilité d'exploitation, de 0 à 1) : 0,5 et plus en rose, 0,1 et plus en jaune. */
export function teinteEpss(epss: number): TeinteVx {
  if (epss >= 0.5) return 'rose';
  if (epss >= 0.1) return 'jaune';
  return 'bleu';
}

/** Part d'une valeur dans [0, 1] ; 0 sans maximum. */
export function part(valeur: number, max: number): number {
  if (!(max > 0) || !(valeur > 0)) return 0;
  return Math.min(1, valeur / max);
}

/* Barres : une viewBox de 100 sur 4, un trait arrondi à épaisseur fixe (vector-effect, feuille du module). Une valeur non
   nulle garde un trait visible, même petite. */
const LARGEUR = 100;
const MARGE = 2;
const longueur = (p: number) => (p > 0 ? Math.max(1.5, p * (LARGEUR - 2 * MARGE)) : 0);

/** Nombre suivi d'une mini-barre horizontale proportionnelle (rien pour zéro). Le nombre est le texte de la cellule. */
export function MiniBarre({
  valeur,
  max,
  teinte,
  children,
}: {
  valeur: number;
  max: number;
  teinte: TeinteVx;
  /** Texte du nombre (par défaut la valeur) ; par exemple « 0,34 » pour un score. */
  children?: ReactNode;
}) {
  const l = longueur(part(valeur, max));
  return (
    <span className={`vx-nombre vx-teinte--${teinte}`}>
      <span className="vx-nombre__valeur">{children ?? String(valeur)}</span>
      <svg
        viewBox={`0 0 ${LARGEUR} 4`}
        preserveAspectRatio="none"
        className="vx-barre"
        aria-hidden="true"
        focusable="false"
      >
        {l > 0 && <line x1={MARGE} y1={2} x2={MARGE + l} y2={2} className="vx-barre__plein" />}
      </svg>
    </span>
  );
}

/** Barre segmentée fine : un segment par part non nulle, dans l'ordre donné, séparés d'un petit jour. Décorative : les
    nombres sont écrits à côté (légende ou texte). */
export function BarreSegmentee({
  segments,
  total,
  className,
}: {
  segments: readonly { cle: string; valeur: number; teinte: TeinteVx }[];
  /** Total de référence (par défaut la somme des segments) : une barre plus courte que la ligne dit « moins que le plus
      grand ». */
  total?: number;
  className?: string;
}) {
  const somme = segments.reduce((s, x) => s + Math.max(0, x.valeur), 0);
  const ref = Math.max(total ?? somme, somme);
  const utiles = segments.filter((s) => s.valeur > 0);
  const jour = 1.6;
  const disponible = LARGEUR - 2 * MARGE - jour * Math.max(0, utiles.length - 1);
  let x = MARGE;
  const traits = utiles.map((s) => {
    const l = ref > 0 ? Math.max(0.5, (s.valeur / ref) * disponible) : 0;
    const t = { cle: s.cle, teinte: s.teinte, x1: x, x2: x + l };
    x += l + jour;
    return t;
  });
  return (
    <svg
      viewBox={`0 0 ${LARGEUR} 4`}
      preserveAspectRatio="none"
      className={`vx-segments${className ? ` ${className}` : ''}`}
      aria-hidden="true"
      focusable="false"
    >
      <line x1={MARGE} y1={2} x2={LARGEUR - MARGE} y2={2} className="vx-segments__fond" />
      {traits.map((t) => (
        <line key={t.cle} x1={t.x1} y1={2} x2={t.x2} y2={2} className={`vx-segments__part vx-teinte--${t.teinte}`} />
      ))}
    </svg>
  );
}

/** Puce d'évolution sur sept jours : flèche et écart écrits (« ↑ 2 »), le sens dit en toutes lettres pour les lecteurs
    d'écran. Pour une mesure de failles, une hausse est défavorable (rose), une baisse favorable (cyan). */
export function Evolution({ ecart, periode = 'sur 7 jours' }: { ecart: number; periode?: string }) {
  const sens = ecart > 0 ? 'hausse' : ecart < 0 ? 'baisse' : 'stable';
  const fleche = ecart > 0 ? '↑' : ecart < 0 ? '↓' : '=';
  return (
    <span className={`vx-evolution vx-evolution--${sens}`}>
      <span aria-hidden="true">
        {fleche} {ecart === 0 ? '0' : String(Math.abs(ecart))}
      </span>
      <VisuallyHidden>
        {ecart > 0 ? `en hausse de ${ecart}` : ecart < 0 ? `en baisse de ${-ecart}` : 'inchangé'} {periode}
      </VisuallyHidden>
    </span>
  );
}

/** Carte « inventaire » : pictogramme, surtitre gris, titre gras, filet, un ou deux chiffres avec leur libellé dessous,
    bande d'alerte rose pâle s'il y a lieu, barre de progression fine en bas. */
export function CarteInventaire({
  icone,
  surtitre,
  titre,
  mesures = [],
  alerte,
  progression,
  pied,
  etat,
  className,
  children,
}: {
  icone?: ReactNode;
  surtitre?: ReactNode;
  titre: ReactNode;
  mesures?: readonly { cle: string; valeur: ReactNode; libelle: ReactNode }[];
  alerte?: ReactNode;
  progression?: { libelle: ReactNode; valeur: number; max: number; teinte?: TeinteVx; detail?: ReactNode };
  pied?: ReactNode;
  /** Attribut data-etat (teinte du liseré : ok, attention, erreur, neutre). */
  etat?: string;
  className?: string;
  children?: ReactNode;
}) {
  const p = progression ? longueur(part(progression.valeur, progression.max)) : 0;
  return (
    <div className={`vx-carte${className ? ` ${className}` : ''}`} data-etat={etat}>
      <div className="vx-carte__tete">
        {icone && (
          <span className="vx-carte__icone" aria-hidden="true">
            {icone}
          </span>
        )}
        <span className="vx-carte__noms">
          {surtitre && <span className="vx-carte__surtitre">{surtitre}</span>}
          <strong className="vx-carte__titre">{titre}</strong>
        </span>
      </div>
      {mesures.length > 0 && (
        <dl className="vx-carte__mesures">
          {mesures.map((m) => (
            <div key={m.cle}>
              <dt>{m.libelle}</dt>
              <dd>{m.valeur}</dd>
            </div>
          ))}
        </dl>
      )}
      {children}
      {alerte && <p className="vx-carte__alerte">{alerte}</p>}
      {progression && (
        <div className={`vx-carte__progression vx-teinte--${progression.teinte ?? 'cyan'}`}>
          <p>
            <span>{progression.libelle}</span>
            {progression.detail && <span className="vx-carte__progression-detail">{progression.detail}</span>}
          </p>
          <svg viewBox={`0 0 ${LARGEUR} 4`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <line x1={MARGE} y1={2} x2={LARGEUR - MARGE} y2={2} className="vx-segments__fond" />
            {p > 0 && <line x1={MARGE} y1={2} x2={MARGE + p} y2={2} className="vx-barre__plein" />}
          </svg>
        </div>
      )}
      {pied && <div className="vx-carte__pied">{pied}</div>}
    </div>
  );
}
