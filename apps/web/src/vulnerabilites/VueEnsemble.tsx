/* Module Vulnérabilités (ADR 0100, point 18 ; lot PC1) : « Vue d'ensemble », premier onglet du module, dans l'esprit d'un
   poste de commandement (V8), d'après la maquette 01-vue de docs/unification/maquettes-vulnerabilites. Niveau d'alerte de 1
   à 4, tuiles, radar « Situation » (chaque point est une faille suivie réelle, placée par radar.ts), cible
   prioritaire, journal des traces existantes, tableau « Cibles par priorité » (équivalent accessible du radar) et capteurs
   (sources de veille d'un côté, connecteurs de l'autre). Sous la CSP stricte (ADR 0006) : aucun style en ligne ; positions
   par attributs SVG ; couleurs, traits et animations par les classes de packages/ui/src/neon-commandement.css (jetons de la
   charte, clair et sombre ; animations coupées par le mouvement réduit et à l'impression). Les nombres de machines et
   d'actifs sont ceux que la personne lit ; priorités et niveau sont les mêmes pour tout le monde (calculés par le serveur). */
import { Alert, Anchor, Modal, Pagination, SegmentedControl, Stack, Table, Text, VisuallyHidden } from '@mantine/core';
import {
  type AlerteVulnerabiliteDto,
  type CibleVueDto,
  type ConstatDto,
  ETAT_SUIVI_LIBELLES,
  type EtatSourceVeilleDto,
  type EtatSurfaceExterneDto,
  type EtatImportNessusDto,
  type EtatSynchronisationDto,
  type EtatVeilleDto,
  type FicheDeclareeDto,
  fmtJour,
  libelleEcart,
  NIVEAU_ALERTE_GLOBAL_LIBELLES,
  NIVEAUX_ALERTE_GLOBAL,
  NIVEAUX_PRIORITE,
  type PageAlertesVulnerabilites,
  type ProduitSurveilleDto,
  REGLE_NIVEAU_ALERTE_GLOBAL,
  SECTEUR_RADAR_LIBELLES,
  SECTEURS_RADAR,
  type SecteurRadar,
  type VueEnsembleDto,
  pluriel,
} from '@suivi/shared';
import { DataTable, ErrorAlert, Page, StatusChip } from '@suivi/ui';
import { useQuery } from '@tanstack/react-query';
import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { EnteteVulnerabilites } from './EnteteVulnerabilites';
import { get } from '../api';
import { fmtDate } from '../components/common';
import { LienConfigurerIntegration } from '../integrations/EtatIntegration';
import { erreurSynchronisation, peutConfigurerIntegration } from '../integrations/etat-integration';
import { useCan } from '../session';
import { CLE_ALERTES, lienFicheAlerte, urlAlertes } from './alertes';
import { FicheConstat, FicheDeclaree } from './FaillesDetectees';
import { FicheFaille } from './FicheFaille';
import { arcCran, Ondes, TeteCase } from './Instruments';
import {
  ANNEAUX,
  disposerRadar,
  ETIQUETTES_MAX,
  libelleEpss,
  libelleTouches,
  RAYON,
  REGLAGE_RADAR_LISIBLE,
  type SceneRadar,
  VUE,
} from './radar';
import { SuiviFaille } from './SuiviFaille';
import { BarreSegmentee, CarteInventaire, Evolution, MiniBarre, TEINTE_VX_PRIORITE, teinteEpss } from './Vocabulaire';
import { ADRESSE_TENDANCES } from './tendances';
import { etatSource } from './veille';
import { etatConnecteur as etatConnecteurCommun, etatImport } from '../integrations/etat-integration';
import {
  type CaseChoisie,
  CIBLES_PAR_PAGE,
  CLE_VUE,
  faitsCible,
  FILTRE_CIBLES_LIBELLES,
  FILTRES_CIBLES,
  type FiltreCibles,
  filtrerCibles,
  libelleCase,
  LIENS_TUILES,
  LISTE_PAR_PRIORITE,
  modeRadar,
  motifAlerteCritique,
  ligneJournal,
  ouvertureCible,
  TEINTE_NIVEAU,
  TEINTE_PRIORITE,
  texteBandeauAlerte,
  totauxSecteurs,
  URL_VUE,
} from './vue-ensemble';

type Ouverte = { nature: 'constat' | 'declaree'; id: string } | { nature: 'aucune'; cible: CibleVueDto } | null;

/* ------------------------------------------------------------------ Bandeau d'alerte critique (lot V6) */
export function BandeauAlerte({
  alertes,
  total,
  exploiteesPresentes,
}: {
  alertes: AlerteVulnerabiliteDto[];
  total: number;
  /** Tuile « Exploitées et présentes » de la même vue : seul nombre de failles dites « exploitées » (constat F1). */
  exploiteesPresentes: number;
}) {
  const a = alertes[0];
  if (!a || total < 1) return null;
  return (
    <div className="pc-bandeau" role="status">
      <svg viewBox="0 0 24 24" className="pc-bandeau__icone" aria-hidden="true">
        <path d="m12 3 10 18H2Zm0 5v6m0 3v1" />
      </svg>
      <p>
        <strong>{texteBandeauAlerte(total, exploiteesPresentes)}</strong> {total > 1 ? 'Plus récente : ' : ''}
        {a.titre}
        {a.cve ? ` (${a.cve})` : ''}, motif : {motifAlerteCritique(a)}
        {a.machines.lisibles || a.machines.horsLecture
          ? ` ; ${a.machines.lisibles} machine${a.machines.lisibles > 1 ? 's' : ''} que vous pouvez lire${a.machines.horsLecture ? ', et d’autres hors de vos droits' : ''}.`
          : '.'}
      </p>
      <Anchor component={Link} to={lienFicheAlerte(a.id)} className="pc-bandeau__lien">
        Ouvrir la fiche de l’alerte
      </Anchor>
    </div>
  );
}

