/* Pièces communes des frises (Timeline Studio, refonte des frises du 20/11/2026) : puces d'état et de résultat, commandes
   compactes de la barre d'outils (échelle en sélecteur segmenté, bascules), règle et pied des colonnes de temps, carré
   d'occurrence, fiches non dessinées et commande clavier des repères. Les textes disent l'état, le résultat et le retard :
   la teinte ne fait que les doubler. Positions et tailles par attributs SVG (CSP stricte) ; couleurs par les classes de
   neon-taches.css. */
import { Button, Group, Stack, Text, Tooltip } from '@mantine/core';
import type { BusinessPolicy, GrcObject } from '@suivi/shared';
import { useEffect, useState, type KeyboardEvent, type ReactNode } from 'react';
import { classeResultat, libelleStatut, symboleStatut, tonStatut, validationDe } from './etat-action';
import { initiales } from './Timeline';

/** Ouvre la petite fenêtre de résultat d'un repère ; le déclencheur reçoit le focus à sa fermeture. */
export type OuvrirResultat = (o: GrcObject, declencheur: HTMLElement | SVGElement) => void;

/* ---------- Infobulle des repères (survol et focus) ---------- */

export interface Infobulle {
  cible: SVGElement;
  lignes: string[];
}
/** Une seule infobulle par frise, ouverte au survol ou au focus d'un repère. */
export function useInfobulle() {
  const [infobulle, setInfobulle] = useState<Infobulle | null>(null);
  /** Gestionnaires à poser sur un repère : survol et focus ouvrent, sortie, perte du focus et clic referment. */
  const surRepere = (lignes: () => string[]) => ({
    onMouseEnter: (e: { currentTarget: SVGElement }) => setInfobulle({ cible: e.currentTarget, lignes: lignes() }),
    onFocus: (e: { currentTarget: SVGElement }) => setInfobulle({ cible: e.currentTarget, lignes: lignes() }),
    onMouseLeave: () => setInfobulle(null),
    onBlur: () => setInfobulle(null),
  });
  return { infobulle, fermer: () => setInfobulle(null), surRepere };
}
/** Infobulle Mantine rattachée au repère survolé (mode `target`) : elle n'ajoute pas de description au repère, dont le
    nom accessible dit déjà l'intitulé, l'état et les dates, et reste hors de l'arbre d'accessibilité. Elle ne capte
    aucun clic (non interactive) : le clic du repère ouvre toujours la petite fenêtre de résultat. */
export function InfobulleRepere({ infobulle }: { infobulle: Infobulle | null }) {
  const [titre, ...suite] = infobulle?.lignes ?? [];
  return (
    <Tooltip
      target={{ current: (infobulle?.cible ?? null) as HTMLElement | null }}
      opened={!!infobulle}
      position="top"
      withArrow
      multiline
      aria-hidden="true"
      classNames={{ tooltip: 'frise-infobulle' }}
      label={
        <>
          <span className="frise-infobulle__titre">{titre}</span>
          {suite.map((l) => (
            <span key={l} className="frise-infobulle__ligne">
              {l}
            </span>
          ))}
        </>
      }
    />
  );
}

/** Commande clavier d'un repère dessiné (Entrée ou Espace), comme un bouton. */
export function toucheRepere(action: (el: SVGElement) => void) {
  return (e: KeyboardEvent<SVGElement>) => {
    if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    action(e.currentTarget);
  };
}

/** Puce d'état des autres vues (liste, Kanban, petite fenêtre) : symbole et libellé du statut de la politique. « À faire »
    sans résultat est animé (le halo seulement, jamais le texte). */
