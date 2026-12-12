/* PESTEL Studio (refonte Neon, lot 5, ADR 0093) : constellation des facteurs validée par le RSSI. Présentation seulement : la
   vue, la nomenclature et les classements viennent de l'API PESTEL existante, les écritures passent par `onClasser` (PUT
   existant, dans Pestel.tsx). Les enjeux internes restent à part et ne se classent pas. Aucun rattachement n'est fabriqué.
   Style « Verre » (décisions du RSSI du 29/11/2026) : même grille que le SWOT par processus compact (SwotVerre.tsx), à la
   hauteur de l'écran ; rail des facteurs à gauche, constellation en grand au centre (comme la matrice du SWOT), enjeux du
   facteur choisi à droite avec classement en ligne ; enjeux à classer
   signalés par une alerte qui ouvre le registre filtré.
   Mêmes données, mêmes commandes, mêmes droits ; autres styles inchangés.
   Registre des enjeux (ADR 0116, décisions du RSSI du 29/11/2026), style « Verre » comme le SWOT construit depuis les
   fiches (autres styles inchangés) : liste « Sens » à côté de « Classement » (reprise par le SWOT des processus) et, sous
   chaque enjeu, « N risques liés » (risques et pistes de progrès qui en découlent, traçabilité 4.1 → 6.1), rattachés
   depuis le registre ou la liste du facteur. Le PESTEL ne range que des enjeux. Une
   adresse `?enjeu=<référence>` (lien d'un élément du SWOT) ouvre le registre sur sa ligne, dans tous les styles. */
import { Symbole } from './ContexteLecture';
import { ActionIcon, Select, Tooltip, VisuallyHidden } from '@mantine/core';
import { BoiteOutils, Surligne } from '../components/BarreOutils';
import { useReducedMotion } from '@mantine/hooks';
import { type EnjeuPestel, type FacteurPestel, type VuePestel, pluriel } from '@suivi/shared';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useMe } from '../session';
import { FichesLiees, SensEnjeuChamp, type Orienter, type Relier } from './PestelFiches';
import { useHauteurRestante } from './SwotVerre';
import { nombreFiches } from './swot-presentation';
import {
  NON_CLASSE,
  constellationDense,
  enjeuxExternes,
  facteurAffiche,
  filtrerEnjeux,
  groupesPestel,
  optionsClassement,
  processusEnjeu,
  titrePerspectives,
} from './pestel-presentation';

const ICONES: Record<string, ReactNode> = {
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <ellipse cx="12" cy="12" rx="4" ry="9" />
      <path d="M3 12h18M5 6h14M5 18h14" />
    </>
  ),
  politique: <path d="m3 8 9-5 9 5H3Zm2 2v8m5-8v8m4-8v8m5-8v8M3 21h18" />,
  // Symbole € redessiné, net à petite taille (arc régulier, barres dans l'arc), validé par le RSSI le 29/11/2026 pour tous
  // les styles.
  economique: <path d="M18 6.2a6.5 6.5 0 1 0 0 11.6M5.5 10.25H14M5.5 13.75H14" />,
  social: (
    <>
      <circle cx="9" cy="7" r="3" />
      <path d="M2 21v-3a5 5 0 0 1 10 0v3m3-17a3 3 0 0 1 0 6m2 4a5 5 0 0 1 5 5v2" />
    </>
  ),
  technologique: (
    <>
      <rect x="6" y="6" width="12" height="12" rx="2" />
      <rect x="9" y="9" width="6" height="6" rx="1" />
      <path d="M9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4" />
    </>
  ),
  environnemental: <path d="M19 3C6 2 1 8 6 16s16 4 13-13Zm-1 2L6 18m6-7-5-1m6 0 1 5" />,
  legal: <path d="M12 3v18M5 21h14M3 7h18M5 7l-3 7h6L5 7Zm14 0-3 7h6l-3-7Z" />,
  tree: (
    <>
      <rect x="9" y="2" width="6" height="6" rx="1" />
      <rect x="2" y="16" width="6" height="6" rx="1" />
      <rect x="16" y="16" width="6" height="6" rx="1" />
      <path d="M12 8v4H5v4m7-4h7v4" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  warning: (
    <>
      <path d="m12 3 10 18H2Z" />
      <path d="M12 9v5m0 3h.01" />
    </>
  ),
  list: <path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1" />,
  arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6m0-10h.01" />
    </>
  ),
  document: <path d="M6 2h8l4 4v16H6Zm8 0v5h4M9 11h6m-6 4h6m-6 4h4" />,
};
function Icone({ nom }: { nom: string }) {
  return (
    <svg className="pestel-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {ICONES[nom] ?? ICONES.globe}
    </svg>
  );
}

function Processus({ enjeu, noms }: { enjeu: EnjeuPestel; noms: ReadonlyMap<string, string> }) {
  const liste = processusEnjeu(enjeu, noms);
  return (
    <div className="pestel-process-tags" role="group" aria-label="Processus concernés">
      {liste.length ? (
        liste.map((p, i) => (
          <span className="pestel-process-tag" key={i}>
            <Icone nom="tree" />
            {p.resolu && <b>{p.code}</b>}
            <span>{p.nom}</span>
          </span>
        ))
      ) : (
        <span className="pestel-no-process">Aucun processus renseigné</span>
      )}
    </div>
  );
}