/* ------------------------------------------------------------------ Niveau d'alerte et tuiles */
export function NiveauAlerteBloc({ niveau }: { niveau: VueEnsembleDto['niveau'] }) {
  const id = useId();
  return (
    <section className={`pc-niveau pc-teinte--${TEINTE_NIVEAU[niveau.niveau]}`} aria-labelledby={id}>
      <h2 className="pc-etiquette" id={id}>
        Niveau d’alerte
      </h2>
      {/* Refonte du 15/12/2026 : anneau épuré à quatre crans à la place du réacteur ; le dessin est décoratif, le niveau
          et son libellé restent écrits. */}
      <div className="vu-niveau vx-niveau">
        <AnneauNiveau niveau={niveau.niveau} />
        <p className="pc-niveau__gros">
          <b>{niveau.niveau}</b>
          <span>/ 4</span>
        </p>
        <p className="pc-niveau__libelle">{niveau.libelle}</p>
      </div>
      <ol className="pc-jauge" aria-label="Échelle du niveau d’alerte">
        {NIVEAUX_ALERTE_GLOBAL.map((n) => (
          <li
            key={n}
            className={`pc-jauge__cran pc-teinte--${TEINTE_NIVEAU[n]}${n <= niveau.niveau ? ' pc-jauge__cran--atteint' : ''}`}
            aria-current={n === niveau.niveau ? 'step' : undefined}
          >
            <i aria-hidden="true" />
            <span>
              {n} {NIVEAU_ALERTE_GLOBAL_LIBELLES[n]}
            </span>
          </li>
        ))}
      </ol>
      <p className="pc-niveau__explication">{niveau.explication}</p>
      <details className="a-propos">
        <summary>Règle du niveau d’alerte</summary>
        <p className="pc-niveau__regle">{REGLE_NIVEAU_ALERTE_GLOBAL}</p>
      </details>
    </section>
  );
}

/** Anneau du niveau d'alerte (refonte du 15/12/2026) : quatre crans sur 270 degrés, ouverts en bas ; les crans atteints
    prennent la teinte du niveau. Décor seulement (aria-hidden) : le niveau et l'échelle sont écrits à côté. */
export function AnneauNiveau({ niveau }: { niveau: VueEnsembleDto['niveau']['niveau'] }) {
  return (
    <svg className="vx-anneau" viewBox="20 20 200 200" aria-hidden="true" focusable="false">
      {NIVEAUX_ALERTE_GLOBAL.map((n) => (
        <path
          key={n}
          d={arcCran(n)}
          className={`vx-anneau__cran${n <= niveau ? ` vx-anneau__cran--atteint pc-teinte--${TEINTE_NIVEAU[niveau]}` : ''}`}
        />
      ))}
    </svg>
  );
}

/** Lot S3 : nombre lu, avec la mention des autres sans nombre : « 3 lues (et d'autres) ». */
function libelleLu(n: { lisibles: number; horsLecture: boolean }, feminin: boolean): string {
  const lu = feminin ? 'lue' : 'lu';
  return `${n.lisibles} ${n.lisibles > 1 ? `${lu}s` : lu}${n.horsLecture ? ' (et d’autres)' : ''}`;
}

/** Chiffres clés, liens vers les listes filtrées : libellé, chiffre, précision (décision du RSSI du 08/12/2026) ; la tuile
    double garde ses deux liens (P1, P2). */
export function Tuiles({
  tuiles,
  variation = null,
}: {
  tuiles: VueEnsembleDto['tuiles'];
  /** Refonte du 15/12/2026 : petite puce d'évolution sur sept jours à côté des chiffres qui en ont une. */
  variation?: VueEnsembleDto['variation'];
}) {
  // Constat F19 : nombres sans zéro de tête, sans index de tuile (rang nul).
  const ecart = (cle: string) => variation?.lignes.find((l) => l.cle === cle)?.ecart;
  const puce = (cle: string) => {
    const e = ecart(cle);
    return e === undefined ? null : <Evolution ecart={e} />;
  };
  return (
    <nav className="pc-tuiles" aria-label="Chiffres clés : listes filtrées">
      <Link
        to={LIENS_TUILES.exploitees}
        className={`pc-tuile pc-teinte--rouge${tuiles.exploiteesPresentes > 0 ? ' vu-case--active' : ''}`}
      >
        <TeteCase icone="exploitees" rang={null} />
        <span className="pc-etiquette">Exploitées et présentes</span>
        <b>{String(tuiles.exploiteesPresentes)}</b>
        {puce('exploitees')}
        {tuiles.exploiteesPresentes > 0 && (
          <small className="pc-tuile__detail">
            dont {tuiles.exploiteesSansCorrectif} sans correctif connu, {tuiles.exploiteesCorrectifNonRenseigne}{' '}
            correctif non renseigné
          </small>
        )}
        {tuiles.exploiteesPresentes > 0 && <Ondes />}
      </Link>
      <div
        className={`pc-tuile pc-tuile--double pc-teinte--orange${tuiles.aTraiter.p1 + tuiles.aTraiter.p2 > 0 ? ' vu-case--active' : ''}`}
      >
        <TeteCase icone="aTraiter" rang={null} />
        <span className="pc-etiquette">À traiter (P1 et P2)</span>
        <span className="pc-tuile__liens">
          <Link to={LIENS_TUILES.p1} aria-label={`P1 : ${tuiles.aTraiter.p1}`}>
            P1 <b>{String(tuiles.aTraiter.p1)}</b>
            {puce('p1')}
          </Link>
          <Link to={LIENS_TUILES.p2} aria-label={`P2 : ${tuiles.aTraiter.p2}`}>
            P2 <b>{String(tuiles.aTraiter.p2)}</b>
            {puce('p2')}
          </Link>
        </span>
      </div>
      <Link to={LIENS_TUILES.aConfirmer} className="pc-tuile pc-teinte--violet">
        <TeteCase icone="aConfirmer" rang={null} />
        <span className="pc-etiquette">Produits à confirmer</span>
        <b>{String(tuiles.aConfirmer.failles)}</b>
        <small className="pc-tuile__detail">
          {tuiles.aConfirmer.failles} faille{tuiles.aConfirmer.failles > 1 ? 's' : ''}, {tuiles.aConfirmer.produits}{' '}
          produit{tuiles.aConfirmer.produits > 1 ? 's' : ''}
        </small>
      </Link>
      <Link
        to={LIENS_TUILES.depassement}
        className={`pc-tuile pc-teinte--rouge${tuiles.enDepassement > 0 ? ' vu-case--active' : ''}`}
      >
        <TeteCase icone="depassement" rang={null} />
        <span className="pc-etiquette">En dépassement</span>
        <b>{String(tuiles.enDepassement)}</b>
        {puce('depassements')}
        <small className="pc-tuile__detail">délai de correction dépassé</small>
        {tuiles.enDepassement > 0 && <Ondes />}
      </Link>
      <Link to={LIENS_TUILES.finSupport} className="pc-tuile pc-teinte--orange">
        <TeteCase icone="finSupport" rang={null} />
        <span className="pc-etiquette">Fin de support</span>
        <b>{String(tuiles.finDeSupport.constats)}</b>
        <small className="pc-tuile__detail">
          contrôles de Tenable · machines : {libelleLu(tuiles.finDeSupport.machines, true)} · services exposés :{' '}
          {libelleLu(tuiles.finDeSupport.services, false)}
        </small>
      </Link>
      <Link to={LIENS_TUILES.corrigees} className="pc-tuile pc-teinte--vert">
        <TeteCase icone="corrigees" rang={null} />
        <span className="pc-etiquette">Corrigées ce mois</span>
        <b>{String(tuiles.corrigeesCeMois)}</b>
      </Link>
    </nav>
  );
}

