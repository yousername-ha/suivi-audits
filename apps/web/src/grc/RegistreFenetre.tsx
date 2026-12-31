/* Registres en fenêtre des pages Actions > Tâches récurrentes et Actions > Plan d'actions (demandes du RSSI du 16/12/2026 :
   la liste des fiches quitte la page pour un bouton de la barre d'outils, puis « un vrai registre, soigné », puis
   « Registre d'action contient la liste des registres d'action et pas les actions elles-mêmes. Un registre contient des
   actions : je crée un registre "Audit interne", j'y mets les actions que j'estime être pour l'audit interne »).
   Fenêtre à deux niveaux, à hauteur stable :
   - niveau 1, les registres de la famille (plans d'actions, registres de tâches récurrentes) qui portent le périmètre
     affiché : nombre d'éléments, retards, avancement ou tenue, périmètres ; recherche, tri, « Archivés », création ;
   - niveau 2, le contenu d'un registre : le tableau des fiches (onglets comptés, recherche, tri, liseré des retards),
     l'ajout dans ce registre, le déplacement d'une fiche vers un autre registre et le lien vers sa gestion.
   Lectures : la liste des registres (GET /api/registres, famille et périmètre), et les fiches du périmètre avec les mêmes
   clés de cache que la page, toutes pages lues, rangées par registre (`registreId`). Aucun changement d'API. Ouvrir une
   fiche ou en ajouter une ferme la fenêtre ; elle se rouvre sur le registre quitté.
   Habillage : packages/ui/src/verre-registre.css, porté par la classe « registre-verre » posée sur la fenêtre elle-même
   (même rendu sur les deux pages). CSP stricte (ADR 0006) : composants Mantine, lockScroll={false}, aucun style en ligne ;
   la teinte double toujours un texte écrit. L'affichage suit `peut`/`peutCreer` ; l'API reste seule juge. */
import { ActionIcon, Button, Menu, Modal, Switch, Text, TextInput, VisuallyHidden } from '@mantine/core';
import {
  STATUT_PLAN_REGISTRE_LABELS,
  pluriel,
  pourcentage,
  type BusinessPolicy,
  type GrcObject,
  type RegistreDto,
  type RegistreKind,
  type ResponsablesProposables,
} from '@suivi/shared';
import {
  useInfiniteQuery,
  useQueries,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type UseInfiniteQueryResult,
} from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import { Link } from 'react-router';
import { get } from '../api';
import { ErrorAlert } from '../components/common';
import { libelleDesignation, useProposables } from '../components/selecteurs';
import { ficheCliquable } from '../fiche-cliquable';
import { DeplacerElement, peutEtreDeplace } from '../registres/Deplacement';
import { NouveauRegistre } from '../registres/NouveauRegistre';
import { useCan } from '../session';
import { MiniBarre } from '../vulnerabilites/Vocabulaire';
import {
  ONGLETS_ACTIONS,
  ONGLETS_SERIES,
  ariaSort,
  ligneAction,
  ligneRegistre,
  ligneSerie,
  parRegistre,
  triSuivant,
  vueActions,
  vueRegistres,
  vueSeries,
  type CleTriAction,
  type CleTriRegistre,
  type CleTriSerie,
  type LigneAction,
  type LigneRegistre,
  type LigneSerie,
  type OngletAction,
  type OngletSerie,
  type Tri,
} from './registre-fiches';
import { dateCourte } from './Timeline';
import { EtatTache, ResultatTache } from './TimelineCommun';
import { LIBELLES_ECHEANCE, syntheseSerie, type EtatEcheance } from './taches-recurrentes';
import { jour, rythmeSerie } from './timeline-calendrier';

type Page = { items: GrcObject[]; total: number; nextOffset: number | null };

/* ---------- Cellules ---------- */

/** Pastille contournée de l'état d'une échéance (texte écrit, contour teinté). */
export function PastilleEcheance({ etat }: { etat: EtatEcheance }) {
  return (
    <span className="reg-pastille" data-etat={etat}>
      {LIBELLES_ECHEANCE[etat]}
    </span>
  );
}

const dateDe = (n: number) => dateCourte(jour(new Date(n).toISOString()), new Date().getUTCFullYear());

/** Cellule « Prochaine échéance » : date courte et pastille d'état ; « — » sans occurrence ouverte chargée. */
export function CelluleEcheance({ prochaine }: { prochaine: { echeance: number; etat: EtatEcheance } | null }) {
  if (!prochaine) return <span className="reg-sans">—</span>;
  return (
    <span className="reg-echeance">
      <span className="reg-echeance__date">{dateDe(prochaine.echeance)}</span>
      <PastilleEcheance etat={prochaine.etat} />
    </span>
  );
}

/** Cellule « Tenue » : pourcentage réalisé et mini-barre ; nombres complets pour les lecteurs d'écran. */
export function CelluleTenue({ ok, ko }: { ok: number; ko: number }) {
  const n = ok + ko;
  if (!n) return <span className="reg-sans">—</span>;
  return (
    <span className="reg-tenue">
      <MiniBarre valeur={ok} max={n} teinte={ko > ok ? 'rose' : 'cyan'}>
        {pourcentage(Math.round((ok / n) * 100))}
      </MiniBarre>
      <VisuallyHidden>
        {pluriel(ok, 'réalisée')} sur {pluriel(n, 'résultat', 'résultats')}
      </VisuallyHidden>
    </span>
  );
}

