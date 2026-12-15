/* Documents (chiffrés, versionnés) et liens, avec rattachements, présence et contrôle de concurrence.
   Dessin DocDocuments (validé par le RSSI le 28/11/2026, DocumentsVerre.tsx) : onglets en rail avec leur
   nombre, quatre tuiles, liste en lignes de verre avec puces de classification et corbeille, document choisi à droite
   (le premier par défaut), zone de dépôt par glisser-déposer ; la fiche existante s'ouvre dans un tiroir. Onglet Liens
   (dessin DocLiens validé par le RSSI le 28/11/2026, LiensVerre.tsx) : quatre tuiles, liste en lignes de verre avec puces
   de genre (site web, partage, fichier), lien choisi à droite (le premier par défaut, sinon celui de l'adresse
   /documents?lien=…), même fenêtre d'ajout et de modification. */
import {
  Alert,
  Anchor,
  Badge,
  Button,
  CopyButton,
  Drawer,
  FileButton,
  Group,
  Modal,
  ActionIcon,
  Select,
  Stack,
  Table,
  Tabs,
  TagsInput,
  Text,
  Textarea,
  TextInput,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  CLASSIFICATION_LABELS,
  CLASSIFICATIONS,
  type DocumentDetailOut,
  type DocumentOut,
  type LinkOut,
  type TagCount,
  pluriel,
} from '@suivi/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Page, PageHeader } from '@suivi/ui';
import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { api, ApiError, download, errorMessage, get } from '../api';
import { BoiteOutils, ListeFiltreMultiple, type CritereActif, type CriterePuces } from '../components/BarreOutils';
import { compterPuces } from '../components/recherche-liste';
import { ConfirmButton, ErrorAlert, fmtDate, fmtSize, PresenceBar } from '../components/common';
import { AlerteLecture, ChargementLecture, lectureDe } from '../components/lecture';
import { usePresence } from '../realtime';
import { useCan } from '../session';
import { registreDocuments } from './registre-documents';
import { aRevoir, filtrerClassification, pucesClassification, tuilesDocuments } from './documents-verre';
import { ListeDocumentsVerre, PanneauDocumentVerre, TuilesDocumentsVerre, ZoneDepotVerre } from './DocumentsVerre';
import { filtrerGenre, pucesGenre, tuilesLiens } from './liens-verre';
import { ListeLiensVerre, PanneauLienVerre, TuilesLiensVerre } from './LiensVerre';

interface Ref {
  ref: string;
  label: string;
  kind: string;
}
const classifOptions = CLASSIFICATIONS.map((c) => ({ value: c, label: CLASSIFICATION_LABELS[c] }));

function useRefs() {
  const q = useQuery({ queryKey: ['refs'], queryFn: () => get<Ref[]>('/api/refs'), staleTime: 300_000 });
  // Une même référence peut exister dans plusieurs référentiels (ex. « 4.4 ») : liste dédoublonnée.
  return [...new Set((q.data ?? []).map((r) => r.ref))];
}

/** Étiquettes déjà utilisées avec leur nombre d'emplois : valeurs du filtre et suggestions de saisie. */
function useEtiquettes(portee: 'documents' | 'liens' | 'tous') {
  return useQuery({
    queryKey: ['etiquettes', portee],
    queryFn: () => get<TagCount[]>(`/api/documents/tags?portee=${portee}`),
    staleTime: 60_000,
  });
}
const optionsEtiquettes = (t?: TagCount[]) => (t ?? []).map((e) => ({ value: e.tag, label: `${e.tag} (${e.count})` }));
/** Pastilles des étiquettes filtrées : une par étiquette, retirable seule. */
const criteresEtiquettes = (tags: string[], setTags: (t: string[]) => void): CritereActif[] =>
  tags.map((t) => ({
    cle: 'etiquette:' + t,
    libelle: 'Étiquette',
    valeur: t,
    retirer: () => setTags(tags.filter((x) => x !== t)),
  }));

/** Saisie d'étiquettes : une étiquette qui ne diffère d'une étiquette existante que par la casse est refusée
 *  (« rgpd » si « RGPD » existe) ; un doublon dans la même liste est ignoré. */
function saisirEtiquettes(existantes: string[], actuelles: string[], proposees: string[]): string[] {
  const gardees = proposees.filter((t) => actuelles.includes(t));
  const acceptees: string[] = [];
  for (const t of proposees.filter((x) => !actuelles.includes(x))) {
    const existante = existantes.find((e) => e !== t && e.toLowerCase() === t.toLowerCase());
    if (existante) {
      notifications.show({
        color: 'orange',
        title: 'Étiquette déjà existante',
        message: `« ${existante} » existe déjà : choisissez-la dans la liste.`,
      });
    } else if (![...gardees, ...acceptees].some((g) => g.toLowerCase() === t.toLowerCase())) {
      acceptees.push(t);
    }
  }
  return [...gardees, ...acceptees];
}