/** Lot S2 : variation sur sept jours, par rapport à l'instantané quotidien de référence ; écarts en texte (« +2 (en
    hausse) »), jamais par la seule couleur. Sans instantané assez ancien, l'écran le dit. */
export function VariationSeptJours({ variation }: { variation: VueEnsembleDto['variation'] }) {
  const id = useId();
  return (
    <section className="pc-variation" aria-labelledby={id}>
      <h2 className="pc-etiquette" id={id}>
        Sur 7 jours
      </h2>
      {variation ? (
        <>
          <p className="pc-variation__ref">
            Depuis l’instantané du <span className="horodatage">{fmtJour(variation.reference)}</span> ·{' '}
            <Link to={ADRESSE_TENDANCES}>Tendances</Link>
          </p>
          <ul>
            <li>
              Niveau d’alerte : {variation.niveau.avant} → {variation.niveau.apres}
            </li>
            {variation.lignes.map((l) => (
              <li key={l.cle}>
                {l.libelle} : {l.avant} → {l.apres}, <b>{libelleEcart(l.ecart)}</b>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="pc-variation__ref">
          Pas encore d’instantané d’il y a sept jours : l’historique commence à l’installation de cette fonction.{' '}
          <Link to={ADRESSE_TENDANCES}>Tendances</Link>
        </p>
      )}
    </section>
  );
}

/** Failles par secteur (refonte du 15/12/2026) : une barre segmentée fine par secteur, un segment par priorité (P1 à P4),
    longueur relative au secteur le plus chargé ; le total est écrit, et le détail par priorité est lu par les lecteurs
    d'écran (la couleur ne porte pas seule le sens). */
export function Secteurs({ vue }: { vue: VueEnsembleDto }) {
  const id = useId();
  const lignes = totauxSecteurs(vue.cases, SECTEURS_RADAR);
  const max = Math.max(1, ...lignes.map((l) => l.total));
  const parCase = (secteur: SecteurRadar, n: (typeof NIVEAUX_PRIORITE)[number]) =>
    vue.cases.find((c) => c.secteur === secteur && c.priorite === n)?.total ?? 0;
  return (
    <section className="pc-panneau vx-secteurs" aria-labelledby={id}>
      <h2 className="pc-etiquette pc-panneau__titre" id={id}>
        <span>Failles par secteur</span>
        <span className="pc-mono">{String(vue.total)}</span>
      </h2>
      <ul className="pc-secteurs">
        {lignes.map((l) => {
          const parts = NIVEAUX_PRIORITE.map((n) => ({
            cle: n,
            valeur: parCase(l.secteur, n),
            teinte: TEINTE_VX_PRIORITE[n],
          }));
          const detail = parts.filter((x) => x.valeur > 0).map((x) => `${x.cle} : ${x.valeur}`);
          return (
            <li key={l.secteur}>
              <span>{l.libelle}</span>
              <BarreSegmentee segments={parts} total={max} className="pc-secteurs__barre" />
              <b className="pc-mono">{String(l.total)}</b>
              {detail.length > 0 && <VisuallyHidden>({detail.join(', ')})</VisuallyHidden>}
            </li>
          );
        })}
      </ul>
      <ul className="vx-legende" aria-label="Légende des barres">
        {NIVEAUX_PRIORITE.map((n) => (
          <li key={n} className={`vx-teinte--${TEINTE_VX_PRIORITE[n]}`}>
            {n}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Répartition par priorité (refonte du 15/12/2026) : une ligne par priorité, drapeau, nombre, libellé et puce des failles
    à l'état « Nouvelle » parmi les failles rendues (« au moins » quand la vue est bornée). La ligne mène à la liste des
    failles détectées filtrée sur la priorité, comme les tuiles P1 et P2. */
export function RepartitionPriorites({ vue }: { vue: Pick<VueEnsembleDto, 'parPriorite' | 'cibles' | 'tronquee'> }) {
  const id = useId();
  return (
    <section className="vx-priorites" aria-labelledby={id}>
      <h2 className="pc-etiquette" id={id}>
        Failles suivies par priorité
      </h2>
      <ul>
        {NIVEAUX_PRIORITE.map((n) => {
          const nouvelles = vue.cibles.filter((c) => c.priorite.niveau === n && c.etat === 'nouvelle').length;
          return (
            <li key={n} className={`vx-priorite vx-teinte--${TEINTE_VX_PRIORITE[n]}`}>
              <svg viewBox="0 0 24 24" className="vx-priorite__drapeau" aria-hidden="true" focusable="false">
                <path d="M6 21V4m0 0h10l-2 4 2 4H6" />
              </svg>
              <Link to={`/vulnerabilites/failles?priorite=${n}`} className="vx-priorite__lien">
                <b>{String(vue.parPriorite[n])}</b>{' '}
                <span className="vx-priorite__libelle">{vue.parPriorite[n] > 1 ? 'failles' : 'faille'} en</span>{' '}
                <span className="vx-priorite__niveau">{n}</span>
              </Link>
              <span className="vx-puce">
                {vue.tronquee && nouvelles > 0 ? 'au moins ' : ''}
                {nouvelles} nouvelle{nouvelles > 1 ? 's' : ''}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ Radar « Situation » */
function Graduations() {
  const traits: string[] = [];
  for (let d = 0; d < 360; d += 10) {
    const a = (d * Math.PI) / 180;
    const long = d % 30 === 0 ? 9 : 5;
    const x1 = RAYON * Math.sin(a),
      y1 = -RAYON * Math.cos(a);
    const x2 = (RAYON + long) * Math.sin(a),
      y2 = -(RAYON + long) * Math.cos(a);
    traits.push(`M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`);
  }
  return <path d={traits.join('')} className="pc-r-graduation" />;
}

export function RadarTactique({
  scene,
  total,
  onPoint,
  onGroupe,
}: {
  scene: SceneRadar;
  total: number;
  onPoint: (c: CibleVueDto) => void;
  onGroupe: (c: CaseChoisie) => void;
}) {
  const aide = useId();
  const resume = useId();
  const [actif, setActif] = useState<string | null>(null);
  const noeuds = useRef(new Map<string, SVGGElement>());
  const courant = actif && scene.ordre.includes(actif) ? actif : (scene.ordre[0] ?? null);
  const points = new Map(scene.points.map((p) => [p.cle, p]));
  const groupes = new Map(scene.groupes.map((g) => [`groupe:${g.cle}`, g]));
  const activer = (cle: string) => {
    const p = points.get(cle);
    if (p) return onPoint(p.cible);
    const g = groupes.get(cle);
    if (g) onGroupe({ secteur: g.secteur, niveau: g.niveau });
  };
  const clavier = (cle: string) => (e: KeyboardEvent<SVGGElement>) => {
    const i = scene.ordre.indexOf(cle);
    let j: number | null = null;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      activer(cle);
      return;
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = Math.min(scene.ordre.length - 1, i + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = Math.max(0, i - 1);
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = scene.ordre.length - 1;
    if (j === null) return;
    e.preventDefault();
    const suivant = scene.ordre[j]!;
    setActif(suivant);
    noeuds.current.get(suivant)?.focus();
  };
  const attacher = (cle: string) => (el: SVGGElement | null) => {
    if (el) noeuds.current.set(cle, el);
    else noeuds.current.delete(cle);
  };
  const etiquettes = new Map(scene.etiquettes.map((e) => [e.cle, e]));
  // Constats F18 à F20, F44 : « Situation », sans balayage, secteurs vides sans nom, polices et zones cliquables du
  // réglage lisible (scene.reglage).
  const police = scene.reglage.police;
  return (
    <div className="pc-ecran">
      <p className="pc-ecran__tete">
        <span>
          <b>Situation</b> · {total} faille{total > 1 ? 's' : ''} suivie
          {total > 1 ? 's' : ''}
        </span>
        <span>
          {scene.points.length} affichée{scene.points.length > 1 ? 's' : ''} une à une
        </span>
      </p>
      <VisuallyHidden component="p" id={resume}>
        Radar des failles suivies : {scene.points.length} point{scene.points.length > 1 ? 's' : ''},{' '}
        {scene.groupes.length} pastille{scene.groupes.length > 1 ? 's' : ''} de regroupement. Distance au centre :
        priorité (P1 au centre, P4 au bord) ; secteur : famille du produit surveillé rapproché.
      </VisuallyHidden>
      <VisuallyHidden component="p" id={aide}>
        Flèches : point suivant ou précédent, du plus prioritaire au moins prioritaire ; Début et Fin ; Entrée : ouvrir
        la fiche, ou la liste d’une pastille. Le tableau « Cibles par priorité » porte les mêmes failles.
      </VisuallyHidden>
      <div className="pc-radar-cadre">
        <svg
          viewBox={`${VUE.x} ${VUE.y} ${VUE.l} ${VUE.h}`}
          className="pc-radar"
          role="group"
          aria-label="Radar des failles suivies"
          aria-describedby={`${resume} ${aide}`}
        >
          <g aria-hidden="true">
            <circle r={RAYON} className="pc-r-fond" />
            <circle r={ANNEAUX.P1[1]} className="pc-r-coeur" />
            {NIVEAUX_PRIORITE.map((n) => (
              <circle
                key={n}
                r={ANNEAUX[n][1]}
                className={n === 'P4' ? 'pc-r-anneau pc-r-anneau--bord' : 'pc-r-anneau'}
              />
            ))}
            <Graduations />
            {scene.secteurs.map((s) => (
              <path key={s.secteur} d={`M0 0L${s.bord.x} ${s.bord.y}`} className="pc-r-rayon" />
            ))}
            {NIVEAUX_PRIORITE.map((n) => (
              <text
                key={n}
                x={4}
                y={-ANNEAUX[n][1] + police.anneau + 2}
                fontSize={police.anneau}
                className="pc-r-anneau-nom"
              >
                {n}
              </text>
            ))}
            {scene.secteurs
              .filter((s) => s.total > 0)
              .map((s) => (
                <text
                  key={s.secteur}
                  x={s.x}
                  y={s.y}
                  textAnchor={s.ancre}
                  fontSize={police.secteur}
                  className="pc-r-secteur"
                >
                  {s.libelle} · {s.total}
                </text>
              ))}
          </g>
          {scene.points.map((p) => (
            <g
              key={p.cle}
              ref={attacher(p.cle)}
              role="button"
              tabIndex={p.cle === courant ? 0 : -1}
              aria-label={p.nom}
              className={`pc-point pc-p--${p.niveau}`}
              onClick={() => activer(p.cle)}
              onKeyDown={clavier(p.cle)}
              onFocus={() => setActif(p.cle)}
            >
              <title>{p.nom}</title>
              {p.exploitee && <circle cx={p.x} cy={p.y} r={p.r + 3} className="pc-halo" />}
              <circle cx={p.x} cy={p.y} r={p.r} className={p.aConfirmer ? 'pc-noyau pc-noyau--vide' : 'pc-noyau'} />
              <circle cx={p.x} cy={p.y} r={Math.max(p.r + 2, 7, scene.reglage.zone)} className="pc-zone" />
            </g>
          ))}
          {scene.groupes.map((g) => {
            const cle = `groupe:${g.cle}`;
            const texte = `+${g.nombre}`;
            // Pastille : hauteur de la zone cliquable du réglage (24 px au moins en style « Verre »).
            const h = Math.max(15, scene.reglage.zone * 2);
            const l = Math.max(h + 2, texte.length * police.groupe * 0.6 + 6);
            return (
              <g
                key={cle}
                ref={attacher(cle)}
                role="button"
                tabIndex={cle === courant ? 0 : -1}
                aria-label={g.nom}
                className={`pc-point pc-groupe pc-p--${g.niveau}`}
                onClick={() => activer(cle)}
                onKeyDown={clavier(cle)}
                onFocus={() => setActif(cle)}
              >
                <title>{g.nom}</title>
                <rect x={g.x - l / 2} y={g.y - h / 2} width={l} height={h} rx={h / 2} className="pc-groupe__fond" />
                <text
                  x={g.x}
                  y={g.y + (scene.reglage.zone ? police.groupe * 0.37 : 3.3)}
                  textAnchor="middle"
                  fontSize={police.groupe}
                  className="pc-groupe__texte"
                >
                  {texte}
                </text>
              </g>
            );
          })}
          <g aria-hidden="true">
            {scene.points
              .filter((p) => etiquettes.has(p.cle))
              .map((p) => {
                const e = etiquettes.get(p.cle)!;
                return (
                  <g key={e.cle} className={`pc-etiquette-point pc-p--${p.niveau}`}>
                    <path d={e.trait} className="pc-etiquette-point__trait" />
                    <text
                      x={e.x}
                      y={e.y}
                      textAnchor={e.ancre}
                      fontSize={police.titre}
                      className="pc-etiquette-point__titre"
                    >
                      {e.titre}
                    </text>
                    {e.detail && (
                      <text
                        x={e.x}
                        y={e.y + police.titre + 0.5}
                        textAnchor={e.ancre}
                        fontSize={police.detail}
                        className="pc-etiquette-point__detail"
                      >
                        {e.detail}
                      </text>
                    )}
                  </g>
                );
              })}
            <path d="M-7 0h14M0 -7v14" className="pc-r-centre" />
          </g>
        </svg>
      </div>
      <ul className="pc-legende" aria-label="Légende du radar">
        {NIVEAUX_PRIORITE.map((n) => (
          <li key={n}>
            <svg viewBox="-6 -6 12 12" aria-hidden="true" className={`pc-legende__icone pc-p--${n}`}>
              <circle r={4.5} className="pc-noyau" />
            </svg>
            {n}
          </li>
        ))}
        <li>Plus près du centre : plus urgent</li>
        <li>
          <svg viewBox="-8 -8 16 16" aria-hidden="true" className="pc-legende__icone pc-p--P4">
            <circle r={7} className="pc-noyau" />
          </svg>
          Taille : machines et actifs que vous lisez
        </li>
        <li>
          <svg viewBox="-6 -6 12 12" aria-hidden="true" className="pc-legende__icone pc-p--P4">
            <circle r={4.5} className="pc-noyau pc-noyau--vide" />
          </svg>
          Cercle vide : produit à confirmer
        </li>
        <li>
          <svg viewBox="-8 -8 16 16" aria-hidden="true" className="pc-legende__icone pc-p--P1">
            <circle r={6.5} className="pc-legende__halo" />
            <circle r={3.5} className="pc-noyau" />
          </svg>
          Halo : exploitation avérée
        </li>
        <li>
          <svg viewBox="-10 -8 20 16" aria-hidden="true" className="pc-legende__icone pc-p--P3">
            <rect x={-9} y={-6} width={18} height={12} rx={6} className="pc-groupe__fond" />
          </svg>
          Pastille chiffrée : failles regroupées
        </li>
      </ul>
    </div>
  );
}

/** Style « Verre » (constat F18) : liste classée par priorité, à la place d'un radar dont un seul secteur porte plus de
    80 % des failles. Mêmes failles et mêmes fiches que les points du radar ; les autres sont dans « Cibles par priorité ». */
export function ListePriorites({
  vue,
  secteur,
  dansLeSecteur,
  onPoint,
  onTableau,
}: {
  vue: Pick<VueEnsembleDto, 'cibles' | 'parPriorite' | 'total'>;
  secteur: SecteurRadar;
  dansLeSecteur: number;
  onPoint: (c: CibleVueDto) => void;
  onTableau: () => void;
}) {
  const id = useId();
  const total = vue.total;
  return (
    <section className="pc-ecran pc-liste-prio" aria-labelledby={id}>
      <p className="pc-ecran__tete" id={id}>
        <span>
          <b>Situation</b> · {total} faille{total > 1 ? 's' : ''} suivie{total > 1 ? 's' : ''}, par priorité
        </span>
      </p>
      <p className="pc-liste-prio__raison">
        Liste à la place du radar : {dansLeSecteur} faille{dansLeSecteur > 1 ? 's' : ''} sur {total} dans le secteur «{' '}
        {SECTEUR_RADAR_LIBELLES[secteur]} ».
      </p>
      <ol className="pc-liste-prio__niveaux">
        {NIVEAUX_PRIORITE.filter((n) => vue.parPriorite[n] > 0).map((n) => {
          const failles = vue.cibles.filter((c) => c.priorite.niveau === n).slice(0, LISTE_PAR_PRIORITE);
          const reste = vue.parPriorite[n] - failles.length;
          return (
            <li key={n} className={`pc-liste-prio__niveau pc-p--${n}`}>
              <p className="pc-liste-prio__titre">
                <span className="pc-prio">{n}</span>
                {vue.parPriorite[n]} faille{vue.parPriorite[n] > 1 ? 's' : ''}
              </p>
              <ul>
                {failles.map((c) => (
                  <li key={c.cle}>
                    <Anchor component="button" type="button" onClick={() => onPoint(c)} className="pc-liste-prio__nom">
                      {c.titre}
                    </Anchor>
                    <span className="pc-liste-prio__detail">
                      {[c.cve ?? 'Sans CVE', libelleTouches(c), libelleEpss(c.epss)].join(' · ')}
                    </span>
                  </li>
                ))}
              </ul>
              {reste > 0 && (
                <Anchor component="button" type="button" onClick={onTableau} className="pc-liste-prio__reste">
                  {reste} autre{reste > 1 ? 's' : ''} en {n} : tableau « Cibles par priorité »
                </Anchor>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Radar sans aucune faille suivie : aucun point n'est inventé. */
export function RadarVide() {
  return (
    <div className="pc-ecran">
      <p className="pc-ecran__tete">
        <span>
          <b>Situation</b> · aucune faille suivie
        </span>
      </p>
      <p className="pc-vide" role="status">
        Radar vide : aucune faille suivie. Les points apparaissent quand Tenable, AlgoLightHouse ou la veille rapportent
        une faille présente chez nous, ou un produit à confirmer.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ Cible prioritaire et journal */
export function CiblePrioritaire({ cible, onOuvrir }: { cible: CibleVueDto | undefined; onOuvrir: () => void }) {
  const id = useId();
  if (!cible)
    return (
      <section className="pc-cible pc-teinte--vert" aria-labelledby={id}>
        <h2 className="pc-etiquette" id={id}>
          Cible prioritaire
        </h2>
        <p className="pc-cible__texte">Aucune faille suivie : rien à traiter pour le moment.</p>
      </section>
    );
  return (
    <section className={`pc-cible pc-teinte--${TEINTE_PRIORITE[cible.priorite.niveau]}`} aria-labelledby={id}>
      <h2 className="pc-etiquette" id={id}>
        Cible prioritaire · {cible.priorite.niveau}
      </h2>
      <p className="pc-cible__titre">
        <Anchor component="button" type="button" onClick={onOuvrir} className="pc-cible__bouton">
          {cible.titre}
        </Anchor>
      </p>
      <p className="pc-cible__texte">
        {[cible.cve ?? 'Constat de Tenable sans CVE', `secteur ${SECTEUR_RADAR_LIBELLES[cible.secteur]}`, cible.produit]
          .filter(Boolean)
          .join(' · ')}
      </p>
      <dl className="pc-mesures">
        <div>
          <dt>Touchées</dt>
          <dd>{libelleTouches(cible)}</dd>
        </div>
        <div>
          <dt>Exploitée</dt>
          <dd>{cible.exploitee ? 'Oui' : 'Non'}</dd>
        </div>
        <div>
          <dt>EPSS</dt>
          <dd>{cible.epss === null ? '—' : cible.epss.toLocaleString('fr-FR', { maximumFractionDigits: 2 })}</dd>
        </div>
      </dl>
    </section>
  );
}

export function Journal({ entrees }: { entrees: VueEnsembleDto['journal'] }) {
  const id = useId();
  return (
    <section className="pc-panneau pc-journal" aria-labelledby={id}>
      <h2 className="pc-etiquette pc-panneau__titre" id={id}>
        <span>Journal de veille</span>
        <span>{pluriel(entrees.length, 'dernière trace', 'dernières traces')}</span>
      </h2>
      {entrees.length ? (
        <ol>
          {entrees.map((e, i) => {
            const l = ligneJournal(e);
            return (
              <li key={`${e.nature}-${e.le}-${i}`} className={`vx-ligne-evenement pc-teinte--${l.teinte}`}>
                <time dateTime={e.le} className="horodatage">
                  {l.heure}
                </time>
                <span>
                  <span className={`pc-journal__etiquette pc-teinte--${l.teinte}`}>{l.etiquette}</span> {l.texte}
                </span>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="pc-cible__texte">Aucune collecte, synchronisation ni alerte pour le moment.</p>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ Cibles par priorité */
export function CiblesTable({
  cibles,
  responsables,
  onOuvrir,
}: {
  cibles: CibleVueDto[];
  responsables: Map<string, string>;
  onOuvrir: (c: CibleVueDto) => void;
}) {
  return (
    <DataTable label="Cibles par priorité">
      <Table className="pc-table">
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Priorité</Table.Th>
            <Table.Th>Faille et produit</Table.Th>
            <Table.Th>Faits</Table.Th>
            <Table.Th>EPSS</Table.Th>
            <Table.Th>État</Table.Th>
            <Table.Th>Responsable</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {cibles.map((c) => (
            <Table.Tr key={c.cle} className={`pc-ligne pc-p--${c.priorite.niveau}`}>
              <Table.Td>
                <span className={`pc-prio vx-pastille vx-teinte--${TEINTE_VX_PRIORITE[c.priorite.niveau]}`}>
                  {c.priorite.niveau}
                </span>
              </Table.Td>
              <Table.Td className="vx-cellule-titre">
                <Anchor
                  component="button"
                  type="button"
                  onClick={() => onOuvrir(c)}
                  className="pc-table__nom vx-une-ligne"
                  title={c.titre}
                >
                  {c.titre}
                </Anchor>
                <Text size="xs" c="dimmed" className="pc-mono">
                  {[c.cve ?? 'Sans CVE', c.produit, `secteur ${SECTEUR_RADAR_LIBELLES[c.secteur]}`]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </Table.Td>
              <Table.Td>
                <span className="pc-faits">
                  {faitsCible(c).map((f) => (
                    <span key={f.libelle} className={`pc-puce pc-teinte--${f.teinte}`}>
                      {f.libelle}
                    </span>
                  ))}
                  <span className="pc-puce pc-teinte--gris">{libelleTouches(c)}</span>
                </span>
              </Table.Td>
              <Table.Td className="pc-mono">
                {c.epss === null ? (
                  '—'
                ) : (
                  <MiniBarre valeur={c.epss} max={1} teinte={teinteEpss(c.epss)}>
                    {c.epss.toLocaleString('fr-FR', { maximumFractionDigits: 2 })}
                  </MiniBarre>
                )}
              </Table.Td>
              <Table.Td>{c.etat ? ETAT_SUIVI_LIBELLES[c.etat] : '—'}</Table.Td>
              <Table.Td>{(c.produitId && responsables.get(c.produitId)) || '—'}</Table.Td>
            </Table.Tr>
          ))}
          {cibles.length === 0 && (
            <Table.Tr>
              <Table.Td colSpan={6}>
                <Text size="sm" c="dimmed">
                  Aucune faille suivie ne correspond.
                </Text>
              </Table.Td>
            </Table.Tr>
          )}
        </Table.Tbody>
      </Table>
    </DataTable>
  );
}

/* ------------------------------------------------------------------ Capteurs */
/** Pictogramme décoratif d'une carte de capteur : antenne (source de veille) ou prise (connecteur). */
function IconeCapteur({ nature }: { nature: 'source' | 'connecteur' }) {
  return (
    <svg viewBox="0 0 24 24" focusable="false">
      <path
        d={
          nature === 'source'
            ? 'M12 13v8M9 21h6M8.5 9.5a5 5 0 0 1 7 0M5.5 6.5a9 9 0 0 1 13 0M12 11.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3'
            : 'M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4'
        }
      />
    </svg>
  );
}

const heureCourte = (iso: string | null) => (iso ? fmtDate(iso) : 'jamais');

/** Capteurs : état en lecture seule des sources de veille et des connecteurs (ADR 0076, addendum du 19/11/2026 : aucun
    réglage ni bouton ici ; « Configurer l'intégration » mène à la carte de la Plateforme, pour qui a le droit de la lire). */
export function Capteurs({
  veille,
  tenable,
  alh,
  imports,
  peutConfigurer = false,
}: {
  veille: EtatVeilleDto | undefined;
  tenable: EtatSynchronisationDto[] | undefined;
  alh: EtatSurfaceExterneDto[] | undefined;
  /** Lot N1 : instances « Nessus, import de fichier » (date du dernier import). */
  imports?: EtatImportNessusDto[] | undefined;
  peutConfigurer?: boolean;
}) {
  const id = useId();
  // Constat F19 : pas d'index décoratif « 01 », « 02 » devant chaque capteur.
  const sources: EtatSourceVeilleDto[] = veille?.sources ?? [];
  const connecteurs = [
    ...(tenable ?? []).map((c) => ({ c, type: 'Tenable Security Center', imp: false })),
    ...(imports ?? []).map((c) => ({ c, type: 'Nessus, import de fichier', imp: true })),
    ...(alh ?? []).map((c) => ({ c, type: 'AlgoLightHouse', imp: false })),
  ];
  return (
    <section className="pc-capteurs" aria-labelledby={id}>
      <div className="pc-section-titre">
        <h2 id={id}>Capteurs : sources de veille et connecteurs</h2>
        <span>Dernière collecte réussie</span>
      </div>
      <h3 className="pc-etiquette">Sources de veille</h3>
      {sources.length ? (
        <ul className="pc-capteurs__liste">
          {sources.map((s) => {
            const e = etatSource(s, !!veille?.flux.ouvert);
            return (
              <li key={s.source} className={`pc-capteur pc-capteur--${e.etat}`}>
                <CarteInventaire
                  icone={<IconeCapteur nature="source" />}
                  surtitre="Source de veille"
                  titre={s.libelle}
                  etat={e.etat}
                  pied={
                    <span className="pc-capteur__pied">
                      <StatusChip etat={e.etat}>{e.libelle}</StatusChip>
                      <span className="horodatage">{heureCourte(s.derniereReussite)}</span>
                    </span>
                  }
                />
              </li>
            );
          })}
        </ul>
      ) : (
        <Text size="sm" c="dimmed">
          État des sources indisponible.
        </Text>
      )}
      <h3 className="pc-etiquette">Connecteurs</h3>
      {connecteurs.length ? (
        <ul className="pc-capteurs__liste">
          {connecteurs.map(({ c, type, imp }) => {
            const e = imp ? etatImport(c) : etatConnecteurCommun(c);
            const erreur = erreurSynchronisation(c);
            return (
              <li key={c.integrationId} className={`pc-capteur pc-capteur--${e.etat}`}>
                <CarteInventaire
                  icone={<IconeCapteur nature="connecteur" />}
                  surtitre={type}
                  titre={c.nom}
                  etat={e.etat}
                  alerte={erreur ? `Erreur : ${erreur}` : undefined}
                  pied={
                    <span className="pc-capteur__pied">
                      <StatusChip etat={e.etat}>{e.libelle}</StatusChip>
                      <span className="horodatage">{heureCourte(e.reussie)}</span>
                    </span>
                  }
                />
              </li>
            );
          })}
        </ul>
      ) : (
        <Text size="sm" c="dimmed">
          Aucun connecteur Tenable Security Center, Nessus ni AlgoLightHouse : ils se configurent dans la page
          Plateforme, carte « Intégrations ».
        </Text>
      )}
      {peutConfigurer && (
        <p className="pc-capteurs__lien">
          <LienConfigurerIntegration visible />
        </p>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ Page */
export function VueEnsemblePage() {
  const can = useCan();
  const lire = can('vulnerabilites', 'lire');
  const navigate = useNavigate();
  const [filtre, setFiltre] = useState<FiltreCibles>('toutes');
  const [caseChoisie, setCaseChoisie] = useState<CaseChoisie | null>(null);
  const [page, setPage] = useState(1);
  const [ouverte, setOuverte] = useState<Ouverte>(null);
  const tableau = useRef<HTMLDivElement>(null);
  const vue = useQuery({
    queryKey: CLE_VUE,
    queryFn: () => get<VueEnsembleDto>(URL_VUE),
    enabled: lire,
    refetchInterval: 60_000,
  });
  const alertes = useQuery({
    queryKey: [...CLE_ALERTES, 'liste', 'actives', 'critique', 1],
    queryFn: () => get<PageAlertesVulnerabilites>(urlAlertes({ etat: 'actives', niveau: 'critique' })),
    enabled: lire,
    refetchInterval: 60_000,
  });
  const veille = useQuery({
    queryKey: ['vulnerabilites', 'veille', 'etat'],
    queryFn: () => get<EtatVeilleDto>('/api/vulnerabilites/veille/etat'),
    enabled: lire,
  });
  const tenable = useQuery({
    queryKey: ['vulnerabilites', 'failles', 'etat'],
    queryFn: () => get<EtatSynchronisationDto[]>('/api/vulnerabilites/synchronisation'),
    enabled: lire,
  });
  const alh = useQuery({
    queryKey: ['vulnerabilites', 'surface', 'etat'],
    queryFn: () => get<EtatSurfaceExterneDto[]>('/api/vulnerabilites/surface/etat'),
    enabled: lire,
  });
  const imports = useQuery({
    queryKey: ['vulnerabilites', 'failles', 'imports'],
    queryFn: () => get<EtatImportNessusDto[]>('/api/vulnerabilites/imports/etat'),
    enabled: lire,
  });
  const produits = useQuery({
    queryKey: ['vulnerabilites', 'produits', 'toutes'],
    queryFn: () => get<ProduitSurveilleDto[]>('/api/vulnerabilites/produits'),
    enabled: lire,
  });
  const fiche = useQuery({
    queryKey: ['vulnerabilites', 'failles', 'constat', ouverte?.nature === 'constat' ? ouverte.id : null],
    queryFn: () => get<ConstatDto>(`/api/vulnerabilites/constats/${(ouverte as { id: string }).id}`),
    enabled: lire && ouverte?.nature === 'constat',
  });
  const ficheDeclaree = useQuery({
    queryKey: ['vulnerabilites', 'failles', 'declaree', ouverte?.nature === 'declaree' ? ouverte.id : null],
    queryFn: () => get<FicheDeclareeDto>(`/api/vulnerabilites/declarees/${(ouverte as { id: string }).id}`),
    enabled: lire && ouverte?.nature === 'declaree',
  });
  const scene = useMemo(
    () => (vue.data ? disposerRadar(vue.data.cibles, vue.data.cases, ETIQUETTES_MAX, REGLAGE_RADAR_LISIBLE) : null),
    [vue.data],
  );
  const responsables = useMemo(
    () =>
      new Map(
        (produits.data ?? []).flatMap((p) => (p.responsableLibelle ? [[p.id, p.responsableLibelle] as const] : [])),
      ),
    [produits.data],
  );

  if (!lire)
    return (
      <Page>
        <Alert>Vous ne disposez pas du droit de lire les vulnérabilités.</Alert>
      </Page>
    );

  const ouvrir = (c: CibleVueDto) => {
    const o = ouvertureCible(c);
    if (!o) return setOuverte({ nature: 'aucune', cible: c });
    if (o.type === 'lien') return void navigate(o.to);
    setOuverte({ nature: o.nature, id: o.id });
  };
  const choisirCase = (c: CaseChoisie) => {
    setCaseChoisie(c);
    setFiltre('toutes');
    setPage(1);
    tableau.current?.scrollIntoView({ block: 'start' });
    tableau.current?.focus();
  };
  const v = vue.data;
  // Constat F18 : liste par priorité quand un seul secteur porte plus de 80 % des failles.
  const radar = v ? modeRadar(v.cases, v.total) : { mode: 'radar' as const, secteur: null, dansLeSecteur: 0 };
  const filtrees = v ? filtrerCibles(v.cibles, filtre, caseChoisie) : [];
  const pages = Math.max(1, Math.ceil(filtrees.length / CIBLES_PAR_PAGE));
  const affichees = filtrees.slice((page - 1) * CIBLES_PAR_PAGE, page * CIBLES_PAR_PAGE);
  const totalCase =
    v && caseChoisie
      ? (v.cases.find((c) => c.secteur === caseChoisie.secteur && c.priorite === caseChoisie.niveau)?.total ?? 0)
      : 0;
  const chargesCase = v && caseChoisie ? filtrerCibles(v.cibles, 'toutes', caseChoisie).length : 0;

  return (
    <Page>
      <EnteteVulnerabilites
        title="Vue d’ensemble"
        description="Poste de commandement du module : niveau d’alerte, radar des failles suivies, cible prioritaire, journal et capteurs. La priorité et le niveau d’alerte sont calculés par la plateforme, les mêmes pour tout le monde ; les nombres de machines et d’actifs sont ceux que vous pouvez lire."
      />
      <ErrorAlert error={vue.error} />
      {v && scene && (
        <div className="poste">
          <p className="poste__tete">
            <span className="pc-etiquette">Situation · veille et détection</span>
            <span className="pc-etiquette">
              Calculée le <span className="horodatage">{fmtDate(v.calculeLe)}</span>
            </span>
          </p>
          {alertes.data && (
            <BandeauAlerte
              alertes={alertes.data.elements}
              total={alertes.data.total}
              exploiteesPresentes={v.tuiles.exploiteesPresentes}
            />
          )}
          {/* Refonte du 15/12/2026 : bandeau d'aperçu à plat (niveau d'alerte, chiffres clés avec leur évolution,
              répartition par priorité), puis la situation et ses panneaux, sans cadres empilés. */}
          <div className="vx-apercu">
            <NiveauAlerteBloc niveau={v.niveau} />
            <Tuiles tuiles={v.tuiles} variation={v.variation} />
            <RepartitionPriorites vue={v} />
          </div>
          <div className="poste__grille">
            <div className="poste__colonne">
              {v.total === 0 ? (
                <RadarVide />
              ) : radar.mode === 'liste' && radar.secteur ? (
                <ListePriorites
                  vue={v}
                  secteur={radar.secteur}
                  dansLeSecteur={radar.dansLeSecteur}
                  onPoint={ouvrir}
                  onTableau={() => {
                    setCaseChoisie(null);
                    setFiltre('toutes');
                    setPage(1);
                    tableau.current?.scrollIntoView({ block: 'start' });
                    tableau.current?.focus();
                  }}
                />
              ) : (
                <RadarTactique scene={scene} total={v.total} onPoint={ouvrir} onGroupe={choisirCase} />
              )}
              <Journal entrees={v.journal} />
            </div>
            <div className="poste__colonne">
              <Secteurs vue={v} />
              <CiblePrioritaire cible={v.cibles[0]} onOuvrir={() => v.cibles[0] && ouvrir(v.cibles[0])} />
              <VariationSeptJours variation={v.variation} />
            </div>
          </div>
          <section className="pc-cibles" aria-labelledby="pc-cibles-titre">
            <div className="pc-section-titre">
              <h2 id="pc-cibles-titre">Cibles par priorité</h2>
              <SegmentedControl
                value={filtre}
                onChange={(x) => {
                  setFiltre(x as FiltreCibles);
                  setPage(1);
                }}
                data={FILTRES_CIBLES.map((f) => ({ value: f, label: FILTRE_CIBLES_LIBELLES[f] }))}
                aria-label="Filtre des cibles"
                size="xs"
              />
            </div>
            <div ref={tableau} tabIndex={-1} className="pc-cibles__zone">
              {caseChoisie && (
                <p className="pc-case" role="status">
                  Case du radar : {libelleCase(caseChoisie)}, {totalCase} faille{totalCase > 1 ? 's' : ''}
                  {totalCase > chargesCase
                    ? ` (${chargesCase} chargées ici, les autres dans la liste complète)`
                    : ''}.{' '}
                  <Anchor
                    component="button"
                    type="button"
                    onClick={() => {
                      setCaseChoisie(null);
                      setPage(1);
                    }}
                  >
                    Retirer ce filtre
                  </Anchor>
                </p>
              )}
              <CiblesTable cibles={affichees} responsables={responsables} onOuvrir={ouvrir} />
            </div>
            <div className="pc-cibles__pied">
              <Text size="sm" c="dimmed" role="status">
                {filtrees.length} faille{filtrees.length > 1 ? 's' : ''} sur {v.total} suivie{v.total > 1 ? 's' : ''}
                {v.tronquee ? ' (les plus prioritaires de chaque case du radar)' : ''}
              </Text>
              {pages > 1 && (
                <Pagination
                  total={pages}
                  value={page}
                  onChange={setPage}
                  aria-label="Pages des cibles"
                  size="sm"
                  getControlProps={(c) => ({
                    'aria-label':
                      c === 'previous'
                        ? 'Page précédente'
                        : c === 'next'
                          ? 'Page suivante'
                          : c === 'first'
                            ? 'Première page'
                            : 'Dernière page',
                  })}
                  getItemProps={(n) => ({ 'aria-label': `Page ${n}` })}
                />
              )}
              <Anchor component={Link} to={LIENS_TUILES.tout} size="sm">
                Tout voir dans « Failles détectées »
              </Anchor>
            </div>
          </section>
          <Capteurs
            veille={veille.data}
            tenable={tenable.data}
            alh={alh.data}
            imports={imports.data}
            peutConfigurer={peutConfigurerIntegration(can)}
          />
          <p className="poste__note">
            {'Chaque point du radar est une faille suivie, placée par la plateforme. '}
            La plateforme décide des alertes ; une personne décide du traitement.
          </p>
        </div>
      )}
      <Modal
        closeButtonProps={{ 'aria-label': 'Fermer la fenêtre' }}
        opened={!!ouverte}
        onClose={() => setOuverte(null)}
        title={
          ouverte?.nature === 'constat'
            ? (fiche.data?.nom ?? 'Faille détectée')
            : ouverte?.nature === 'declaree'
              ? ficheDeclaree.data
                ? `${ficheDeclaree.data.cve} (faille déclarée)`
                : 'Faille déclarée'
              : 'Faille suivie'
        }
        size="xl"
        centered
        lockScroll={false}
      >
        {ouverte?.nature === 'constat' && (
          <>
            <ErrorAlert error={fiche.error} />
            {fiche.data && (
              <Stack>
                <FicheFaille nature="constat" id={fiche.data.id} />
                <FicheConstat c={fiche.data} />
                <SuiviFaille nature="constat" id={fiche.data.id} source="Tenable" />
              </Stack>
            )}
          </>
        )}
        {ouverte?.nature === 'declaree' && (
          <>
            <ErrorAlert error={ficheDeclaree.error} />
            {ficheDeclaree.data && (
              <Stack>
                <FicheFaille nature="declaree" id={ficheDeclaree.data.rapprochementId} />
                <FicheDeclaree f={ficheDeclaree.data} />
                <SuiviFaille nature="declaree" id={ficheDeclaree.data.rapprochementId} source="la veille" />
              </Stack>
            )}
          </>
        )}
        {ouverte?.nature === 'aucune' && (
          <Stack gap="xs">
            <Text size="sm">
              {ouverte.cible.priorite.niveau} · {ouverte.cible.titre}
            </Text>
            <Text size="sm">
              {libelleTouches(ouverte.cible)} · {libelleEpss(ouverte.cible.epss)}
            </Text>
            <Text size="sm" c="dimmed">
              Aucune fiche que vous puissiez lire : ce constat de Tenable sans CVE ne touche que des machines hors de
              vos droits. Sa priorité est la même pour tout le monde.
            </Text>
          </Stack>
        )}
      </Modal>
    </Page>
  );
}