/** Cellule « Avancement » d'un plan d'actions : part des actions terminées et mini-barre ; nombres complets lus. */
function CelluleAvancement({ fait, total }: { fait: number; total: number }) {
  return (
    <span className="reg-tenue">
      <MiniBarre valeur={fait} max={total} teinte="cyan">
        {pourcentage(Math.round((fait / total) * 100))}
      </MiniBarre>
      <VisuallyHidden>
        {pluriel(fait, 'action terminée', 'actions terminées')} sur {total}
      </VisuallyHidden>
    </span>
  );
}

/* ---------- Pièces communes ---------- */

/** Enchaîne la lecture des pages tant qu'il en reste (arrêt sur erreur). Une lecture inactive compte comme lue. */
function useToutesLesPages(q: UseInfiniteQueryResult<InfiniteData<Page>>, actif = true) {
  const { hasNextPage, isFetchingNextPage, isError, fetchNextPage } = q;
  const lues = q.data?.pages.length ?? 0;
  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage && !isError) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, isError, fetchNextPage, lues]);
  const items = useMemo(() => q.data?.pages.flatMap((p) => p.items) ?? [], [q.data]);
  return { items, total: q.data?.pages[0]?.total ?? 0, complet: !actif || (!!q.data && !hasNextPage) };
}

function EnTeteTriable<C extends string>({
  cle,
  tri,
  setTri,
  children,
  className,
}: {
  cle: C;
  tri: Tri<C> | null;
  setTri: (t: Tri<C>) => void;
  children: ReactNode;
  className?: string;
}) {
  const actif = tri?.cle === cle;
  return (
    <th scope="col" aria-sort={ariaSort(tri, cle)} className={className}>
      <button type="button" className="registre-verre__tri" onClick={() => setTri(triSuivant(tri, cle))}>
        {children}
        <span aria-hidden="true" className="registre-verre__fleche" data-actif={actif ? '' : undefined}>
          {actif ? (tri.sens === 'asc' ? '↑' : '↓') : '↕'}
        </span>
      </button>
    </th>
  );
}

function BoutonPlus({ objet, children }: { objet: { name: string }; children: ReactNode }) {
  return (
    <Menu position="bottom-end">
      <Menu.Target>
        <ActionIcon
          variant="subtle"
          className="registre-verre__plus"
          aria-label={'Autres actions pour ' + objet.name}
          title="Autres actions"
        >
          <span aria-hidden="true">⋯</span>
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>{children}</Menu.Dropdown>
    </Menu>
  );
}

function AutresActions({
  objet,
  onOpen,
  onRelation,
  onDeplacer,
}: {
  objet: GrcObject;
  onOpen: (o: GrcObject) => void;
  onRelation: (ref: string) => void;
  /** Déplacement vers un autre registre, proposé avec le droit de gérer le registre (l'API décide). */
  onDeplacer?: (o: GrcObject) => void;
}) {
  // Une fiche historique est désignée par sa référence d'origine ; une fiche native, par « object: ».
  const ref = objet.id.startsWith('legacy:') ? objet.id : 'object:' + objet.id;
  return (
    <BoutonPlus objet={objet}>
      <Menu.Item onClick={() => onOpen(objet)}>Ouvrir la fiche</Menu.Item>
      <Menu.Item onClick={() => onRelation(ref)}>Liens et preuves</Menu.Item>
      {onDeplacer && <Menu.Item onClick={() => onDeplacer(objet)}>Déplacer vers un autre registre</Menu.Item>}
    </BoutonPlus>
  );
}

function IconeRecherche() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" strokeLinecap="round" />
    </svg>
  );
}

interface EtatVide {
  titre: string;
  texte?: string;
  action?: ReactNode;
}