type CleTri = 'modifie' | 'titre' | 'categorie' | 'classification' | 'taille';
interface OrdreTri {
  tri: CleTri;
  ordre: 'asc' | 'desc';
}
const TRI_DEFAUT: OrdreTri = { tri: 'modifie', ordre: 'desc' };
/** Clés de tri (style « Verre », liste sans titres de colonnes : choix dans une liste, sens par un bouton). */
const LIBELLES_TRI: { value: CleTri; label: string }[] = [
  { value: 'modifie', label: 'Dernière modification' },
  { value: 'titre', label: 'Titre' },
  { value: 'categorie', label: 'Catégorie' },
  { value: 'classification', label: 'Classification' },
  { value: 'taille', label: 'Taille' },
];

/** Liste des documents (recherche, catégorie, étiquettes, tri, corbeille) et liste de base sans recherche ni filtre
    (même requête que la liste quand rien n'est filtré) : nombres des puces et seuil de la recherche. */
function useListeDocuments(f: { q: string; category: string | null; tags: string[]; ordre: OrdreTri; trash: string }) {
  const params = new URLSearchParams({
    ...(f.q ? { q: f.q } : {}),
    ...(f.category ? { category: f.category } : {}),
    ...(f.tags.length ? { tags: f.tags.join(',') } : {}),
    tri: f.ordre.tri,
    ordre: f.ordre.ordre,
    trash: f.trash,
  });
  const list = useQuery({
    queryKey: ['documents', params.toString()],
    queryFn: () => get<DocumentOut[]>(`/api/documents?${params}`),
  });
  const paramsBase = new URLSearchParams({ tri: f.ordre.tri, ordre: f.ordre.ordre, trash: f.trash });
  const base = useQuery({
    queryKey: ['documents', paramsBase.toString()],
    queryFn: () => get<DocumentOut[]>(`/api/documents?${paramsBase}`),
  });
  return { list, base };
}

/** Dépôt de documents (bouton de l'en-tête et zone de glisser-déposer du style « Verre ») : un envoi par fichier. */
function useDepotDocuments() {
  const qc = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const upload = async (files: File[], meta: { category: string | null; tags: string[] }) => {
    setUploading(true);
    try {
      for (const f of files) {
        await api('POST', '/api/documents', {
          raw: await f.arrayBuffer(),
          headers: {
            'X-File-Name': encodeURIComponent(f.name),
            // Un dépôt fait pendant un filtrage reprend la catégorie et les étiquettes filtrées.
            'X-Meta': encodeURIComponent(
              JSON.stringify({
                ...(meta.category ? { category: meta.category } : {}),
                ...(meta.tags.length ? { tags: meta.tags } : {}),
              }),
            ),
          },
        });
      }
      notifications.show({
        color: 'teal',
        message: `${pluriel(files.length, 'document déposé', 'documents déposés')}.`,
      });
      await qc.invalidateQueries({ queryKey: ['documents'] });
      await qc.invalidateQueries({ queryKey: ['etiquettes'] });
    } catch (e) {
      notifications.show({ color: 'red', title: 'Dépôt refusé', message: errorMessage(e) });
    } finally {
      setUploading(false);
    }
  };
  return { uploading, upload };
}