export function EtatTache({
  objet,
  policy,
  anime = true,
}: {
  objet: GrcObject;
  policy: BusinessPolicy;
  anime?: boolean;
}) {
  const ton = tonStatut(policy, objet.data.status);
  return (
    <span
      className="tache-etat"
      data-ton={ton}
      data-pouls={anime && ton === 'amber' && !validationDe(objet) ? '' : undefined}
    >
      <span aria-hidden="true">{symboleStatut(policy, objet.data.status)}</span>
      <span className="tache-etat__libelle">{libelleStatut(policy, objet)}</span>
    </span>
  );
}

/** Résultat d'une occurrence validée : information distincte du statut et du retard. */
export function ResultatTache({ objet }: { objet: GrcObject }) {
  const v = validationDe(objet);
  if (!v) return null;
  return (
    <span className="tache-resultat" data-resultat={classeResultat(objet)}>
      Validée : {v.toLowerCase()}
    </span>
  );
}

/** Pastille de résultat (OK, KO, NA) d'une occurrence, ou tiret sans résultat. */
export function PastilleResultat({ objet }: { objet?: GrcObject }) {
  const v = objet ? validationDe(objet) : null;
  if (!objet || !v) return <span className="frise-sans">—</span>;
  return (
    <span className="frise-resultat" data-resultat={classeResultat(objet)}>
      {v}
    </span>
  );
}

/** Initiales du responsable dans une pastille, son libellé complet en infobulle ; tiret sans responsable. */
export function PastilleResponsable({ libelle, vide }: { libelle: string; vide: boolean }) {
  const lettres = vide ? '' : initiales(libelle);
  return (
    <span className={lettres ? 'frise-resp' : 'frise-resp frise-resp--vide'} title={libelle}>
      {lettres || '—'}
    </span>
  );
}

/** Texte masqué à l'écran, lu par les lecteurs d'écran. */
export function TexteMasque({ children }: { children: ReactNode }) {
  return <span className="frise-masque">{children}</span>;
}

/** Période affichée : « du … au … » à l'écran, précédé de « Période affichée : » pour les lecteurs d'écran. */
export function PeriodeAffichee({
  debut,
  fin,
  suite,
  souple = false,
}: {
  debut: string;
  fin: string;
  suite?: string;
  /** Vrai : la période prend l'espace libre de la barre et passe à la ligne s'il manque de place. */
  souple?: boolean;
}) {
  return (
    <span className={souple ? 'frise-barre__periode frise-barre__periode--souple' : 'frise-barre__periode'}>
      <span className="frise-barre__dates">
        <TexteMasque>Période affichée :</TexteMasque> du {debut} au {fin}
      </span>
      {suite && <span className="frise-barre__suite">{suite}</span>}
    </span>
  );
}

