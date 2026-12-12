import { APropos } from '@suivi/ui';
/* Fiche d'une carte de processus : identité (type, parent, pilote, finalité) et rattachements. Chaque rattachement se lit et
   s'écrit à sa source : objectifs (champ `processes` de l'objectif), liens transverses (indicateurs, SWOT, risques,
   fournisseurs). Ce qui vient d'une autre fiche (objectif du processus, champ « processus » d'un SWOT, références d'un
   risque) se détache dans cette fiche d'origine. */
import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Modal,
  Select,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import {
  LIBELLES_RATTACHEMENT,
  NATURES_RATTACHEMENT,
  RELATION_RATTACHEMENT,
  type CarteProcessus,
  type NatureRattachement,
  type ProcessusCartes,
  type TypeProcessusDto,
} from '@suivi/shared';
import { api, errorMessage } from '../api';
import { ErrorAlert } from '../components/common';
import { actualiserObjectifsEtProcessus } from './actualisation';
import { useMe } from '../session';
import { ProcessusIcone } from './ProcessusIcone';
import { optionsTypesProcessus } from './types';
import { parentsPossibles } from './processus-presentation';
import { BoutonRaison } from '../components/PiedFenetre';

const VIA: Record<'fiche' | 'objectif', string> = {
  fiche: 'Rattaché depuis la fiche d’origine : modifiez-la pour le détacher.',
  objectif: 'Indicateur d’un objectif du processus : il se détache avec l’objectif.',
};
const AIDE: Record<NatureRattachement, string> = {
  objectifs: 'Objectifs que ce processus contribue à atteindre.',
  indicateurs: 'Indicateurs de performance du processus (ceux de ses objectifs s’ajoutent seuls).',
  swots: 'Analyses SWOT du processus.',
  risques: 'Risques qui concernent ce processus.',
  fournisseurs: 'Fournisseurs dont dépend ce processus.',
};

function useActualiser(smsi: string) {
  const qc = useQueryClient();
  return () =>
    Promise.all([actualiserObjectifsEtProcessus(qc, smsi), qc.invalidateQueries({ queryKey: ['types-processus'] })]);
}

