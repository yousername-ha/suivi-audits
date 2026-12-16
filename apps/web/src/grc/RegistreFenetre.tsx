/* Registre en fenêtre des pages Actions > Tâches récurrentes et Actions > Plan d'actions (demandes du RSSI du 16/12/2026 :
   la liste des fiches quitte la page pour un bouton de la barre d'outils, puis « un vrai registre, soigné »). Fenêtre large
   à hauteur stable : synthèse, recherche, onglets comptés, tableau à en-tête collant, rangées alternées, liseré rose des
   lignes en retard, tri par colonne, pied « N affichées sur M ». Les fiches sont toutes lues (pages enchaînées) pour que
   comptes, filtres et tri portent sur tout le registre ; la recherche et les filtres s'appliquent aux fiches lues. Même
   lecture et même clé de cache que la page : aucun changement d'API. Le registre n'est monté, et ses requêtes lancées,
   qu'à l'ouverture ; ouvrir une fiche ferme la fenêtre (une seule à la fois).
   Habillage : packages/ui/src/verre-registre.css, porté par la classe « registre-verre » posée sur la fenêtre elle-même
   (même rendu sur les deux pages). CSP stricte (ADR 0006) : composants Mantine, lockScroll={false}, aucun style en ligne ;
   la teinte double toujours un texte écrit. */
import { ActionIcon, Button, Menu, Modal, Switch, TextInput, VisuallyHidden } from '@mantine/core';
import { type BusinessPolicy, type GrcObject, type RegistreDto, pluriel, pourcentage } from '@suivi/shared';
import { useInfiniteQuery, useQuery, type UseInfiniteQueryResult, type InfiniteData } from '@tanstack/react-query';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { get } from '../api';
import { ErrorAlert } from '../components/common';
import { libelleDesignation, useProposables } from '../components/selecteurs';
import { ficheCliquable } from '../fiche-cliquable';
import { useCan } from '../session';
import { MiniBarre } from '../vulnerabilites/Vocabulaire';
import {
  ONGLETS_ACTIONS,
  ONGLETS_SERIES,
  ariaSort,
  ligneAction,
  ligneSerie,
  triSuivant,
  vueActions,
  vueSeries,
  type CleTriAction,
  type CleTriSerie,
  type LigneAction,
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

/* ---------- Pièces communes ---------- */

/** Enchaîne la lecture des pages tant qu'il en reste (arrêt sur erreur). */
function useToutesLesPages(q: UseInfiniteQueryResult<InfiniteData<Page>>) {
  const { hasNextPage, isFetchingNextPage, isError, fetchNextPage } = q;
  const lues = q.data?.pages.length ?? 0;
  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage && !isError) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, isError, fetchNextPage, lues]);
  const items = useMemo(() => q.data?.pages.flatMap((p) => p.items) ?? [], [q.data]);
  return { items, total: q.data?.pages[0]?.total ?? 0, complet: !!q.data && !hasNextPage };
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