/** Sélecteur segmenté : un bouton par choix, le choix courant enfoncé (aria-pressed). */
export function Segmente<T extends string>({
  label,
  options,
  valeur,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  valeur: T;
  onChange: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="frise-segments">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="frise-segment"
          aria-pressed={valeur === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Bascule compacte : case à cocher native (rôle checkbox, nom accessible complet) dessinée en interrupteur. */
export function Bascule({
  libelle,
  complement,
  coche,
  onChange,
}: {
  libelle: string;
  /** Fin du nom accessible, masquée à l'écran (« en fond »). */
  complement?: string;
  coche: boolean;
  onChange: (coche: boolean) => void;
}) {
  return (
    <label className="frise-bascule">
      <span className="frise-bascule__piste">
        <input
          type="checkbox"
          className="frise-bascule__entree"
          checked={coche}
          onChange={(e) => onChange(e.currentTarget.checked)}
        />
      </span>
      <span>
        {libelle}
        {complement && <TexteMasque> {complement}</TexteMasque>}
      </span>
    </label>
  );
}

/** Élément de légende : pastille dessinée, ou icône d'occurrence (décorative), et libellé. */
export function ElementLegende({
  forme,
  ton,
  icone,
  fine = false,
  children,
}: {
  forme?: string;
  ton?: string;
  icone?: EtatCarre;
  /** Icône fine (page Tâches récurrentes, refonte du 15/12/2026). */
  fine?: boolean;
  children: ReactNode;
}) {
  return (
    <span className="frise-legende__item">
      {icone ? (
        <IconeLegende etat={icone} fine={fine} />
      ) : (
        <span className={`frise-pastille frise-pastille--${forme}`} data-ton={ton} aria-hidden="true" />
      )}
      {children}
    </span>
  );
}

/* ---------- Mesure du texte des repères (troncature avec points de suspension) ---------- */

let contexte: CanvasRenderingContext2D | null | undefined;
let famille = '';
let racineMesuree = { largeur: -1, taille: 16 };
/** Taille de police de la racine (elle suit la largeur de la fenêtre) : relue quand la largeur change. */
function taillePoliceRacine(): number {
  if (typeof window === 'undefined') return 16;
  if (racineMesuree.largeur !== window.innerWidth)
    racineMesuree = {
      largeur: window.innerWidth,
      taille: parseFloat(getComputedStyle(document.documentElement).fontSize) || 16,
    };
  return racineMesuree.taille;
}
/** Largeur en pixels d'un texte de `taille` rem à la police de l'application (estimation sans canevas). */
export function largeurTexte(texte: string, taille: number, graisse = 400): number {
  if (contexte === undefined) {
    try {
      contexte = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
      famille = typeof document === 'undefined' ? '' : getComputedStyle(document.body).fontFamily;
    } catch {
      contexte = null;
    }
  }
  const racine = taillePoliceRacine();
  if (!contexte) return texte.length * taille * racine * 0.6;
  contexte.font = `${graisse} ${taille * racine}px ${famille || 'sans-serif'}`;
  return contexte.measureText(texte).width;
}
/** Redessine une fois les polices chargées : les mesures faites avant reposaient sur la police de repli. */
export function usePolicesChargees() {
  const [, redessiner] = useState(0);
  useEffect(() => {
    let actif = true;
    void document.fonts?.ready.then(() => actif && redessiner((n) => n + 1));
    return () => {
      actif = false;
    };
  }, []);
}
/** Texte raccourci (points de suspension) pour tenir dans `largeur` pixels ; chaîne vide si rien ne tient. */
export function tronquer(texte: string, largeur: number, taille: number, graisse = 400): string {
  if (largeurTexte(texte, taille, graisse) <= largeur) return texte;
  let bas = 0,
    haut = texte.length - 1;
  while (bas < haut) {
    const m = Math.ceil((bas + haut) / 2);
    if (largeurTexte(texte.slice(0, m).trimEnd() + '…', taille, graisse) <= largeur) bas = m;
    else haut = m - 1;
  }
  return bas > 0 ? texte.slice(0, bas).trimEnd() + '…' : '';
}

/* ---------- Règle et pied des colonnes de temps ---------- */

export interface ColonneTemps {
  debut: number;
  fin: number;
  libelle: string;
  court: string;
}
/** Taille (rem) des libellés de la règle et des nombres du pied : taille minimale lisible (13 pixels à la taille de
    police par défaut), celle de --verre-texte-min. */
export const TAILLE_LISIBLE = 0.8125;

/** Règle des colonnes : libellés centrés, période courante en gélule, traits verticaux, trait d'aujourd'hui sur toute la
    hauteur, sans étiquette (la barre d'outils dit « trait vertical : aujourd'hui »). Décorative : la période est écrite
    dans la barre d'outils. */
export function RegleTemps({
  colonnes,
  x,
  largeur,
  hauteur,
  aujourdhui,
}: {
  colonnes: readonly ColonneTemps[];
  x: (n: number) => number;
  largeur: number;
  hauteur: number;
  aujourdhui: number;
}) {
  const xa = x(aujourdhui);
  const visible = Number.isFinite(xa) && xa >= 0 && xa <= largeur;
  // Même forme de libellé pour toutes les colonnes : complète si elle tient partout, sinon courte, sinon aucune.
  // Libellés de 13 pixels au moins, en graisse 700 (règle de lisibilité du RSSI).
  const taille = TAILLE_LISIBLE,
    graisse = 700;
  const tient = (cle: 'libelle' | 'court') =>
    colonnes.every((c) => largeurTexte(c[cle], taille, graisse) <= x(c.fin) - x(c.debut) - 16);
  const forme = tient('libelle') ? 'libelle' : tient('court') ? 'court' : null;
  return (
    <svg className="frise-regle" width={largeur} height={hauteur} aria-hidden="true">
      {colonnes.map((c, i) => {
        const gauche = x(c.debut);
        // En libellés courts, la première colonne et chaque changement d'année gardent le libellé complet s'il y tient.
        const debutAnnee =
          i === 0 || new Date(c.debut).getUTCFullYear() !== new Date(colonnes[i - 1]!.debut).getUTCFullYear();
        const complet =
          forme === 'court' && debutAnnee && largeurTexte(c.libelle, taille, graisse) <= x(c.fin) - gauche - 16;
        const texte = complet ? c.libelle : forme ? c[forme] : '';
        const milieu = (gauche + x(c.fin)) / 2,
          courant = aujourdhui >= c.debut && aujourdhui < c.fin,
          lp = largeurTexte(texte, taille, graisse) + 16;
        return (
          <g key={c.debut} className={courant ? 'frise-regle__colonne--courante' : undefined}>
            <line className="frise-trait" x1={gauche} x2={gauche} y1="0" y2={hauteur} />
            {texte && courant && (
              <rect
                className="frise-regle__gelule"
                x={milieu - lp / 2}
                y={hauteur / 2 - 12}
                width={lp}
                height="24"
                rx="12"
              />
            )}
            {texte && (
              <text className="frise-regle__libelle" x={milieu} y={hauteur / 2 + 4.5} textAnchor="middle">
                {texte}
              </text>
            )}
          </g>
        );
      })}
      {visible && <line className="grc-timeline__aujourdhui" x1={xa} x2={xa} y1={hauteur / 2 + 12} y2={hauteur} />}
    </svg>
  );
}

/** Pied des colonnes : nombre d'échéances (ou d'occurrences) de chaque colonne, en pastille ; nom accessible complet. */
export function PiedTemps({
  titre,
  colonnes,
  comptes,
  x,
  largeur,
  hauteur,
  courante = -1,
}: {
  titre: string;
  colonnes: readonly ColonneTemps[];
  comptes: readonly number[];
  x: (n: number) => number;
  largeur: number;
  hauteur: number;
  /** Colonne de la période courante, mise en évidence ; -1 : aucune. */
  courante?: number;
}) {
  // Pastilles de 26 pixels, nombres de 13 pixels au moins.
  const taille = TAILLE_LISIBLE,
    hp = 26;
  return (
    <svg
      className="frise-pied-temps"
      width={largeur}
      height={hauteur}
      role="img"
      // Nom accessible sans l'unité (« … du mois ») : il ne doit pas se confondre avec un champ « Mois » de la page.
      aria-label={`${titre.split(' ')[0]} par période : ${colonnes.map((c, i) => `${c.libelle}, ${comptes[i] ?? 0}`).join(' · ')}`}
    >
      {colonnes.map((c, i) => {
        const n = comptes[i] ?? 0,
          cx = (x(c.debut) + x(c.fin)) / 2,
          texte = String(n),
          l = Math.max(30, largeurTexte(texte, taille, 700) + 16),
          // Colonne plus étroite que la pastille (téléphone) : le nombre seul, sans fond.
          pastille = n > 0 && x(c.fin) - x(c.debut) >= l + 2;
        return (
          <g
            key={c.debut}
            className={[
              'frise-nb',
              pastille ? '' : n ? 'frise-nb--nu' : 'frise-nb--zero',
              i === courante ? 'frise-nb--courant' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <line className="frise-trait" x1={x(c.debut)} x2={x(c.debut)} y1="0" y2={hauteur} />
            {pastille && <rect x={cx - l / 2} y={hauteur / 2 - hp / 2} width={l} height={hp} rx={hp / 2} />}
            <text x={cx} y={hauteur / 2 + 4.5} textAnchor="middle">
              {texte}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* ---------- Icônes des occurrences (décision du RSSI du 20/11/2026 : mélange C + D, verre Néon) ---------- */

export type EtatCarre = 'ok' | 'ko' | 'na' | 'attendu' | 'retard' | 'avenir';
/** Sens de l'icône d'une occurrence chargée : résultat enregistré (OK, KO, NA), en retard sans résultat (triangle),
    résultat attendu (échéance passée) ou à venir. */
export function etatCarre(o: GrcObject, maintenant: number, retard: boolean): EtatCarre {
  const r = classeResultat(o);
  if (r !== 'attente') return r;
  if (retard) return 'retard';
  const t = typeof o.data.dueAt === 'string' ? Date.parse(o.data.dueAt) : Number.NaN;
  return Number.isFinite(t) && t < maintenant ? 'attendu' : 'avenir';
}

/** Icônes des occurrences (dessin TachesTimeline validé par le RSSI le 27/11/2026) : carrés arrondis de même forme,
    OK vert à coche, KO rose à croix, NA gris à tiret, résultat attendu en anneau orange, retard rose lumineux « ! » (la
    lueur animée des repères en retard), à venir en pointillés. Couleurs par les classes de verre.css. */
export function DessinOccurrenceVerre({ etat, fine = false }: { etat: EtatCarre; fine?: boolean }) {
  if (fine) return <DessinOccurrenceFin etat={etat} />;
  const corps = <rect className="frise-v__corps" x="1" y="1" width="18" height="18" rx="6" />;
  const glyphe = (d: string, epaisseur = 2.6) => (
    <path className="frise-v__glyphe" d={d} strokeWidth={epaisseur} strokeLinecap="round" strokeLinejoin="round" />
  );
  const dessin =
    etat === 'ok' ? (
      <>
        {corps}
        {glyphe('M5.6 10.4l3 3L14.4 7.2')}
      </>
    ) : etat === 'ko' ? (
      <>
        {corps}
        {glyphe('M6.8 6.8l6.4 6.4M13.2 6.8l-6.4 6.4')}
      </>
    ) : etat === 'na' ? (
      <>
        {corps}
        {glyphe('M6.4 10h7.2', 2.2)}
      </>
    ) : etat === 'attendu' ? (
      <>
        <rect className="frise-v__corps" x="1.75" y="1.75" width="16.5" height="16.5" rx="5.5" strokeWidth="2" />
        <circle className="frise-v__point" cx="10" cy="10" r="3.4" />
      </>
    ) : etat === 'retard' ? (
      <g className="frise-lueur">
        <rect className="frise-v__corps" x="1.75" y="1.75" width="16.5" height="16.5" rx="5.5" strokeWidth="2" />
        {glyphe('M10 5.6v5.4', 2.4)}
        <circle className="frise-v__point" cx="10" cy="14.2" r="1.35" />
      </g>
    ) : (
      <rect
        className="frise-v__corps"
        x="1.5"
        y="1.5"
        width="17"
        height="17"
        rx="5.5"
        strokeWidth="1.5"
        strokeDasharray="3 2.5"
      />
    );
  return <g className={`frise-v frise-v--${etat}`}>{dessin}</g>;
}

/** Icônes fines des occurrences (page Tâches récurrentes, refonte visuelle du 15/12/2026, demande du RSSI) : anneaux
    au trait fin, la forme dit le sens sans la couleur : coche (réalisée), croix (non réalisée), tiret (non applicable),
    anneau pointé (résultat attendu), point d'exclamation (en retard, lueur conservée), anneau en pointillés (à venir).
    Couleurs par la feuille de la page (verre-recurrences.css). */
function DessinOccurrenceFin({ etat }: { etat: EtatCarre }) {
  const anneau = (epaisseur = 1.5, pointilles?: string) => (
    <circle className="frise-v__corps" cx="10" cy="10" r="8.25" strokeWidth={epaisseur} strokeDasharray={pointilles} />
  );
  const glyphe = (d: string, epaisseur = 1.8) => (
    <path className="frise-v__glyphe" d={d} strokeWidth={epaisseur} strokeLinecap="round" strokeLinejoin="round" />
  );
  const dessin =
    etat === 'ok' ? (
      <>
        {anneau()}
        {glyphe('M6.3 10.3l2.5 2.5 4.9-5.1')}
      </>
    ) : etat === 'ko' ? (
      <>
        {anneau()}
        {glyphe('M7.3 7.3l5.4 5.4M12.7 7.3l-5.4 5.4')}
      </>
    ) : etat === 'na' ? (
      <>
        {anneau()}
        {glyphe('M6.8 10h6.4')}
      </>
    ) : etat === 'attendu' ? (
      <>
        {anneau(1.6)}
        <circle className="frise-v__point" cx="10" cy="10" r="2.6" />
      </>
    ) : etat === 'retard' ? (
      <g className="frise-lueur">
        {anneau(1.6)}
        {glyphe('M10 5.7v5.1', 1.9)}
        <circle className="frise-v__point" cx="10" cy="14" r="1.15" />
      </g>
    ) : (
      anneau(1.3, '2.2 2.1')
    );
  return <g className={`frise-v frise-v--fine frise-v--${etat}`}>{dessin}</g>;
}

/** Icône d'une occurrence centrée sur son échéance (position par l'attribut `transform`, jamais par un style). */
export function CarreOccurrence({
  cx,
  cy,
  etat,
  fine = false,
}: {
  cx: number;
  cy: number;
  etat: EtatCarre;
  /** Anneau fin de 18 pixels (page Tâches récurrentes) au lieu du carré de 22 pixels. */
  fine?: boolean;
}) {
  // Carrés de 22 pixels, comme le dessin ; anneaux fins de 18 pixels.
  const e = (fine ? 18 : 22) / 20;
  return (
    <g className="grc-timeline__occurrence" transform={`translate(${cx} ${cy}) scale(${e}) translate(-10 -10)`}>
      <DessinOccurrenceVerre etat={etat} fine={fine} />
    </g>
  );
}
/** Icône d'occurrence pour la légende (même dessin, décoratif). */
export function IconeLegende({ etat, fine = false }: { etat: EtatCarre; fine?: boolean }) {
  return (
    <svg
      className="frise-icone-legende"
      width={20}
      height={20}
      viewBox="0 0 20 20"
      aria-hidden="true"
      focusable="false"
    >
      <DessinOccurrenceVerre etat={etat} fine={fine} />
    </svg>
  );
}

/** Fiches non dessinées (hors période, sans date, dates à vérifier) : toujours accessibles, sans date inventée. */
export function ListeHors({
  titre,
  message,
  objets,
  onOpen,
}: {
  titre: string;
  message?: string;
  objets: GrcObject[];
  onOpen: (o: GrcObject) => void;
}) {
  if (!objets.length) return null;
  return (
    <Stack gap="xs" className="timeline-hors">
      <Text className="texte-titre" size="sm">
        {titre}
      </Text>
      {message && (
        <Text size="xs" c="dimmed">
          {message}
        </Text>
      )}
      <Group gap="xs">
        {objets.map((o) => (
          <Button key={o.id} variant="subtle" size="compact-sm" onClick={() => onOpen(o)}>
            {o.name}
          </Button>
        ))}
      </Group>
    </Stack>
  );
}