type Classer = (enjeu: EnjeuPestel, facteur: string | null) => Promise<boolean>;
interface ProprietesEnjeu {
  smsi: string;
  facteurs: FacteurPestel[];
  noms: ReadonlyMap<string, string>;
  modifiable: boolean;
  enCours: boolean;
  onClasser: Classer;
  onOrienter: Orienter;
  onRelier: Relier;
  registre?: boolean;
}
/** Classement d'un enjeu externe : liste de la nomenclature pour qui peut modifier, lecture seule sinon. */
function Classement({
  enjeu,
  facteurs,
  modifiable,
  enCours,
  onClasser,
  registre,
}: ProprietesEnjeu & { enjeu: EnjeuPestel }) {
  const facteur = facteurs.find((f) => f.id === enjeu.facteur);
  const suffixe = registre ? ' dans le registre' : '';
  if (!modifiable) return <span className="pestel-static-factor">{facteur?.label ?? 'Non classé'}</span>;
  return (
    <div className="pestel-assignment">
      <Select
        clearable
        searchable
        label="Classement"
        aria-label={`Facteur de l’enjeu ${enjeu.label}${suffixe}`}
        placeholder="Non classé"
        clearButtonProps={{
          'aria-hidden': false,
          tabIndex: 0,
          'aria-label': `Retirer le classement de l’enjeu ${enjeu.label}${suffixe}`,
        }}
        disabled={enCours || !facteurs.length}
        data={facteurs.map((f) => ({ value: f.id, label: f.label }))}
        value={facteur?.id ?? null}
        onChange={(valeur) => void onClasser(enjeu, valeur)}
      />
    </div>
  );
}
function Enjeu({ enjeu, ...props }: ProprietesEnjeu & { enjeu: EnjeuPestel }) {
  return (
    <article className="pestel-focus-issue">
      <div className="pestel-issue-title">
        <span className="pestel-issue-pin">
          <Icone nom="document" />
        </span>
        <h3>{enjeu.label}</h3>
      </div>
      {enjeu.description && <p className="pestel-issue-description">{enjeu.description}</p>}
      <div className="pestel-issue-bottom">
        <Processus enjeu={enjeu} noms={props.noms} />
        <Classement enjeu={enjeu} {...props} />
      </div>
    </article>
  );
}

const sansEffet = async () => false;