/** Cadre commun : synthèse, barre (recherche, onglets, bascule, ajout), tableau ou état vide, pied. */
function CadreRegistre<O extends string>({
  synthese,
  recherche,
  setRecherche,
  libelleRecherche = 'Rechercher dans le registre',
  placeholder,
  onglets,
  onglet,
  setOnglet,
  comptes,
  bascule,
  ajout,
  erreur,
  chargement,
  vide,
  affichees,
  base,
  effacer,
  filtreActif,
  aucun = {
    titre: 'Aucune fiche ne correspond',
    texte: 'Aucune fiche du registre ne correspond à la recherche et aux filtres choisis.',
  },
  pied = (n, m) => `${n} affichée${n > 1 ? 's' : ''} sur ${m}`,
  rechercheRef,
  children,
}: {
  synthese: string | null;
  recherche: string;
  setRecherche: (v: string) => void;
  libelleRecherche?: string;
  placeholder: string;
  onglets?: readonly { cle: O; libelle: string }[];
  onglet?: O;
  setOnglet?: (o: O) => void;
  comptes?: Record<O, number> | null;
  bascule?: ReactNode;
  ajout?: ReactNode;
  erreur: unknown;
  /** Texte de lecture en cours (pages enchaînées), ou null une fois tout lu. */
  chargement: string | null;
  /** Rien à montrer (tout lu, aucune ligne) : titre, explication et commande. */
  vide: EtatVide | null;
  affichees: number;
  base: number;
  effacer: () => void;
  filtreActif: boolean;
  /** État « rien ne correspond » (recherche ou filtres). */
  aucun?: { titre: string; texte: string };
  pied?: (affichees: number, base: number) => string;
  rechercheRef?: Ref<HTMLInputElement>;
  children: ReactNode;
}) {
  const lu = chargement === null;
  return (
    <>
      <p className="registre-verre__synthese" aria-live="polite">
        {synthese ?? chargement ?? '—'}
      </p>
      <div className="registre-verre__barre">
        <TextInput
          ref={rechercheRef}
          data-autofocus
          className="registre-verre__recherche"
          aria-label={libelleRecherche}
          placeholder={placeholder}
          leftSection={<IconeRecherche />}
          value={recherche}
          onChange={(e) => setRecherche(e.currentTarget.value)}
        />
        {onglets && setOnglet && (
          <div className="registre-verre__onglets" role="group" aria-label="Filtrer le registre">
            {onglets.map((o) => (
              <button
                key={o.cle}
                type="button"
                className="registre-verre__onglet"
                aria-pressed={onglet === o.cle}
                onClick={() => setOnglet(o.cle)}
              >
                {o.libelle}
                <span className="registre-verre__compte">{comptes ? comptes[o.cle] : '…'}</span>
              </button>
            ))}
          </div>
        )}
        {bascule}
        {/* Vide : la commande d'ajout passe au centre, sous l'explication (un seul bouton). */}
        {ajout && !vide?.action && <div className="registre-verre__ajout">{ajout}</div>}
      </div>
      <ErrorAlert error={erreur} />
      <div className="registre-verre__defilement" aria-busy={!lu || undefined}>
        {vide ? (
          <div className="registre-verre__vide">
            <p className="registre-verre__vide-titre">{vide.titre}</p>
            {vide.texte && <p className="registre-verre__vide-texte">{vide.texte}</p>}
            {vide.action}
          </div>
        ) : lu && !affichees && filtreActif ? (
          <div className="registre-verre__vide">
            <p className="registre-verre__vide-titre">{aucun.titre}</p>
            <p className="registre-verre__vide-texte">{aucun.texte}</p>
            <Button variant="default" className="registre-verre__effacer" onClick={effacer}>
              Effacer la recherche et les filtres
            </Button>
          </div>
        ) : (
          children
        )}
      </div>
      <p className="registre-verre__pied">{lu ? pied(affichees, base) : chargement}</p>
    </>
  );
}

/* ---------- Fiches du périmètre, rangées par registre ---------- */

interface Fiches {
  actions: LigneAction[];
  series: LigneSerie[];
  complet: boolean;
  erreur: unknown;
  /** Texte de lecture en cours, null une fois tout lu (ou en erreur). */
  chargement: string | null;
}

/** Fiches du périmètre affiché : actions (et occurrences), puis séries pour les tâches récurrentes. Mêmes lectures et
    mêmes clés de cache que la page (Tasks, Timeline) : aucune requête de plus quand la page les a déjà faites. */
function useFiches(series: boolean, smsi: string, policy: BusinessPolicy): Fiches {
  const actionsQ = useInfiniteQuery({
    queryKey: ['grc', smsi, 'tasks-all', '', null, null],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      get<Page>(`/api/grc/${smsi}/tasks?${new URLSearchParams({ search: '', offset: String(pageParam) })}`),
    getNextPageParam: (p) => p.nextOffset ?? undefined,
  });
  const seriesQ = useInfiniteQuery({
    queryKey: ['grc', smsi, 'objects', 'task_series', ''],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => get<Page>(`/api/grc/${smsi}/objects?kind=task_series&search=&offset=${pageParam}`),
    getNextPageParam: (p) => p.nextOffset ?? undefined,
    enabled: series,
  });
  const act = useToutesLesPages(actionsQ);
  const ser = useToutesLesPages(seriesQ, series);
  const proposables = useProposables(smsi);
  const complet = act.complet && ser.complet;
  const actions = useMemo(() => {
    const maintenant = Date.now();
    // Dans un registre, l'origine (le registre lui-même) n'a pas à être répétée : la description la remplace.
    return act.items.map((o) => ligneAction(o, policy, maintenant, null, libelleDesignation(o.data, proposables.data)));
  }, [act.items, policy, proposables.data]);
  const lignesSeries = useMemo(() => {
    if (!series) return [];
    const maintenant = Date.now();
    return ser.items.map((o) =>
      ligneSerie(
        o,
        syntheseSerie(o.id, act.items, policy, maintenant),
        rythmeSerie(o),
        libelleDesignation(o.data, proposables.data),
      ),
    );
  }, [series, ser.items, act.items, policy, proposables.data]);
  const erreur = actionsQ.error ?? seriesQ.error;
  return {
    actions,
    series: lignesSeries,
    complet,
    erreur,
    chargement:
      complet || erreur
        ? null
        : `Lecture des fiches : ${act.items.length + ser.items.length} sur ${act.total + ser.total || '…'}`,
  };
}

/* ---------- Niveau 1 : les registres de la famille ---------- */

const TITRES: Record<'plan_actions' | 'recurrences', string> = {
  plan_actions: 'Registres d’actions',
  recurrences: 'Registres de tâches récurrentes',
};

