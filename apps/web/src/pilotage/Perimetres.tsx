/* Page « Périmètres » (ADR 0030, lot M1) : créer et modifier les périmètres de management et gérer les accès des
   périmètres restreints. Création et modification : droit `pilotage:administrer`, comme l'exige l'API. Un périmètre est
   une organisation ou un fournisseur (amendement de l'ADR 0039) ; un fournisseur se relie à sa fiche du registre et n'a
   pour enfants que des fournisseurs. La nature (SMSI, SMQ…) n'est plus proposée : elle n'a pas de sens pour un périmètre. */
import {
  ActionIcon,
  Button,
  Checkbox,
  Group,
  Modal,
  Radio,
  SegmentedControl,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
} from '@mantine/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  LIBELLES_TYPE_PERIMETRE,
  TYPES_PERIMETRE,
  parentPermis,
  renommerCopiePerimetre,
  aplatir,
  arbre,
  descendants,
  type SyntheseCartes,
  type TypePerimetre,
  pluriel,
} from '@suivi/shared';
import { DataTable, StatusChip } from '@suivi/ui';
import { AideDePage } from '../components/Explication';
import { api, ApiError, get } from '../api';
import { ErrorAlert } from '../components/common';
import { CartesPerimetres, type FournisseurRattache } from './CartesPerimetres';
import { ficheCliquable } from '../fiche-cliquable';
import { Icone } from './swot-icones';
import { useCan, useMe } from '../session';
import { ReferentielsDuPerimetre } from './Bibliotheque';
import { Members } from './Members';
import { BoutonRaison } from '../components/PiedFenetre';

interface Perimetre {
  id: string;
  name: string;
  scope: string;
  parentId: string | null;
  entityKind: TypePerimetre;
  supplierId: string | null;
  inheritFrameworks: boolean;
  visibility: 'instance' | 'restricted';
  timezone: string;
  version: number;
}
interface Formulaire {
  name: string;
  timezone: string;
  parentId: string | null;
  entityKind: TypePerimetre;
  supplierId: string | null;
  inheritFrameworks: boolean;
}
const VIDE: Formulaire = {
  name: '',
  timezone: 'Europe/Paris',
  parentId: null,
  entityKind: 'organisation',
  supplierId: null,
  inheritFrameworks: false,
};