export function DocumentsPage() {
  const can = useCan();
  const canWrite = can('documents', 'modifier');
  const canDelete = can('documents', 'supprimer');
  const isAdmin = can('documents', 'administrer');
  const { id } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [adresse] = useSearchParams();
  const lienId = adresse.get('lien') ?? undefined;
  usePresence(id ? `documents/${id}` : 'documents');
  const [tab, setTab] = useState<string | null>(lienId ? 'links' : 'docs');
  const [lienEdite, setLienEdite] = useState<LienEdite | null>(null);
  const [fiche, setFiche] = useState(false);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [classification, setClassification] = useState<string | null>(null);
  const [ordre, setOrdre] = useState<OrdreTri>(TRI_DEFAUT);
  const [trash, setTrash] = useState('0');
  const etiquettes = useEtiquettes('documents');
  const { list, base } = useListeDocuments({ q, category, tags, ordre, trash });
  const { uploading, upload } = useDepotDocuments();
  // Registre (hors corbeille, sans filtre) pour les tuiles et le rail ; nombre de documents de la corbeille ; nombre de
  // liens. Mêmes clés que les listes : réponses partagées.
  const registre = useQuery(registreDocuments);
  const corbeille = useQuery({
    queryKey: ['documents', 'tri=modifie&ordre=desc&trash=1'],
    queryFn: () => get<DocumentOut[]>('/api/documents?tri=modifie&ordre=desc&trash=1'),
    enabled: canDelete,
  });
  const liens = useQuery({
    queryKey: ['links', 'tri=modifie'],
    queryFn: () => get<LinkOut[]>('/api/links?tri=modifie'),
  });
  const maintenant = Date.now();
  const revue = trash === '0' && adresse.get('revue') === '1';
  const classes = filtrerClassification(list.data ?? [], classification);
  const affiches = revue ? classes.filter((doc) => aRevoir(doc, maintenant)) : classes;
  const choisi = revue ? (affiches.find((doc) => doc.id === id) ?? affiches[0])?.id : (id ?? affiches[0]?.id);
  const detail = useQuery({
    queryKey: ['document', choisi],
    queryFn: () => get<DocumentDetailOut>(`/api/documents/${choisi}`),
    enabled: !!choisi,
  });
  const deposer = (f: File[]) => void upload(f, { category, tags });
  const nouvelleVersion = async (docId: string, f: File) => {
    try {
      await api('POST', `/api/documents/${docId}/versions`, {
        raw: await f.arrayBuffer(),
        headers: { 'X-File-Name': encodeURIComponent(f.name) },
      });
      notifications.show({ color: 'teal', message: 'Nouvelle version déposée.' });
      await qc.invalidateQueries({ queryKey: ['documents'] });
      await qc.invalidateQueries({ queryKey: ['document', docId] });
    } catch (e) {
      notifications.show({ color: 'red', message: errorMessage(e) });
    }
  };
  const ajouterEtiquette = (t: string) => setTags((cur) => (cur.includes(t) ? cur : [...cur, t]));
  const toutEffacer = () => {
    setQ('');
    setCategory(null);
    setTags([]);
    setClassification(null);
  };
  const puces: CriterePuces[] = [
    {
      cle: 'classification',
      libelle: 'Classification',
      valeur: classification,
      options: pucesClassification(base.data ?? []),
      onChange: setClassification,
    },
    {
      cle: 'categorie',
      libelle: 'Catégorie',
      valeur: category,
      options: compterPuces(base.data ?? [], (d) => d.category),
      onChange: setCategory,
    },
  ];
  const total = base.isPending ? undefined : base.data?.length;
  const nombre = (n: number | undefined) => (n === undefined ? '' : ` · ${n}`);
  const d = detail.data;
  return (
    <Page>
      <PageHeader
        title="Documents et liens"
        description="Le registre documentaire du SMSI : versions, classification et rattachements."
        actions={
          <>
            {/* Bouton principal : variante pleine, dégradé violet des boutons principaux du style « Verre » (verre.css). */}
            {canWrite && tab === 'docs' && trash === '0' && (
              <FileButton onChange={(f) => f.length && deposer(f)} multiple>
                {(props) => (
                  <Button {...props} variant="filled" loading={uploading}>
                    Déposer des documents
                  </Button>
                )}
              </FileButton>
            )}
            {canWrite && tab === 'links' && (
              <Button variant="filled" onClick={() => setLienEdite({ refs: [], tags: [] })}>
                Ajouter un lien
              </Button>
            )}
            <PresenceBar resource="documents" />
          </>
        }
      />
      <Tabs
        value={tab}
        onChange={(v) => {
          setTab(v);
          // Le lien choisi n'est gardé dans l'adresse que sur l'onglet Liens (un rechargement rouvre le bon onglet).
          if (v === 'docs' && lienId) nav(id ? `/documents/${id}` : '/documents', { replace: true });
        }}
        className="docv-onglets"
      >
        <Tabs.List aria-label="Documents et liens">
          <Tabs.Tab value="docs">Documents{nombre(registre.data?.length)}</Tabs.Tab>
          <Tabs.Tab value="links">Liens{nombre(liens.data?.length)}</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="docs" pt="md">
          <Stack>
            {registre.data && <TuilesDocumentsVerre t={tuilesDocuments(registre.data, maintenant)} />}
            {revue && (
              <Group justify="space-between">
                <Text>Revue documentaire · Documents non modifiés depuis plus d’un an</Text>
                <Button
                  variant="default"
                  onClick={() => {
                    toutEffacer();
                    nav('/documents');
                  }}
                >
                  Tous les documents
                </Button>
              </Group>
            )}
            <div className="docv">
              <section className="docv-liste" aria-label={trash === '1' ? 'Corbeille' : 'Documents'}>
                <BoiteOutils
                  label="Outils des documents"
                  titre={
                    total !== undefined && (
                      <h2 className="docv-liste__titre">
                        {revue ? affiches.length : total} document{(revue ? affiches.length : total) > 1 ? 's' : ''}
                        {trash === '1' && ' dans la corbeille'}
                      </h2>
                    )
                  }
                  total={total ?? 0}
                  affiches={affiches.length}
                  recherche={{
                    label: 'Rechercher dans les documents',
                    placeholder: 'Rechercher un document',
                    value: q,
                    onChange: setQ,
                  }}
                  puces={puces}
                  criteres={criteresEtiquettes(tags, setTags)}
                  onToutEffacer={toutEffacer}
                  filtres={{
                    actifs: tags.length ? 1 : 0,
                    onReinitialiser: () => setTags([]),
                    contenu: (
                      <ListeFiltreMultiple
                        libelle="Étiquettes"
                        description="Toutes les étiquettes cochées sont exigées."
                        valeurs={tags}
                        options={optionsEtiquettes(etiquettes.data)}
                        onChange={setTags}
                      />
                    ),
                  }}
                >
                  {canDelete && (
                    <Button
                      variant="default"
                      aria-pressed={trash === '1'}
                      onClick={() => {
                        setTrash(trash === '1' ? '0' : '1');
                        if (id || revue) nav('/documents');
                      }}
                    >
                      Corbeille{nombre(corbeille.data?.length)}
                    </Button>
                  )}
                  <Group gap="2xs" wrap="nowrap" className="docv-tri">
                    <Select
                      aria-label="Trier par"
                      className="liste-outils__tri"
                      data={LIBELLES_TRI}
                      value={ordre.tri}
                      onChange={(v) =>
                        v &&
                        setOrdre({
                          tri: v as CleTri,
                          ordre: v === 'modifie' || v === 'taille' ? 'desc' : 'asc',
                        })
                      }
                      allowDeselect={false}
                    />
                    <ActionIcon
                      variant="default"
                      size="lg"
                      aria-label={ordre.ordre === 'asc' ? 'Ordre croissant, inverser' : 'Ordre décroissant, inverser'}
                      title={ordre.ordre === 'asc' ? 'Ordre croissant' : 'Ordre décroissant'}
                      onClick={() => setOrdre({ ...ordre, ordre: ordre.ordre === 'asc' ? 'desc' : 'asc' })}
                    >
                      {ordre.ordre === 'asc' ? '▲' : '▼'}
                    </ActionIcon>
                  </Group>
                </BoiteOutils>
                {/* Lecture : indicateur, puis une alerte avec « Réessayer » (finition du 06/12/2026, tous styles). */}
                <AlerteLecture lectures={[lectureDe('Les documents n’ont pas pu être lus.', list)]} />
                {list.isPending && !list.error && <ChargementLecture libelle="Chargement des documents…" />}
                {list.data && (
                  <ListeDocumentsVerre
                    documents={affiches}
                    choisi={choisi}
                    recherche={q}
                    onChoisir={(docId) => nav(`/documents/${docId}${revue ? '?revue=1' : ''}`)}
                  />
                )}
                {canWrite && trash === '0' && <ZoneDepotVerre enCours={uploading} onDeposer={deposer} />}
              </section>
              <section className="docv-panneau" aria-label="Document choisi">
                <ErrorAlert error={detail.error} />
                {d ? (
                  <PanneauDocumentVerre
                    d={d}
                    peutDeposerVersion={canWrite && !d.deleted_at}
                    onTelecharger={() => download(`/api/documents/${d.id}/download`)}
                    onTelechargerVersion={(v) => download(`/api/documents/${d.id}/download?v=${v}`)}
                    onNouvelleVersion={(f) => void nouvelleVersion(d.id, f)}
                    onFiche={() => setFiche(true)}
                    onEtiquette={ajouterEtiquette}
                    libelleFiche={canWrite || canDelete ? 'Modifier la fiche' : 'Ouvrir la fiche'}
                  />
                ) : (
                  !detail.error &&
                  list.data && (
                    <Text size="sm" c="dimmed">
                      Choisissez un document dans la liste pour l’afficher ici.
                    </Text>
                  )
                )}
              </section>
            </div>
          </Stack>
        </Tabs.Panel>
        <Tabs.Panel value="links" pt="md">
          <LiensPageVerre
            canWrite={canWrite}
            canDelete={canDelete}
            choisi={lienId}
            onChoisir={(lien) => nav(`/documents?lien=${encodeURIComponent(lien)}`)}
            onModifier={(l) => setLienEdite({ ...l })}
          />
        </Tabs.Panel>
      </Tabs>
      <FenetreLien edit={lienEdite} setEdit={setLienEdite} />
      <Drawer
        opened={fiche && !!choisi}
        onClose={() => setFiche(false)}
        position="right"
        size="lg"
        title="Fiche du document"
      >
        {fiche && choisi && (
          <DocumentDetail
            key={choisi}
            id={choisi}
            canWrite={canWrite}
            isAdmin={isAdmin}
            onClose={() => {
              setFiche(false);
              nav('/documents');
            }}
          />
        )}
      </Drawer>
    </Page>
  );
}