export function PestelStudio({
  smsi = '',
  vue,
  processus,
  modifiable,
  enCours,
  onClasser,
  onOrienter = sansEffet,
  onRelier = sansEffet,
}: {
  /** Périmètre affiché : fiches proposées au rattachement. */
  smsi?: string;
  vue: VuePestel;
  /** Noms des processus par identifiant (cartes des processus). */
  processus: ReadonlyMap<string, string>;
  modifiable: boolean;
  enCours: boolean;
  onClasser: Classer;
  /** Sens d'un enjeu (registre des enjeux). */
  onOrienter?: Orienter;
  /** Risques et pistes de progrès rattachés à un enjeu (registre des enjeux). */
  onRelier?: Relier;
}) {
  const [params, setParams] = useSearchParams();
  const [registre, setRegistre] = useState(false),
    [recherche, setRecherche] = useState(''),
    [statut, setStatut] = useState(''),
    // Style « Verre » : filtre « Classement » du registre (facteur ou « Non classé ») et enjeu désigné depuis la liste.
    [classement, setClassement] = useState<string | null>(null),
    [cible, setCible] = useState<string | null>(null),
    [panneau, montrer] = useState<'internes' | 'methode' | null>(null),
    [edition, modifier] = useState<{ ref: string; retrait: boolean } | null>(null),
    [ajout, ajouter] = useState(false);
  // Style « Verre » : vue compacte, à la hauteur de l'écran (décisions du RSSI du 29/11/2026). Autres styles inchangés.
  const verre = useMe().appearance.style === 'verre';
  const grille = useHauteurRestante<HTMLDivElement>(verre, true);
  // Animations en continu (ADR 0099) : seule la préférence système de mouvement réduit les arrête.
  const reduit = useReducedMotion();
  const anime = !reduit;
  const id = useId();
  const ids = {
    scene: `${id}-scene`,
    focus: `${id}-focus`,
    titreFocus: `${id}-titre-focus`,
    registre: `${id}-registre`,
    titreRegistre: `${id}-titre-registre`,
  };
  const registreRef = useRef<HTMLElement>(null),
    titreRegistreRef = useRef<HTMLHeadingElement>(null),
    commandeRegistre = useRef<HTMLButtonElement>(null),
    nonClassesRef = useRef<HTMLElement>(null);
  const noeuds = useRef(new Map<string, HTMLButtonElement>()),
    lignes = useRef(new Map<string, HTMLElement>());

  const groupes = groupesPestel(vue);
  const selection = facteurAffiche(groupes, params.get('facteur'));
  const externes = enjeuxExternes(vue);
  const classes = vue.parFacteur.reduce((n, g) => n + g.enjeux.length, 0);
  const dense = constellationDense(groupes);
  // Verre : le registre liste aussi les enjeux internes (sens et risques liés, sans classement PESTEL ; décision du RSSI du
  // 29/11/2026), après les externes ; un filtre « Classement » ne retient que des externes.
  const duRegistre = verre ? [...externes, ...vue.internes] : externes;
  const filtres =
    classement === null
      ? duRegistre
      : externes.filter((e) => (classement === NON_CLASSE ? !e.facteur : e.facteur === classement));
  const visibles = filtrerEnjeux(filtres, recherche, vue.facteurs, processus);
  const defilement: ScrollBehavior = reduit ? 'auto' : 'smooth';
  const aClasser = vue.nonClasses.length;

  const choisir = (facteur: string) => {
    ajouter(false);
    modifier(null);
    montrer(null);
    setParams(
      (p) => {
        const suite = new URLSearchParams(p);
        suite.set('facteur', facteur);
        return suite;
      },
      { replace: true },
    );
  };
  /** Après un déplacement d'enjeu, le focus revient au champ ou, s'il a disparu, à sa zone. */
  const classer: Classer = async (enjeu, facteur) => {
    setStatut('');
    const actif = document.activeElement as HTMLElement | null;
    const origine = actif?.closest('.pestel-assignment')?.querySelector<HTMLInputElement>('input') ?? actif;
    const depuisNonClasses = !!origine?.closest('.pestel-unclassified');
    // Verre : le classement se fait dans le registre ; une ligne qui sort du filtre « Classement » rend le focus au titre
    // du registre (elle est retirée après l'enregistrement).
    const sortDuFiltre =
      verre &&
      !!origine?.closest('.pestel-registry') &&
      classement !== null &&
      (classement === NON_CLASSE ? !!facteur : facteur !== classement);
    const enregistre = await onClasser(enjeu, facteur);
    if (enregistre) setStatut('Classement enregistré.');
    requestAnimationFrame(() => {
      if (enregistre && sortDuFiltre) return titreRegistreRef.current?.focus({ preventScroll: true });
      if (origine && (!origine.isConnected || document.activeElement === document.body)) {
        const repli = depuisNonClasses
          ? nonClassesRef.current
          : (noeuds.current.get(selection?.facteur.id ?? '') ?? nonClassesRef.current);
        (origine.isConnected ? origine : repli)?.focus({ preventScroll: true });
      }
    });
    return enregistre;
  };
  const affecter = async (e: EnjeuPestel) => {
    if (selection && (await classer(e, selection.facteur.id))) ajouter(false);
  };
  const orienter: Orienter = async (enjeu, sens) => {
    setStatut('');
    const enregistre = await onOrienter(enjeu, sens);
    if (enregistre) setStatut('Sens enregistré.');
    return enregistre;
  };
  const relier: Relier = async (enjeu, ajouter, retirer) => {
    setStatut('');
    const enregistre = await onRelier(enjeu, ajouter, retirer);
    if (enregistre) setStatut('Risques liés enregistrés.');
    return enregistre;
  };
  const proprietes = {
    smsi,
    facteurs: vue.facteurs,
    noms: processus,
    modifiable,
    enCours,
    onClasser: classer,
    onOrienter: orienter,
    onRelier: relier,
  };
  /** Ouvre le registre ; en Verre, éventuellement filtré sur un classement, ou sur la ligne d'un enjeu désigné. */
  const ouvrirRegistre = (options: { classement?: string; enjeu?: string } = {}) => {
    setRegistre(true);
    if (verre) {
      setClassement(options.classement ?? null);
      setRecherche('');
      setCible(options.enjeu ?? null);
    }
    requestAnimationFrame(() => {
      const ligne = options.enjeu ? lignes.current.get(options.enjeu) : undefined;
      if (ligne) {
        ligne.scrollIntoView({ block: 'center', behavior: defilement });
        // Le classement se fait dans la ligne : son champ, sinon (lecture seule) la ligne elle-même.
        (ligne.querySelector<HTMLInputElement>('.pestel-assignment input') ?? ligne).focus({ preventScroll: true });
        return;
      }
      registreRef.current?.scrollIntoView({ block: 'start', behavior: defilement });
      // Le champ de recherche n'apparaît qu'à partir de 8 enjeux (refonte Verre, 27/11/2026) : sinon, le titre.
      const champ = registreRef.current?.querySelector<HTMLInputElement>('.liste-recherche input');
      (champ ?? titreRegistreRef.current)?.focus({ preventScroll: true });
    });
  };
  const replierRegistre = () => {
    setRegistre(false);
    commandeRegistre.current?.focus({ preventScroll: true });
    commandeRegistre.current?.scrollIntoView({ block: 'center', behavior: defilement });
  };
  // Lien d'un élément du SWOT (`?enjeu=<référence>`) : le registre s'ouvre sur la ligne de l'enjeu, puis le paramètre est
  // retiré de l'adresse.
  const enjeuDemande = params.get('enjeu');
  useEffect(() => {
    if (!enjeuDemande) return;
    setParams(
      (p) => {
        const suite = new URLSearchParams(p);
        suite.delete('enjeu');
        return suite;
      },
      { replace: true },
    );
    if (duRegistre.some((e) => e.ref === enjeuDemande)) ouvrirRegistre({ enjeu: enjeuDemande });
    // Une seule fois par référence demandée.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enjeuDemande]);
  const voirNonClasses = () => {
    // Verre : plus d'encadré des enjeux à classer, le registre s'ouvre filtré sur eux.
    if (verre) return ouvrirRegistre({ classement: NON_CLASSE });
    nonClassesRef.current?.scrollIntoView({ block: 'center', behavior: defilement });
    nonClassesRef.current?.focus({ preventScroll: true });
  };

  const barreOutils = (
    <div className="pestel-toolbar">
      <span className="pestel-status" role="status">
        {enCours ? 'Enregistrement du classement…' : statut}
      </span>
      <button
        type="button"
        className="pestel-button"
        ref={commandeRegistre}
        aria-expanded={registre}
        aria-controls={ids.registre}
        onClick={registre ? replierRegistre : () => ouvrirRegistre()}
      >
        <Icone nom="list" />
        Registre complet
      </button>
    </div>
  );
  const synthese = (
    <div className="pestel-overview" role="group" aria-label="Synthèse des enjeux">
      {[
        { valeur: externes.length, libelle: 'Enjeux externes', icone: 'globe', ton: 'pestel-metric-blue' },
        { valeur: classes, libelle: 'Classés par facteur', icone: 'check', ton: 'pestel-metric-green' },
        { valeur: vue.nonClasses.length, libelle: 'À classer', icone: 'warning', ton: 'pestel-metric-amber' },
        { valeur: vue.internes.length, libelle: 'Internes · hors PESTEL', icone: 'tree', ton: 'pestel-metric-muted' },
      ].map((m) => (
        <div key={m.libelle} className={m.ton}>
          <span className="pestel-metric-icon">
            <Icone nom={m.icone} />
          </span>
          <span>
            <b>{m.valeur}</b>
            <small>{m.libelle}</small>
          </span>
        </div>
      ))}
    </div>
  );
  const constellation = (
    <div className={`pestel-constellation${dense ? ' pestel-constellation-dense' : ''}`} data-count={groupes.length}>
      {!dense && groupes.length > 0 && (
        <svg className="pestel-connections" viewBox="0 0 440 404" aria-hidden="true" focusable="false">
          <circle className="pestel-orbit" cx="220" cy="202" r="142" />
          <circle className="pestel-orbit-inner" cx="220" cy="202" r="98" />
          {groupes.map((g, i) => {
            const angle = ((-90 + (i * 360) / groupes.length) * Math.PI) / 180,
              x = Math.round((220 + Math.cos(angle) * 142) * 10) / 10,
              y = Math.round((202 + Math.sin(angle) * 142) * 10) / 10;
            return (
              <g
                key={g.facteur.id}
                data-tone={g.teinte}
                data-index={i}
                className={g === selection ? 'pestel-current' : undefined}
              >
                <path className="pestel-ray" d={`M220 202L${x} ${y}`} />
                <path className="pestel-flow" d={`M220 202L${x} ${y}`} />
              </g>
            );
          })}
        </svg>
      )}
      <div
        className="pestel-context-hub"
        role="img"
        aria-label={pluriel(externes.length, 'enjeu externe', 'enjeux externes')}
      >
        <span>
          <Icone nom="globe" />
        </span>
        <strong>{externes.length}</strong>
        <small>Enjeux externes</small>
        <i aria-hidden="true" />
      </div>
      {groupes.map((g, i) => (
        <button
          type="button"
          key={g.facteur.id}
          ref={(noeud) => {
            if (noeud) noeuds.current.set(g.facteur.id, noeud);
            else noeuds.current.delete(g.facteur.id);
          }}
          className="pestel-factor-node"
          data-factor={g.facteur.id}
          data-tone={g.teinte}
          data-index={i}
          aria-pressed={g === selection}
          aria-controls={ids.focus}
          aria-label={`${g.facteur.label}, ${g.enjeux.length} enjeu${g.enjeux.length > 1 ? 'x' : ''}`}
          onClick={() => choisir(g.facteur.id)}
        >
          <span className="pestel-node-top">
            <Icone nom={g.icone} />
            <b>{g.enjeux.length}</b>
          </span>
          <strong>{g.facteur.label}</strong>
        </button>
      ))}
    </div>
  );
  const facteurVide = (
    <div className="pestel-factor-empty">
      <Icone nom={selection?.icone ?? 'globe'} />
      <h3>{selection ? 'Aucun enjeu classé' : 'Nomenclature à renseigner'}</h3>
      <p>
        {selection
          ? 'Les enjeux associés à ce facteur apparaîtront ici.'
          : 'Les facteurs se définissent dans la politique métier du périmètre ; les enjeux existants restent accessibles dans le registre.'}
      </p>
      {vue.nonClasses.length > 0 && (
        <button type="button" className="pestel-button pestel-small" onClick={voirNonClasses}>
          Voir les enjeux à classer <Icone nom="arrow" />
        </button>
      )}
    </div>
  );
  const enjeuxInternes = vue.internes.length ? (
    vue.internes.map((e) => (
      <article key={e.ref}>
        <h3>{e.label}</h3>
        {e.description && <p>{e.description}</p>}
        <Processus enjeu={e} noms={processus} />
        {/* Verre : risques liés à l'enjeu interne (4.1 → 6.1), en lecture ; ils se rattachent dans le registre. */}
        {verre && <FichesLiees smsi={smsi} enjeu={e} edition={false} enCours={enCours} onRelier={relier} />}
      </article>
    ))
  ) : (
    <p className="pestel-no-process">Aucun enjeu interne.</p>
  );
  const registreComplet = (
    <section
      id={ids.registre}
      className="pestel-registry"
      ref={registreRef}
      aria-labelledby={ids.titreRegistre}
      hidden={!registre}
    >
      <header>
        <div>
          <span className="pestel-eyebrow">{verre ? 'Enjeux externes et internes' : 'Tous les enjeux externes'}</span>
          <h2 id={ids.titreRegistre} ref={titreRegistreRef} tabIndex={-1}>
            Registre complet <span>{duRegistre.length}</span>
          </h2>
        </div>
        {verre && (
          <span className="pestel-status" role="status">
            {enCours ? 'Enregistrement du classement…' : statut}
          </span>
        )}
        <BoiteOutils
          label={verre ? 'Outils du registre des enjeux' : 'Outils du registre des enjeux externes'}
          total={duRegistre.length}
          affiches={visibles.length}
          recherche={{
            label: verre ? 'Rechercher dans les enjeux' : 'Rechercher dans les enjeux externes',
            value: recherche,
            onChange: setRecherche,
            placeholder: 'Intitulé, facteur ou processus…',
          }}
          {...(verre && {
            puces: [
              {
                cle: 'classement',
                libelle: 'Classement',
                valeur: classement,
                options: optionsClassement(vue),
                onChange: setClassement,
              },
            ],
            libelleTout: 'Tous',
          })}
        />
      </header>
      <div>
        {visibles.map((e) => (
          <article
            className="pestel-registry-row"
            key={e.ref}
            ref={(ligne) => {
              if (ligne) lignes.current.set(e.ref, ligne);
              else lignes.current.delete(e.ref);
            }}
            tabIndex={verre && cible === e.ref ? -1 : undefined}
            data-cible={verre && cible === e.ref ? 'oui' : undefined}
          >
            <div>
              <h3>
                <Surligne texte={e.label} recherche={recherche} />
              </h3>
              {e.description && <p className="pestel-issue-description">{e.description}</p>}
              <Processus enjeu={e} noms={processus} />
              {verre && <FichesLiees smsi={smsi} enjeu={e} edition={modifiable} enCours={enCours} onRelier={relier} />}
            </div>
            {verre ? (
              // Verre : « Classement » et « Sens » côte à côte, à droite de la ligne ; un enjeu interne n'a pas de
              // classement (le PESTEL reste externe).
              <div className="pestel-registry-reglages">
                {e.nature === 'int' ? (
                  <div className="pestel-assignment">
                    <span className="pestel-static-factor">Interne · hors PESTEL</span>
                  </div>
                ) : (
                  <Classement enjeu={e} {...proprietes} registre />
                )}
                <SensEnjeuChamp enjeu={e} modifiable={modifiable} enCours={enCours} onOrienter={orienter} />
              </div>
            ) : (
              <Classement enjeu={e} {...proprietes} registre />
            )}
          </article>
        ))}
      </div>
      {!visibles.length && (
        <p className="pestel-registry-empty">
          {duRegistre.length ? 'Aucun enjeu ne correspond à votre recherche.' : 'Aucun enjeu externe.'}
        </p>
      )}
      <footer>
        <span>
          {visibles.length} sur {duRegistre.length} {verre ? 'enjeux' : 'enjeux externes'}
        </span>
        <button type="button" className="pestel-button pestel-small" onClick={replierRegistre}>
          Revenir à la vue graphique <Icone nom="arrow" />
        </button>
      </footer>
    </section>
  );
  const sourceVide = !externes.length && !vue.internes.length && (
    <p className="pestel-source-empty">
      Aucun enjeu : ils proviennent des objectifs (enjeux associés), des analyses SWOT et de la carte de contexte.
    </p>
  );
  const texteMethode = (
    <p>
      Le PESTEL n’est pas exigé par la norme ISO 9001:2015 : c’est une présentation facultative des enjeux externes de
      l’article 4.1. La note 2 de 4.1 cite l’environnement juridique, technologique, concurrentiel, commercial,
      culturel, social et économique ; les facteurs « politique » et « environnemental » vont au-delà. Les facteurs sont
      ceux de votre nomenclature. Les enjeux internes (valeurs, culture, connaissances, performance, note 3) restent
      dans le contexte et le SWOT.
    </p>
  );

  if (verre) {
    const nEnjeux = (n: number) => `${n} enjeu${n > 1 ? 'x' : ''}`;
    return (
      <section
        className="pestel-studio swotc pestelc"
        aria-label="PESTEL des enjeux externes"
        data-motion={anime ? 'on' : 'off'}
      >
        <div className="swotc-grille" ref={grille}>
          <nav className="swotc-rail" aria-label="Choisir un facteur">
            <h2 className="swotc-titre">
              Facteurs <span>· {groupes.length}</span>
            </h2>
            {groupes.length ? (
              <ul className="swotc-rail-liste">
                {groupes.map((g) => (
                  <li key={g.facteur.id}>
                    <button
                      type="button"
                      className="swotc-processus"
                      data-tone={g.teinte}
                      aria-current={g === selection ? 'true' : undefined}
                      aria-controls={ids.focus}
                      onClick={() => choisir(g.facteur.id)}
                    >
                      <span className="swotc-processus-code">
                        <Icone nom={g.icone} />
                      </span>
                      <span className="swotc-processus-texte">
                        <span className="swotc-processus-nom">{g.facteur.label}</span>
                      </span>
                      <span className="swotc-indicateur swotc-nombre">
                        {g.enjeux.length}
                        <VisuallyHidden> {g.enjeux.length > 1 ? 'enjeux' : 'enjeu'}</VisuallyHidden>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="swotc-vide">Aucun facteur défini dans la nomenclature.</p>
            )}
          </nav>
          <div className="swotc-centre">
            {/* Centre : la constellation en grand, cliquable, comme la matrice au centre du SWOT. */}
            <section className="pestel-stage pestelc-scene" aria-labelledby={ids.scene}>
              <header className="pestelc-scene-entete">
                <h2 className="swotc-titre" id={ids.scene}>
                  {panneau ? (
                    <button type="button" className="pestel-button" onClick={() => montrer(null)}>
                      Revenir à la vue d’ensemble
                    </button>
                  ) : (
                    'Vue d’ensemble'
                  )}
                </h2>
                {aClasser > 0 && (
                  <Tooltip
                    label={`${nEnjeux(aClasser)} à classer : ouvrir les fiches à compléter`}
                    withArrow
                    openDelay={250}
                    events={{ hover: true, focus: true, touch: false }}
                  >
                    <button
                      type="button"
                      className="pestelc-alerte"
                      aria-label={`${nEnjeux(aClasser)} à classer : ouvrir les fiches à compléter`}
                      onClick={voirNonClasses}
                    >
                      <Icone nom="warning" />
                      {aClasser}
                    </button>
                  </Tooltip>
                )}
              </header>
              {panneau === 'internes' ? (
                <section className="pestel-internal-shelf" aria-label="Enjeux internes">
                  <h3>Enjeux internes · hors PESTEL</h3>
                  <div>{enjeuxInternes}</div>
                </section>
              ) : panneau === 'methode' ? (
                <aside className="pestel-methodology" aria-label="À propos de la lecture PESTEL">
                  <h3>PESTEL et ISO/IEC 27001</h3>
                  <p>
                    Le PESTEL aide à examiner les enjeux externes du SMSI (article 4.1). La norme laisse le choix de la
                    méthode. Les enjeux internes restent dans le contexte.
                  </p>
                  <p>
                    Un enjeu favorable peut alimenter les opportunités du SWOT, un enjeu défavorable les menaces. Les
                    risques et les pistes de progrès se rattachent à l’enjeu (article 6.1).
                  </p>
                </aside>
              ) : (
                constellation
              )}
            </section>
          </div>
          <aside className="swotc-colonne pestelc-colonne" aria-label="Enjeux du facteur et accès">
            <section
              className="pestel-factor-focus"
              id={ids.focus}
              data-tone={selection?.teinte ?? 'technologique'}
              aria-labelledby={ids.titreFocus}
            >
              <header>
                <div className="pestel-focus-icon">
                  <Icone nom={selection?.icone ?? 'globe'} />
                </div>
                <h2 id={ids.titreFocus}>{selection?.facteur.label ?? 'Aucun facteur défini'}</h2>
                {selection && <span className="pestel-focus-count">{nEnjeux(selection.enjeux.length)}</span>}
                {selection && modifiable && (
                  <ActionIcon
                    variant="subtle"
                    aria-expanded={ajout}
                    title="Classer un enjeu externe"
                    aria-label={'Ajouter un enjeu · ' + selection.facteur.label}
                    disabled={enCours}
                    onClick={() => {
                      modifier(null);
                      ajouter(!ajout);
                    }}
                  >
                    <Symbole action="Ajouter" />
                  </ActionIcon>
                )}
              </header>
              {selection && ajout && modifiable && (
                <div className="pe-ajout">
                  {vue.nonClasses.length > 3 ? (
                    <Select
                      allowDeselect={false}
                      searchable
                      autoFocus
                      aria-label="Enjeu externe à classer"
                      placeholder="Choisir un enjeu à classer"
                      nothingFoundMessage="Aucun enjeu trouvé"
                      value={null}
                      disabled={enCours}
                      data={vue.nonClasses.map((e) => ({ value: e.ref, label: e.label }))}
                      onChange={async (ref) => {
                        const e = vue.nonClasses.find((e) => e.ref === ref);
                        if (e) await affecter(e);
                      }}
                    />
                  ) : vue.nonClasses.length ? (
                    <div className="pe-choix">
                      <strong>Enjeux à classer</strong>
                      {vue.nonClasses.map((e) => (
                        <button type="button" key={e.ref} disabled={enCours} onClick={() => void affecter(e)}>
                          <Symbole action="Ajouter" />
                          {e.label}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p>Tous les enjeux externes sont classés.</p>
                  )}
                  <Link to={`/pilotage/contexte?perimetre=${encodeURIComponent(smsi)}`}>
                    Créer un enjeu dans le contexte
                  </Link>
                  <button type="button" onClick={() => ajouter(false)}>
                    Annuler
                  </button>
                </div>
              )}
              {selection?.enjeux.length ? (
                <ul className="pestel-focus-list">
                  {selection.enjeux.map((e) => (
                    <li className="pestel-focus-issue pestelc-enjeu" key={e.ref} data-source={e.source}>
                      <div className="pe-ligne">
                        <h3>
                          <button
                            type="button"
                            className="pestelc-enjeu-ouvrir"
                            onClick={() => ouvrirRegistre({ enjeu: e.ref })}
                          >
                            {e.label}
                            <VisuallyHidden> : ouvrir dans le registre</VisuallyHidden>
                          </button>
                        </h3>
                        {modifiable && (
                          <div className="ctx-outils">
                            <ActionIcon
                              aria-expanded={edition?.ref === e.ref && !edition.retrait}
                              aria-label={'Modifier · ' + e.label}
                              title="Modifier le classement et le sens"
                              variant="subtle"
                              disabled={enCours}
                              onClick={() => {
                                ajouter(false);
                                modifier(
                                  edition?.ref === e.ref && !edition.retrait ? null : { ref: e.ref, retrait: false },
                                );
                              }}
                            >
                              <Symbole action="Modifier" />
                            </ActionIcon>
                            <ActionIcon
                              aria-label={'Déclasser · ' + e.label}
                              title="Retirer du facteur"
                              variant="subtle"
                              className="ctx-retirer"
                              disabled={enCours}
                              onClick={() => {
                                ajouter(false);
                                modifier({ ref: e.ref, retrait: true });
                              }}
                            >
                              <Symbole action="Supprimer" />
                            </ActionIcon>
                          </div>
                        )}
                      </div>
                      {modifiable &&
                        edition?.ref === e.ref &&
                        (edition.retrait ? (
                          <div className="pe-confirm">
                            Retirer du facteur et garder l’enjeu ?
                            <button type="button" disabled={enCours} onClick={() => modifier(null)}>
                              Annuler
                            </button>
                            <button
                              type="button"
                              disabled={enCours}
                              onClick={async () => {
                                if (await classer(e, null)) modifier(null);
                              }}
                            >
                              Retirer
                            </button>
                          </div>
                        ) : (
                          <div className="pe-reglages">
                            <Classement
                              enjeu={e}
                              {...proprietes}
                              onClasser={async (enjeu, facteur) => {
                                const ok = await classer(enjeu, facteur);
                                if (ok) modifier(null);
                                return ok;
                              }}
                            />
                            <SensEnjeuChamp
                              enjeu={e}
                              modifiable={modifiable}
                              enCours={enCours}
                              onOrienter={orienter}
                              dansFacteur
                            />
                          </div>
                        ))}
                      {e.description && <p className="pestel-issue-description">{e.description}</p>}
                      {/* Liste épurée : sans processus, rien n'est affiché (la mention reste dans le registre). */}
                      {e.processus.length > 0 && <Processus enjeu={e} noms={processus} />}
                      <FichesLiees smsi={smsi} enjeu={e} edition={modifiable} enCours={enCours} onRelier={relier} />
                    </li>
                  ))}
                </ul>
              ) : (
                facteurVide
              )}
            </section>
            <button
              type="button"
              className="swotc-bloc swotc-registre pestelc-acces"
              aria-pressed={panneau === 'internes'}
              onClick={() => montrer(panneau === 'internes' ? null : 'internes')}
            >
              <Icone nom="tree" />
              <span className="swotc-registre-texte">
                <span className="swotc-registre-titre">Enjeux internes · {vue.internes.length}</span>
              </span>
              <Icone nom="arrow" />
            </button>
            <button
              type="button"
              className="swotc-bloc swotc-registre pestelc-acces"
              aria-pressed={panneau === 'methode'}
              onClick={() => montrer(panneau === 'methode' ? null : 'methode')}
            >
              <Icone nom="info" />
              <span className="swotc-registre-texte">
                <span className="swotc-registre-titre">Comprendre cette lecture</span>
              </span>
              <Icone nom="arrow" />
            </button>
            <button
              type="button"
              className="swotc-bloc swotc-registre pestelc-acces"
              ref={commandeRegistre}
              aria-expanded={registre}
              aria-controls={ids.registre}
              onClick={registre ? replierRegistre : () => ouvrirRegistre()}
            >
              <Icone nom="list" />
              <span className="swotc-registre-texte">
                <span className="swotc-registre-titre">Registre des enjeux</span>
                <span className="swotc-registre-detail">{nombreFiches(duRegistre.length)} · plus bas</span>
              </span>
              <Icone nom="arrow" />
            </button>
          </aside>
        </div>
        {registreComplet}
        {sourceVide}
      </section>
    );
  }

  return (
    <section className="pestel-studio" aria-label="PESTEL des enjeux externes" data-motion={anime ? 'on' : 'off'}>
      {barreOutils}
      {synthese}
      <section className="pestel-stage" aria-labelledby={ids.scene}>
        <header className="pestel-stage-heading">
          <div>
            <span className="pestel-eyebrow">Lecture de l’environnement</span>
            <h2 id={ids.scene}>{titrePerspectives(groupes.length)}</h2>
          </div>
        </header>
        <div className="pestel-explorer">
          <div className="pestel-graph-panel">
            {constellation}
            <p className="pestel-graph-caption">
              <Icone nom="info" />
              {groupes.length
                ? 'Sélectionnez un facteur pour explorer ses enjeux.'
                : 'Aucun facteur défini dans la nomenclature.'}
            </p>
          </div>
          <section
            className="pestel-factor-focus"
            id={ids.focus}
            data-tone={selection?.teinte ?? 'technologique'}
            aria-labelledby={ids.titreFocus}
          >
            <header>
              <div className="pestel-focus-icon">
                <Icone nom={selection?.icone ?? 'globe'} />
              </div>
              <div className="pestel-factor-heading">
                <span className="pestel-eyebrow">
                  {selection
                    ? `${String(groupes.indexOf(selection) + 1).padStart(2, '0')} / Facteur sélectionné`
                    : 'Nomenclature'}
                </span>
                <h2 id={ids.titreFocus}>{selection?.facteur.label ?? 'Aucun facteur défini'}</h2>
              </div>
              {selection && (
                <span className="pestel-focus-count">
                  <b>{selection.enjeux.length}</b> enjeu{selection.enjeux.length > 1 ? 'x' : ''}
                </span>
              )}
            </header>
            <div className="pestel-focus-list">
              {selection?.enjeux.length
                ? selection.enjeux.map((e) => <Enjeu key={e.ref} enjeu={e} {...proprietes} />)
                : facteurVide}
            </div>
            <footer>
              <span className="pestel-factor-dot" aria-hidden="true" />
              Enjeux externes du contexte de l’organisation
            </footer>
          </section>
        </div>
        {!!groupes.length && (
          <div className="pestel-factor-legend" role="group" aria-label="Facteurs de la nomenclature">
            {groupes.map((g) => (
              <button
                type="button"
                key={g.facteur.id}
                data-tone={g.teinte}
                aria-pressed={g === selection}
                aria-controls={ids.focus}
                onClick={() => choisir(g.facteur.id)}
              >
                <span aria-hidden="true">{g.lettre}</span>
                {g.facteur.label}
                <b>{g.enjeux.length}</b>
              </button>
            ))}
          </div>
        )}
      </section>
      <section
        className="pestel-unclassified"
        aria-label="Enjeux externes non classés"
        ref={nonClassesRef}
        tabIndex={-1}
      >
        <header>
          <span className="pestel-metric-icon">
            <Icone nom="warning" />
          </span>
          <div>
            <span className="pestel-eyebrow">À compléter</span>
            <h2>
              Enjeux externes à classer <b>{vue.nonClasses.length}</b>
            </h2>
          </div>
        </header>
        <div className="pestel-unknown-rows">
          {vue.nonClasses.length ? (
            vue.nonClasses.map((e) => (
              <article className="pestel-unknown-row" key={e.ref}>
                <div>
                  <h3>{e.label}</h3>
                  {e.description && <p className="pestel-issue-description">{e.description}</p>}
                  <Processus enjeu={e} noms={processus} />
                </div>
                <Classement enjeu={e} {...proprietes} />
              </article>
            ))
          ) : (
            <p className="pestel-all-classified">
              {externes.length ? 'Tous les enjeux externes sont classés.' : 'Aucun enjeu externe à classer.'}
            </p>
          )}
        </div>
      </section>
      <details className="pestel-internal-shelf" aria-label="Enjeux internes">
        <summary>
          <span className="pestel-metric-icon">
            <Icone nom="tree" />
          </span>
          <span>
            <strong>
              Enjeux internes, hors PESTEL <b>{vue.internes.length}</b>
            </strong>
            <small>Conservés dans le contexte et le SWOT, sans classement PESTEL.</small>
          </span>
          <span className="pestel-shelf-plus" aria-hidden="true" />
        </summary>
        <div>{enjeuxInternes}</div>
      </details>
      {registreComplet}
      {sourceVide}
      <aside className="pestel-methodology" aria-label="À propos de la lecture PESTEL">
        <p className="pestel-methodology-title">
          <Icone nom="info" />
          Comprendre cette lecture PESTEL
        </p>
        {texteMethode}
      </aside>
    </section>
  );
}
