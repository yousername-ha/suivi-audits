/* Pictogrammes de la matrice SWOT Studio (refonte Neon, lot 5), partagés par la vue compacte du style « Verre ». Tracés
   décoratifs, masqués aux aides techniques. */
import type { ReactNode } from 'react';

const ICONES: Record<string, ReactNode> = {
  tree: (
    <>
      <rect x="9" y="2" width="6" height="6" rx="1" />
      <rect x="2" y="16" width="6" height="6" rx="1" />
      <rect x="16" y="16" width="6" height="6" rx="1" />
      <path d="M12 8v4H5v4m7-4h7v4" />
    </>
  ),
  people: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m18 0v-2a4 4 0 0 0-3-3.87" />
      <circle cx="9" cy="7" r="4" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  layers: <path d="m12 3 10 6-10 6L2 9Zm-9 10 9 5 9-5m-18 5 9 5 9-5" />,
  bolt: <path d="m13 2-9 12h7l-1 8 10-12h-7Z" />,
  adjust: (
    <>
      <path d="M4 6h16M4 18h16M7 2v8m10 4v8" />
      <circle cx="7" cy="6" r="3" />
      <circle cx="17" cy="18" r="3" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m16 8-2 6-6 2 2-6Z" />
    </>
  ),
  warning: (
    <>
      <path d="m12 3 10 18H2Z" />
      <path d="M12 9v5m0 3h.01" />
    </>
  ),
  expand: <path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5" />,
  edit: <path d="m15 4 5 5-11 11-6 1 1-6Zm-1 1 5 5" />,
  link: <path d="m10 13 4-4m-6 7-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0m0 12a4 4 0 0 0 6 0l5-5a4 4 0 0 0-6-6l-1 1" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6m0-10h.01" />
    </>
  ),
  arrow: <path d="M12 5v14m-6-6 6 6 6-6" />,
  history: (
    <>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5M12 7v5l3 2" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  // Sources des éléments venus des fiches (ADR 0116) : indicateur, objectif, constat, risque.
  gauge: (
    <>
      <path d="M3 18a9 9 0 0 1 18 0" />
      <path d="m12 18 4-6" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  flag: <path d="M5 21V4h11l-2 4 2 4H5" />,
  shield: <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6Z" />,
};
export function Icone({ nom }: { nom: string }) {
  return (
    <svg className="swot-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {ICONES[nom] ?? ICONES.layers}
    </svg>
  );
}