/* ---------------------------------------------------------------- Fiche d'un document */
function DocumentDetail({
  id,
  canWrite,
  isAdmin,
  onClose,
  annexe = false,
}: {
  id: string;
  canWrite: boolean;
  isAdmin: boolean;
  onClose: () => void;
  /** Versions affichées dans le troisième panneau (très grands écrans). */
  annexe?: boolean;
}) {
  const canDelete = useCan()('documents', 'supprimer');
  const qc = useQueryClient();
  const refs = useRefs();
  const suggestions = useEtiquettes('tous');
  const q = useQuery({ queryKey: ['document', id], queryFn: () => get<DocumentDetailOut>(`/api/documents/${id}`) });
  const d = q.data;
  const [form, setForm] = useState<{
    title: string;
    description: string;
    category: string;
    refs: string[];
    tags: string[];
    classification: string;
  } | null>(null);
  const [baseVersion, setBaseVersion] = useState<number | null>(null);
  const [conflict, setConflict] = useState<DocumentOut | null>(null);
  const [err, setErr] = useState<string | null>(null);
  usePresence(form ? `documents/${id}` : null, 'edit');

  useEffect(() => {
    if (d && !form) setBaseVersion(d.version);
  }, [d, form]);
  if (q.error) return <ErrorAlert error={q.error} />;
  if (!d) return null;
  const changedByOther = form && baseVersion !== null && d.version !== baseVersion;

  const startEdit = () => {
    setForm({
      title: d.title,
      description: d.description,
      category: d.category,
      refs: d.refs,
      tags: d.tags,
      classification: d.classification,
    });
    setBaseVersion(d.version);
    setConflict(null);
  };
  const save = async () => {
    if (!form) return;
    setErr(null);
    try {
      await api('PATCH', `/api/documents/${id}`, { body: form, ifMatch: baseVersion ?? d.version });
      setForm(null);
      notifications.show({ color: 'teal', message: 'Document enregistré.' });
      await qc.invalidateQueries({ queryKey: ['document', id] });
      await qc.invalidateQueries({ queryKey: ['etiquettes'] });
    } catch (e) {
      if (e instanceof ApiError && e.status === 412) setConflict((e.data?.current as DocumentOut) ?? null);
      setErr(errorMessage(e));
    }
  };
  const act = async (fn: () => Promise<unknown>, msg: string, close = false) => {
    try {
      await fn();
      notifications.show({ color: 'teal', message: msg });
      await qc.invalidateQueries({ queryKey: ['documents'] });
      if (close) onClose();
    } catch (e) {
      notifications.show({ color: 'red', message: errorMessage(e) });
    }
  };
  const internal = `${location.origin}/d/${d.id}`;

  return (
    <Stack>
      <PresenceBar resource={`documents/${id}`} />
      {d.deleted_at && <Alert color="orange">Document dans la corbeille depuis le {fmtDate(d.deleted_at)}.</Alert>}
      {!form ? (
        <Stack gap="xs">
          <Title order={2} size="h3">
            {d.title}
          </Title>
          {d.description && <Text className="pre">{d.description}</Text>}
          <Group gap="2xs">
            {d.refs.map((r) => (
              <Badge key={r} variant="light">
                {r}
              </Badge>
            ))}
            {d.tags.map((t) => (
              <Badge key={t} variant="outline" color="gray">
                {t}
              </Badge>
            ))}
          </Group>
          <Text size="sm" c="dimmed">
            {CLASSIFICATION_LABELS[d.classification]} · {d.category || 'sans catégorie'} · modifié le{' '}
            <span className="horodatage">{fmtDate(d.updated_at)}</span> par {d.updated_by}
          </Text>
          <Text size="xs" c="dimmed" className="mono">
            SHA-256 : {d.sha256}
          </Text>
          <Group>
            <Button onClick={() => download(`/api/documents/${id}/download`)}>Télécharger</Button>
            <CopyButton value={internal}>
              {({ copied, copy }) => (
                <Button variant="default" onClick={copy}>
                  {copied ? 'Lien copié' : 'Copier le lien interne'}
                </Button>
              )}
            </CopyButton>
            {canWrite && !d.deleted_at && (
              <Button variant="default" onClick={startEdit}>
                Modifier
              </Button>
            )}
          </Group>
        </Stack>
      ) : (
        <Stack>
          {changedByOther && !conflict && (
            <Alert color="orange">
              {d.updated_by} vient de modifier ce document. Votre enregistrement sera refusé : rechargez avant de
              poursuivre.
            </Alert>
          )}
          {conflict && (
            <Alert color="red" title="Conflit">
              {err}
              <Group mt="xs">
                <Button size="xs" onClick={startEdit}>
                  Recharger la version actuelle (v{conflict.version})
                </Button>
              </Group>
            </Alert>
          )}
          {err && !conflict && <Alert color="red">{err}</Alert>}
          <TextInput
            label="Titre"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.currentTarget.value })}
          />
          <Textarea
            label="Description"
            autosize
            minRows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.currentTarget.value })}
          />
          <TextInput
            label="Catégorie"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.currentTarget.value })}
          />
          <TagsInput
            label="Rattachements (mesures, écarts, processus…)"
            data={refs}
            limit={30}
            value={form.refs}
            onChange={(v) => setForm({ ...form, refs: v })}
          />
          <TagsInput
            label="Étiquettes"
            description="Pour classer et filtrer. Choisissez une étiquette existante ou tapez-en une nouvelle (la casse ne crée pas une autre étiquette)."
            data={(suggestions.data ?? []).map((e) => e.tag)}
            limit={30}
            value={form.tags}
            onChange={(v) =>
              setForm({
                ...form,
                tags: saisirEtiquettes(
                  (suggestions.data ?? []).map((e) => e.tag),
                  form.tags,
                  v,
                ),
              })
            }
          />
          <Select
            label="Classification"
            data={classifOptions}
            value={form.classification}
            onChange={(v) => v && setForm({ ...form, classification: v })}
            allowDeselect={false}
          />
          <Group>
            <Button onClick={save}>Enregistrer</Button>
            <Button variant="default" onClick={() => setForm(null)}>
              Annuler
            </Button>
          </Group>
        </Stack>
      )}

      {!annexe && (
        <>
          <Title order={3} size="h5" mt="md">
            Versions
          </Title>
          <VersionsTable d={d} />
        </>
      )}
      {canWrite && !d.deleted_at && (
        <FileButton
          onChange={(f) =>
            f &&
            void act(
              async () =>
                api('POST', `/api/documents/${id}/versions`, {
                  raw: await f.arrayBuffer(),
                  headers: { 'X-File-Name': encodeURIComponent(f.name) },
                }),
              'Nouvelle version déposée.',
            ).then(() => qc.invalidateQueries({ queryKey: ['document', id] }))
          }
        >
          {(props) => (
            <Button {...props} variant="light" w="fit-content">
              Déposer une nouvelle version
            </Button>
          )}
        </FileButton>
      )}
      {canDelete && (
        <Group mt="md">
          {!d.deleted_at ? (
            <ConfirmButton
              variant="light"
              message="Mettre ce document à la corbeille ?"
              onConfirm={() => act(() => api('DELETE', `/api/documents/${id}`), 'Document mis à la corbeille.', true)}
            >
              Mettre à la corbeille
            </ConfirmButton>
          ) : (
            <>
              <Button
                variant="light"
                onClick={() => act(() => api('POST', `/api/documents/${id}/restore`), 'Document restauré.')}
              >
                Restaurer
              </Button>
              {isAdmin && (
                <ConfirmButton
                  message="Supprimer définitivement ce document et toutes ses versions ? Cette action est irréversible."
                  onConfirm={() =>
                    act(() => api('DELETE', `/api/documents/${id}?purge=1`), 'Document supprimé définitivement.', true)
                  }
                >
                  Supprimer définitivement
                </ConfirmButton>
              )}
            </>
          )}
        </Group>
      )}
    </Stack>
  );
}