/** Pastilles d'un registre : statut du plan, « Par défaut », « Restreint », « Archivé » (texte écrit, contour teinté). */
function PastillesRegistre({ r, statut = false }: { r: RegistreDto; statut?: boolean }) {
  return (
    <>
      {statut && r.kind === 'plan_actions' && (
        <span
          className="reg-pastille"
          data-teinte={r.statut === 'en_cours' ? 'bleu' : r.statut === 'termine' ? 'cyan' : 'gris'}
        >
          {STATUT_PLAN_REGISTRE_LABELS[r.statut]}
        </span>
      )}
      {r.parDefaut && (
        <span className="reg-pastille" data-teinte="gris">
          Par défaut
        </span>
      )}
      {r.restreint && (
        <span className="reg-pastille" data-teinte="jaune">
          Restreint
        </span>
      )}
      {r.archived && (
        <span className="reg-pastille" data-teinte="gris">
          Archivé
        </span>
      )}
    </>
  );
}

function ListeDesRegistres({
  famille,
  smsi,
  fiches,
  onEntrer,
  onCreer,
  rechercheRef,
}: {
  famille: 'plan_actions' | 'recurrences';
  smsi: string;
  fiches: Fiches;
  onEntrer: (r: RegistreDto) => void;
  onCreer: (() => void) | null;
  rechercheRef: Ref<HTMLInputElement>;
}) {
  const [recherche, setRecherche] = useState(''),
    [archives, setArchives] = useState(false),
    [tri, setTri] = useState<Tri<CleTriRegistre> | null>(null);
  const plan = famille === 'plan_actions';
  const liste = useQuery({
    queryKey: ['registres', 'fenetre', famille, smsi, archives],
    queryFn: () =>
      get<{ items: RegistreDto[] }>(
        `/api/registres?${new URLSearchParams({ kind: famille, perimetre: smsi, archives: String(archives) })}`,
      ),
  });
  const registres = liste.data?.items;
  const contenus = useMemo(
    () =>
      parRegistre<{ objet: GrcObject; retard: boolean; ok?: number; ko?: number }>(
        plan ? fiches.actions : fiches.series,
      ),
    [plan, fiches.actions, fiches.series],
  );
  const responsables = useResponsablesPlans(registres ?? []);
  const toutes = (registres ?? []).map((r) =>
    ligneRegistre(r, fiches.complet ? (contenus.get(r.id) ?? []) : null, responsables.get(r.id) ?? '—'),
  );
  const lignes = vueRegistres(toutes, { recherche, tri });
  const elements = toutes.reduce((n, l) => n + l.elements, 0);
  const retards = toutes.reduce((n, l) => n + (l.retard ?? 0), 0);
  const unite = plan ? (['action', 'actions'] as const) : (['tâche', 'tâches'] as const);
  const creer = onCreer && (
    <Button className="registre-verre__bouton-ajout" onClick={onCreer}>
      Créer un registre
    </Button>
  );
  return (
    <CadreRegistre
      synthese={
        registres
          ? `${pluriel(registres.length, 'registre')} · ${pluriel(elements, unite[0], unite[1])}` +
            (fiches.complet ? ` · ${retards} en retard` : '')
          : null
      }
      recherche={recherche}
      setRecherche={setRecherche}
      libelleRecherche="Rechercher un registre"
      placeholder="Rechercher un registre, un responsable, un périmètre…"
      bascule={
        <Switch
          className="registre-verre__bascule"
          checked={archives}
          onChange={(e) => setArchives(e.currentTarget.checked)}
          label="Archivés"
        />
      }
      ajout={creer}
      erreur={liste.error ?? fiches.erreur}
      chargement={registres || liste.isError ? null : 'Lecture des registres…'}
      vide={
        registres && !registres.length
          ? {
              titre: 'Aucun registre',
              texte: plan
                ? 'Créez un registre pour y rassembler des actions (par exemple « Audit interne »).'
                : 'Créez un registre pour y rassembler des tâches récurrentes.',
              action: creer,
            }
          : null
      }
      affichees={lignes.length}
      base={toutes.length}
      effacer={() => setRecherche('')}
      filtreActif={!!recherche.trim()}
      aucun={{ titre: 'Aucun registre ne correspond', texte: 'Aucun registre ne correspond à la recherche.' }}
      pied={(n, m) => `${n} affiché${n > 1 ? 's' : ''} sur ${m}`}
      rechercheRef={rechercheRef}
    >
      {!!lignes.length && (
        <table className="registre-verre__table" aria-label={TITRES[famille]} data-registre="registres">
          <thead>
            <tr>
              <EnTeteTriable cle="nom" tri={tri} setTri={setTri} className="registre-verre__col-nom">
                Registre
              </EnTeteTriable>
              {plan && <th scope="col">Statut</th>}
              {plan && <th scope="col">Responsable</th>}
              <EnTeteTriable cle="elements" tri={tri} setTri={setTri} className="registre-verre__nombre">
                {plan ? 'Actions' : 'Tâches'}
              </EnTeteTriable>
              <EnTeteTriable cle="retard" tri={tri} setTri={setTri}>
                En retard
              </EnTeteTriable>
              <EnTeteTriable cle="avancement" tri={tri} setTri={setTri}>
                {plan ? 'Avancement' : 'Tenue'}
              </EnTeteTriable>
              <th scope="col">Périmètres</th>
              <th scope="col">
                <VisuallyHidden>Commandes</VisuallyHidden>
              </th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((l) => (
              <LigneRegistreVue key={l.registre.id} l={l} plan={plan} onEntrer={onEntrer} />
            ))}
          </tbody>
        </table>
      )}
    </CadreRegistre>
  );
}