export function Perimetres({ affiche, onChoisir }: { affiche: string; onChoisir: (id: string) => void }) {
  const can = useCan(),
    verre = useMe().appearance.style === 'verre',
    qc = useQueryClient(),
    admin = can('pilotage', 'administrer'),
    [formulaire, setFormulaire] = useState<{ edition: Perimetre | null; valeurs: Formulaire } | null>(null),
    [acces, setAcces] = useState<Perimetre | null>(null),
    [referentiels, setReferentiels] = useState<Perimetre | null>(null),
    // Le graphe est la vue par défaut (demande du RSSI du 02/11/2026) ; la liste reste à un clic.
    [vue, setVue] = useState<'liste' | 'graphe'>('graphe'),
    [erreur, setErreur] = useState<unknown>(null),
    [envoi, setEnvoi] = useState(false),
    // Nom du périmètre changé : copies « (PRIVE - <ancien nom>) » à renommer aussi, sur confirmation (ADR 0082).
    [question, setQuestion] = useState<{ ancien: string; nouveau: string; copies: string[] } | null>(null);
  const liste = useQuery({
    queryKey: ['grc', 'smsis'],
    queryFn: () => get<Perimetre[]>('/api/grc/smsis'),
  });
  // Les compteurs du graphe ne sont demandés que lorsqu'on l'affiche.
  const cartes = useQuery({
    queryKey: ['grc', 'perimetres', 'synthese'],
    queryFn: () => get<SyntheseCartes>('/api/grc/perimetres/synthese'),
    enabled: vue === 'graphe',
  });
  const fournisseurs = useQuery({
    queryKey: ['suppliers'],
    queryFn: () => get<FournisseurRattache[]>('/api/suppliers'),
    enabled: can('fournisseurs', 'lire'),
  });
  const fiche = (id: string | null) => (id ? fournisseurs.data?.find((f) => f.id === id) : undefined);
  const ouvrir = (p: Perimetre | null, parentId: string | null = null) => {
    setErreur(null);
    setFormulaire({
      edition: p,
      valeurs: p
        ? {
            name: p.name,
            timezone: p.timezone,
            parentId: p.parentId,
            entityKind: p.entityKind,
            supplierId: p.supplierId,
            inheritFrameworks: p.inheritFrameworks,
          }
        : {
            ...VIDE,
            parentId,
            // Sous un fournisseur, seul un fournisseur (sous-traitant) peut être créé.
            entityKind: (liste.data ?? []).find((x) => x.id === parentId)?.entityKind ?? 'organisation',
          },
    });
  };
  const enregistrer = async (renommerCopies?: boolean) => {
    if (!formulaire) return;
    const { edition, valeurs } = formulaire;
    setEnvoi(true);
    try {
      setErreur(null);
      // L’API exige encore la description historique. Le sélecteur du Pilotage utilise l’identifiant.
      const body = { ...valeurs, scope: edition?.scope ?? '' };
      if (edition)
        await api('PATCH', `/api/grc/smsis/${edition.id}`, {
          body: { ...body, ...(renommerCopies ? { renommerCopies: true } : {}), confirm: 'ENREGISTRER' },
          ifMatch: edition.version,
        });
      else await api('POST', '/api/grc/smsis', { body });
      await qc.invalidateQueries({ queryKey: ['grc', 'smsis'] });
      await qc.invalidateQueries({ queryKey: ['grc', 'perimetres'] });
      if (renommerCopies && edition) await qc.invalidateQueries({ queryKey: ['grc', edition.id] });
      setFormulaire(null);
    } catch (e) {
      setErreur(e);
    } finally {
      setEnvoi(false);
    }
  };
  /** Avant d'enregistrer un nouveau nom : si le périmètre porte des copies de référentiels nommées
      « (PRIVE - <ancien nom>) », demande s'il faut aussi les renommer. Lecture impossible : enregistrement sans question. */
  const demanderEnregistrer = async () => {
    const edition = formulaire?.edition;
    const nouveau = formulaire?.valeurs.name.trim() ?? '';
    if (edition && nouveau && nouveau !== edition.name && can('conformite', 'modifier')) {
      try {
        const attribues = await get<{ name: string; inherited: boolean; orphan: boolean }[]>(
          `/api/grc/${edition.id}/framework-attachments`,
        );
        const copies = attribues
          .filter((r) => !r.inherited && !r.orphan && renommerCopiePerimetre(r.name, edition.name, nouveau))
          .map((r) => r.name);
        if (copies.length) return setQuestion({ ancien: edition.name, nouveau, copies });
      } catch {
        // Sans la liste des référentiels, on enregistre le périmètre seul : leurs noms restent inchangés.
      }
    }
    await enregistrer();
  };
  /** Après un 412 : reprend la version enregistrée par l'autre session, en gardant la saisie en cours. */
  const recharger = async () => {
    const edition = formulaire?.edition;
    if (!edition) return;
    const frais = (
      await qc.fetchQuery({
        queryKey: ['grc', 'smsis'],
        queryFn: () => get<Perimetre[]>('/api/grc/smsis'),
        staleTime: 0,
      })
    ).find((x) => x.id === edition.id);
    if (!frais) return setFormulaire(null);
    setErreur(null);
    setFormulaire((f) => (f ? { ...f, edition: frais } : f));
  };
  const champ =
    <K extends keyof Formulaire>(k: K) =>
    (v: Formulaire[K]) =>
      setFormulaire((f) => (f ? { ...f, valeurs: { ...f.valeurs, [k]: v } } : f));
  const lignes = aplatir(arbre(liste.data ?? []));
  const noeuds = (liste.data ?? []).map((p) => ({
    id: p.id,
    parentId: p.parentId,
    inheritFrameworks: p.inheritFrameworks,
  }));
  // Parents proposés : tout périmètre accessible, sauf lui-même et ses descendants (une boucle est refusée par l'API).
  const interdits = formulaire?.edition
    ? new Set([formulaire.edition.id, ...descendants(noeuds, formulaire.edition.id)])
    : new Set<string>();
  const nomParent = (id: string | null) => (liste.data ?? []).find((p) => p.id === id)?.name;
  const typeDe = (id: string | null) => (liste.data ?? []).find((p) => p.id === id)?.entityKind;
  // Un périmètre qui a des organisations enfants ne peut pas devenir un fournisseur.
  const aOrganisationsEnfants =
    !!formulaire?.edition &&
    (liste.data ?? []).some((p) => p.parentId === formulaire.edition!.id && p.entityKind === 'organisation');
  // Fiches déjà reliées à un autre périmètre accessible (l'API refuse aussi celles des périmètres non accessibles).
  const fichesPrises = new Set(
    (liste.data ?? [])
      .filter((p) => p.supplierId && p.id !== formulaire?.edition?.id)
      .map((p) => p.supplierId as string),
  );
  const changerType = (t: TypePerimetre) =>
    setFormulaire((f) => {
      if (!f) return f;
      const parentType = typeDe(f.valeurs.parentId);
      const garderParent = !parentType || parentPermis(t, parentType);
      return {
        ...f,
        valeurs: {
          ...f.valeurs,
          entityKind: t,
          supplierId: t === 'fournisseur' ? f.valeurs.supplierId : null,
          parentId: garderParent ? f.valeurs.parentId : null,
          inheritFrameworks: garderParent ? f.valeurs.inheritFrameworks : false,
        },
      };
    });
  const action = (icone: string, titre: string, libelle: string, onClick: () => void) =>
    verre ? (
      <ActionIcon size="lg" variant="subtle" title={titre} aria-label={libelle} onClick={onClick}>
        <Icone nom={icone} />
      </ActionIcon>
    ) : (
      <Button size="xs" variant="default" aria-label={libelle} onClick={onClick}>
        {titre}
      </Button>
    );
  const fuseau = formulaire && (
    <TextInput
      label="Fuseau horaire"
      description={verre ? undefined : 'Par exemple Europe/Paris.'}
      required
      value={formulaire.valeurs.timezone}
      onChange={(e) => champ('timezone')(e.currentTarget.value)}
    />
  );
  const avecDescription = lignes.some(({ item }) => item.scope?.trim());
  return (
    <Stack gap={verre && vue === 'graphe' ? 'xs' : 'md'}>
      <AideDePage>
        Un périmètre est une organisation ou un fournisseur. Une organisation peut avoir pour enfants des organisations
        et des fournisseurs ; un fournisseur, seulement des fournisseurs (ses sous-traitants). Méthode de risque,
        politique métier et référentiels se gèrent dans les rubriques du Pilotage, pour le périmètre affiché.
      </AideDePage>
      <ErrorAlert error={liste.error} />
      <Group justify={verre ? 'center' : 'space-between'}>
        <Text>
          {liste.data
            ? pluriel(liste.data.length, 'périmètre accessible', 'périmètres accessibles')
            : 'Chargement des périmètres…'}
          {!admin && ' · Création et modification réservées au rôle de Pilotage.'}
        </Text>
        <Group gap="xs">
          <SegmentedControl
            aria-label="Présentation des périmètres"
            value={vue}
            onChange={(v) => setVue(v as 'liste' | 'graphe')}
            data={[
              { value: 'liste', label: 'Liste' },
              { value: 'graphe', label: 'Graphe' },
            ]}
          />
          {admin && (
            <Button leftSection={verre && <Icone nom="plus" />} onClick={() => ouvrir(null)}>
              Créer un périmètre
            </Button>
          )}
        </Group>
      </Group>
      {vue === 'graphe' && (
        <>
          <ErrorAlert error={cartes.error} />
          {(cartes.isLoading || cartes.data) && (
            <CartesPerimetres
              chargement={cartes.isLoading}
              fournisseurs={can('fournisseurs', 'lire') ? fournisseurs.data : undefined}
              onModifier={
                admin
                  ? (id) => {
                      const p = (liste.data ?? []).find((x) => x.id === id);
                      if (p) ouvrir(p);
                    }
                  : undefined
              }
              cartes={cartes.data?.cartes ?? []}
              total={cartes.data?.total}
              affiche={affiche}
              onChoisir={onChoisir}
              onCreerEnfant={admin ? (parentId) => ouvrir(null, parentId) : undefined}
            />
          )}
        </>
      )}
      {vue === 'liste' && (
        <DataTable label="Périmètres de management, défilement horizontal possible">
          <Table className="perimetres-liste">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Nom</Table.Th>
                {avecDescription && <Table.Th>Activités et services couverts</Table.Th>}
                <Table.Th>Accès</Table.Th>
                <Table.Th>Fuseau</Table.Th>
                <Table.Th>Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {lignes.map(({ item: p, profondeur }) => (
                <Table.Tr
                  key={p.id}
                  // Même ouverture et même condition que le bouton « Afficher » de la ligne (refonte Neon, lot 3).
                  {...(p.id !== affiche
                    ? ficheCliquable(() => onChoisir(p.id), `Afficher le périmètre ${p.name}`)
                    : {})}
                >
                  <Table.Td className={`hier-n${Math.min(profondeur, 8)} perimetres-identite`}>
                    <Text className="texte-titre">{p.name}</Text>
                    <Text size="xs">
                      {LIBELLES_TYPE_PERIMETRE[p.entityKind] ?? p.entityKind}
                      {p.parentId && nomParent(p.parentId)
                        ? ` · ${p.entityKind === 'fournisseur' ? 'rattaché' : 'rattachée'} à ${nomParent(p.parentId)}`
                        : ''}
                      {p.inheritFrameworks ? ' · hérite des référentiels du parent' : ''}
                      {fiche(p.supplierId) ? ` · fiche ${fiche(p.supplierId)!.name}` : ''}
                    </Text>
                    {fiche(p.supplierId)?.critical === 'Oui' && (
                      <StatusChip etat="erreur">Fournisseur critique</StatusChip>
                    )}
                    {p.id === affiche && <StatusChip etat="info">Affiché dans le Pilotage</StatusChip>}
                  </Table.Td>
                  {avecDescription && (
                    <Table.Td>
                      <Text lineClamp={2}>{p.scope || '—'}</Text>
                    </Table.Td>
                  )}
                  <Table.Td>{p.visibility === 'instance' ? 'Toute l’organisation' : 'Membres seulement'}</Table.Td>
                  <Table.Td>{p.timezone}</Table.Td>
                  <Table.Td>
                    <Group gap={verre ? 2 : 'xs'} wrap={verre ? 'nowrap' : 'wrap'}>
                      {!verre && p.id !== affiche && (
                        <Button
                          size="xs"
                          variant="default"
                          aria-label={`Afficher le périmètre ${p.name} dans le Pilotage`}
                          onClick={() => onChoisir(p.id)}
                        >
                          Afficher
                        </Button>
                      )}
                      {verre &&
                        admin &&
                        action('plus', 'Ajouter un périmètre enfant', `Ajouter un périmètre enfant à ${p.name}`, () =>
                          ouvrir(null, p.id),
                        )}
                      {admin && action('edit', 'Modifier', `Modifier le périmètre ${p.name}`, () => ouvrir(p))}
                      {can('conformite', 'lire') &&
                        action('layers', 'Référentiels', `Référentiels rattachés au périmètre ${p.name}`, () =>
                          setReferentiels(p),
                        )}
                      {admin &&
                        p.visibility === 'restricted' &&
                        action('people', 'Accès', `Gérer l’accès au périmètre ${p.name}`, () => setAcces(p))}
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </DataTable>
      )}
      <Modal
        centered
        size={verre ? '28rem' : 'lg'}
        opened={!!formulaire}
        onClose={() => setFormulaire(null)}
        title={formulaire?.edition ? 'Modifier le périmètre' : 'Créer un périmètre'}
      >
        {formulaire && (
          <Stack className="perimetres-saisie" gap={verre ? 'sm' : 'md'}>
            <ErrorAlert error={erreur} />
            {erreur instanceof ApiError && erreur.status === 412 && formulaire.edition && (
              <Button variant="light" onClick={recharger}>
                Recharger la dernière version
              </Button>
            )}
            <TextInput
              label="Nom"
              data-autofocus
              required
              value={formulaire.valeurs.name}
              onChange={(e) => champ('name')(e.currentTarget.value)}
            />
            <Radio.Group
              label="Type"
              description={
                aOrganisationsEnfants
                  ? 'Ce périmètre a des organisations enfants : il reste une organisation.'
                  : verre
                    ? undefined
                    : 'Une organisation, ou un fournisseur (qui n’a pour enfants que des fournisseurs).'
              }
              value={formulaire.valeurs.entityKind}
              onChange={(v) => changerType(v as TypePerimetre)}
            >
              <Group gap="lg" mt={verre ? 4 : 'xs'}>
                {TYPES_PERIMETRE.map((t) => (
                  <Radio
                    key={t}
                    value={t}
                    color={verre ? 'teal' : undefined}
                    label={LIBELLES_TYPE_PERIMETRE[t]}
                    disabled={t === 'fournisseur' && aOrganisationsEnfants}
                  />
                ))}
              </Group>
            </Radio.Group>
            {formulaire.valeurs.entityKind === 'fournisseur' && can('fournisseurs', 'lire') && (
              <Select
                label="Fiche du registre des fournisseurs"
                description={
                  fiche(formulaire.valeurs.supplierId)?.critical === 'Oui'
                    ? 'Fournisseur critique (case cochée dans sa fiche).'
                    : verre
                      ? undefined
                      : 'Facultatif. La criticité se coche dans la fiche du fournisseur.'
                }
                clearable
                searchable
                placeholder="Aucune fiche reliée"
                data={(fournisseurs.data ?? [])
                  .filter((f) => !fichesPrises.has(f.id))
                  .map((f) => ({ value: f.id, label: f.name }))}
                value={formulaire.valeurs.supplierId}
                onChange={(v) => champ('supplierId')(v)}
              />
            )}
            <Select
              label="Rattaché à"
              description={verre ? undefined : 'Parent dans la hiérarchie ; laisser vide pour une racine.'}
              clearable
              searchable
              placeholder="Aucun parent"
              data={(liste.data ?? [])
                .filter((p) => !interdits.has(p.id) && parentPermis(formulaire.valeurs.entityKind, p.entityKind))
                .map((p) => ({
                  value: p.id,
                  label: `${p.name} (${LIBELLES_TYPE_PERIMETRE[p.entityKind] ?? p.entityKind})`,
                }))}
              value={formulaire.valeurs.parentId}
              onChange={(v) => {
                champ('parentId')(v);
                if (!v) champ('inheritFrameworks')(false);
              }}
            />
            {(!verre || formulaire.valeurs.parentId) && (
              <Checkbox
                color={verre ? 'teal' : undefined}
                label="Hériter des référentiels du parent"
                description={
                  verre
                    ? undefined
                    : 'Les référentiels rattachés au parent s’appliquent aussi ici, sauf s’ils sont désactivés localement.'
                }
                disabled={!formulaire.valeurs.parentId}
                checked={formulaire.valeurs.inheritFrameworks}
                onChange={(e) => champ('inheritFrameworks')(e.currentTarget.checked)}
              />
            )}
            {verre ? (
              <details>
                <summary>Fuseau horaire · {formulaire.valeurs.timezone || 'À renseigner'}</summary>
                {fuseau}
              </details>
            ) : (
              fuseau
            )}
            <Group justify="flex-end">
              <Button variant="default" onClick={() => setFormulaire(null)}>
                Annuler
              </Button>
              <BoutonRaison
                loading={envoi}
                raison={
                  !formulaire.valeurs.timezone.trim()
                    ? 'Précisez le fuseau horaire.'
                    : !formulaire.valeurs.name.trim() && 'Saisissez le nom du périmètre pour l’enregistrer.'
                }
                onClick={demanderEnregistrer}
              >
                {formulaire.edition ? 'Enregistrer' : 'Créer'}
              </BoutonRaison>
            </Group>
          </Stack>
        )}
      </Modal>
      <Modal opened={!!question} onClose={() => setQuestion(null)} centered title="Renommer aussi les référentiels ?">
        {question && (
          <Stack>
            <Text>
              Le périmètre « {question.ancien} » devient « {question.nouveau} ». Voulez-vous aussi renommer ses
              référentiels avec le nouveau nom du périmètre ?
            </Text>
            <Stack gap="2xs">
              {question.copies.map((nom) => (
                <Text key={nom} size="sm">
                  {nom} → {renommerCopiePerimetre(nom, question.ancien, question.nouveau)}
                </Text>
              ))}
            </Stack>
            <Text size="sm" c="dimmed">
              Seules les copies qui portent encore « (PRIVE - {question.ancien}) » sont concernées ; chaque renommage
              est une nouvelle version de la copie.
            </Text>
            <Group justify="flex-end">
              <Button variant="default" onClick={() => setQuestion(null)}>
                Annuler
              </Button>
              <Button
                variant="default"
                onClick={async () => {
                  setQuestion(null);
                  await enregistrer(false);
                }}
              >
                Garder les noms actuels
              </Button>
              <Button
                onClick={async () => {
                  setQuestion(null);
                  await enregistrer(true);
                }}
              >
                Renommer aussi les référentiels
              </Button>
            </Group>
          </Stack>
        )}
      </Modal>
      <Modal
        opened={!!referentiels}
        onClose={() => setReferentiels(null)}
        size="lg"
        centered
        title={referentiels ? `Référentiels du périmètre ${referentiels.name}` : ''}
      >
        {referentiels && <ReferentielsDuPerimetre smsi={referentiels.id} />}
      </Modal>
      <Modal
        centered
        opened={!!acces}
        onClose={() => setAcces(null)}
        title={acces ? `Accès au périmètre ${acces.name}` : ''}
      >
        {acces && <Members smsi={acces.id} />}
      </Modal>
    </Stack>
  );
}
