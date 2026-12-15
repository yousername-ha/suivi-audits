/* Graphiques Neon : présentation SVG seule, sans dépendance ni valeur métier de démonstration.
   Les motifs orbitaux et les vagues sont décoratifs. Les autres dessins ont une alternative chiffrée. */
import { useId, type ReactNode } from 'react';
export interface ValeurNeon {
  libelle: string;
  valeur: number;
}
export interface AxeNeon {
  libelle: string;
  valeur: number | null;
}
export const nombreNeon = (v: number) => (Number.isFinite(v) ? Math.max(0, v) : 0);
export function pointsRadar(axes: readonly AxeNeon[], rayon = 64) {
  return axes
    .map((a, i) => {
      const angle = (i * Math.PI * 2) / axes.length - Math.PI / 2;
      const r = (Math.min(100, nombreNeon(a.valeur ?? 0)) / 100) * rayon;
      return `${90 + Math.cos(angle) * r},${90 + Math.sin(angle) * r}`;
    })
    .join(' ');
}
export function positionsDates(lignes: readonly { libelle: string; date: string }[]) {
  const dates = lignes
    .map((l) => ({ ...l, t: Date.parse(l.date) }))
    .filter((l) => Number.isFinite(l.t))
    .sort((a, b) => a.t - b.t);
  const debut = dates[0]?.t ?? 0,
    fin = dates.at(-1)?.t ?? debut;
  return dates.map((l) => ({ ...l, position: fin === debut ? 50 : 8 + ((l.t - debut) / (fin - debut)) * 84 }));
}
function Alternative({ children }: { children: ReactNode }) {
  return <figcaption className="neon-alternative">{children}</figcaption>;
}
function Degrade({ id, inverse = false, ligne = false }: { id: string; inverse?: boolean; ligne?: boolean }) {
  return (
    <linearGradient
      id={id}
      gradientUnits={ligne ? 'userSpaceOnUse' : 'objectBoundingBox'}
      x1="0"
      y1={inverse ? '1' : '0'}
      x2={ligne ? '360' : '1'}
      y2="0"
    >
      <stop className="neon-stop-violet" />
      <stop offset=".6" className="neon-stop-rose" />
      <stop offset="1" className="neon-stop-orange" />
    </linearGradient>
  );
}
export function NeonAnneau({
  titre,
  valeur,
  total,
  centre,
  detail,
  detailHors = false,
}: {
  titre: string;
  valeur: number;
  total: number;
  centre?: string;
  /** Détail écrit sous le dessin, en texte de la page (style « Verre » : 13 px au moins, quelle que soit l'échelle du
      dessin ; critique du 05/12/2026, constat F20) plutôt que dans le SVG. */
  detailHors?: boolean;
  detail?: string;
}) {
  const id = useId();
  const v = nombreNeon(valeur),
    t = nombreNeon(total),
    fraction = t ? Math.min(1, v / t) : 0;
  return (
    <figure className="neon-anneau">
      <svg viewBox="0 0 160 160" role="img" aria-label={`${titre} : ${t ? `${v} sur ${t}` : 'aucune donnée'}`}>
        <defs>
          <Degrade id={id} />
        </defs>
        <circle cx="80" cy="80" r="61" className="neon-ring-piste" />
        <circle
          cx="80"
          cy="80"
          r="61"
          pathLength="100"
          transform="rotate(-90 80 80)"
          stroke={`url(#${id})`}
          strokeDasharray={`${fraction * 100} 100`}
          className="neon-ring-valeur"
        />
        <text x="80" y="82" textAnchor="middle" className="neon-ring-centre">
          {centre ?? (t ? `${Math.round(fraction * 100)}\u202f%` : '—')}
        </text>
        {!detailHors && (
          <text x="80" y="101" textAnchor="middle" className="neon-axe">
            {detail}
          </text>
        )}
      </svg>
      {detailHors && detail && (
        <figcaption className="neon-hors" aria-hidden="true">
          {detail}
        </figcaption>
      )}
      <Alternative>
        {titre} : {t ? `${v} sur ${t}` : 'aucune donnée'}
      </Alternative>
    </figure>
  );
}
export function NeonRadar({ titre, axes }: { titre: string; axes: readonly AxeNeon[] }) {
  const id = useId();
  const point = (r: number) =>
    pointsRadar(
      axes.map((a) => ({ ...a, valeur: 100 })),
      r,
    );
  return (
    <figure className="neon-radar">
      <svg viewBox="0 0 180 180" role="img" aria-label={titre}>
        <defs>
          <Degrade id={id} />
        </defs>
        {[0.3, 0.6, 1].map((f) => (
          <polygon key={f} points={point(64 * f)} className="neon-grille" fill="none" />
        ))}
        {axes.map((a, i) => {
          const angle = (i * Math.PI * 2) / axes.length - Math.PI / 2;
          return (
            <g key={a.libelle}>
              <line
                x1="90"
                y1="90"
                x2={90 + Math.cos(angle) * 64}
                y2={90 + Math.sin(angle) * 64}
                className="neon-grille"
              />
              <text
                x={90 + Math.cos(angle) * 82}
                y={93 + Math.sin(angle) * 82}
                textAnchor="middle"
                className="neon-axe"
              >
                {a.libelle}
              </text>
            </g>
          );
        })}
        {axes.length >= 3 && axes.every((a) => a.valeur !== null) && (
          <polygon points={pointsRadar(axes)} fill={`url(#${id})`} className="neon-radar-donnee" />
        )}
      </svg>
      <Alternative>
        {axes
          .map((a) => `${a.libelle} : ${a.valeur === null ? 'non renseigné' : `${Math.round(a.valeur)}\u202f%`}`)
          .join(' ; ')}
      </Alternative>
    </figure>
  );
}
export interface SerieNeon {
  libelle: string;
  /** Une valeur par intervalle ; null : aucune mesure (la courbe s'interrompt, aucun zéro n'est inventé). */
  valeurs: readonly (number | null)[];
  /** Classe de teinte de la série (sinon la teinte Neon de son rang). */
  classe?: string;
}
/** Formes des marques de points, une par série : la série se reconnaît sans la couleur (avec le trait et la légende). */
export const FORMES_MARQUES = ['rond', 'carre', 'triangle', 'losange'] as const;
export type FormeMarque = (typeof FORMES_MARQUES)[number];
export const formeMarque = (rang: number): FormeMarque => FORMES_MARQUES[rang % FORMES_MARQUES.length]!;
/** Chemin SVG d'une marque centrée sur (x, y), de demi-taille r. */
export function cheminMarque(forme: FormeMarque, x: number, y: number, r = 3): string {
  switch (forme) {
    case 'carre':
      return `M${x - r} ${y - r}h${2 * r}v${2 * r}h${-2 * r}Z`;
    case 'triangle':
      return `M${x} ${y - r * 1.2}L${x + r * 1.15} ${y + r * 0.9}H${x - r * 1.15}Z`;
    case 'losange':
      return `M${x} ${y - r * 1.3}L${x + r * 1.3} ${y}L${x} ${y + r * 1.3}L${x - r * 1.3} ${y}Z`;
    default:
      return `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  }
}
/** Graduations de l'axe : quatre intervalles arrondis (présentation d'origine), ou des entiers ronds (pas entier, le haut de
    l'axe en multiple de quatre fois le pas) avec `entieres`. */
export function graduationsCourbes(max: number, entieres: boolean): { haut: number; valeurs: number[] } {
  if (!entieres) return { haut: max, valeurs: [0, 1, 2, 3].map((i) => Math.round((max * i) / 3)) };
  const pas = Math.max(1, Math.ceil(max / 4));
  return { haut: pas * 4, valeurs: [0, 1, 2, 3, 4].map((i) => i * pas) };
}
/** Points des segments continus d'une série (les valeurs nulles coupent la courbe). */
export function segmentsCourbe(
  valeurs: readonly (number | null)[],
  haut: number,
): { x: number; y: number; k: number }[][] {
  const out: { x: number; y: number; k: number }[][] = [];
  let courant: { x: number; y: number; k: number }[] = [];
  valeurs.forEach((v, k) => {
    if (v === null) {
      if (courant.length) out.push(courant);
      courant = [];
      return;
    }
    courant.push({
      x: 25 + (k / Math.max(1, valeurs.length - 1)) * 320,
      y: 145 - (nombreNeon(v) / Math.max(1, haut)) * 126,
      k,
    });
  });
  if (courant.length) out.push(courant);
  return out;
}
/** Courbe lissée passant par chaque point, sans dépasser les valeurs voisines (interpolation cubique monotone) : le tracé
    ne monte ni ne descend jamais plus loin que les mesures qu'il relie. */
export function cheminLisse(points: readonly { x: number; y: number }[]): string {
  const n = points.length;
  if (!n) return '';
  const a = (v: number) => Math.round(v * 100) / 100;
  if (n < 3) return points.map((p, i) => `${i ? 'L' : 'M'}${a(p.x)} ${a(p.y)}`).join(' ');
  const pentes = points.slice(1).map((p, i) => (p.y - points[i]!.y) / Math.max(1e-6, p.x - points[i]!.x));
  const tangentes = points.map((_, i) => {
    if (i === 0) return pentes[0]!;
    if (i === n - 1) return pentes[n - 2]!;
    const avant = pentes[i - 1]!,
      apres = pentes[i]!;
    return avant * apres <= 0 ? 0 : (2 * avant * apres) / (avant + apres);
  });
  let d = `M${a(points[0]!.x)} ${a(points[0]!.y)}`;
  for (let i = 0; i < n - 1; i++) {
    const p = points[i]!,
      q = points[i + 1]!,
      tiers = (q.x - p.x) / 3;
    d += ` C${a(p.x + tiers)} ${a(p.y + tangentes[i]! * tiers)} ${a(q.x - tiers)} ${a(q.y - tangentes[i + 1]! * tiers)} ${a(q.x)} ${a(q.y)}`;
  }
  return d;
}
export function NeonCourbes({
  series,
  debut,
  fin,
  titre,
  marques = false,
  entieres = false,
  etiquettes,
  axesHors = false,
  aire = false,
}: {
  series: readonly SerieNeon[];
  debut: string;
  fin: string;
  /** Nom accessible du graphique (par défaut : événements par intervalle). */
  titre?: string;
  /** Marques de points (une forme par série) et trait propre à chaque série. */
  marques?: boolean;
  /** Graduations entières (nombres de failles, niveaux). */
  entieres?: boolean;
  /** Libellé de chaque intervalle (bulle des marques). */
  etiquettes?: readonly string[];
  /** Début, fin et échelle écrits sous le dessin, en texte de la page (style « Verre » : 13 px au moins, quelle que soit
      l'échelle du dessin ; critique du 05/12/2026, constat F20), plutôt que dans le SVG. */
  axesHors?: boolean;
  /** Style « Verre » : courbe lissée et lueur de la teinte de la série sous la courbe, qui s'éteint vers l'axe. */
  aire?: boolean;
}) {
  const idAire = useId();
  const max = Math.max(1, ...series.flatMap((s) => s.valeurs.flatMap((v) => (v === null ? [] : [nombreNeon(v)]))));
  const axe = graduationsCourbes(max, entieres);
  const y = (v: number) => 145 - (v / Math.max(1, axe.haut)) * 126;
  return (
    <figure className="neon-courbes">
      <svg viewBox="0 0 360 180" role="img" aria-label={titre ?? `Événements par intervalle, de ${debut} à ${fin}`}>
        {axe.valeurs.map((v, i) => {
          // Présentation d'origine : quatre lignes régulières ; graduations entières : à la hauteur de leur valeur.
          const yy = entieres ? y(v) : 145 - i * 42;
          return (
            <g key={i}>
              <line x1="25" x2="345" y1={yy} y2={yy} className="neon-grille" />
              {!axesHors && (
                <text x="21" y={yy + 4} textAnchor="end" className="neon-axe">
                  {v}
                </text>
              )}
            </g>
          );
        })}
        {series.map((s, i) => {
          const teinte = s.classe ?? `neon-serie-${i % 6}`;
          const segments = segmentsCourbe(s.valeurs, axe.haut);
          return (
            <g key={s.libelle} className={teinte}>
              {aire && (
                <defs>
                  <linearGradient id={`${idAire}-${i}`} gradientUnits="userSpaceOnUse" x1="0" y1="19" x2="0" y2="145">
                    <stop className="neon-aire-haut" />
                    <stop offset="1" className="neon-aire-bas" />
                  </linearGradient>
                </defs>
              )}
              {aire &&
                segments
                  .filter((seg) => seg.length > 1)
                  .map((seg) => (
                    <path
                      key={`aire-${seg[0]!.k}`}
                      className="neon-aire"
                      d={`${cheminLisse(seg)} L${seg.at(-1)!.x} 145 L${seg[0]!.x} 145 Z`}
                      fill={`url(#${idAire}-${i})`}
                      aria-hidden="true"
                    />
                  ))}
              {segments.map((seg) =>
                aire ? (
                  <path
                    key={seg[0]!.k}
                    className={`neon-courbe neon-courbe--lueur${marques ? ` neon-trait-${i % FORMES_MARQUES.length}` : ''}`}
                    d={cheminLisse(seg)}
                  >
                    <title>{s.libelle}</title>
                  </path>
                ) : (
                  <polyline
                    key={seg[0]!.k}
                    className={`neon-courbe${marques ? ` neon-trait-${i % FORMES_MARQUES.length}` : ''}`}
                    points={seg.map((p) => `${p.x},${p.y}`).join(' ')}
                  >
                    <title>{s.libelle}</title>
                  </polyline>
                ),
              )}
              {marques &&
                segments.flat().map((p) => (
                  <path key={p.k} className="neon-marque" d={cheminMarque(formeMarque(i), p.x, p.y)}>
                    <title>{`${s.libelle}${etiquettes?.[p.k] ? `, ${etiquettes[p.k]}` : ''} : ${s.valeurs[p.k]}`}</title>
                  </path>
                ))}
            </g>
          );
        })}
        {!axesHors && (
          <>
            <text x="25" y="170" className="neon-axe">
              {debut}
            </text>
            <text x="345" y="170" textAnchor="end" className="neon-axe">
              {fin}
            </text>
          </>
        )}
      </svg>
      {axesHors && (
        <figcaption className="neon-hors neon-hors--axes" aria-hidden="true">
          <span>{debut}</span>
          <span>Échelle 0 à {axe.haut}</span>
          <span>{fin}</span>
        </figcaption>
      )}
      <Alternative>
        {series
          .map((s) => `${s.libelle} : ${s.valeurs.map((v) => (v === null ? 'aucune mesure' : v)).join(', ')}`)
          .join(' ; ') || 'Aucun événement'}
      </Alternative>
    </figure>
  );
}
