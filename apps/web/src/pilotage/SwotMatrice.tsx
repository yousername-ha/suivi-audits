/* Matrice SWOT Studio (refonte Neon, lot 5, ADR 0093) : modèle retenu par le RSSI, au grand cercle processus centré.
   Les processus, les analyses et leurs relations viennent des API existantes (cartes des processus,
   processus natifs, relations transverses, fiche de l'analyse). Le registre complet de BusinessRegistry (recherche, filtres,
   pages, création, fiche, historique et droits) reste affiché sous la matrice, inchangé. Le décor (cercle, liaisons,
   pictogrammes) ne crée ni processus ni lien : le cercle ouvre le résumé du processus réel.
   Style « Verre » (décision du RSSI du 28/11/2026) : même matrice, compactée pour tenir dans la hauteur de l'écran entre un
   rail des processus et une colonne des analyses (SwotVerre.tsx) ; le registre complet s’ouvre sur demande.
   SWOT construit depuis les fiches (ADR 0116, décisions du RSSI du 29/11/2026), style « Verre », processus affiché : chaque
   quadrant liste d'abord les éléments venus des fiches du registre (pictogramme de la source, intitulé, lien qui ouvre la
   fiche), lus par `GET …/pilotage/swot/fiches`, puis les lignes saisies de l'analyse affichée, marquées « saisi ». La
   matrice s'affiche dès qu'une fiche y figure, même sans analyse. Autres styles inchangés. */
import { Button, Group, Loader, Menu, Modal, Select, Text, VisuallyHidden } from '@mantine/core';
import { useReducedMotion } from '@mantine/hooks';
import {
  LIBELLES_SOURCE_SWOT,
  type GrcObject,
  type ProcessusCartes,
  type Rattache,
  type SwotFiches,
  type SwotSynthese,
  pluriel,
} from '@suivi/shared';
import type { VueFiche } from './RecordEditor';
import { useLigneSwot } from './SwotEdition';
import { ecrireFiche } from './ecrire-fiche';
import { retenirFocusFiche } from '@suivi/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { get } from '../api';
import { ErrorAlert } from '../components/common';
import { CARTES_PROCESSUS_KEY } from '../processus/CartesProcessus';
import { useMe } from '../session';
import { ColonneAnalyses, RailProcessus, useHauteurRestante } from './SwotVerre';
import { Icone } from './swot-icones';
import {
  ICONE_SOURCE_SWOT,
  QUADRANTS_SWOT,
  REGISTRE_SWOT,
  analyseLisible,
  choixSwot,
  codeProcessus,
  dateSwot,
  detailAnalyse,
  elementsFiches,
  elementsSwot,
  indicateurRail,
  lienAvecRetour,
  metaAnalyse,
  pastillesFiches,
  pastillesSynthese,
  processusParDefaut,
  referenceSwot,
  type LienSwot,
  type QuadrantSwot,
} from './swot-presentation';

const SOCLE = '00000000-0000-4000-8000-000000000001';
/** Valeur du sélecteur pour les analyses du registre, sans processus. */
const REGISTRE = REGISTRE_SWOT;
/** Synthèse du SWOT de tous les processus du périmètre (repères du rail, ADR 0116). */
export const SWOT_SYNTHESE_KEY = (smsi: string) => ['grc', smsi, 'swot-synthese'] as const;
/** SWOT d'un processus construit depuis les fiches (ADR 0116). */
export const SWOT_FICHES_KEY = (smsi: string, processus: string | undefined) =>
  ['grc', smsi, 'swot-fiches', processus] as const;

interface ProcessusSwot {
  id: string;
  ref: string;
  name: string;
  owner: string;
  family: string;
  purpose: string;
  /** Analyses rattachées connues de la carte du processus ; absent pour un processus natif (lues par ses relations). */
  rattaches?: Rattache[] | null;
}
const txt = (v: unknown) => (typeof v === 'string' ? v : '');

