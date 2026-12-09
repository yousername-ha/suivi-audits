/* Tuile chiffrée commune (décision du RSSI du 08/12/2026, « Libellé, chiffre, précision ») : partout, on lit le libellé,
   puis le chiffre (éventuellement « / total »), puis la précision. Trois formes au plus :
   1. tuile pleine (TuileChiffre) : le modèle des écrans Risques, Documents, Tâches récurrentes et Fournisseurs ;
   2. rangée compacte (RangeeChiffres) : plusieurs chiffres dans une carte, libellé au-dessus de chaque valeur (dl) ;
   3. nombre dans une phrase (<b>n</b> libellé) : sans composant.
   Icône ou illustration facultative à droite, teinte d'état facultative, tuile cliquable quand elle mène quelque part (lien)
   ou filtre une liste (bouton à aria-pressed). Les classes historiques ris-tuile* sont conservées (registre des risques,
   premier écran au modèle) : présentation sobre dans styles.css, aspect « Verre » dans verre.css et verre-typo.css.
   Aucun style en ligne (CSP). */
import type { ElementType, ReactNode } from 'react';

/** Teinte d'état d'une tuile ou d'un chiffre (couleur du chiffre ; fond teinté dans le style « Verre »). */
export type TonTuile = 'alerte' | 'danger' | 'seuil' | 'avance' | 'succes';

/** Attributs data-* transmis à la racine (repères d'écran : data-tuile, data-statut…). */
type AttributsData = { [cle: `data-${string}`]: string | undefined };

export type TuileChiffreProps = {
  /** Libellé, lu en premier. */
  titre: ReactNode;
  /** Chiffre (ou « — » tant qu'il n'est pas connu). */
  valeur: ReactNode;
  /** Total auquel la valeur se rapporte, affiché « / total ». */
  sur?: ReactNode;
  /** Précision, sous le chiffre. */
  detail?: ReactNode;
  ton?: TonTuile;
  /** Icône ou petite illustration décorative, à droite. */
  illustration?: ReactNode;
  /** Niveau du titre d'une tuile non cliquable (h2 par défaut, h3 sous une section titrée). Le titre d'une tuile cliquable
      reste du texte : il nomme le lien ou le bouton. */
  niveau?: 2 | 3 | 4;
  /** Élément racine d'une tuile non cliquable ; « li » dans une liste (une tuile cliquable y est enveloppée). */
  element?: 'section' | 'div' | 'li';
  /** Tuile lien : adresse et composant de lien (Link de react-router, qui reçoit `to`) ; un <a href> sans composant. */
  lien?: { vers: string; composant?: ElementType };
  /** Tuile bouton (filtre d'une liste) : `presse` rend l'état du filtre (aria-pressed). */
  bouton?: { onClick: () => void; presse?: boolean };
  /** Classe d'écran ajoutée à la racine (présentation propre à un écran dans les styles autres que « Verre »). */
  className?: string;
} & AttributsData;

const classes = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

/** Tuile pleine : libellé, chiffre (« / total »), précision ; illustration à droite. */
export function TuileChiffre({
  titre,
  valeur,
  sur,
  detail,
  ton,
  illustration,
  niveau = 2,
  element = 'section',
  lien,
  bouton,
  className,
  ...donnees
}: TuileChiffreProps) {
  const cliquable = Boolean(lien || bouton);
  // Dans un lien ou un bouton, seul du contenu « phrasé » est permis : des span (affichés en bloc par la feuille).
  const Titre: ElementType = cliquable ? 'span' : (`h${niveau}` as const);
  const Bloc: ElementType = cliquable ? 'span' : 'p';
  const Corps: ElementType = cliquable ? 'span' : 'div';
  const corps = (
    <>
      <Corps className="ris-tuile__corps">
        <Titre className="ris-tuile__titre">{titre}</Titre>
        <Bloc className="ris-tuile__valeur chiffres">
          <span className="ris-tuile__nombre">{valeur}</span>
          {sur !== undefined && sur !== null && <span className="ris-tuile__sur"> / {sur}</span>}
        </Bloc>
        {detail !== undefined && detail !== null && detail !== false && detail !== '' && (
          <Bloc className="ris-tuile__detail">{detail}</Bloc>
        )}
      </Corps>
      {illustration}
    </>
  );
  const racine = classes('ris-tuile', cliquable && 'ris-tuile--action', className);
  let tuile: ReactNode;
  if (lien) {
    const Lien: ElementType = lien.composant ?? 'a';
    const cible = lien.composant ? { to: lien.vers } : { href: lien.vers };
    tuile = (
      <Lien {...cible} className={racine} data-ton={ton} {...donnees}>
        {corps}
      </Lien>
    );
  } else if (bouton) {
    tuile = (
      <button
        type="button"
        className={racine}
        data-ton={ton}
        {...donnees}
        aria-pressed={bouton.presse}
        onClick={bouton.onClick}
      >
        {corps}
      </button>
    );
  } else {
    const Racine: ElementType = element;
    return (
      <Racine className={racine} data-ton={ton} {...donnees}>
        {corps}
      </Racine>
    );
  }
  return element === 'li' ? <li className="ris-tuile__case">{tuile}</li> : tuile;
}

export type ChiffreRangee = {
  libelle: ReactNode;
  valeur: ReactNode;
  sur?: ReactNode;
  detail?: ReactNode;
  ton?: TonTuile;
  /** Clé React (le libellé s'il est textuel). */
  cle?: string;
};

/** Rangée compacte : plusieurs chiffres dans une carte, libellé au-dessus de chaque valeur, précision dessous. */
export function RangeeChiffres({ chiffres, className }: { chiffres: readonly ChiffreRangee[]; className?: string }) {
  return (
    <dl className={classes('rangee-chiffres', className)}>
      {chiffres.map((c, i) => (
        <div
          key={c.cle ?? (typeof c.libelle === 'string' ? c.libelle : i)}
          className="rangee-chiffres__chiffre"
          data-ton={c.ton}
        >
          <dt className="rangee-chiffres__libelle">{c.libelle}</dt>
          <dd className="rangee-chiffres__valeur chiffres">
            {c.valeur}
            {c.sur !== undefined && c.sur !== null && <span className="rangee-chiffres__sur"> / {c.sur}</span>}
          </dd>
          {c.detail !== undefined && c.detail !== null && c.detail !== false && c.detail !== '' && (
            <dd className="rangee-chiffres__detail">{c.detail}</dd>
          )}
        </div>
      ))}
    </dl>
  );
}