/** Responsables des plans d'actions listés, lus dans l'annuaire de leur périmètre de référence (comme la fiche du
    registre) : une lecture par périmètre, même clé de cache que les sélecteurs. */
function useResponsablesPlans(registres: RegistreDto[]): Map<string, string> {
  const avecResponsable = registres.filter((r) => r.kind === 'plan_actions' && r.responsable);
  const references = [...new Set(avecResponsable.map((r) => r.referenceId))];
  const annuaires = useQueries({
    queries: references.map((smsi) => ({
      queryKey: ['grc', smsi, 'responsables'],
      queryFn: () => get<ResponsablesProposables>(`/api/grc/${smsi}/responsables`),
    })),
  });
  return new Map(
    avecResponsable.map((r) => [
      r.id,
      libelleDesignation({ responsable: r.responsable }, annuaires[references.indexOf(r.referenceId)]?.data),
    ]),
  );
}

function LigneRegistreVue({
  l,
  plan,
  onEntrer,
}: {
  l: LigneRegistre;
  plan: boolean;
  onEntrer: (r: RegistreDto) => void;
}) {
  const r = l.registre;
  return (
    <tr {...ficheCliquable(() => onEntrer(r), `Ouvrir le registre ${r.name}`)} data-retard={l.retard ? '' : undefined}>
      <td className="registre-verre__col-nom">
        <span className="registre-verre__nom">
          <span className="registre-verre__titre">{r.name}</span>
          <PastillesRegistre r={r} />
        </span>
        {l.description && <span className="registre-verre__sous-titre">{l.description}</span>}
      </td>
      {plan && (
        <td>
          <span className="registre-verre__nom">
            <PastillesRegistre r={{ ...r, parDefaut: false, restreint: false, archived: false }} statut />
          </span>
        </td>
      )}
      {plan && <td className="registre-verre__gris">{l.responsable}</td>}
      <td className="registre-verre__nombre">{l.elements}</td>
      <td>
        {l.retard === null ? (
          <span className="reg-sans">…</span>
        ) : l.retard ? (
          <span className="reg-pastille" data-etat="retard">
            {l.retard} en retard
          </span>
        ) : (
          <span className="reg-sans">Aucun</span>
        )}
      </td>
      <td>
        {!l.avancement ? (
          <span className="reg-sans">—</span>
        ) : plan ? (
          <CelluleAvancement fait={l.avancement.fait} total={l.avancement.total} />
        ) : (
          <CelluleTenue ok={l.avancement.fait} ko={l.avancement.total - l.avancement.fait} />
        )}
      </td>
      <td className="registre-verre__gris registre-verre__perimetres">{l.perimetres || '—'}</td>
      <td className="registre-verre__col-commandes">
        <BoutonPlus objet={r}>
          <Menu.Item onClick={() => onEntrer(r)}>Ouvrir le registre</Menu.Item>
          <Menu.Item component={Link} to={`/registres/${r.id}`}>
            Gérer le registre
          </Menu.Item>
        </BoutonPlus>
      </td>
    </tr>
  );
}

/* ---------- Niveau 2 : le contenu d'un registre ---------- */

function EnteteRegistre({
  r,
  onRetour,
  titreRef,
}: {
  r: RegistreDto;
  onRetour: () => void;
  titreRef: Ref<HTMLHeadingElement>;
}) {
  return (
    <div className="registre-verre__tete">
      <nav aria-label="Fil d’Ariane" className="registre-verre__fil">
        <button type="button" className="registre-verre__retour" onClick={onRetour}>
          <span aria-hidden="true">←</span> Registres
        </button>
      </nav>
      <div className="registre-verre__tete-ligne">
        <div className="registre-verre__tete-texte">
          <h3 className="registre-verre__nom-registre" ref={titreRef} tabIndex={-1}>
            {r.name}
          </h3>
          <span className="registre-verre__nom">
            <PastillesRegistre r={r} statut />
          </span>
        </div>
        <Link to={`/registres/${r.id}`} className="registre-verre__gerer">
          Gérer le registre
        </Link>
      </div>
      {r.description.trim() && <p className="registre-verre__description">{r.description}</p>}
    </div>
  );
}