/** Processus natifs : toutes les pages sont lues, le sélecteur ne dépend pas de la page affichée du registre. */
async function processusNatifs(smsi: string) {
  const items: GrcObject[] = [],
    vus = new Set<number>();
  let offset: number | null = 0;
  while (offset !== null) {
    if (vus.has(offset)) throw new Error('La liste des processus n’a pas pu être chargée entièrement.');
    vus.add(offset);
    const page: { items: GrcObject[]; nextOffset: number | null } = await get(
      `/api/grc/${smsi}/objects?kind=process&offset=${offset}`,
    );
    items.push(...page.items);
    offset = page.nextOffset;
  }
  return items;
}
/** Une analyse rattachée se lit par sa référence, indépendamment de la page courante du registre. */
function lireAnalyse(smsi: string, ref: string) {
  if (ref.startsWith('legacy:swots:'))
    return get<GrcObject>(
      `/api/grc/${smsi}/pilotage/legacy/swots/${encodeURIComponent(ref.slice('legacy:swots:'.length))}`,
    );
  return get<GrcObject>(`/api/grc/${smsi}/objects/${encodeURIComponent(ref.slice('object:'.length))}`);
}

export function SwotMatrice({
  smsi,
  objects,
  owners,
  writable,
  peutArchiver = false,
  onOpen,
  onCreate,
  onHistory,
  total,
  children,
}: {
  smsi: string;
  /** Analyses chargées par le registre (première page et suivantes affichées). */
  objects: GrcObject[];
  owners: readonly { id: string; displayName: string }[];
  writable: boolean;
  peutArchiver?: boolean;
  onOpen: (o: GrcObject, vue?: VueFiche) => void;
  onCreate: () => void;
  onHistory: (o: GrcObject) => void;
  /** Nombre de fiches du registre complet (lien « Registre des analyses » du style « Verre ») ; absent : inconnu. */
  total?: number;
  /** Registre complet, affiché tel quel sous la matrice. */
  children: ReactNode;
}) {
  const [params, setParams] = useSearchParams();
  const adresse = useLocation();
  const commun = smsi === SOCLE;
  const [lecture, setLecture] = useState<QuadrantSwot | null>(null),
    [resume, setResume] = useState(false);
  // Animations en continu (ADR 0099) : seule la préférence système de mouvement réduit les arrête.
  const reduit = useReducedMotion();
  const anime = !reduit;
  const menuAnalyse = useRef<HTMLButtonElement>(null);
  const origineLecture = useRef<HTMLButtonElement | null>(null);
  const registre = useRef<HTMLElement>(null);
  const titreRegistre = useId();
  // Style « Verre » : vue compacte, à la hauteur de l'écran (décision du RSSI du 28/11/2026). Autres styles inchangés.
  const verre = useMe().appearance.style === 'verre';
  const grille = useHauteurRestante<HTMLDivElement>(verre, true);

  const cartes = useQuery({
    queryKey: CARTES_PROCESSUS_KEY(smsi),
    queryFn: () => get<ProcessusCartes>(`/api/grc/${smsi}/pilotage/processus-cartes`),
  });
  const natifs = useQuery({ queryKey: ['grc', smsi, 'swot-processus-natifs'], queryFn: () => processusNatifs(smsi) });
  const processus: ProcessusSwot[] = [
    ...(cartes.data?.processus ?? []).map((p) => ({
      id: p.id,
      ref: p.ref,
      name: p.name,
      owner: p.owner,
      family: cartes.data?.types.find((t) => t.code === p.family)?.label ?? p.family,
      purpose: p.purpose,
      rattaches: p.rattaches.swots,
    })),
    ...(natifs.data ?? []).map((p) => ({
      id: p.id,
      ref: `object:${p.id}`,
      name: p.name,
      owner: owners.find((o) => o.id === p.data.ownerId)?.displayName ?? txt(p.data.ownerLabel),
      family: txt(p.data.family),
      purpose: txt(p.data.mission) || txt(p.data.purpose),
    })),
  ];
  const demande = params.get('processus');
  const process =
    demande === REGISTRE
      ? undefined
      : (processus.find((p) => p.ref === demande || p.id === demande) ?? processusParDefaut(processus));
  const liens = useQuery({
    queryKey: ['grc', smsi, 'links', process?.ref],
    queryFn: () => get<LienSwot[]>(`/api/grc/${smsi}/links?ref=${encodeURIComponent(process!.ref)}`),
    enabled: !!process,
  });
  const choix = process
    ? choixSwot(process.rattaches, liens.data ?? [], commun)
    : objects.map((o) => ({ ref: referenceSwot(o), name: o.name })).filter((c) => analyseLisible(c.ref, commun));
  const choisi = choix.find((c) => c.ref === params.get('analyse')) ?? choix[0];
  const courant = useQuery({
    queryKey: ['grc', smsi, 'swot-matrice', choisi?.ref],
    queryFn: () => lireAnalyse(smsi, choisi!.ref),
    enabled: !!choisi,
  });
  const object = courant.data;
  // Verre, processus affiché : éléments venus des fiches du registre (ADR 0116), avant les lignes saisies de l'analyse.
  const cache = useQueryClient();
  const ligne = useLigneSwot(
    JSON.stringify([smsi, process?.ref, object?.id, object?.version, object?.data.sourceSha]),
    verre && writable && !!object && object.data.status !== 'closed',
    object?.data ?? {},
    async (suivant) => {
      if (!object) return;
      await ecrireFiche(smsi, 'swot', object, suivant, object.name);
      await cache.invalidateQueries({ queryKey: ['grc', smsi] });
    },
  );
  const avecFiches = verre && !!process;
  const fiches = useQuery({
    queryKey: SWOT_FICHES_KEY(smsi, process?.ref),
    queryFn: () =>
      get<SwotFiches>(`/api/grc/${smsi}/pilotage/swot/fiches?processus=${encodeURIComponent(process!.ref)}`),
    enabled: avecFiches,
  });
  const elementsDesFiches = avecFiches ? (fiches.data?.elements.filter((e) => e.source !== 'saisi') ?? []) : [];
  // Verre : repères du rail pour TOUS les processus (décision du RSSI du 29/11/2026), en une lecture groupée.
  const synthese = useQuery({
    queryKey: SWOT_SYNTHESE_KEY(smsi),
    queryFn: () => get<SwotSynthese>(`/api/grc/${smsi}/pilotage/swot/synthese`),
    enabled: verre,
  });
  // Matrice affichée avec une analyse, ou sans analyse dès qu'une fiche du processus y figure.
  const vueMatrice = !!object || elementsDesFiches.length > 0;
  const chargement =
    natifs.isPending ||
    cartes.isPending ||
    (!!process && liens.isPending) ||
    (!!choisi && courant.isPending) ||
    (avecFiches && fiches.isPending);
  const erreur = natifs.error ?? cartes.error ?? liens.error ?? courant.error ?? (avecFiches ? fiches.error : null);
  const retour = `${adresse.pathname}${adresse.search}`;
  /** Nombre d'éléments d'un quadrant : fiches du processus (Verre) et lignes saisies de l'analyse affichée. */
  const nombreElements = (q: QuadrantSwot) =>
    elementsFiches(elementsDesFiches, q).length + (object ? elementsSwot(object.data, q).length : 0);
  /** Éléments d'un quadrant, en liste : fiches (pictogramme, lien vers la fiche), puis lignes saisies marquées « saisi ». */
  const listeElements = (q: QuadrantSwot, agrandie = false) => {
    const saisies = object ? elementsSwot(object.data, q) : [];
    const rang = (i: number) => <span aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>;
    const deFiches = elementsFiches(elementsDesFiches, q).map((e, i) => {
      // Source et détail lus par les aides techniques ; le détail s'affiche dans la lecture agrandie seulement.
      const libelle = (
        <>
          <VisuallyHidden>{LIBELLES_SOURCE_SWOT[e.source]} : </VisuallyHidden>
          {e.intitule}
          {e.detail && !agrandie && <VisuallyHidden> ({e.detail})</VisuallyHidden>}
        </>
      );
      const corps = e.lien ? (
        <Link to={lienAvecRetour(e.lien, retour)} title={e.detail || undefined}>
          {libelle}
        </Link>
      ) : (
        <span title={e.detail || undefined}>{libelle}</span>
      );
      return agrandie ? (
        <li key={e.ref} className="swotc-fiche" data-source={e.source}>
          {rang(i)}
          <p>
            <Icone nom={ICONE_SOURCE_SWOT[e.source]} />
            {corps}
            {e.detail && <small className="swotc-detail"> · {e.detail}</small>}
          </p>
        </li>
      ) : (
        <li key={e.ref} className="swotc-fiche" data-source={e.source}>
          <Icone nom={ICONE_SOURCE_SWOT[e.source]} />
          {corps}
        </li>
      );
    });
    const depart = deFiches.length;
    return [
      ...deFiches,
      ...saisies.map((texte, i) =>
        agrandie ? (
          <li key={`saisi-${i}`}>
            {rang(depart + i)}
            <p>
              {texte}
              {avecFiches && <small className="swotc-saisi"> saisi</small>}
            </p>
          </li>
        ) : (
          <li key={`saisi-${i}`}>
            {ligne.formulaire(q, i) ?? (
              <>
                <i aria-hidden="true" />
                <span>{texte}</span>
                {avecFiches && <small className="swotc-saisi">saisi</small>}
                {ligne.commandes(q, i)}
              </>
            )}
          </li>
        ),
      ),
    ];
  };

  const regler = (cle: string, valeur: string | null, effacer?: string) =>
    setParams(
      (p) => {
        const suite = new URLSearchParams(p);
        if (valeur) suite.set(cle, valeur);
        else suite.delete(cle);
        if (effacer) suite.delete(effacer);
        return suite;
      },
      { replace: true },
    );
  const [registreOuvert, setRegistreOuvert] = useState(false);
  const parcourir = () => {
    if (verre) {
      setRegistreOuvert(true);
      return;
    }
    registre.current?.scrollIntoView({ block: 'start', behavior: reduit ? 'auto' : 'smooth' });
    registre.current?.focus({ preventScroll: true });
  };
  const ouvrirFiche = (o: GrcObject, origine: HTMLElement | null) => {
    if (origine) retenirFocusFiche(origine);
    onOpen(o);
  };
  const actionAnalyse = (analyse: GrcObject, swot: VueFiche['swot']) => {
    if (menuAnalyse.current) retenirFocusFiche(menuAnalyse.current);
    onOpen(analyse, { swot });
  };
  const fermerLecture = () => {
    setLecture(null);
    requestAnimationFrame(() => origineLecture.current?.focus());
  };

  const code = process ? codeProcessus(process.id) : 'SWOT';
  const relation = process ? `${code} · ${process.name}` : 'Analyses du registre';
  const secteur = (q: QuadrantSwot) => {
    const total = nombreElements(q);
    return (
      <article className="swot-sector" data-key={q.key} key={q.key} aria-label={q.label}>
        <span className="swot-sector-cut-line" aria-hidden="true" />
        <span className="swot-sector-letter" aria-hidden="true">
          {q.key}
        </span>
        <header>
          <span className="swot-sector-mark">
            <Icone nom={q.icon} />
          </span>
          <div className="swot-sector-title">
            <small>{q.nature}</small>
            <h3>{q.label}</h3>
          </div>
          <span className="swot-sector-count">
            <b>{total}</b>
            <small>élément{total > 1 ? 's' : ''}</small>
          </span>
          {ligne.commandes(q)}
        </header>
        {ligne.formulaire(q)}
        {total ? (
          // Verre : la liste défile dans le quadrant compacté ; elle se parcourt donc aussi au clavier.
          <ul tabIndex={verre ? 0 : undefined} aria-label={verre ? `Éléments : ${q.label.toLowerCase()}` : undefined}>
            {listeElements(q)}
          </ul>
        ) : (
          <p className="swot-sector-empty">Aucun élément renseigné.</p>
        )}
        <footer>
          <span className="swot-sector-nature">
            <i aria-hidden="true">{q.sign}</i>
            {q.angle}
          </span>
          <button
            type="button"
            className="swot-sector-read"
            aria-label={`Lire les ${q.label.toLowerCase()}`}
            onClick={(event) => {
              origineLecture.current = event.currentTarget;
              setLecture(q);
            }}
          >
            Lire <Icone nom="expand" />
          </button>
        </footer>
      </article>
    );
  };

  /** Plan de la matrice (axes, quadrants, liaisons et cercle du processus) : même visuel dans tous les styles. */
  const planSwot = () => (
    <div className="swot-plan">
      <span className="swot-axis swot-axis-col" data-axe="favorable" aria-hidden="true">
        <i>+</i>Favorable
      </span>
      <span className="swot-axis swot-axis-col" data-axe="defavorable" aria-hidden="true">
        <i>−</i>Défavorable
      </span>
      <span className="swot-axis swot-axis-row" data-axe="interne" aria-hidden="true">
        Environnement interne
      </span>
      <span className="swot-axis swot-axis-row" data-axe="externe" aria-hidden="true">
        Environnement externe
      </span>
      {QUADRANTS_SWOT.map(secteur)}
      <div className="swot-wires" aria-hidden="true">
        {QUADRANTS_SWOT.map((q) => (
          <span className="swot-wire" data-wire={q.key} key={q.key}>
            <i />
          </span>
        ))}
      </div>
      <div className="swot-hub-slot">
        {process ? (
          <button
            type="button"
            className="swot-process-hub"
            onClick={() => setResume(true)}
            aria-label={`${code} Processus, ouvrir le résumé : ${process.name}`}
          >
            <span className="swot-hub-orbit" aria-hidden="true" />
            <span className="swot-hub-core">
              <Icone nom="tree" />
              <strong>{code}</strong>
              <small>Processus</small>
            </span>
          </button>
        ) : (
          <div className="swot-process-hub" aria-hidden="true">
            <span className="swot-hub-core">
              <Icone nom="layers" />
              <strong>SWOT</strong>
              <small>Analyse</small>
            </span>
          </div>
        )}
      </div>
    </div>
  );
  /** Pied de la matrice ; le style « Verre » y ajoute la date et la version, que porte ailleurs l'en-tête de la matrice. */
  const piedMatrice = (o: GrcObject | undefined, avecMeta = false) => (
    <footer className="swot-matrix-foot">
      <span>
        <Icone nom="link" />
        <span>
          {process && (
            <>
              Processus <b className="swot-relation-id">{code}</b>
              {o && <> → </>}
            </>
          )}
          {o && (
            <>
              Analyse <b className="swot-relation-id">{o.name}</b>
              {avecMeta && <> · {metaAnalyse(o)}</>}
              {txt(o.data.author) && <> · Auteur : {txt(o.data.author)}</>}
            </>
          )}
        </span>
      </span>
      <span>
        <Icone nom="info" />
        Analyse qualitative
      </span>
    </footer>
  );
  const fenetres = (
    <>
      {lecture && vueMatrice && (
        <Modal
          opened
          size="lg"
          returnFocus={false}
          onClose={fermerLecture}
          title={lecture.label}
          closeButtonProps={{ 'aria-label': 'Fermer la lecture agrandie' }}
        >
          <div className="swot-studio swot-focus-body" data-focus={lecture.key} data-motion={anime ? 'on' : 'off'}>
            <div className="swot-focus-context">
              <Icone nom="tree" />
              <strong>{relation}</strong>
              {object && <span>→ SWOT {object.name}</span>}
            </div>
            <div className="swot-focus-banner">
              <span className="swot-sector-mark">
                <Icone nom={lecture.icon} />
              </span>
              <div>
                <h3>{lecture.label}</h3>
                <p>
                  {lecture.nature} · {lecture.angle} · {pluriel(nombreElements(lecture), 'élément')}
                </p>
              </div>
            </div>
            {nombreElements(lecture) ? (
              <ol className="swot-focus-list">{listeElements(lecture, true)}</ol>
            ) : (
              <Text>Aucun élément renseigné.</Text>
            )}
            <Group justify="space-between" mt="xl">
              <Button variant="default" onClick={fermerLecture}>
                Revenir à la matrice
              </Button>
              {!verre && object && (
                <Button
                  leftSection={<Icone nom="edit" />}
                  onClick={() => {
                    setLecture(null);
                    // La lecture est retirée avant l'ouverture de la fiche : une seule fenêtre, un seul piège de focus.
                    requestAnimationFrame(() => {
                      origineLecture.current?.focus();
                      ouvrirFiche(object, origineLecture.current);
                    });
                  }}
                >
                  Ouvrir la fiche SWOT
                </Button>
              )}
            </Group>
          </div>
        </Modal>
      )}
      <Modal
        opened={resume && !!process}
        size="lg"
        onClose={() => setResume(false)}
        title={`Processus — ${process ? code : ''}`}
        closeButtonProps={{ 'aria-label': 'Fermer le résumé du processus' }}
      >
        {process && (
          <div className="swot-studio">
            <div className="swot-record-context">
              <Icone nom="tree" />
              <div>
                <small>Processus rattaché à l’analyse affichée</small>
                <strong>{process.name}</strong>
              </div>
            </div>
            <dl className="swot-process-details">
              <div>
                <dt>Type</dt>
                <dd>{process.family || 'Non renseigné'}</dd>
              </div>
              <div>
                <dt>Pilote</dt>
                <dd>{process.owner || 'Non renseigné'}</dd>
              </div>
              <div className="swot-wide">
                <dt>Finalité</dt>
                <dd>{process.purpose || 'Non renseignée'}</dd>
              </div>
              <div className="swot-wide">
                <dt>Analyses SWOT rattachées</dt>
                <dd>{choix.map((c) => c.name).join(', ') || 'Aucune'}</dd>
              </div>
            </dl>
            <Group justify="flex-end" mt="xl">
              <Button variant="default" onClick={() => setResume(false)}>
                Revenir à la matrice
              </Button>
            </Group>
          </div>
        )}
      </Modal>
    </>
  );
  /** Chargement, analyse absente ou lecture en échec : mêmes messages dans tous les styles. */
  const attente = (
    <>
      {chargement && !vueMatrice && (
        <Group justify="center" py="xl">
          <Loader aria-label="Chargement de l’analyse SWOT" />
        </Group>
      )}
      {!chargement && !vueMatrice && !erreur && (
        <div className="swot-empty-analysis">
          <span className="swot-tile-icon">
            <Icone nom="layers" />
          </span>
          <h2>{process ? `Aucune analyse SWOT rattachée à ${code}` : 'Aucune analyse chargée'}</h2>
          <p>{process?.name ?? 'Retrouvez les analyses avec les commandes du registre.'}</p>
          <button type="button" className="swot-button" onClick={parcourir}>
            Parcourir le registre <Icone nom="arrow" />
          </button>
        </div>
      )}
      {!vueMatrice && !chargement && !!erreur && (
        <Group>
          <button type="button" className="swot-button" onClick={parcourir}>
            Parcourir le registre <Icone nom="arrow" />
          </button>
        </Group>
      )}
    </>
  );
  const registreComplet = (
    <section className="swot-registry" ref={registre} tabIndex={-1} aria-labelledby={titreRegistre}>
      <h2 id={titreRegistre} className="swot-registry-title">
        Registre complet des analyses SWOT
      </h2>
      {children}
    </section>
  );

  if (verre) {
    // Données déjà chargées : l'analyse affichée, sinon les fiches lues par le registre. Aucune requête de plus.
    const donneesAnalyse = (ref: string) =>
      object && ref === choisi?.ref ? object.data : objects.find((o) => referenceSwot(o) === ref)?.data;
    const rail = processus.map((p) => {
      const affiche = p.ref === process?.ref;
      // Processus affiché : ses analyses (fiche et relations) ; autres : rattachements connus par sa carte, sinon inconnus.
      const choixDuProcessus =
        affiche && (!liens.isPending || p.rattaches) ? choix : p.rattaches ? choixSwot(p.rattaches, [], commun) : null;
      // Processus affiché, fiches lues : quadrants renseignés par les fiches ou par l'analyse affichée (ADR 0116). Autres
      // processus : synthèse groupée (fiches et lignes saisies de leurs analyses), sinon les analyses connues.
      const resume = affiche ? undefined : pastillesSynthese(synthese.data, p.ref);
      const indicateur =
        affiche && fiches.data && (elementsDesFiches.length || choixDuProcessus?.length)
          ? { type: 'pastilles' as const, pastilles: pastillesFiches(elementsDesFiches, object?.data) }
          : resume
            ? { type: 'pastilles' as const, pastilles: resume, synthese: true }
            : indicateurRail(choixDuProcessus, affiche ? choisi?.ref : undefined, donneesAnalyse);
      return { ref: p.ref, code: codeProcessus(p.id), nom: p.name, type: p.family, indicateur };
    });
    // En-tête de la matrice, sur une ligne : dans sa surface quand une analyse est affichée, au-dessus du message sinon.
    const entete = (
      <header className="swotc-entete">
        <div className="swotc-identite">
          <span className="swotc-surtitre">
            {process ? [code, process.family].filter(Boolean).join(' · ') : 'Analyses du registre'}
          </span>
          <h2>{process?.name ?? 'Toutes les analyses accessibles'}</h2>
          {process && (
            <span className="swotc-pilote">{process.owner ? `Pilote : ${process.owner}` : 'Pilote non renseigné'}</span>
          )}
        </div>
        <div className="swotc-entete-actions">
          {process && (
            <button type="button" className="swot-button" onClick={() => setResume(true)}>
              Résumé du processus
            </button>
          )}
          {choix.length > 1 && (
            <Select
              allowDeselect={false}
              searchable
              className="swotc-choix-analyse"
              aria-label="Analyse affichée"
              value={choisi?.ref ?? null}
              onChange={(v) => regler('analyse', v)}
              data={choix.map((c) => ({ value: c.ref, label: c.name }))}
            />
          )}
          {object && (
            <Menu position="bottom-end" width={260} returnFocus={false}>
              <Menu.Target>
                <button
                  ref={menuAnalyse}
                  type="button"
                  className="swot-button"
                  aria-label="Actions de l’analyse"
                  title="Actions de l’analyse"
                  disabled={ligne.enCours}
                >
                  <svg width="20" height="18" viewBox="0 0 20 18" fill="currentColor" aria-hidden="true">
                    <circle cx="4" cy="9" r="1.6" />
                    <circle cx="10" cy="9" r="1.6" />
                    <circle cx="16" cy="9" r="1.6" />
                  </svg>
                </button>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item onClick={() => actionAnalyse(object, 'identite')}>
                  {writable && object.data.status !== 'closed'
                    ? 'Modifier le nom et le responsable'
                    : 'Nom et responsable'}
                </Menu.Item>
                <Menu.Item onClick={() => actionAnalyse(object, 'liens')}>Liens et justificatifs</Menu.Item>
                <Menu.Item onClick={() => actionAnalyse(object, 'historique')}>Historique</Menu.Item>
                {peutArchiver && !object.id.startsWith('legacy:') && (
                  <>
                    <Menu.Divider />
                    <Menu.Item color="red" onClick={() => actionAnalyse(object, 'archiver')}>
                      Archiver l’analyse
                    </Menu.Item>
                  </>
                )}
              </Menu.Dropdown>
            </Menu>
          )}
        </div>
      </header>
    );
    return (
      <>
        <section
          className="swot-studio swotc"
          aria-label="Matrice SWOT par processus"
          data-motion={anime ? 'on' : 'off'}
        >
          <div className="swotc-grille" ref={grille}>
            <RailProcessus
              processus={rail}
              actif={process?.ref ?? REGISTRE}
              onChoisir={(ref) => regler('processus', ref, 'analyse')}
            />
            <div className="swotc-centre swot-vue">
              {!vueMatrice && entete}
              <ErrorAlert error={erreur} />
              {attente}
              {vueMatrice && (
                <section className="swot-matrix-wrap" aria-label={`Matrice SWOT ${object?.name ?? code}`}>
                  <div className="swot-matrix-surface">
                    {entete}
                    {planSwot()}
                    {piedMatrice(object, true)}
                  </div>
                </section>
              )}
            </div>
            <ColonneAnalyses
              titre={process ? 'Les analyses de ce processus' : 'Les analyses chargées'}
              analyses={choix.map((c) => ({ ref: c.ref, nom: c.name, detail: detailAnalyse(donneesAnalyse(c.ref)) }))}
              affichee={object ? choisi?.ref : undefined}
              onChoisir={(ref) => regler('analyse', ref)}
              onDecisions={object ? () => onHistory(object) : undefined}
              total={total}
              onRegistre={parcourir}
            />
          </div>
          {fenetres}
        </section>
        <Modal
          opened={registreOuvert}
          onClose={() => setRegistreOuvert(false)}
          size="80%"
          title="Analyses SWOT"
          keepMounted
        >
          {children}
        </Modal>
      </>
    );
  }

  return (
    <>
      <section
        className="swot-studio swot-vue"
        aria-label="Matrice SWOT par processus"
        data-motion={anime ? 'on' : 'off'}
      >
        {writable && (
          <Group justify="flex-end" className="swot-commandes">
            <Button onClick={onCreate} leftSection={<Icone nom="plus" />}>
              Ajouter une analyse SWOT
            </Button>
          </Group>
        )}
        <div className="swot-process-hero">
          <div className="swot-hero-identity">
            <span className="swot-hero-symbol">
              <Icone nom="tree" />
              <small>{code}</small>
            </span>
            <div>
              <div className="swot-hero-eyebrow">
                {process ? 'Processus rattaché' : 'Analyses du registre'}
                {process?.family && <> · {process.family}</>}
              </div>
              <h2>{process?.name ?? 'Toutes les analyses accessibles'}</h2>
              <div className="swot-hero-meta">
                {process && (
                  <span>
                    <Icone nom="people" />
                    {process.owner ? `Pilote : ${process.owner}` : 'Pilote non renseigné'}
                  </span>
                )}
                <span>
                  <Icone nom="link" />
                  {chargement
                    ? 'Chargement…'
                    : erreur
                      ? 'Lecture partielle'
                      : `${choix.length} analyse${choix.length > 1 ? 's' : ''} ${process ? 'SWOT' : 'chargée' + (choix.length > 1 ? 's' : '')}`}
                </span>
              </div>
            </div>
          </div>
          <div className="swot-hero-picker">
            <Select
              allowDeselect={false}
              searchable
              label="Choisir un processus"
              value={process?.ref ?? REGISTRE}
              onChange={(v) => regler('processus', v, 'analyse')}
              data={[
                ...processus.map((p) => ({ value: p.ref, label: `${codeProcessus(p.id)} · ${p.name}` })),
                { value: REGISTRE, label: 'Analyses du registre' },
              ]}
              description={
                process
                  ? 'Ses analyses SWOT sont regroupées dans cette vue.'
                  : 'Le registre complet, plus bas, conserve sa recherche et sa pagination.'
              }
            />
          </div>
        </div>
        <ErrorAlert error={erreur} />
        {choix.length > 1 && (
          <Select
            allowDeselect={false}
            searchable
            className="swot-analysis-picker"
            label="Analyse affichée"
            value={choisi?.ref ?? null}
            onChange={(v) => regler('analyse', v)}
            data={choix.map((c) => ({ value: c.ref, label: c.name }))}
          />
        )}
        {attente}
        {object && (
          <>
            <section className="swot-matrix-wrap" aria-label={`Matrice SWOT ${object.name}`}>
              <div className="swot-matrix-surface">
                <header className="swot-matrix-toolbar">
                  <div className="swot-matrix-heading">
                    <span className="swot-tile-icon swot-blue">
                      <Icone nom="layers" />
                    </span>
                    <div>
                      <h2>Analyse SWOT · {object.name}</h2>
                      <p>{metaAnalyse(object)}</p>
                    </div>
                  </div>
                  <div className="swot-matrix-actions">
                    <button
                      type="button"
                      className="swot-button"
                      onClick={(event) => ouvrirFiche(object, event.currentTarget)}
                    >
                      <Icone nom="edit" />
                      Ouvrir la fiche
                    </button>
                  </div>
                </header>
                {planSwot()}
                {piedMatrice(object)}
              </div>
            </section>
            <div className="swot-analysis-strip">
              <span className="swot-tile-icon">
                <Icone nom="layers" />
              </span>
              <div className="swot-strip-title">
                <h2>{process ? 'Les analyses de ce processus' : 'Le registre des analyses'}</h2>
                <p>
                  {object.name}
                  {dateSwot(object.data.date) && ` · ${dateSwot(object.data.date)}`}
                  {txt(object.data.author) && ` · ${txt(object.data.author)}`}
                </p>
              </div>
              <button type="button" className="swot-button" onClick={parcourir}>
                Parcourir le registre <Icone nom="arrow" />
              </button>
              <button type="button" className="swot-button" onClick={() => onHistory(object)}>
                <Icone nom="history" />
                Décisions et réalisations
              </button>
            </div>
          </>
        )}
        {fenetres}
      </section>
      {registreComplet}
    </>
  );
}