function VersionsTable({ d }: { d: DocumentDetailOut }) {
  const id = d.id;
  return (
    <div className="table-wrap" role="region" aria-label="Versions du document" tabIndex={0}>
      <Table>
        <Table.Tbody>
          {d.versions.map((v) => (
            <Table.Tr key={v.version}>
              <Table.Td>v{v.version}</Table.Td>
              <Table.Td>
                <Anchor
                  component="button"
                  type="button"
                  onClick={() => download(`/api/documents/${id}/download?v=${v.version}`)}
                >
                  {v.filename}
                </Anchor>
                <Text size="xs" c="dimmed">
                  {fmtSize(v.size)} · {v.scan_status} {v.comment && `· ${v.comment}`}
                </Text>
              </Table.Td>
              <Table.Td className="nowrap">
                <span className="horodatage">{fmtDate(v.uploaded_at)}</span>
                <Text size="xs" c="dimmed">
                  {v.uploaded_by}
                </Text>
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </div>
  );
}

/* ---------------------------------------------------------------- Liens */
type LienEdite = Partial<LinkOut> & { refs: string[]; tags: string[] };

/** Fenêtre d'ajout ou de modification d'un lien : mêmes champs, même appel, même
    contrôle de concurrence (If-Match). `edit` vide : fenêtre fermée. */
function FenetreLien({ edit, setEdit }: { edit: LienEdite | null; setEdit: (e: LienEdite | null) => void }) {
  const qc = useQueryClient();
  const refs = useRefs();
  const suggestions = useEtiquettes('tous');
  const [err, setErr] = useState<string | null>(null);
  usePresence(edit ? `documents/links${edit.id ? '/' + edit.id : ''}` : null, 'edit');

  const save = async () => {
    if (!edit) return;
    setErr(null);
    const body = {
      title: edit.title ?? '',
      url: edit.url ?? '',
      description: edit.description ?? '',
      category: edit.category ?? '',
      refs: edit.refs,
      tags: edit.tags,
    };
    try {
      if (edit.id) await api('PATCH', `/api/links/${edit.id}`, { body, ifMatch: edit.version });
      else await api('POST', '/api/links', { body });
      setEdit(null);
      await qc.invalidateQueries({ queryKey: ['links'] });
      await qc.invalidateQueries({ queryKey: ['etiquettes'] });
    } catch (e) {
      setErr(errorMessage(e));
      if (e instanceof ApiError && e.status === 412 && e.data?.current) {
        const c = e.data.current as LinkOut;
        setEdit({ ...c });
      }
    }
  };

  return (
    <Modal
      opened={!!edit}
      onClose={() => setEdit(null)}
      title={edit?.id ? 'Modifier le lien' : 'Ajouter un lien'}
      centered
    >
      {edit && (
        <Stack>
          {err && <Alert color="red">{err}</Alert>}
          <TextInput
            label="Adresse"
            description="http(s)://…, file://… ou \\serveur\partage\…"
            required
            value={edit.url ?? ''}
            onChange={(e) => setEdit({ ...edit, url: e.currentTarget.value })}
          />
          <TextInput
            label="Titre"
            value={edit.title ?? ''}
            onChange={(e) => setEdit({ ...edit, title: e.currentTarget.value })}
          />
          <Textarea
            label="Description"
            value={edit.description ?? ''}
            onChange={(e) => setEdit({ ...edit, description: e.currentTarget.value })}
          />
          <TagsInput
            label="Rattachements"
            data={refs}
            value={edit.refs}
            onChange={(v) => setEdit({ ...edit, refs: v })}
          />
          <TagsInput
            label="Étiquettes"
            description="Pour classer et filtrer. Choisissez une étiquette existante ou tapez-en une nouvelle (la casse ne crée pas une autre étiquette)."
            data={(suggestions.data ?? []).map((e) => e.tag)}
            limit={30}
            value={edit.tags}
            onChange={(v) =>
              setEdit({
                ...edit,
                tags: saisirEtiquettes(
                  (suggestions.data ?? []).map((e) => e.tag),
                  edit.tags,
                  v,
                ),
              })
            }
          />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setEdit(null)}>
              Annuler
            </Button>
            <Button onClick={save}>Enregistrer</Button>
          </Group>
        </Stack>
      )}
    </Modal>
  );
}

type TriLiens = 'modifie' | 'titre' | 'categorie';
const LIBELLES_TRI_LIENS: { value: TriLiens; label: string }[] = [
  { value: 'modifie', label: 'Dernière modification' },
  { value: 'titre', label: 'Titre' },
  { value: 'categorie', label: 'Catégorie' },
];

/** Liste des liens (recherche, étiquettes, tri) et liste de base sans recherche ni étiquette (même requête que la liste
    quand rien n'est filtré) : seuil de la recherche, nombres des puces et tuiles. */
function useListeLiens(f: { q: string; tags: string[]; tri: TriLiens }) {
  const params = new URLSearchParams({
    ...(f.q ? { q: f.q } : {}),
    ...(f.tags.length ? { tags: f.tags.join(',') } : {}),
    tri: f.tri,
  });
  const list = useQuery({
    queryKey: ['links', params.toString()],
    queryFn: () => get<LinkOut[]>(`/api/links?${params}`),
  });
  const paramsBase = new URLSearchParams({ tri: f.tri });
  const base = useQuery({
    queryKey: ['links', paramsBase.toString()],
    queryFn: () => get<LinkOut[]>(`/api/links?${paramsBase}`),
  });
  return { list, base };
}

/* ---------------------------------------------------------------- Liens en style « Verre » */
/** Onglet Liens en style « Verre » : mêmes requêtes et mêmes droits qu'avant la refonte (ajout et modification par
    la même fenêtre, suppression avec le droit de supprimer). Le genre (site web, partage, fichier) est filtré dans le
    navigateur ; la recherche et les étiquettes le sont par l'API. */
function LiensPageVerre({
  canWrite,
  canDelete,
  choisi: demande,
  onChoisir,
  onModifier,
}: {
  canWrite: boolean;
  canDelete: boolean;
  /** Lien de l'adresse (/documents?lien=…), s'il y en a un. */
  choisi: string | undefined;
  onChoisir: (id: string) => void;
  onModifier: (l: LinkOut) => void;
}) {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [genre, setGenre] = useState<string | null>(null);
  const [tri, setTri] = useState<TriLiens>('modifie');
  const etiquettes = useEtiquettes('liens');
  const { list, base } = useListeLiens({ q, tags, tri });
  const tous = base.data ?? [];
  const affiches = filtrerGenre(list.data ?? [], genre);
  // Lien de l'adresse s'il existe encore (même hors des filtres), à défaut le premier de la liste affichée.
  const lien = (demande && [...tous, ...affiches].find((l) => l.id === demande)) || affiches[0];
  const total = base.isPending ? undefined : base.data?.length;
  const ajouterEtiquette = (t: string) => setTags((cur) => (cur.includes(t) ? cur : [...cur, t]));
  const puces: CriterePuces[] = [
    { cle: 'genre', libelle: 'Genre', valeur: genre, options: pucesGenre(tous), onChange: setGenre },
  ];
  return (
    <Stack>
      {base.data && <TuilesLiensVerre t={tuilesLiens(base.data)} />}
      <div className="docv">
        <section className="docv-liste" aria-label="Liens">
          <BoiteOutils
            label="Outils des liens"
            titre={
              total !== undefined && (
                <h2 className="docv-liste__titre">
                  {total} lien{total > 1 ? 's' : ''}
                </h2>
              )
            }
            total={total ?? 0}
            affiches={affiches.length}
            recherche={{
              label: 'Rechercher dans les liens',
              placeholder: 'Rechercher un lien',
              value: q,
              onChange: setQ,
            }}
            puces={puces}
            libelleTout="Tous"
            criteres={criteresEtiquettes(tags, setTags)}
            onToutEffacer={() => {
              setQ('');
              setTags([]);
              setGenre(null);
            }}
            filtres={{
              actifs: tags.length ? 1 : 0,
              onReinitialiser: () => setTags([]),
              contenu: (
                <ListeFiltreMultiple
                  libelle="Étiquettes"
                  description="Toutes les étiquettes cochées sont exigées."
                  valeurs={tags}
                  options={optionsEtiquettes(etiquettes.data)}
                  onChange={setTags}
                />
              ),
            }}
          >
            <Group gap="2xs" wrap="nowrap" className="docv-tri">
              <Select
                aria-label="Trier par"
                className="liste-outils__tri"
                data={LIBELLES_TRI_LIENS}
                value={tri}
                onChange={(v) => setTri((v as TriLiens) ?? 'modifie')}
                allowDeselect={false}
              />
            </Group>
          </BoiteOutils>
          <AlerteLecture lectures={[lectureDe('Les liens n’ont pas pu être lus.', list)]} />
          {list.isPending && !list.error && <ChargementLecture libelle="Chargement des liens…" />}
          {list.data && <ListeLiensVerre liens={affiches} choisi={lien?.id} recherche={q} onChoisir={onChoisir} />}
        </section>
        <section className="docv-panneau" aria-label="Lien choisi">
          {lien ? (
            <PanneauLienVerre
              key={lien.id}
              l={lien}
              onModifier={canWrite ? () => onModifier(lien) : undefined}
              onEtiquette={ajouterEtiquette}
              suppression={
                canWrite &&
                canDelete && (
                  <ConfirmButton
                    variant="light"
                    message={`Supprimer le lien « ${lien.title} » ?`}
                    onConfirm={() =>
                      api('DELETE', `/api/links/${lien.id}`).then(() => qc.invalidateQueries({ queryKey: ['links'] }))
                    }
                  >
                    Supprimer
                  </ConfirmButton>
                )
              }
            />
          ) : (
            list.data && (
              <Text size="sm" c="dimmed">
                Aucun lien choisi.
              </Text>
            )
          )}
        </section>
      </div>
    </Stack>
  );
}
