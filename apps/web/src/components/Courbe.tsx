/* Courbe d'une métrique ou d'un indicateur (ADR 0123), en deux tailles : la fiche (axe chiffré, seuil et dernière valeur à
   droite) et la tuile de saisie (`compacte`). SVG à attributs et classes (verre-metriques.css), sans style en ligne
   (ADR 0006). La bulle suit la souris ou le doigt ; dans la grande taille, les flèches du clavier passent d'une mesure à
   l'autre. */
import { Tooltip } from '@mantine/core';
import { useElementSize } from '@mantine/hooks';
import { formatNombreUnite, type CibleChiffree } from '@suivi/shared';
import { useId, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { dateLongue, detailsPoint, tracer, type PointCourbe } from './trace-courbe';

/** Avant la première mesure du cadre par le navigateur (et dans les tests, sans mise en page). */
const LARGEUR_INITIALE = { grande: 560, compacte: 200 };

export function Courbe({
  nom,
  points: serie,
  unite,
  cibleDe,
  hauteur,
  compacte = false,
}: {
  nom: string;
  points: readonly PointCourbe[];
  unite: string;
  cibleDe: (date: string) => CibleChiffree | null;
  hauteur: number;
  compacte?: boolean;
}) {
  const { ref, width } = useElementSize();
  const id = useId().replace(/[^\w-]/g, '');
  const [vu, setVu] = useState<number | null>(null);
  if (!serie.length) return null;
  const W = width || (compacte ? LARGEUR_INITIALE.compacte : LARGEUR_INITIALE.grande);
  const nombre = (v: number) => formatNombreUnite(v);
  const marge = compacte ? { gauche: 8, droite: 8, haut: 16, bas: 22 } : { gauche: 52, droite: 92, haut: 24, bas: 28 };
  const t = tracer(serie, unite, cibleDe, { largeur: W, hauteur, marge, ecartDates: compacte ? 42 : 58 });
  const { points } = t;
  const dernier = points.at(-1)!;
  const base = hauteur - marge.bas;
  const seuil = dernier.cible ? t.seuils.at(-1)! : null;
  // La dernière valeur et la cible, trop proches à droite, s'écartent l'une de l'autre.
  const proche = !!seuil && Math.abs(dernier.y - seuil.y) < 18;
  const valeurDessus = proche && dernier.y <= seuil.y;
  const [haute, basse] = proche
    ? [Math.min(dernier.y, seuil.y) - 3, Math.max(dernier.y, seuil.y) + 14]
    : [dernier.y + 5, (seuil?.y ?? 0) + 5];
  const [yValeur, yCible] = proche && !valeurDessus ? [basse, haute] : [haute, basse];

  const viser = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    let k = 0;
    points.forEach((p, j) => {
      if (Math.abs(p.x - x) < Math.abs(points[k]!.x - x)) k = j;
    });
    setVu(k);
  };
  const clavier = (e: KeyboardEvent) => {
    const pas = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!pas) return;
    e.preventDefault();
    setVu((k) => Math.min(points.length - 1, Math.max(0, (k ?? points.length - 1) + pas)));
  };
  const montre = vu === null ? undefined : points[vu];
  const resume = points
    .map((p) => `${dateLongue(p.date)} : ${formatNombreUnite(p.v, unite)}${p.hors ? ' (hors cible)' : ''}`)
    .join(', ');
  const couche = (hors: boolean) => {
    const bandes = t.tranches.filter((b) => b.hors === hors);
    if (!bandes.length || points.length < 2) return null;
    const cle = `${id}${hors ? 'r' : 'b'}`;
    return (
      <g className="courbe__couche" data-hors={hors || undefined}>
        <clipPath id={cle}>
          {bandes.map((b) => (
            <rect key={b.x} x={b.x} y="0" width={b.largeur} height={hauteur} />
          ))}
        </clipPath>
        <linearGradient id={`${cle}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.45" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
        <g clipPath={`url(#${cle})`} fill="none" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round">
          <path d={t.aire} fill={`url(#${cle}g)`} stroke="none" />
          {!compacte && <path d={t.ligne} strokeWidth="11" opacity="0.1" />}
          <path d={t.ligne} strokeWidth="6" opacity="0.2" />
          <path d={t.ligne} strokeWidth={compacte ? 2 : 2.5} />
        </g>
      </g>
    );
  };
  const demiColonne = Math.min(28, points.length > 1 ? (W - marge.gauche - marge.droite) / points.length / 2 : 28);
  return (
    <div
      ref={ref}
      className="courbe"
      data-compacte={compacte || undefined}
      {...(compacte
        ? {}
        : {
            role: 'group',
            tabIndex: 0,
            'aria-label': `${nom}, flèches gauche et droite pour lire chaque mesure`,
            onKeyDown: clavier,
            onFocus: () => setVu((k) => k ?? points.length - 1),
            onBlur: () => setVu(null),
          })}
    >
      <svg
        width={W}
        height={hauteur}
        viewBox={`0 0 ${W} ${hauteur}`}
        role="img"
        aria-label={`${nom} : ${resume}`}
        onPointerMove={viser}
        onPointerDown={viser}
        onPointerLeave={() => setVu(null)}
      >
        {montre && !compacte && (
          <rect
            className="courbe__colonne"
            x={montre.x - demiColonne}
            y={marge.haut - 8}
            width={2 * demiColonne}
            height={base - marge.haut + 8}
            rx="8"
          />
        )}
        {!compacte &&
          t.graduations.map((g) => (
            <g key={g.v} className="courbe__graduation">
              <line x1={marge.gauche} x2={W - marge.droite} y1={g.y} y2={g.y} />
              <text x={marge.gauche - 12} y={g.y + 4} textAnchor="end">
                {nombre(g.v)}
              </text>
            </g>
          ))}
        {t.seuils.map(
          (s) =>
            s.zone.hauteur > 0 && (
              <rect
                key={s.x1}
                className="courbe__zone"
                x={s.x1}
                y={s.zone.y}
                width={s.x2 - s.x1}
                height={s.zone.hauteur}
              />
            ),
        )}
        {couche(false)}
        {couche(true)}
        {!compacte && points.length > 1 && <path className="courbe__impulsion" d={t.ligne} />}
        {t.seuils.map((s) => (
          <line
            key={s.x1}
            className="courbe__seuil"
            x1={s.x1}
            x2={s.x2}
            y1={s.y}
            y2={s.y}
            strokeWidth={compacte ? 1.5 : 2}
            strokeDasharray={compacte ? '5 4' : '7 6'}
          />
        ))}
        {points.map((p, k) => {
          const fin = k === points.length - 1;
          return (
            <g key={p.date + k} className="courbe__point" data-hors={p.hors || undefined}>
              {fin && !compacte && <circle cx={p.x} cy={p.y} r="10" fill="currentColor" opacity="0.25" />}
              {(fin || !compacte) && (
                <circle
                  className={fin ? 'courbe__rond courbe__rond--dernier' : 'courbe__rond'}
                  cx={p.x}
                  cy={p.y}
                  r={fin && !compacte ? 5 : 4}
                />
              )}
              {p.pic && (
                <text
                  className="courbe__pic"
                  x={fin ? p.x - 10 : p.x}
                  y={fin ? p.y + 4 : p.y - 7}
                  textAnchor={fin ? 'end' : k ? 'middle' : 'start'}
                >
                  ▲ {nombre(p.v)}
                </text>
              )}
            </g>
          );
        })}
        {t.dates.map((d) => (
          <text
            key={d.x}
            className="courbe__date"
            x={d.x}
            y={hauteur - 6}
            textAnchor={
              points.length === 1
                ? 'middle'
                : compacte && d.x === dernier.x
                  ? 'end'
                  : d.x === points[0]!.x
                    ? 'start'
                    : 'middle'
            }
          >
            {d.texte}
          </text>
        ))}
        {!compacte && (
          <>
            <text className="courbe__valeur" x={W - marge.droite + 14} y={yValeur}>
              {nombre(dernier.v)}
            </text>
            {seuil && (
              <text className="courbe__cible" x={W - marge.droite + 14} y={yCible}>
                cible {nombre(seuil.target)}
              </text>
            )}
          </>
        )}
        {montre && (
          <Tooltip
            key={vu}
            opened
            position="top"
            offset={10}
            transitionProps={{ duration: 0 }}
            classNames={{ tooltip: 'courbe-bulle' }}
            label={
              <>
                <strong>{formatNombreUnite(montre.v, unite)}</strong>
                <span>{dateLongue(montre.date)}</span>
                {detailsPoint(points, vu!, unite).map((l) => (
                  <span key={l}>{l}</span>
                ))}
              </>
            }
          >
            <circle className="courbe__repere" cx={montre.x} cy={montre.y} r="5" />
          </Tooltip>
        )}
      </svg>
      {!compacte && (
        <span className="courbe__annonce" role="status">
          {montre &&
            [formatNombreUnite(montre.v, unite), dateLongue(montre.date), ...detailsPoint(points, vu!, unite)].join(
              ', ',
            )}
        </span>
      )}
    </div>
  );
}