function ContenuActions({
  r,
  fiches,
  policy,
  onOpen,
  onRelation,
  onDeplacer,
  ajout,
}: {
  r: RegistreDto;
  fiches: Fiches;
  policy: BusinessPolicy;
  onOpen: (o: GrcObject) => void;
  onRelation: (ref: string) => void;
  onDeplacer: ((o: GrcObject) => void) | null;
  ajout: ReactNode;
}) {
  const [recherche, setRecherche] = useState(''),
    [onglet, setOnglet] = useState<OngletAction>('ouvertes'),
    [tri, setTri] = useState<Tri<CleTriAction> | null>(null);
  const toutes = useMemo(() => fiches.actions.filter((l) => l.objet.registreId === r.id), [fiches.actions, r.id]);
  // Les occurrences de tâches récurrentes vivent dans les registres de tâches récurrentes (registreKindOf) : un plan
  // d'actions n'en contient pas, la bascule « Occurrences récurrentes » n'a plus lieu d'être. Elles seraient montrées.
  const vue = vueActions(toutes, { recherche, onglet, occurrences: true, tri });
  const retards = toutes.filter((l) => l.retard).length;
  return (
    <CadreRegistre
      synthese={fiches.complet ? `${pluriel(toutes.length, 'action')} · ${retards} en retard` : null}
      recherche={recherche}
      setRecherche={setRecherche}
      placeholder="Rechercher une action, un responsable…"
      onglets={ONGLETS_ACTIONS}
      onglet={onglet}
      setOnglet={setOnglet}
      comptes={fiches.complet ? vue.comptes : null}
      ajout={ajout}
      erreur={fiches.erreur}
      chargement={fiches.chargement}
      vide={
        fiches.complet && !toutes.length
          ? {
              titre: 'Ce registre est vide',
              texte:
                'Ajoutez-y une action, ou ouvrez un autre registre et choisissez « Déplacer vers un autre registre » dans le menu d’une action.',
              action: ajout,
            }
          : null
      }
      affichees={vue.lignes.length}
      base={vue.base}
      effacer={() => {
        setRecherche('');
        setOnglet('toutes');
      }}
      filtreActif={!!recherche.trim() || onglet !== 'toutes'}
    >
      {!!vue.lignes.length && (
        <table className="registre-verre__table" aria-label={`Actions du registre ${r.name}`} data-registre="actions">
          <thead>
            <tr>
              <EnTeteTriable cle="nom" tri={tri} setTri={setTri} className="registre-verre__col-nom">
                Action
              </EnTeteTriable>
              <th scope="col">État</th>
              <EnTeteTriable cle="priorite" tri={tri} setTri={setTri}>
                Priorité
              </EnTeteTriable>
              <th scope="col">Responsable</th>
              <EnTeteTriable cle="echeance" tri={tri} setTri={setTri}>
                Échéance
              </EnTeteTriable>
              <th scope="col">
                <VisuallyHidden>Commandes</VisuallyHidden>
              </th>
            </tr>
          </thead>
          <tbody>
            {vue.lignes.map((l) => (
              <LigneActionVue
                key={l.objet.id}
                l={l}
                policy={policy}
                onOpen={onOpen}
                onRelation={onRelation}
                onDeplacer={onDeplacer}
              />
            ))}
          </tbody>
        </table>
      )}
    </CadreRegistre>
  );
}

function LigneActionVue({
  l,
  policy,
  onOpen,
  onRelation,
  onDeplacer,
}: {
  l: LigneAction;
  policy: BusinessPolicy;
  onOpen: (o: GrcObject) => void;
  onRelation: (ref: string) => void;
  onDeplacer: ((o: GrcObject) => void) | null;
}) {
  const o = l.objet;
  return (
    <tr {...ficheCliquable(() => onOpen(o), `Afficher ${o.name}`)} data-retard={l.retard ? '' : undefined}>
      <td className="registre-verre__col-nom">
        <span className="registre-verre__nom">
          <span className="registre-verre__titre">{o.name}</span>
          {l.occurrence && (
            <span className="reg-pastille" data-teinte="bleu">
              Récurrente
            </span>
          )}
        </span>
        {l.sousTitre && <span className="registre-verre__sous-titre">{l.sousTitre}</span>}
      </td>
      <td>
        <span className="registre-verre__etat">
          <EtatTache objet={o} policy={policy} anime={false} />
          <ResultatTache objet={o} />
        </span>
      </td>
      <td>
        <span className="registre-verre__priorite" data-rang={Math.min(l.priorite.rang, 9)}>
          {l.priorite.libelle}
        </span>
      </td>
      <td className="registre-verre__gris">{l.responsable}</td>
      <td>
        {l.echeance === null ? (
          <span className="reg-sans">—</span>
        ) : (
          <span className="reg-echeance">
            <span className="reg-echeance__date">{dateDe(l.echeance)}</span>
            {l.retard && <PastilleEcheance etat="retard" />}
          </span>
        )}
      </td>
      <td className="registre-verre__col-commandes">
        <AutresActions
          objet={o}
          onOpen={onOpen}
          onRelation={onRelation}
          onDeplacer={onDeplacer && peutEtreDeplace(o) ? onDeplacer : undefined}
        />
      </td>
    </tr>
  );
}