function Rattachements({
  smsi,
  carte,
  donnees,
  modifiable,
}: {
  smsi: string;
  carte: CarteProcessus;
  donnees: ProcessusCartes;
  modifiable: boolean;
}) {
  const actualiser = useActualiser(smsi);
  const [envoi, setEnvoi] = useState(false);
  const verre = useMe().appearance.style === 'verre';
  const [categorie, setCategorie] = useState<NatureRattachement>(
    () => NATURES_RATTACHEMENT.find((n) => carte.rattaches[n] && donnees.candidats[n]) ?? 'objectifs',
  );
  const [ajout, setAjout] = useState(false);
  const [retrait, setRetrait] = useState<string | null>(null);
  const [choix, setChoix] = useState<Partial<Record<NatureRattachement, string | null>>>({});
  const agir = async (fn: () => Promise<unknown>, message: string) => {
    setEnvoi(true);
    try {
      await fn();
      setAjout(false);
      setRetrait(null);
      notifications.show({ message, color: 'green' });
      await actualiser();
    } catch (e) {
      notifications.show({ message: errorMessage(e), color: 'red' });
    } finally {
      setEnvoi(false);
    }
  };
  /** Processus d'un objectif, lus sur les cartes : l'écriture remplace la liste complète de l'objectif. */
  const processusDeLObjectif = (objectifId: string) =>
    donnees.processus.filter((p) => p.rattaches.objectifs?.some((o) => o.id === objectifId)).map((p) => p.id);
  const ecrireObjectif = (objectifId: string, ids: string[]) =>
    api('PATCH', `/api/grc/${smsi}/pilotage/objectifs/objectives/${objectifId}`, { body: { processes: ids } });

  const rattacher = (nature: NatureRattachement, ref: string) => {
    if (nature === 'objectifs') {
      const id = donnees.candidats.objectifs?.find((objectif) => objectif.ref === ref)?.id;
      if (!id) return;
      return agir(
        () => ecrireObjectif(id, [...new Set([...processusDeLObjectif(id), carte.id])]),
        'Objectif rattaché.',
      );
    }
    return agir(
      () =>
        api('POST', `/api/grc/${smsi}/links`, {
          body: { source: ref, target: carte.ref, type: RELATION_RATTACHEMENT[nature], note: '' },
        }),
      'Élément rattaché.',
    );
  };
  const detacher = (nature: NatureRattachement, r: { id: string; via: string; lienId: string | null }) => {
    if (nature === 'objectifs')
      return agir(
        () =>
          ecrireObjectif(
            r.id,
            processusDeLObjectif(r.id).filter((p) => p !== carte.id),
          ),
        'Objectif détaché.',
      );
    return agir(() => api('DELETE', `/api/grc/${smsi}/links/${r.lienId}`), 'Élément détaché.');
  };

  if (verre) {
    const liste = carte.rattaches[categorie];
    const candidats = donnees.candidats[categorie];
    const libelle = LIBELLES_RATTACHEMENT[categorie];
    const deja = new Set(liste?.map((r) => r.ref));
    const disponibles = candidats?.filter((c) => !deja.has(c.ref)) ?? [];
    return (
      <section className="pr-liens" aria-label="Éléments rattachés">
        <div className="pr-categories" role="group" aria-label="Nature des rattachements">
          {NATURES_RATTACHEMENT.map((n) => (
            <button
              type="button"
              key={n}
              aria-pressed={categorie === n}
              disabled={envoi}
              onClick={() => {
                setCategorie(n);
                setAjout(false);
                setRetrait(null);
              }}
            >
              {LIBELLES_RATTACHEMENT[n]}{' '}
              <span>{donnees.candidats[n] && carte.rattaches[n] ? carte.rattaches[n].length : '—'}</span>
            </button>
          ))}
        </div>
        {!liste || !candidats ? (
          <Text size="sm">Accès à cette catégorie non disponible.</Text>
        ) : (
          <>
            <Group justify="space-between" wrap="nowrap">
              {ajout ? (
                <Select
                  allowDeselect={false}
                  aria-label={`Rattacher : ${libelle}`}
                  searchable
                  autoFocus
                  flex={1}
                  placeholder={categorie === 'objectifs' ? 'Rechercher un objectif existant' : 'Rechercher un élément'}
                  disabled={envoi}
                  value={null}
                  data={disponibles.map((c) => ({
                    value: c.ref,
                    label: categorie === 'objectifs' ? `${c.id} · ${c.name}` : c.name,
                  }))}
                  onChange={(v) => {
                    if (v) void rattacher(categorie, v);
                  }}
                />
              ) : (
                <Text size="sm" c="dimmed">
                  {liste.length ? AIDE[categorie] : 'Aucun élément rattaché.'}
                </Text>
              )}
              {modifiable &&
                (ajout ? (
                  <Button variant="subtle" disabled={envoi} onClick={() => setAjout(false)}>
                    Annuler
                  </Button>
                ) : (
                  <ActionIcon
                    variant="subtle"
                    size="lg"
                    aria-label={categorie === 'objectifs' ? 'Rattacher un objectif existant' : `Ajouter · ${libelle}`}
                    title={
                      !disponibles.length
                        ? 'Aucun autre élément disponible'
                        : categorie === 'objectifs'
                          ? 'Rattacher un objectif existant'
                          : 'Rattacher un élément'
                    }
                    disabled={envoi || !disponibles.length}
                    onClick={() => {
                      setRetrait(null);
                      setAjout(true);
                    }}
                  >
                    <ProcessusIcone name="plus" />
                  </ActionIcon>
                ))}
            </Group>
            {liste.map((r) => {
              const direct = categorie === 'objectifs' || (r.via === 'lien' && !!r.lienId);
              return (
                <div key={r.ref} className="pr-lien">
                  <div>
                    <small>{r.id}</small> {r.name}
                    {!direct && r.via !== 'lien' && (
                      <Text size="xs" c="dimmed">
                        {VIA[r.via]}
                      </Text>
                    )}
                  </div>
                  {modifiable &&
                    direct &&
                    (retrait === r.ref ? (
                      <Group gap="xs" wrap="nowrap">
                        <Button variant="subtle" disabled={envoi} onClick={() => setRetrait(null)}>
                          Annuler
                        </Button>
                        <Button variant="light" color="red" loading={envoi} onClick={() => void detacher(categorie, r)}>
                          Retirer le lien
                        </Button>
                      </Group>
                    ) : (
                      <ActionIcon
                        variant="subtle"
                        size="lg"
                        aria-label={`Détacher ${r.name}`}
                        title="Retirer le lien"
                        disabled={envoi}
                        onClick={() => {
                          setAjout(false);
                          setRetrait(r.ref);
                        }}
                      >
                        <ProcessusIcone name="trash" />
                      </ActionIcon>
                    ))}
                </div>
              );
            })}
          </>
        )}
      </section>
    );
  }
  return (
    <Stack gap="md">
      {NATURES_RATTACHEMENT.map((nature) => {
        const liste = carte.rattaches[nature];
        const candidats = donnees.candidats[nature];
        if (liste === null || candidats === null)
          return (
            <Text key={nature} size="sm" c="dimmed">
              {LIBELLES_RATTACHEMENT[nature]} : vous n’avez pas le droit de consulter ce module.
            </Text>
          );
        const deja = new Set(liste.map((x) => x.ref));
        const proposes = candidats.filter((c) => !deja.has(c.ref));
        return (
          <Stack key={nature} gap="xs" aria-label={LIBELLES_RATTACHEMENT[nature]} role="group">
            <Group gap="xs">
              <Title order={3} size="h5">
                {LIBELLES_RATTACHEMENT[nature]}
              </Title>
              <Badge variant="light" color="gray">
                {liste.length}
              </Badge>
            </Group>
            <Text size="xs" c="dimmed">
              {AIDE[nature]}
            </Text>
            {liste.length === 0 && (
              <Text size="sm" c="dimmed">
                Aucun rattachement.
              </Text>
            )}
            <Group gap="xs">
              {liste.map((r) => {
                const detachable = nature === 'objectifs' ? true : r.via === 'lien';
                return (
                  <Badge
                    key={r.ref}
                    size="lg"
                    variant="light"
                    className="rattache"
                    title={r.via === 'lien' || nature === 'objectifs' ? undefined : VIA[r.via as 'fiche' | 'objectif']}
                    rightSection={
                      modifiable && detachable ? (
                        <ActionIcon
                          size="xs"
                          variant="transparent"
                          aria-label={`Détacher ${r.name}`}
                          disabled={envoi}
                          onClick={() => void detacher(nature, r)}
                        >
                          ×
                        </ActionIcon>
                      ) : undefined
                    }
                  >
                    {r.name}
                  </Badge>
                );
              })}
            </Group>
            {modifiable && (
              <Group align="flex-end">
                <Select
                  allowDeselect={false}
                  aria-label={`Rattacher : ${LIBELLES_RATTACHEMENT[nature]}`}
                  placeholder={proposes.length ? 'Rattacher…' : 'Rien d’autre à rattacher'}
                  searchable
                  disabled={!proposes.length || envoi}
                  data={proposes.map((c) => ({
                    value: c.ref,
                    label: nature === 'objectifs' ? `${c.id} · ${c.name}` : c.name,
                  }))}
                  value={choix[nature] ?? null}
                  onChange={(v) => {
                    setChoix((c) => ({ ...c, [nature]: null }));
                    if (v) void rattacher(nature, v);
                  }}
                />
              </Group>
            )}
          </Stack>
        );
      })}
    </Stack>
  );
}