function AutresActions({
  objet,
  onOpen,
  onRelation,
}: {
  objet: GrcObject;
  onOpen: (o: GrcObject) => void;
  onRelation: (ref: string) => void;
}) {
  // Une fiche historique est désignée par sa référence d'origine ; une fiche native, par « object: ».
  const ref = objet.id.startsWith('legacy:') ? objet.id : 'object:' + objet.id;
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
      <Menu.Dropdown>
        <Menu.Item onClick={() => onOpen(objet)}>Ouvrir la fiche</Menu.Item>
        <Menu.Item onClick={() => onRelation(ref)}>Liens et preuves</Menu.Item>
      </Menu.Dropdown>
    </Menu>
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

/** Cadre commun : synthèse, barre (recherche, onglets, bascule, ajout), tableau ou état vide, pied. */
function CadreRegistre<O extends string>({
  synthese,
  recherche,
  setRecherche,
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
  children,
}: {
  synthese: string | null;
  recherche: string;
  setRecherche: (v: string) => void;
  placeholder: string;
  onglets: readonly { cle: O; libelle: string }[];
  onglet: O;
  setOnglet: (o: O) => void;
  comptes: Record<O, number> | null;
  bascule?: ReactNode;
  ajout?: ReactNode;
  erreur: unknown;
  /** Texte de lecture en cours (pages enchaînées), ou null une fois tout lu. */
  chargement: string | null;
  /** Registre vide (tout lu, aucune fiche). */
  vide: string | null;
  affichees: number;
  base: number;
  effacer: () => void;
  filtreActif: boolean;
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
          data-autofocus
          className="registre-verre__recherche"
          aria-label="Rechercher dans le registre"
          placeholder={placeholder}
          leftSection={<IconeRecherche />}
          value={recherche}
          onChange={(e) => setRecherche(e.currentTarget.value)}
        />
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
        {bascule}
        {ajout && <div className="registre-verre__ajout">{ajout}</div>}
      </div>
      <ErrorAlert error={erreur} />
      <div className="registre-verre__defilement" aria-busy={!lu || undefined}>
        {vide ? (
          <div className="registre-verre__vide">
            <p className="registre-verre__vide-titre">{vide}</p>
          </div>
        ) : lu && !affichees && filtreActif ? (
          <div className="registre-verre__vide">
            <p className="registre-verre__vide-titre">Aucune fiche ne correspond</p>
            <p className="registre-verre__vide-texte">
              Aucune fiche du registre ne correspond à la recherche et aux filtres choisis.
            </p>
            <Button variant="default" className="registre-verre__effacer" onClick={effacer}>
              Effacer la recherche et les filtres
            </Button>
          </div>
        ) : (
          children
        )}
      </div>
      <p className="registre-verre__pied">
        {lu ? `${affichees} affichée${affichees > 1 ? 's' : ''} sur ${base}` : chargement}
      </p>
    </>
  );
}

/* ---------- Registre des actions ---------- */

function RegistreActions({
  smsi,
  policy,
  onOpen,
  onRelation,
  ajout,
}: {
  smsi: string;
  policy: BusinessPolicy;
  onOpen: (o: GrcObject) => void;
  onRelation: (ref: string) => void;
  ajout: ReactNode;
}) {
  const [recherche, setRecherche] = useState(''),
    [onglet, setOnglet] = useState<OngletAction>('ouvertes'),
    [occurrences, setOccurrences] = useState(false),
    [tri, setTri] = useState<Tri<CleTriAction> | null>(null);
  // Même lecture et même clé que la page sans filtre (Tasks) : aucune requête de plus dans ce cas.
  const requete = useInfiniteQuery({
    queryKey: ['grc', smsi, 'tasks-all', '', null, null],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      get<Page>(`/api/grc/${smsi}/tasks?${new URLSearchParams({ search: '', offset: String(pageParam) })}`),
    getNextPageParam: (p) => p.nextOffset ?? undefined,
  });
  const { items, total, complet } = useToutesLesPages(requete);
  const registres = useQuery({
    queryKey: ['registres', 'filtre-taches', smsi],
    queryFn: () => get<{ items: RegistreDto[] }>('/api/registres?archives=false'),
  });
  const proposables = useProposables(smsi);
  const toutes = useMemo(() => {
    const maintenant = Date.now();
    const noms = new Map((registres.data?.items ?? []).map((r) => [r.id, r.name]));
    return items.map((o) =>
      ligneAction(
        o,
        policy,
        maintenant,
        (o.registreId && noms.get(o.registreId)) || null,
        libelleDesignation(o.data, proposables.data),
      ),
    );
  }, [items, policy, registres.data, proposables.data]);
  const vue = vueActions(toutes, { recherche, onglet, occurrences, tri });
  // La synthèse suit la bascule : sans les occurrences, elle ne compte que les actions du plan et dit combien
  // d'occurrences sont à part, pour ne pas annoncer plus de lignes que la liste n'en montre.
  const comptees = occurrences ? toutes : toutes.filter((l) => !l.occurrence);
  const retards = comptees.filter((l) => l.retard).length;
  const aPart = toutes.length - comptees.length;
  const effacer = () => {
    setRecherche('');
    setOnglet('toutes');
    setOccurrences(true);
  };
  return (
    <CadreRegistre
      synthese={
        complet
          ? `${pluriel(comptees.length, 'action')} · ${retards} en retard` +
            (aPart ? ` · ${pluriel(aPart, 'occurrence récurrente', 'occurrences récurrentes')} à part` : '')
          : null
      }
      recherche={recherche}
      setRecherche={setRecherche}
      placeholder="Rechercher une action, une origine, un responsable…"
      onglets={ONGLETS_ACTIONS}
      onglet={onglet}
      setOnglet={setOnglet}
      comptes={complet ? vue.comptes : null}
      bascule={
        <Switch
          className="registre-verre__bascule"
          checked={occurrences}
          onChange={(e) => setOccurrences(e.currentTarget.checked)}
          label={`Occurrences récurrentes (${complet ? vue.occurrences : '…'})`}
        />
      }
      ajout={ajout}
      erreur={requete.error}
      chargement={
        complet || requete.isError ? null : `Lecture du registre : ${items.length} sur ${total || '…'} actions`
      }
      vide={complet && !toutes.length ? 'Aucune action dans ce périmètre.' : null}
      affichees={vue.lignes.length}
      base={vue.base}
      effacer={effacer}
      filtreActif={!!recherche.trim() || onglet !== 'toutes' || !occurrences}
    >
      {!!vue.lignes.length && (
        <table className="registre-verre__table" aria-label="Actions du registre" data-registre="actions">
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
              <LigneActionVue key={l.objet.id} l={l} policy={policy} onOpen={onOpen} onRelation={onRelation} />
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
}: {
  l: LigneAction;
  policy: BusinessPolicy;
  onOpen: (o: GrcObject) => void;
  onRelation: (ref: string) => void;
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
        <AutresActions objet={o} onOpen={onOpen} onRelation={onRelation} />
      </td>
    </tr>
  );
}

/* ---------- Registre des tâches récurrentes (séries) ---------- */

function RegistreTaches({
  smsi,
  policy,
  onOpen,
  onRelation,
  ajout,
}: {
  smsi: string;
  policy: BusinessPolicy | undefined;
  onOpen: (o: GrcObject) => void;
  onRelation: (ref: string) => void;
  ajout: ReactNode;
}) {
  const [recherche, setRecherche] = useState(''),
    [onglet, setOnglet] = useState<OngletSerie>('toutes'),
    [tri, setTri] = useState<Tri<CleTriSerie> | null>(null);
  // Mêmes lectures et mêmes clés que la page (séries de la Timeline, occurrences sans filtre).
  const seriesQ = useInfiniteQuery({
    queryKey: ['grc', smsi, 'objects', 'task_series', ''],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => get<Page>(`/api/grc/${smsi}/objects?kind=task_series&search=&offset=${pageParam}`),
    getNextPageParam: (p) => p.nextOffset ?? undefined,
  });
  const occurrencesQ = useInfiniteQuery({
    queryKey: ['grc', smsi, 'tasks-all', '', null, null],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      get<Page>(`/api/grc/${smsi}/tasks?${new URLSearchParams({ search: '', offset: String(pageParam) })}`),
    getNextPageParam: (p) => p.nextOffset ?? undefined,
  });
  const series = useToutesLesPages(seriesQ);
  const occ = useToutesLesPages(occurrencesQ);
  const proposables = useProposables(smsi);
  const complet = series.complet && occ.complet;
  const toutes = useMemo(() => {
    const maintenant = Date.now();
    return series.items.map((o) =>
      ligneSerie(
        o,
        policy ? syntheseSerie(o.id, occ.items, policy, maintenant) : { prochaine: null, ok: 0, ko: 0 },
        rythmeSerie(o),
        libelleDesignation(o.data, proposables.data),
      ),
    );
  }, [series.items, occ.items, policy, proposables.data]);
  const vue = vueSeries(toutes, { recherche, onglet, tri });
  const retards = toutes.filter((l) => l.retard).length;
  const erreur = seriesQ.error ?? occurrencesQ.error;
  return (
    <CadreRegistre
      synthese={complet ? `${pluriel(toutes.length, 'tâche')} · ${retards} en retard` : null}
      recherche={recherche}
      setRecherche={setRecherche}
      placeholder="Rechercher une tâche, un rythme, un responsable…"
      onglets={ONGLETS_SERIES}
      onglet={onglet}
      setOnglet={setOnglet}
      comptes={complet ? vue.comptes : null}
      ajout={ajout}
      erreur={erreur}
      chargement={
        complet || erreur
          ? null
          : `Lecture du registre : ${series.items.length + occ.items.length} sur ${series.total + occ.total || '…'} fiches`
      }
      vide={complet && !toutes.length ? 'Aucune tâche récurrente dans ce périmètre.' : null}
      affichees={vue.lignes.length}
      base={vue.base}
      effacer={() => {
        setRecherche('');
        setOnglet('toutes');
      }}
      filtreActif={!!recherche.trim() || onglet !== 'toutes'}
    >
      {!!vue.lignes.length && (
        <table className="registre-verre__table" aria-label="Tâches récurrentes du registre" data-registre="taches">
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
              <LigneSerieVue key={l.objet.id} l={l} onOpen={onOpen} onRelation={onRelation} />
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
}: {
  l: LigneSerie;
  onOpen: (o: GrcObject) => void;
  onRelation: (ref: string) => void;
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
        <AutresActions objet={o} onOpen={onOpen} onRelation={onRelation} />
      </td>
    </tr>
  );
}

/* ---------- Bouton et fenêtre ---------- */

export function RegistreEnFenetre({
  series,
  smsi,
  policy,
  onOpen,
  onRelation,
  onCreate,
}: {
  /** Vrai : registre des tâches récurrentes (séries) ; faux : registre des actions. */
  series: boolean;
  smsi: string;
  policy: BusinessPolicy | undefined;
  onOpen: (o: GrcObject) => void;
  onRelation: (ref: string) => void;
  /** Création d'une fiche du registre (tâche récurrente ou action), proposée avec le droit de modifier. */
  onCreate: () => void;
}) {
  const can = useCan();
  const [ouvert, setOuvert] = useState(false);
  const titre = series ? 'Registre des tâches' : 'Registre des actions';
  const puisFermer =
    <T,>(suite: (v: T) => void) =>
    (v: T) => {
      setOuvert(false);
      suite(v);
    };
  const commun = {
    smsi,
    onOpen: puisFermer(onOpen),
    onRelation: puisFermer(onRelation),
    ajout: can('ecarts', 'modifier') && (
      <Button className="registre-verre__bouton-ajout" onClick={puisFermer<unknown>(() => onCreate())}>
        {series ? 'Ajouter une tâche récurrente' : 'Ajouter une action'}
      </Button>
    ),
  };
  return (
    <>
      <Button variant="default" className="bouton-registre" onClick={() => setOuvert(true)}>
        {titre}
      </Button>
      <Modal
        opened={ouvert}
        onClose={() => setOuvert(false)}
        title={titre}
        size="84rem"
        lockScroll={false}
        closeButtonProps={{ 'aria-label': 'Fermer le registre' }}
        classNames={{
          root: 'registre-verre',
          content: 'registre-verre__fenetre',
          header: 'registre-verre__entete',
          body: 'registre-verre__corps',
        }}
      >
        {series ? (
          <RegistreTaches {...commun} policy={policy} />
        ) : policy ? (
          <RegistreActions {...commun} policy={policy} />
        ) : null}
      </Modal>
    </>
  );
}
