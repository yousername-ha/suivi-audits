/* SWOT par processus, vue compacte du style « Verre » (décision du RSSI du 28/11/2026) : rail des processus à gauche,
   matrice au centre (même visuel que la matrice Studio), analyses du processus et accès au registre à droite. L'ensemble
   tient dans la hauteur de l'écran ; le registre complet reste dessous. Composants de présentation seulement : les données
   et les commandes viennent de SwotMatrice, sans requête de plus. */
import { VisuallyHidden } from '@mantine/core';
import { useLayoutEffect, useRef } from 'react';
import { Icone } from './swot-icones';
import {
  QUADRANTS_SWOT,
  REGISTRE_SWOT,
  libelleIndicateur,
  nombreFiches,
  type IndicateurRail,
} from './swot-presentation';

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

/** Repère du rail : quatre pastilles S, W, O, T (allumée si le quadrant a un élément), « aucune », ou le nombre
    d'analyses quand le contenu n'est pas déjà chargé. */
export function IndicateurSwot({ indicateur }: { indicateur: IndicateurRail }) {
  if (!indicateur) return null;
  const libelle = libelleIndicateur(indicateur);
  if (indicateur.type === 'aucune')
    return (
      <span className="swotc-indicateur swotc-aucune">
        aucune<VisuallyHidden> analyse SWOT</VisuallyHidden>
      </span>
    );
  if (indicateur.type === 'nombre')
    return (
      <span className="swotc-indicateur swotc-nombre">
        {indicateur.nombre}
        <VisuallyHidden> {libelle.replace(/^\d+ /, '')}</VisuallyHidden>
      </span>
    );
  return (
    <span className="swotc-indicateur swotc-pastilles" role="img" aria-label={libelle}>
      {QUADRANTS_SWOT.map((q) => (
        <i key={q.key} data-key={q.key} data-allumee={indicateur.pastilles[q.key] ? 'oui' : 'non'} />
      ))}
    </span>
  );
}

export interface ProcessusRail {
  ref: string;
  code: string;
  nom: string;
  type: string;
  indicateur: IndicateurRail;
}

/** Rail des processus du périmètre : remplace la carte « Processus rattaché » et la liste « Choisir un processus ». Le
    processus affiché est surligné ; la dernière entrée garde la vue des analyses du registre, sans processus. */
export function RailProcessus({
  processus,
  actif,
  onChoisir,
}: {
  processus: readonly ProcessusRail[];
  actif: string;
  onChoisir: (ref: string) => void;
}) {
  // Le processus affiché reste visible dans le rail qui défile (adresse ouverte sur un processus du bas de la liste) ;
  // seule la liste défile, jamais la page.
  const liste = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    const l = liste.current;
    const choisi = l?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!l || !choisi) return;
    const haut = choisi.getBoundingClientRect().top - l.getBoundingClientRect().top + l.scrollTop,
      bas = haut + choisi.offsetHeight;
    if (haut < l.scrollTop) l.scrollTop = haut;
    else if (bas > l.scrollTop + l.clientHeight) l.scrollTop = bas - l.clientHeight;
  }, [actif, processus.length]);
  return (
    <nav className="swotc-rail" aria-label="Choisir un processus">
      <h2 className="swotc-titre">
        Processus <span>· {processus.length}</span>
      </h2>
      <ul className="swotc-rail-liste" ref={liste}>
        {processus.map((p) => (
          <li key={p.ref}>
            <button
              type="button"
              className="swotc-processus"
              aria-current={p.ref === actif ? 'true' : undefined}
              onClick={() => onChoisir(p.ref)}
            >
              <span className="swotc-processus-code">{p.code}</span>
              <span className="swotc-processus-texte">
                <span className="swotc-processus-nom">{p.nom}</span>
                {p.type && <span className="swotc-processus-type">{p.type}</span>}
              </span>
              <IndicateurSwot indicateur={p.indicateur} />
            </button>
          </li>
        ))}
        <li>
          <button
            type="button"
            className="swotc-processus swotc-processus-registre"
            aria-current={actif === REGISTRE_SWOT ? 'true' : undefined}
            onClick={() => onChoisir(REGISTRE_SWOT)}
          >
            <span className="swotc-processus-code">
              <Icone nom="layers" />
            </span>
            <span className="swotc-processus-texte">
              <span className="swotc-processus-nom">Analyses du registre</span>
              <span className="swotc-processus-type">Sans processus choisi</span>
            </span>
          </button>
        </li>
      </ul>
    </nav>
  );
}

export interface AnalyseColonne {
  ref: string;
  nom: string;
  detail: string;
}

/** Colonne de droite : analyses du processus (l'analyse affichée surlignée), décisions et réalisations de l'analyse
    affichée, puis le lien qui descend au registre complet, conservé sous la vue. */
export function ColonneAnalyses({
  titre,
  analyses,
  affichee,
  onChoisir,
  onDecisions,
  total,
  onRegistre,
}: {
  titre: string;
  analyses: readonly AnalyseColonne[];
  affichee: string | undefined;
  onChoisir: (ref: string) => void;
  /** Absent tant qu'aucune analyse n'est affichée. */
  onDecisions?: () => void;
  /** Nombre de fiches du registre complet ; absent tant qu'il n'est pas connu. */
  total: number | undefined;
  onRegistre: () => void;
}) {
  return (
    <aside className="swotc-colonne" aria-label="Analyses et registre">
      <section className="swotc-bloc swotc-analyses" aria-label={titre}>
        <h2 className="swotc-titre">
          {titre} <span>· {analyses.length}</span>
        </h2>
        {analyses.length ? (
          <ul className="swotc-analyses-liste">
            {analyses.map((a) => (
              <li key={a.ref}>
                <button
                  type="button"
                  className="swotc-analyse"
                  aria-current={a.ref === affichee ? 'true' : undefined}
                  onClick={() => onChoisir(a.ref)}
                >
                  <span className="swotc-analyse-nom">{a.nom}</span>
                  {a.detail && <span className="swotc-analyse-detail">{a.detail}</span>}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="swotc-vide">Aucune analyse.</p>
        )}
        {onDecisions && (
          <button type="button" className="swot-button swotc-decisions" onClick={onDecisions}>
            <Icone nom="history" />
            Décisions et réalisations
          </button>
        )}
      </section>
      <button type="button" className="swotc-bloc swotc-registre" onClick={onRegistre}>
        <span className="swotc-registre-texte">
          <span className="swotc-registre-titre">Registre des analyses</span>
          <span className="swotc-registre-detail">
            {total === undefined ? 'Plus bas' : `${nombreFiches(total)} · plus bas`}
          </span>
        </span>
        <Icone nom="arrow" />
      </button>
    </aside>
  );
}
