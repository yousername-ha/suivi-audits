/* Icônes de la fiche du fournisseur en style « Verre » (critique de la fenêtre, lot 2, constat F20) : un seul jeu, celui
   des icônes du projet (SVG 24 × 24, trait de 1,8, extrémités arrondies, couleur du texte ; packages/ui, icones.tsx), à la
   place des caractères « ✎ », « ✕ » et « + » et des tracés propres à chaque bouton. Décoratives : le nom reste porté par
   le bouton (aria-label ou texte). */
import type { ReactNode } from 'react';

function Icone({ children }: { children: ReactNode }) {
  return (
    <svg
      className="fsv-icone"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export const IconeCrayon = () => (
  <Icone>
    <path d="M4 20h4L19 9l-4-4L4 16v4Z" />
    <path d="M13.5 6.5l4 4" />
  </Icone>
);
export const IconeCorbeille = () => (
  <Icone>
    <path d="M4 7h16" />
    <path d="M9 7V4h6v3" />
    <path d="M6 7l1 13h10l1-13" />
    <path d="M10 11v5M14 11v5" />
  </Icone>
);
export const IconePlus = () => (
  <Icone>
    <path d="M12 5v14M5 12h14" />
  </Icone>
);
export const IconeFermer = () => (
  <Icone>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icone>
);
export const IconeChevron = () => (
  <Icone>
    <path d="m6 9 6 6 6-6" />
  </Icone>
);