export function FicheCarteProcessus({
  smsi,
  carte,
  donnees,
  modifiable,
  onClose,
  consultation,
  onModifier,
  onCancel,
  onSaved,
}: {
  smsi: string;
  carte: CarteProcessus;
  donnees: ProcessusCartes;
  modifiable: boolean;
  onClose: () => void;
  consultation: boolean;
  onModifier: () => void;
  /** Lecture distincte (refonte Neon) : « Annuler » revient à la consultation enregistrée, sans le brouillon. */
  onCancel?: () => void;
  /** Après un enregistrement réussi et l'actualisation des données (retour à la consultation). */
  onSaved?: () => void;
}) {
  const actualiser = useActualiser(smsi);
  const verre = useMe().appearance.style === 'verre';
  const identite = {
    name: carte.name,
    owner: carte.owner,
    family: carte.family,
    parent: carte.parent,
    purpose: carte.purpose,
  };
  const [v, setV] = useState(identite);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<unknown>(null);
  const modifie =
    v.name !== carte.name ||
    v.owner !== carte.owner ||
    v.family !== carte.family ||
    v.parent !== carte.parent ||
    v.purpose !== carte.purpose;
  // Un processus ne peut pas avoir pour parent l'un de ses descendants, même éloigné.
  const parents = parentsPossibles(donnees.processus, carte.id);
  const enregistrer = async () => {
    setEnvoi(true);
    try {
      setErreur(null);
      await api('PATCH', `/api/grc/${smsi}/pilotage/objectifs/processes/${carte.id}`, { body: v });
      notifications.show({ message: 'Processus enregistré.', color: 'green' });
      await actualiser();
      onSaved?.();
    } catch (e) {
      setErreur(e);
    } finally {
      setEnvoi(false);
    }
  };
  const type = donnees.types.find((t) => t.code === carte.family);
  const parent = donnees.processus.find((p) => p.id === carte.parent);
  const enfants = donnees.processus.filter((p) => p.parent === carte.id);
  return (
    <Modal
      opened
      onClose={onClose}
      size={verre ? '42rem' : 'xl'}
      centered
      classNames={{ content: verre ? 'pr-fiche-verre' : 'fenetre-admin' }}
      title={`${carte.id} · ${carte.name}`}
    >
      <Stack gap={verre ? 'sm' : 'lg'}>
        {consultation ? (
          <>
            <Group justify="space-between" wrap="nowrap">
              <div>
                <Text size="sm">
                  {type?.label || carte.family || 'Sans type'}
                  {type?.archived && ' (archivé)'} · {carte.owner ? `Pilote : ${carte.owner}` : 'Pilote non renseigné'}
                </Text>
                {carte.parent && <Text size="sm">Parent · {parent?.name || carte.parent}</Text>}
                {!!enfants.length && <Text size="sm">Sous-processus · {enfants.map((p) => p.name).join(' · ')}</Text>}
              </div>
              {modifiable && (
                <ActionIcon
                  size="lg"
                  variant="subtle"
                  aria-label="Modifier le processus"
                  title="Modifier le processus"
                  onClick={() => {
                    setV(identite);
                    setErreur(null);
                    onModifier();
                  }}
                >
                  <ProcessusIcone name="edit" />
                </ActionIcon>
              )}
            </Group>
            <Text className="pr-finalite">{carte.purpose || 'Finalité non renseignée'}</Text>
          </>
        ) : (
          <>
            <ErrorAlert error={erreur} />
            <Group grow align="flex-start">
              <TextInput
                label="Nom du processus"
                disabled={!modifiable}
                value={v.name}
                onChange={(e) => setV({ ...v, name: e.currentTarget.value })}
              />
              <TextInput
                label="Pilote"
                disabled={!modifiable}
                value={v.owner}
                onChange={(e) => setV({ ...v, owner: e.currentTarget.value })}
              />
            </Group>
            <Group grow align="flex-start">
              <Select
                label="Type de processus"
                clearable
                disabled={!modifiable}
                data={optionsTypesProcessus(donnees.types as TypeProcessusDto[], carte.family)}
                value={v.family || null}
                onChange={(f) => setV({ ...v, family: f ?? '' })}
              />
              <Select
                label="Processus parent"
                clearable
                searchable
                disabled={!modifiable}
                placeholder={verre ? 'Aucun' : 'Aucun (processus de premier niveau)'}
                data={parents.map((p) => ({ value: p.id, label: `${p.id} · ${p.name}` }))}
                value={v.parent || null}
                onChange={(p) => setV({ ...v, parent: p ?? '' })}
              />
            </Group>
            <Textarea
              label="Finalité"
              autosize
              minRows={2}
              maxRows={verre ? 5 : undefined}
              disabled={!modifiable}
              value={v.purpose}
              onChange={(e) => setV({ ...v, purpose: e.currentTarget.value })}
            />
            {modifiable && (
              <Group justify="flex-end">
                {onCancel && (
                  <Button variant="default" onClick={onCancel} disabled={envoi}>
                    Annuler
                  </Button>
                )}
                <BoutonRaison
                  loading={envoi}
                  raison={
                    !v.name.trim()
                      ? 'Saisissez le nom du processus pour l’enregistrer.'
                      : !modifie && 'Aucune modification à enregistrer.'
                  }
                  onClick={() => void enregistrer()}
                >
                  Enregistrer
                </BoutonRaison>
              </Group>
            )}
          </>
        )}
        {(!verre || consultation) && (
          <Rattachements smsi={smsi} carte={carte} donnees={donnees} modifiable={modifiable} />
        )}
        {verre ? (
          consultation && (
            <Group justify="space-between">
              <Button component={Link} to="/pilotage/processus" variant="subtle">
                Objectifs par processus
              </Button>
              <Button variant="default" onClick={onClose}>
                Fermer
              </Button>
            </Group>
          )
        ) : (
          <Group justify="space-between">
            <APropos label="Aide et précisions">
              <Text size="sm" c="dimmed">
                Fiche détaillée (ISO 9001, 4.4.1), objectifs et indicateurs : page « Objectifs par processus ».
              </Text>
            </APropos>
            <Button component={Link} to="/pilotage/processus" variant="default" size="compact-sm">
              Ouvrir les objectifs par processus
            </Button>
          </Group>
        )}
      </Stack>
    </Modal>
  );
}

