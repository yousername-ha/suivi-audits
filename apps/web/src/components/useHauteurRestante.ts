import { useLayoutEffect, useRef } from 'react';
/** Marge laissée sous la vue, en pixels, pour que son ombre reste visible au bas de l'écran. */
const MARGE_BAS = 16;

/** Hauteur restante sous le haut de la vue, posée en variable CSS (CSSOM, permis par l'ADR 0006) : la feuille
    verre-swot.css en fait la hauteur de la vue, avec un minimum lisible. Même procédé que la chronologie des retours
    d'expérience. La vue compacte du PESTEL (29/11/2026) s'en sert aussi ; sans contenu affiché dessous, elle demande
    `jusquAuBas` : la marge suit alors aussi la marge basse de la zone principale (variable selon la largeur), pour que la
    page ne défile pas de quelques pixels. */
export function useHauteurRestante<T extends HTMLElement>(actif: boolean, jusquAuBas = false) {
  const cadre = useRef<T>(null);
  useLayoutEffect(() => {
    const el = cadre.current;
    if (!actif || !el) return;
    const mesurer = () => {
      const haut = el.getBoundingClientRect().top + window.scrollY;
      const zone = jusquAuBas ? el.closest('.app-main') : null;
      const marge = Math.max(MARGE_BAS, zone ? Math.ceil(parseFloat(getComputedStyle(zone).paddingBottom) || 0) : 0);
      el.style.setProperty('--swotc-hauteur', `${Math.max(0, Math.floor(window.innerHeight - haut - marge))}px`);
    };
    mesurer();
    window.addEventListener('resize', mesurer);
    // L'en-tête de la page peut changer de hauteur (retour à la ligne, sélecteur du périmètre) : nouvelle mesure.
    const page = el.closest('.page') ?? el.parentElement;
    const obs = page && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(mesurer) : null;
    if (page) obs?.observe(page);
    return () => {
      window.removeEventListener('resize', mesurer);
      obs?.disconnect();
    };
  }, [actif, jusquAuBas]);
  return cadre;
}
