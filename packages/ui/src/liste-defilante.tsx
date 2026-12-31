import { useEffect, useRef, type ReactNode } from 'react';

/** Dépassement (pixels) en deçà duquel une liste n'est pas limitée en hauteur : une ou deux lignes de plus allongent la
    page au lieu d'être cachées sous le bord du cadre sans indice (critique « Verre » du 08/12/2026, F11). */
export const SEUIL_DEPASSEMENT_LISTE = 120;

/** Hauteur à écrire dans `--liste-fiches-hauteur` : la hauteur disponible, ou `none` si le contenu la dépasse de moins
    de SEUIL_DEPASSEMENT_LISTE pixels (la liste garde alors toute sa hauteur, tous styles). */
export function hauteurListe(contenu: number, disponible: number): string {
  return contenu - disponible < SEUIL_DEPASSEMENT_LISTE ? 'none' : `${disponible}px`;
}

/** Vrai tant qu'une partie de la liste reste cachée sous le bas du cadre : l'attribut `data-suite` porte alors l'indice
    visuel de la suite (dégradé du bas, style « Verre », verre-typo.css). */
export const resteASuivre = (e: Pick<HTMLElement, 'scrollHeight' | 'clientHeight' | 'scrollTop'>) =>
  e.scrollHeight - e.clientHeight - e.scrollTop > 1;

/** Une longue liste de fiches garde son propre défilement et réserve la place de ses commandes sous le tableau (refonte
    Neon, lot 2). La hauteur est écrite par le DOM (CSSOM, autorisé par la CSP) dans `--liste-fiches-hauteur` ; la feuille
    `lignes-fiches.css` ne limite la hauteur que si la liste contient des lignes ouvrables. Un faible dépassement ne limite
    pas la hauteur ; sinon `data-suite` signale que la liste continue sous le bord (F11). */
export function ListeDefilante({
  children,
  label,
  className,
}: {
  children: ReactNode;
  label?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const suite = () => element.toggleAttribute('data-suite', resteASuivre(element));
    const mesurer = () => {
      // Les dialogues restent dimensionnés par leur propre fenêtre, les listes par l'espace disponible à l'écran.
      if (element.closest('[role="dialog"]')) return;
      let reserve = 24;
      let courant: HTMLElement | null = element;
      // Compter les commandes qui suivent la liste, y compris celles placées après sa carte ou son groupe.
      while (courant?.parentElement && !courant.classList.contains('page')) {
        const parent: HTMLElement = courant.parentElement;
        const style = getComputedStyle(parent);
        let suivant = courant.nextElementSibling;
        while (suivant) {
          const s = getComputedStyle(suivant);
          if (suivant.getClientRects().length && s.position !== 'fixed' && s.position !== 'absolute') {
            reserve += suivant.getBoundingClientRect().height + (parseFloat(style.rowGap) || 0);
          }
          suivant = suivant.nextElementSibling;
        }
        reserve += (parseFloat(style.paddingBottom) || 0) + (parseFloat(style.borderBottomWidth) || 0);
        courant = parent;
      }
      // Liste haute dans la page : elle occupe l'espace restant du premier écran (référence). Liste placée sous d'autres
      // blocs (adaptation à la version actuelle) : elle prend la hauteur de l'écran sous l'en-tête collant, une fois
      // atteinte par le défilement, au lieu d'être réduite au minimum.
      const haut = element.getBoundingClientRect().top + window.scrollY;
      const entete = document.querySelector('.shell-header')?.getBoundingClientRect().height ?? 0;
      const depart = haut <= window.innerHeight / 2 ? haut : entete + 16;
      const hauteur = Math.max(240, Math.floor(window.innerHeight - depart - reserve));
      element.style.setProperty('--liste-fiches-hauteur', hauteurListe(element.scrollHeight, hauteur));
      suite();
    };
    mesurer();
    const observer = new ResizeObserver(mesurer);
    if (element.parentElement) observer.observe(element.parentElement);
    window.addEventListener('resize', mesurer);
    element.addEventListener('scroll', suite, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', mesurer);
      element.removeEventListener('scroll', suite);
    };
  }, [children]);
  return (
    <div
      ref={ref}
      className={className}
      data-liste-fiches
      role="region"
      aria-label={label}
      tabIndex={label ? 0 : undefined}
    >
      {children}
    </div>
  );
}