function ContenuSeries({
  r,
  fiches,
  onOpen,
  onRelation,
  onDeplacer,
  ajout,
}: {
  r: RegistreDto;
  fiches: Fiches;
  onOpen: (o: GrcObject) => void;
  onRelation: (ref: string) => void;
  onDeplacer: ((o: GrcObject) => void) | null;
  ajout: ReactNode;
}) {
  const [recherche, setRecherche] = useState(''),
    [onglet, setOnglet] = useState<OngletSerie>('toutes'),
    [tri, setTri] = useState<Tri<CleTriSerie> | null>(null);
  const toutes = useMemo(() => fiches.series.filter((l) => l.objet.registreId === r.id), [fiches.series, r.id]);
  const vue = vueSeries(toutes, { recherche, onglet, tri });
  const retards = toutes.filter((l) => l.retard).length;
  return (
    <CadreRegistre
      synthese={fiches.complet ? `${pluriel(toutes.length, 'tâche')} · ${retards} en retard` : null}
      recherche={recherche}
      setRecherche={setRecherche}
      placeholder="Rechercher une tâche, un rythme, un responsable…"
      onglets={ONGLETS_SERIES}
      onglet={onglet}
      setOnglet={setOnglet}
      comptes={fiches.complet ? vue.comptes : null}
      ajout={ajout}
      erreur={fiches.erreur}
      chargement={fiches.chargement}
      vide={
        fiches.complet && !toutes.length
          ? {
              titre: 'Ce registre est vide',
              texte:
                'Ajoutez-y une tâche récurrente, ou ouvrez un autre registre et choisissez « Déplacer vers un autre registre » dans le menu d’une tâche.',
              action: ajout,
            }
          : null
      }
      affichees={vue.lignes.length}
      base={vue.base}
      effacer={() => {
        setRecherche('');
        setOnglet('toutes');
      }}
      filtreActif={!!recherche.trim() || onglet !== 'toutes'}
    >
      {!!vue.lignes.length && (
        <table
          className="registre-verre__table"
          aria-label={`Tâches récurrentes du registre ${r.name}`}
          data-registre="taches"
        >
          <thead>
            <tr>
              <EnTeteTriable cle="nom" tri={tri} setTri={setTri} className="registre-verre__col-nom">
                Tâche
              </EnTeteTriable>
              <th scope="col">Rythme</th>
              <th scope="col">Responsable</th>
              <EnTeteTriable cle="echeance" tri={tri} setTri={setTri}>
                Prochaine échéance
              </EnTeteTriable>
              <EnTeteTriable cle="tenue" tri={tri} setTri={setTri}>
                Tenue
              </EnTeteTriable>
              <th scope="col">
                <VisuallyHidden>Commandes</VisuallyHidden>
              </th>
            </tr>
          </thead>
          <tbody>
            {vue.lignes.map((l) => (
              <LigneSerieVue key={l.objet.id} l={l} onOpen={onOpen} onRelation={onRelation} onDeplacer={onDeplacer} />
            ))}
          </tbody>
        </table>
      )}
    </CadreRegistre>
  );
}

function LigneSerieVue({
  l,
  onOpen,
  onRelation,
  onDeplacer,
}: {
  l: LigneSerie;
  onOpen: (o: GrcObject) => void;
  onRelation: (ref: string) => void;
  onDeplacer: ((o: GrcObject) => void) | null;
}) {
  const o = l.objet;
  return (
    <tr {...ficheCliquable(() => onOpen(o), `Afficher ${o.name}`)} data-retard={l.retard ? '' : undefined}>
      <td className="registre-verre__col-nom">
        <span className="registre-verre__nom">
          <span className="registre-verre__titre">{o.name}</span>
          {l.inactive && (
            <span className="reg-pastille" data-teinte="gris">
              Inactive
            </span>
          )}
        </span>
        {l.description && <span className="registre-verre__sous-titre">{l.description}</span>}
      </td>
      <td className="registre-verre__gris">{l.rythme}</td>
      <td className="registre-verre__gris">{l.responsable}</td>
      <td>
        <CelluleEcheance prochaine={l.prochaine} />
      </td>
      <td>
        <CelluleTenue ok={l.ok} ko={l.ko} />
      </td>
      <td className="registre-verre__col-commandes">
        <AutresActions
          objet={o}
          onOpen={onOpen}
          onRelation={onRelation}
          onDeplacer={onDeplacer && peutEtreDeplace(o) ? onDeplacer : undefined}
        />
      </td>
    </tr>
  );
}

/* ---------- Bouton et fenêtre ---------- */

/** Déplacement d'une fiche vers un autre registre de la même famille : commande existante (aperçu, motif, confirmation). */
function FenetreDeplacement({ objet, onClose }: { objet: GrcObject | null; onClose: () => void }) {
  return (
    <Modal opened={!!objet} onClose={onClose} size="lg" title={objet ? `Déplacer « ${objet.name} »` : 'Déplacer'}>
      {objet && (
        <DeplacerElement
          smsi={objet.smsiId}
          object={objet}
          onDone={onClose}
          siAucun={
            <Text size="sm">
              Aucun autre registre de cette famille que vous gérez ne peut accueillir cette fiche. Créez d’abord un
              registre depuis la liste des registres.
            </Text>
          }
        />
      )}
    </Modal>
  );
}