export function NouveauProcessus({
  smsi,
  types,
  processus,
  onClose,
  onCree,
}: {
  smsi: string;
  types: TypeProcessusDto[];
  processus: CarteProcessus[];
  onClose: () => void;
  onCree: (id: string) => void;
}) {
  const actualiser = useActualiser(smsi);
  const verre = useMe().appearance.style === 'verre';
  const premier = types.find((t) => !t.archived)?.code ?? '';
  const [v, setV] = useState({ name: '', owner: '', family: premier, parent: '' });
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<unknown>(null);
  const creer = async () => {
    setEnvoi(true);
    try {
      setErreur(null);
      const corps = { name: v.name, owner: v.owner, family: v.family, ...(v.parent ? { parent: v.parent } : {}) };
      const r = await api<{ id: string }>('POST', `/api/grc/${smsi}/pilotage/objectifs/processes`, { body: corps });
      notifications.show({ message: 'Processus créé.', color: 'green' });
      await actualiser();
      onCree(r.id);
    } catch (e) {
      setErreur(e);
    } finally {
      setEnvoi(false);
    }
  };
  return (
    <Modal
      opened
      onClose={onClose}
      centered
      size={verre ? '28rem' : undefined}
      title="Nouveau processus"
      classNames={{ content: verre ? 'pr-fiche-verre' : 'fenetre-admin' }}
    >
      <Stack gap={verre ? 'sm' : 'md'}>
        <ErrorAlert error={erreur} />
        <TextInput
          label="Nom du processus"
          required
          data-autofocus
          value={v.name}
          onChange={(e) => setV({ ...v, name: e.currentTarget.value })}
        />
        <Select
          label="Type de processus"
          allowDeselect={false}
          data={types.filter((t) => !t.archived).map((t) => ({ value: t.code, label: t.label }))}
          value={v.family}
          onChange={(f) => setV({ ...v, family: f ?? '' })}
        />
        <Select
          label={verre ? 'Processus parent' : 'Processus parent (pour un sous-processus)'}
          placeholder={verre ? 'Aucun' : undefined}
          clearable
          searchable
          data={processus.map((p) => ({ value: p.id, label: `${p.id} · ${p.name}` }))}
          value={v.parent || null}
          onChange={(p) => setV({ ...v, parent: p ?? '' })}
        />
        <TextInput label="Pilote" value={v.owner} onChange={(e) => setV({ ...v, owner: e.currentTarget.value })} />
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            Annuler
          </Button>
          <BoutonRaison
            loading={envoi}
            raison={!v.name.trim() && 'Saisissez le nom du processus pour le créer.'}
            onClick={() => void creer()}
          >
            Créer
          </BoutonRaison>
        </Group>
      </Stack>
    </Modal>
  );
}
