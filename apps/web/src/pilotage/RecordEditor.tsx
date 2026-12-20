import { RISK_SCHEMAS } from '@suivi/shared';
import { AssociationsVerre } from './AssociationsVerre';
import { FicheRevue } from './RevueVerre';
import { APropos, ConfirmDialog } from '@suivi/ui';
import { BarreFiltres } from '../components/BarreFiltres';
import { Alert, Button, Group, Modal, MultiSelect, Select, Stack, Text, Textarea, TextInput } from '@mantine/core';
import {
  GRC_LABELS,
  GRC_LIBELLES_AJOUT,
  GRC_MODULES,
  PILOTAGE_FIELDS,
  PILOTAGE_SCHEMAS,
  type BusinessPolicy,
  type GrcKind,
  type GrcObject,
} from '@suivi/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api, get } from '../api';
import { ErrorAlert, fmtDate } from '../components/common';
import { useCan, useMe } from '../session';
import { Fields, type Source } from './Fields';
import { Relations } from '../grc/Relations';
import { MigrationEtude } from '../config-grc/MigrationEtude';
import { SelecteurResponsable, useResponsables } from '../components/selecteurs';
import { SelecteurRegistre } from '../registres/SelecteurRegistre';
import { SwotEdition } from './SwotEdition';
import { ecrireFiche } from './ecrire-fiche';
import { EditionContexte } from './ContexteLecture';
import { modifierContexte, type ElementContexte } from './contexte-edition';
import { ContextPresentation, LiensEnLecture } from './ContextPresentation';
import { PartieVerre } from './PartieVerre';
import { PartiePresentation } from './PartiePresentation';
import { FicheRoleVerre } from './FicheRoleVerre';
import { ORDRE_CHAMPS_ROLE } from './role-verre';
import { BoutonRaison, ConfirmationArchivage, PiedFenetre } from '../components/PiedFenetre';

/** Lecture distincte (refonte Neon, ADR 0093, décision du RSSI du 13/11/2026) : une fiche existante de ces types s'ouvre
    d'abord en présentation ; « Modifier » ouvre le formulaire ci-dessous. Les autres types gardent leur ouverture. */
const LECTURE_DISTINCTE: readonly GrcKind[] = ['context', 'stakeholder'];
/** Ouverture ciblée d'une fiche (Périmètre et contexte en dossier, 27/11/2026) : `onglet` ouvre la présentation sur cet
    onglet ; `champ` ouvre directement le formulaire, curseur dans ce champ (droit de modification requis, sinon la
    présentation s'ouvre comme d'habitude). Sans précision : ouverture habituelle. */