export function RegistreEnFenetre({
  series,
  smsi,
  policy,
  onOpen,
  onRelation,
  onCreate,
}: {
  /** Vrai : registres de tâches récurrentes (séries) ; faux : plans d'actions. */
  series: boolean;
  smsi: string;
  policy: BusinessPolicy;
  onOpen: (o: GrcObject) => void;
  onRelation: (ref: string) => void;
  /** Création d'une fiche (tâche récurrente ou action) dans le registre ouvert. */
  onCreate: (registreId: string) => void;
}) {
  const [ouvert, setOuvert] = useState(false);
  // Registre ouvert (niveau 2), gardé à la fermeture : la fenêtre se rouvre sur le registre quitté.
  const [courant, setCourant] = useState<RegistreDto | null>(null);
  // Une fenêtre ouverte par-dessus (création d'un registre, déplacement) garde Échap pour elle seule.
  const [dessus, setDessus] = useState(false);
  const famille: RegistreKind = series ? 'recurrences' : 'plan_actions';
  return (
    <>
      <Button variant="default" className="bouton-registre" onClick={() => setOuvert(true)}>
        {series ? 'Registres de tâches' : 'Registres d’actions'}
      </Button>
      <Modal
        opened={ouvert}
        onClose={() => setOuvert(false)}
        title={TITRES[famille]}
        size="84rem"
        lockScroll={false}
        closeOnEscape={!dessus}
        closeButtonProps={{ 'aria-label': 'Fermer le registre' }}
        classNames={{
          root: 'registre-verre',
          content: 'registre-verre__fenetre',
          header: 'registre-verre__entete',
          body: 'registre-verre__corps',
        }}
      >
        <FenetreRegistres
          famille={famille}
          smsi={smsi}
          policy={policy}
          courant={courant}
          setCourant={setCourant}
          setDessus={setDessus}
          fermer={() => setOuvert(false)}
          onOpen={onOpen}
          onRelation={onRelation}
          onCreate={onCreate}
        />
      </Modal>
    </>
  );
}

function FenetreRegistres({
  famille,
  smsi,
  policy,
  courant,
  setCourant,
  setDessus,
  fermer,
  onOpen,
  onRelation,
  onCreate,
}: {
  famille: 'plan_actions' | 'recurrences';
  smsi: string;
  policy: BusinessPolicy;
  courant: RegistreDto | null;
  setCourant: (r: RegistreDto | null) => void;
  setDessus: (v: boolean) => void;
  fermer: () => void;
  onOpen: (o: GrcObject) => void;
  onRelation: (ref: string) => void;
  onCreate: (registreId: string) => void;
}) {
  const can = useCan();
  const qc = useQueryClient();
  const series = famille === 'recurrences';
  const fiches = useFiches(series, smsi, policy);
  const [creation, setCreation] = useState(0);
  const [deplace, setDeplace] = useState<GrcObject | null>(null);
  const rechercheRef = useRef<HTMLInputElement>(null);
  const titreRef = useRef<HTMLHeadingElement>(null);
  const premier = useRef(true);
  useEffect(() => {
    setDessus(creation > 0 || !!deplace);
    return () => setDessus(false);
  }, [creation, deplace, setDessus]);
  // Registre ouvert relu avec la liste (droits, nombres) ; à défaut, la dernière version connue.
  const frais = useQuery({
    queryKey: ['registres', courant?.id],
    queryFn: () => get<RegistreDto>(`/api/registres/${courant!.id}`),
    enabled: !!courant,
  });
  const r = courant ? (frais.data ?? courant) : null;
  // Changement de niveau : le focus suit (titre du registre ouvert, ou recherche des registres au retour).
  useEffect(() => {
    if (premier.current) {
      premier.current = false;
      return;
    }
    if (courant) titreRef.current?.focus();
    else rechercheRef.current?.focus();
  }, [courant?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const puisFermer =
    <T,>(suite: (v: T) => void) =>
    (v: T) => {
      fermer();
      suite(v);
    };
  if (r) {
    // Création dans ce registre : l'éditeur crée dans le périmètre affiché, le registre doit donc l'avoir pour référence
    // (règle du serveur) ; ailleurs, l'ajout se fait depuis la page du périmètre de référence.
    const ajout = r.peutCreer && r.referenceId === smsi && (
      <Button className="registre-verre__bouton-ajout" onClick={() => puisFermer(onCreate)(r.id)}>
        {series ? 'Ajouter une tâche récurrente' : 'Ajouter une action'}
      </Button>
    );
    const onDeplacer = r.peut.gerer && !r.archived ? setDeplace : null;
    const commun = {
      r,
      fiches,
      onOpen: puisFermer(onOpen),
      onRelation: puisFermer(onRelation),
      onDeplacer,
      ajout,
    };
    return (
      <>
        <EnteteRegistre r={r} onRetour={() => setCourant(null)} titreRef={titreRef} />
        {series ? <ContenuSeries {...commun} /> : <ContenuActions {...commun} policy={policy} />}
        <FenetreDeplacement
          objet={deplace}
          onClose={() => {
            setDeplace(null);
            // La ligne d'où l'on vient peut avoir quitté le registre : le focus revient sur son titre.
            setTimeout(() => titreRef.current?.focus(), 0);
          }}
        />
      </>
    );
  }
  return (
    <>
      <ListeDesRegistres
        famille={famille}
        smsi={smsi}
        fiches={fiches}
        onEntrer={setCourant}
        onCreer={can('ecarts', 'modifier') ? () => setCreation((n) => n + 1) : null}
        rechercheRef={rechercheRef}
      />
      {creation > 0 && (
        <NouveauRegistre
          key={creation}
          ouvert
          famille={famille}
          perimetre={smsi}
          onClose={() => setCreation(0)}
          onCree={async (cree) => {
            await qc.invalidateQueries({ queryKey: ['registres'] });
            setCreation(0);
            setCourant(cree);
          }}
        />
      )}
    </>
  );
}