export type VueFiche = {
  swot?: 'identite' | 'liens' | 'historique' | 'archiver';
  edition?: ElementContexte;
  onglet?: 'presentation' | 'links' | 'history';
  champ?: string;
};
export function RecordEditor({
  smsi,
  kind,
  object,
  opened,
  onClose,
  policy,
  initial,
  vue,
}: {
  smsi: string;
  kind: GrcKind;
  object: GrcObject | null;
  opened: boolean;
  onClose: () => void;
  policy: BusinessPolicy;
  /** Valeurs initiales d'une création (par exemple l'étude EBIOS RM de rattachement). */
  initial?: Record<string, unknown>;
  /** Onglet ou champ visé à l'ouverture (fiches à lecture distincte). */
  vue?: VueFiche;
}) {
  const can = useCan(),
    qc = useQueryClient(),
    // Style « Verre » : la fiche d'un rôle prend la fenêtre du dessin FicheRole (28/11/2026), mêmes champs et écritures.
    verre = useMe().appearance.style === 'verre',
    ebiosVerre = verre && kind in RISK_SCHEMAS,
    revueVerre = verre && kind === 'management_review',
    roleVerre = verre && kind === 'governance',
    contexteVerre = verre && kind === 'context';
  const [baseRevue, setBaseRevue] = useState('');
  const [sortieRevue, setSortieRevue] = useState(false);
  const [name, setName] = useState(''),
    [data, setData] = useState<Record<string, unknown>>({}),
    [search, setSearch] = useState(''),
    [registreId, setRegistreId] = useState<string | null>(null),
    [error, setError] = useState<unknown>(null),
    [saving, setSaving] = useState(false),
    [archivage, setArchivage] = useState(false),
    // Fenêtre montée déjà ouverte (nouvelle fiche) sur un champ visé : formulaire d'emblée.
    [modification, setModification] = useState(() => opened && !!vue?.champ);
  // Chaque ouverture (ou changement de fiche) repart de la présentation, ou du formulaire quand un champ est visé : réglé
  // pendant le rendu, sans afficher l'autre fenêtre une image. À la fermeture, la fenêtre affichée reste la même jusqu'à
  // la fin de sa transition.
  const ouverture = opened ? (object?.id ?? '') : null;
  const [ouvertureVue, setOuvertureVue] = useState(ouverture);
  if (ouverture !== ouvertureVue) {
    setOuvertureVue(ouverture);
    if (ouverture !== null) setModification(!!vue?.champ);
  }
  const sources = useQuery({
    queryKey: ['grc', smsi, 'sources', search],
    queryFn: () => get<{ items: Source[] }>(`/api/grc/${smsi}/sources?search=${encodeURIComponent(search)}`),
    enabled: opened,
  });
  const owners = useResponsables(smsi, opened);
  const history = useQuery({
    queryKey: ['grc', smsi, 'history', object?.id],
    queryFn: () =>
      get<{ version: number; reason: string; createdAt: string; createdBy: string }[]>(
        `/api/grc/${smsi}/objects/${object!.id}/history`,
      ),
    enabled: opened && !!object && !object.id.startsWith('legacy:'),
  });
  const readonly = !can(GRC_MODULES[kind], 'modifier') || object?.data.status === 'closed';
  const porteurType = (PILOTAGE_FIELDS[kind] ?? []).some((f) => f.type === 'responsable');
  useEffect(() => {
    if (opened) {
      const nomInitial = object?.name ?? (typeof initial?.name === 'string' ? initial.name : '');
      setName(nomInitial);
      const d: Record<string, unknown> = object
        ? { ...object.data }
        : kind in PILOTAGE_SCHEMAS
          ? PILOTAGE_SCHEMAS[kind as keyof typeof PILOTAGE_SCHEMAS].parse({})
          : { description: '', ownerId: null, refs: [] };
      if (!object)
        for (const f of PILOTAGE_FIELDS[kind] ?? [])
          if (d[f.key] === undefined && f.type !== 'responsable')
            d[f.key] =
              f.type === 'boolean'
                ? false
                : f.type === 'number'
                  ? 0
                  : f.type === 'select'
                    ? (f.options?.[0]?.value ?? '')
                    : f.type === 'refs' || f.type === 'multi'
                      ? []
                      : f.type === 'ref' || f.type === 'niveau'
                        ? null
                        : '';
      if (!object && initial) Object.assign(d, initial);
      delete d.name;
      if (kind === 'evidence' && ['validated', 'rejected'].includes(String(d.status))) d.status = 'draft';
      if (['continuity_plan', 'management_review'].includes(kind) && d.status === 'validated') d.status = 'draft';
      if (kind === 'nonconformity' && d.status !== 'closed') {
        d.effectiveness = 'pending';
        d.effectivenessNote = '';
        d.closureNote = '';
        d.closureOpenLinksReason = '';
        d.closedAt = '';
      }
      if (kind === 'control' && !d.frequency) d.frequency = policy.catalogues.frequencies[0]!.id;
      if (['control', 'evidence', 'measure'].includes(kind) && !d.category)
        d.category = (
          kind === 'control'
            ? policy.catalogues.controlTypes
            : kind === 'evidence'
              ? policy.catalogues.proofCategories
              : policy.catalogues.measureCategories
        )[0]!.id;
      if (kind === 'management_review' || kind in RISK_SCHEMAS) {
        setBaseRevue(JSON.stringify([nomInitial, d]));
        setSortieRevue(false);
      }
      setData(d);
      setError(null);
    }
    setArchivage(false);
  }, [opened, object, kind, policy, initial]);
  const set = (key: string, value: unknown) => setData((old) => ({ ...old, [key]: value }));
  // Archivage d'une fiche du Pilotage depuis l'écran (BUG-052) : la fiche reste consultable, ses décisions et preuves aussi.
  const archiver = async () => {
    if (!object || saving || !archivable) return;
    setSaving(true);
    try {
      await api('DELETE', `/api/grc/${smsi}/objects/${object.id}`, { ifMatch: object.version });
      await qc.invalidateQueries({ queryKey: ['grc', smsi] });
      onClose();
    } catch (e) {
      setError(e);
    } finally {
      setSaving(false);
    }
  };
  const save = async (contenu = data, intitule = name) => {
    setSaving(true);
    try {
      await ecrireFiche(smsi, kind, object, contenu, intitule, registreId);
      await qc.invalidateQueries({ queryKey: ['grc', smsi] });
      onClose();
    } catch (e) {
      setError(e);
    } finally {
      setSaving(false);
    }
  };
  const refs = Array.isArray(data.refs) ? (data.refs as string[]) : [];
  const options = [...(sources.data?.items ?? [])];
  for (const ref of refs)
    if (!options.some((s) => s.ref === ref)) options.push({ ref, name: 'Référence déjà liée', kind: '' });
  const archivable = !!object && !object.id.startsWith('legacy:') && can(GRC_MODULES[kind], 'supprimer');
  const boutonArchiver = (
    <Button variant={roleVerre ? 'default' : 'subtle'} onClick={() => setArchivage(true)}>
      Archiver la fiche
    </Button>
  );
  const confirmationArchivage = (
    <Alert>
      <Text>Confirmer l’archivage ? Les décisions, preuves et historiques sont conservés.</Text>
      <Group gap="xs">
        <Button onClick={() => void archiver()}>Confirmer l’archivage</Button>
        <Button variant="subtle" onClick={() => setArchivage(false)}>
          Annuler
        </Button>
      </Group>
    </Alert>
  );
  const commandeArchivage = archivable && <div>{!archivage ? boutonArchiver : confirmationArchivage}</div>;
  const cible = vue?.edition;
  if (contexteVerre && cible && object && !readonly) {
    return opened ? (
      <EditionContexte
        cible={cible}
        fermer={onClose}
        erreur={error}
        saving={saving}
        enregistrer={(texte, justification) =>
          void save(modifierContexte(object.data, cible, texte, justification), object.name)
        }
      />
    ) : null;
  }
  const lectureDistincte = LECTURE_DISTINCTE.includes(kind) && !!object;
  if (lectureDistincte && object && !(verre && kind === 'stakeholder') && (!modification || readonly)) {
    const responsable = owners.data?.find((o) => o.id === object.data.ownerId);
    const presentation = {
      smsi,
      object,
      opened,
      onClose,
      onModify: readonly
        ? undefined
        : () => {
            // Le formulaire repart des valeurs enregistrées : un brouillon annulé n'est pas conservé.
            setName(object.name);
            setData({ ...object.data });
            setError(null);
            setArchivage(false);
            setModification(true);
          },
      ownerLabel:
        responsable?.displayName ||
        responsable?.username ||
        String(object.data.ownerLabel || (object.data.ownerId ? 'Responsable non disponible' : 'Non attribué')),
      sources: options,
      history: history.data,
      historyLoading: history.isPending,
      error: error ?? sources.error ?? owners.error ?? history.error,
      archivage: commandeArchivage,
    };
    return kind === 'context' ? (
      <ContextPresentation {...presentation} ongletInitial={vue?.onglet} />
    ) : (
      <PartiePresentation {...presentation} />
    );
  }
  // Champs et onglets de la fiche, communs à la fenêtre habituelle et à celle d'un rôle en style « Verre » (mêmes
  // valeurs, mêmes écritures, mêmes droits) ; seule leur disposition change.
  const erreurFiche = <ErrorAlert error={error ?? sources.error ?? owners.error} />;
  const alerteVerification = object &&
    ['validated', 'effectiveness'].includes(String(object.data.status)) &&
    !readonly && (
      <Alert>Une modification demande une nouvelle vérification. Les décisions précédentes restent conservées.</Alert>
    );
  const noteLectureSeule = readonly && <Text>Cette fiche est consultable en lecture seule.</Text>;
  const champIntitule = (
    <TextInput label="Intitulé" value={name} onChange={(e) => setName(e.currentTarget.value)} disabled={readonly} />
  );
  const champDescription = (
    <Textarea
      label="Description"
      {...(revueVerre ? { autosize: true, minRows: 1, maxRows: 4 } : {})}
      value={String(data.description ?? '')}
      onChange={(e) => set('description', e.currentTarget.value)}
      disabled={readonly}
    />
  );
  const champRegistre = (
    <SelecteurRegistre
      smsi={smsi}
      kind={kind}
      data={data}
      object={object}
      value={registreId}
      onChange={setRegistreId}
      disabled={readonly}
    />
  );
  // Un porteur typé déclaré dans les champs (mesure, ADR 0118) remplace le choix d'une seule personne.
  const champResponsable = !porteurType && (
    <SelecteurResponsable
      smsi={smsi}
      value={typeof data.ownerId === 'string' ? data.ownerId : null}
      onChange={(v) => set('ownerId', v)}
      disabled={readonly}
    />
  );
  const champsFiltres = (filtreRevue?: (cle: string) => boolean) => (
    <Fields
      ebios={ebiosVerre}
      filtreRevue={filtreRevue}
      kind={kind}
      data={data}
      onChange={set}
      sources={options}
      readonly={readonly}
      smsi={smsi}
      champActif={vue?.champ}
      ordre={roleVerre ? ORDRE_CHAMPS_ROLE : undefined}
    />
  );
  const champsMetier = champsFiltres();
  // Style « Verre », fiche « Périmètre et contexte » : un seul champ, qui cherche et relie un élément ou un document déjà
  // présent dans l'application. Les relations déjà posées restent lisibles et retirables dessous.
  const ongletLiens = contexteVerre ? (
    <Stack>
      <MultiSelect
        label="Liens et documents de l’application"
        placeholder="Rechercher un élément ou un document"
        nothingFoundMessage="Aucun élément trouvé"
        searchable
        searchValue={search}
        onSearchChange={setSearch}
        data={options.map((s) => ({ value: s.ref, label: s.name }))}
        value={refs}
        onChange={(v) => set('refs', v)}
        disabled={readonly}
      />
      {object && (
        <Relations
          smsi={smsi}
          source={object.id.startsWith('legacy:') ? object.id : 'object:' + object.id}
          sourceKind={object.id.startsWith('legacy:') ? undefined : kind}
          lecture
        />
      )}
    </Stack>
  ) : (
    <Stack>
      {verre ? (
        <AssociationsVerre
          label="Éléments liés"
          ajouter="Associer un élément"
          options={(sources.data?.items ?? []).map((s) => ({ value: s.ref, label: s.name }))}
          value={refs}
          onChange={(v) => set('refs', v)}
          onSearch={(v) => setSearch(v.slice(0, 200))}
          readonly={readonly}
        />
      ) : (
        <>
          <APropos label="Aide et précisions">
            <Text>Reliez les référentiels, exigences, processus, actifs, risques ou documents déjà présents.</Text>
          </APropos>
          <BarreFiltres label="Rechercher une référence">
            <TextInput
              label="Rechercher une référence"
              value={search}
              onChange={(e) => setSearch(e.currentTarget.value)}
            />
          </BarreFiltres>
          <MultiSelect
            label="Éléments liés"
            searchable
            data={options.map((s) => ({ value: s.ref, label: s.name }))}
            value={refs}
            onChange={(v) => set('refs', v)}
            disabled={readonly}
          />
        </>
      )}
      {object && (
        <Relations
          smsi={smsi}
          source={object.id.startsWith('legacy:') ? object.id : 'object:' + object.id}
          sourceKind={object.id.startsWith('legacy:') ? undefined : kind}
        />
      )}
    </Stack>
  );
  const ongletHistorique = (
    <Stack>
      <ErrorAlert error={history.error} />
      {object?.id.startsWith('legacy:') && (
        <Text>
          La fiche reste dans la source historique. Les réalisations et validations sont consultables depuis le
          registre.
        </Text>
      )}
      {history.data?.map((h) => (
        <Text key={h.version}>
          Version {h.version} · {fmtDate(h.createdAt)} · {h.createdBy} · {h.reason}
        </Text>
      ))}
    </Stack>
  );
  // Style « Verre », fenêtre d'un rôle : bouton principal plein (violet de verre.css) ; ailleurs, la variante du thème.
  const boutonEnregistrer = !readonly && (
    <BoutonRaison
      className={
        contexteVerre || (verre && (kind === 'stakeholder' || kind === 'swot')) ? 'fiche-enregistrer' : undefined
      }
      variant={roleVerre ? 'filled' : undefined}
      loading={saving}
      raison={!name.trim() && 'Saisissez l’intitulé de la fiche pour l’enregistrer.'}
      onClick={() => void save()}
    >
      Enregistrer
    </BoutonRaison>
  );
  if (verre && kind === 'swot' && object && vue?.swot) {
    const rubrique = vue.swot;
    const archive = rubrique === 'archiver';
    if (!opened || (archive && !archivable)) return null;
    const titre = {
      identite: 'Nom et responsable',
      liens: 'Liens et justificatifs',
      historique: 'Historique',
      archiver: 'Archiver l’analyse',
    }[rubrique];
    const edition = !readonly && (rubrique === 'identite' || rubrique === 'liens');
    return (
      <Modal
        opened
        centered
        size={rubrique === 'liens' ? 'lg' : 'md'}
        title={titre}
        onClose={onClose}
        closeButtonProps={{ 'aria-label': 'Fermer' }}
        classNames={{ content: 'fiche-defilement ctx-dialogue' }}
      >
        <Stack>
          <ErrorAlert error={error} />
          {rubrique !== 'identite' && <Text className="texte-titre">{object.name}</Text>}
          {rubrique === 'identite' && (
            <>
              <ErrorAlert error={owners.error} />
              {champIntitule}
              {champResponsable}
              {champRegistre}
              {champDescription}
            </>
          )}
          {rubrique === 'liens' && (
            <>
              <ErrorAlert error={sources.error} />
              {readonly ? (
                <LiensEnLecture smsi={smsi} object={object} opened={opened} sources={options} />
              ) : (
                ongletLiens
              )}
            </>
          )}
          {rubrique === 'historique' && (
            <>
              <Text size="sm">Version {object.version}</Text>
              {ongletHistorique}
            </>
          )}
          {archive && <Text>Confirmer l’archivage ? Les décisions, preuves et historiques sont conservés.</Text>}
          <Group justify="flex-end">
            <Button variant="default" data-autofocus={archive || undefined} disabled={saving} onClick={onClose}>
              {archive || edition ? 'Annuler' : 'Fermer'}
            </Button>
            {edition && boutonEnregistrer}
            {archive && (
              <Button color="red" loading={saving} onClick={() => void archiver()}>
                Confirmer l’archivage
              </Button>
            )}
          </Group>
        </Stack>
      </Modal>
    );
  }
  if (verre && kind === 'swot')
    return opened ? (
      <SwotEdition
        key={object?.id ?? 'ajout'}
        object={object}
        data={data}
        changer={setData}
        readonly={readonly}
        fermer={onClose}
        erreur={error ?? sources.error ?? owners.error}
        saving={saving}

        identite={
          <>
            {champIntitule}
            {champResponsable}
            {champRegistre}
            {object && champDescription}
          </>
        }
        liens={
          object && readonly ? (
            <LiensEnLecture smsi={smsi} object={object} opened={opened} sources={options} />
          ) : (
            ongletLiens
          )
        }
        historique={
          <>
            {ongletHistorique}
            {commandeArchivage}
          </>
        }
        enregistrer={boutonEnregistrer}
      />
    ) : null;
  if (verre && kind === 'stakeholder') {
    const responsable = owners.data?.find((o) => o.id === object?.data.ownerId);
    return opened ? (
      <PartieVerre
        key={object?.id ?? 'ajout'}
        object={object}
        readonly={readonly}
        owner={
          responsable?.displayName ||
          responsable?.username ||
          String(object?.data.ownerLabel || (object?.data.ownerId ? 'Responsable non disponible' : 'Non attribué'))
        }
        nom={champIntitule}
        description={champDescription}
        responsable={champResponsable}
        registre={champRegistre}
        historique={
          <>
            {ongletHistorique}
            {commandeArchivage}
          </>
        }
        liens={object && <LiensEnLecture smsi={smsi} object={object} opened={opened} sources={options} />}
        editeurLiens={ongletLiens}
        supprimer={(cle) => object && void save({ ...object.data, [cle]: '' }, object.name)}
        erreur={erreurFiche}
        fermer={onClose}
        data={data}
        set={set}
        saving={saving}
        annuler={() => {
          setName(object?.name ?? '');
          setData({ ...object?.data });
          setError(null);
          setArchivage(false);
        }}
        enregistrer={boutonEnregistrer}
      />
    ) : null;
  }
  if (roleVerre)
    return (
      <FicheRoleVerre
        smsi={smsi}
        object={object}
        opened={opened}
        onClose={onClose}
        titre={object ? object.name : GRC_LIBELLES_AJOUT[kind]}
        avertissements={
          <>
            {erreurFiche}
            {alerteVerification}
            {noteLectureSeule}
          </>
        }
        intitule={champIntitule}
        champs={champsMetier}
        complements={
          <>
            {champDescription}
            {champRegistre}
            {champResponsable}
          </>
        }
        liens={ongletLiens}
        historique={ongletHistorique}
        archiver={archivable && !archivage && boutonArchiver}
        confirmationArchivage={archivable && archivage && confirmationArchivage}
        enregistrer={boutonEnregistrer}
      />
    );
  if (contexteVerre && !object)
    return (
      <Modal
        opened={opened}
        onClose={onClose}
        centered
        title="Ajouter une fiche de contexte"
        size="md"
        closeButtonProps={{ 'aria-label': 'Fermer' }}
      >
        <Stack>
          {erreurFiche}
          {champIntitule}
          {champResponsable}
          {champRegistre}
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose}>
              Annuler
            </Button>
            {boutonEnregistrer}
          </Group>
        </Stack>
      </Modal>
    );
  const fermerFiche = () => {
    if ((revueVerre || ebiosVerre) && !readonly && baseRevue && baseRevue !== JSON.stringify([name, data]))
      setSortieRevue(true);
    else onClose();
  };
  return (
    <Modal
      opened={opened}
      onClose={fermerFiche}
      title={object ? `${lectureDistincte ? 'Modifier' : 'Fiche'} — ${GRC_LABELS[kind]}` : GRC_LIBELLES_AJOUT[kind]}
      size={revueVerre || ebiosVerre ? 'xl' : contexteVerre ? 'md' : 'lg'}
      centered={contexteVerre || revueVerre || ebiosVerre}
      closeButtonProps={{ 'aria-label': 'Fermer la fiche' }}
      classNames={
        ebiosVerre
          ? { content: 'em-fiche rd-fenetre fiche-defilement' }
          : revueVerre
            ? { content: 'rd-fenetre fiche-defilement' }
            : contexteVerre
              ? { content: 'fiche-compacte fiche-defilement' }
              : { content: 'fenetre-fiche', body: 'fenetre-fiche-corps' }
      }
    >
      <Stack className={contexteVerre ? 'fiche-saisie' : undefined}>
        {(revueVerre || ebiosVerre) && sortieRevue && (
          <ConfirmDialog
            opened
            title="Quitter sans enregistrer ?"
            message="Les modifications de cette fiche seront perdues."
            confirmLabel="Quitter sans enregistrer"
            cancelLabel="Rester"
            color="orange"
            onClose={() => setSortieRevue(false)}
            onConfirm={() => {
              setSortieRevue(false);
              onClose();
            }}
          />
        )}
        {erreurFiche}
        {alerteVerification}
        {noteLectureSeule}
        {ebiosVerre ? (
          <div className="em-form">
            <div className="em-identite">
              {champIntitule}
              {champResponsable}
              {champRegistre}
            </div>
            {champsMetier}
            <details>
              <summary>Description et justificatifs</summary>
              {champDescription}
              {ongletLiens}
            </details>
            {object && (
              <details>
                <summary>Historique</summary>
                {ongletHistorique}
              </details>
            )}{' '}
            {kind === 'risk_study' && object && !object.id.startsWith('legacy:') && (
              <MigrationEtude smsi={smsi} study={object} readonly={readonly} onDone={onClose} />
            )}
          </div>
        ) : revueVerre ? (
          <FicheRevue
            key={object?.id ?? 'creation'}
            identite={
              <>
                {champIntitule}
                {champDescription}
                {champRegistre}
                {champResponsable}
              </>
            }
            champs={champsFiltres}
            liens={ongletLiens}
            historique={object && ongletHistorique}
          />
        ) : (
          <>
            <Stack className="fenetre-formulaire grille-reguliere">
              {champIntitule}
              {champDescription}
              {champRegistre}
              {champResponsable}
              {champsMetier}
              {kind === 'risk_study' && object && !object.id.startsWith('legacy:') && (
                <MigrationEtude smsi={smsi} study={object} readonly={readonly} onDone={onClose} />
              )}
              {['control', 'evidence', 'measure'].includes(kind) && (
                <Select
                  allowDeselect={false}
                  label={
                    kind === 'control'
                      ? 'Type de contrôle'
                      : kind === 'evidence'
                        ? 'Catégorie de preuve'
                        : 'Catégorie de mesure'
                  }
                  data={(kind === 'control'
                    ? policy.catalogues.controlTypes
                    : kind === 'evidence'
                      ? policy.catalogues.proofCategories
                      : policy.catalogues.measureCategories
                  ).map((c) => ({ value: c.id, label: c.label }))}
                  value={String(data.category ?? '')}
                  onChange={(v) => set('category', v)}
                  disabled={readonly}
                />
              )}
              {kind === 'control' && (
                <Select
                  allowDeselect={false}
                  label="Fréquence"
                  data={policy.catalogues.frequencies.map((f) => ({ value: f.id, label: f.label }))}
                  value={String(data.frequency ?? '')}
                  onChange={(v) => set('frequency', v)}
                  disabled={readonly}
                />
              )}
            </Stack>
            <Text className="texte-titre" data-fiche-section="Liens et justificatifs">
              Liens et justificatifs
            </Text>
            {ongletLiens}
            {object && (
              <>
                <Text className="texte-titre" data-fiche-section="Historique">
                  Historique
                </Text>
                {ongletHistorique}
              </>
            )}
          </>
        )}
        <PiedFenetre
          // Fiche à lecture distincte : retour à la présentation enregistrée, sans conserver le brouillon.
          onAnnuler={lectureDistincte ? () => setModification(false) : fermerFiche}
          annuler={readonly && !lectureDistincte ? 'Fermer' : 'Annuler'}
          avecEnregistrer={!readonly}
          onEnregistrer={() => void save()}
          enCours={saving}
          raisonDesactive={!name.trim() && 'Saisissez l’intitulé de la fiche pour l’enregistrer.'}
          gauche={
            archivable &&
            (archivage ? (
              <ConfirmationArchivage onConfirmer={() => void archiver()} onRenoncer={() => setArchivage(false)} />
            ) : (
              boutonArchiver
            ))
          }
        />
      </Stack>
    </Modal>
  );
}
