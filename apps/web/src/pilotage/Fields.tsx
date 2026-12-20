import { IllustrationPhase } from './IllustrationPhase';
import { AssociationsVerre } from './AssociationsVerre';
import { ListeRevue } from './ListeRevue';
import { Checkbox, Fieldset, MultiSelect, NumberInput, Select, Stack, Textarea, TextInput, Text } from '@mantine/core';
import { PHASES_MODE_OPERATOIRE, jourDuChamp, PILOTAGE_FIELDS, type GrcKind, type PilotageField } from '@suivi/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { get } from '../api';
import { ancienChamp, BlocEchelleScenario, estScenario, useEchelleScenario } from '../config-grc/EchellesScenario';
import { BlocGravite, useGravite } from '../config-grc/Gravite';
import { BlocPertinence, ConfigurationEtude, usePertinence } from '../config-grc/Pertinence';
import { SocleEditeur } from '../grc/SocleEditeur';
import { SelecteurResponsableTypé, usePerimetres } from '../components/selecteurs';
/** Contexte (refonte Neon, lot 3) : les deux champs restent des textes libres ; seule une catégorie écrite explicitement
    classe ses lignes dans la présentation (categories-contexte.ts). */
const AIDE_CATEGORIES_CONTEXTE: Record<string, string> = {
  issues:
    'Séparez les catégories par les titres « Enjeux internes : » et « Enjeux externes : », chacun sur sa ligne. Le reste apparaît dans « À préciser ».',
  interfaces:
    'Séparez les catégories par les titres « Interfaces : » et « Dépendances : », chacun sur sa ligne. Le reste apparaît dans « À préciser ».',
};
export interface Source {
  ref: string;
  name: string;
  kind: string;
}
/** Référence typée (lot U3) : seules les cibles autorisées sont proposées, recherchées côté serveur. */
export function ChampLien({
  smsi,
  f,
  ajout,
  value,
  onChange,
  readonly,
}: {
  smsi: string;
  f: PilotageField;
  ajout?: string;
  value: unknown;
  onChange: (v: unknown) => void;
  readonly: boolean;
}) {
  const [search, setSearch] = useState('');
  const cibles = (f.cibles ?? []).join(',');
  const q = useQuery({
    queryKey: ['grc', smsi, 'sources', 'cibles', cibles, search],
    queryFn: () =>
      get<{ items: Source[] }>(
        `/api/grc/${smsi}/sources?search=${encodeURIComponent(search)}&cibles=${encodeURIComponent(cibles)}`,
      ),
    enabled: !readonly && !!cibles,
  });
  const choisis =
    f.type === 'ref'
      ? typeof value === 'string' && value
        ? [value]
        : []
      : Array.isArray(value)
        ? (value as string[])
        : [];
  const options = (q.data?.items ?? []).map((s) => ({ value: s.ref, label: s.name }));
  if (ajout && f.type === 'refs')
    return (
      <AssociationsVerre
        label={f.label}
        ajouter={ajout}
        options={options}
        value={choisis}
        onChange={onChange}
        onSearch={(v) => setSearch(v.slice(0, 200))}
        readonly={readonly}
      />
    );
  for (const r of choisis)
    if (!options.some((o) => o.value === r)) options.push({ value: r, label: 'Référence déjà liée' });
  if (f.type === 'ref')
    return (
      <Select
        label={f.label}
        description={f.hint}
        searchable
        clearable
        data={options}
        value={choisis[0] ?? null}
        onSearchChange={setSearch}
        onChange={(v) => onChange(v ?? null)}
        disabled={readonly}
      />
    );
  return (
    <MultiSelect
      label={f.label}
      description={f.hint}
      searchable
      data={options}
      value={choisis}
      onSearchChange={setSearch}
      onChange={(v) => onChange(v)}
      disabled={readonly}
    />
  );
}

/** Audit combiné (ISO 9001:2015, 9.2) : référentiels audités ensemble. Deux référentiels ou plus font un audit combiné ;
    l'audit se rattache à ceux de la bibliothèque rattachés au périmètre, sans en copier les exigences. */
function ReferentielsAudites({
  smsi,
  value,
  onChange,
  readonly,
}: {
  smsi: string;
  value: unknown;
  onChange: (v: string[]) => void;
  readonly: boolean;
}) {
  const q = useQuery({
    queryKey: ['grc', smsi, 'attachments'],
    queryFn: () =>
      get<{ frameworkId: string; name: string; enabled: boolean }[]>(`/api/grc/${smsi}/framework-attachments`),
    retry: false,
  });
  const choisis = Array.isArray(value) ? (value as string[]) : [];
  const options = (q.data ?? []).map((r) => ({ value: r.name, label: r.name }));
  for (const n of choisis) if (!options.some((o) => o.value === n)) options.push({ value: n, label: n });
  return (
    <Stack gap="2xs">
      <MultiSelect
        label="Référentiels audités"
        description="Un audit portant sur deux référentiels ou plus est un audit combiné : il se prépare, se mène et se rapporte une seule fois."
        searchable
        data={options}
        value={choisis}
        onChange={onChange}
        disabled={readonly}
      />
      <Text size="sm">
        {choisis.length > 1
          ? `Audit combiné : ${choisis.join(' + ')}.`
          : choisis.length === 1
            ? 'Audit sur un seul référentiel.'
            : 'Aucun référentiel indiqué.'}
      </Text>
    </Stack>
  );
}

/** Champs dans l'ordre demandé (`ordre`), puis les autres dans leur ordre d'origine ; sans ordre, la liste telle quelle. */
export function ordonnerChamps<T extends { key: string }>(champs: readonly T[], ordre?: readonly string[]): T[] {
  if (!ordre?.length) return [...champs];
  const rang = (k: string) => {
    const i = ordre.indexOf(k);
    return i < 0 ? ordre.length : i;
  };
  return champs
    .map((c, i) => ({ c, i }))
    .sort((a, b) => rang(a.c.key) - rang(b.c.key) || a.i - b.i)
    .map((x) => x.c);
}

export function Fields({
  kind,
  data,
  onChange,
  sources,
  readonly = false,
  smsi,
  champActif,
  ordre,
  ebios = false,
  filtreRevue,
}: {
  kind: GrcKind;
  data: Record<string, unknown>;
  onChange: (key: string, value: unknown) => void;
  sources: Source[];
  readonly?: boolean;
  smsi?: string;
  /** Champ texte qui reçoit le curseur à l'ouverture de la fenêtre (attribut data-autofocus lu par Mantine). */
  champActif?: string;
  /** Ordre d'affichage des champs (fenêtre d'un rôle en style « Verre ») ; par défaut, celui de PILOTAGE_FIELDS. */
  ordre?: readonly string[];
  ebios?: boolean;
  filtreRevue?: (cle: string) => boolean;
}) {
  const perimetres = usePerimetres(ebios && kind === 'risk_study');
  const pertinence = usePertinence(kind === 'sr_ov' ? smsi : undefined, data.studyRef);
  // Avec une matrice épinglée par l'étude, motivation et ressources se choisissent sur ses échelles : les anciens champs
  // à quatre niveaux ne sont plus proposés (leurs valeurs déjà saisies restent conservées).
  const gravite = useGravite(kind === 'feared_event' ? smsi : undefined, data.studyRef);
  const echelle = useEchelleScenario(smsi, kind, data.studyRef);
  const fields = ordonnerChamps(
    (PILOTAGE_FIELDS[kind] ?? []).filter(
      (f) =>
        (!filtreRevue || filtreRevue(f.key)) &&
        !(pertinence && kind === 'sr_ov' && ['motivation', 'resources'].includes(f.key)) &&
        !(gravite && kind === 'feared_event' && f.key === 'gravity') &&
        !(echelle && estScenario(kind) && f.key === ancienChamp(kind)),
    ),
    filtreRevue ? ['heldAt', 'status', 'participants', 'inputs'] : ordre,
  );
  const input = (f: PilotageField) => {
    const value = data[f.key];
    if (ebios && kind === 'risk_study' && f.key === 'scope') {
      const actuel = String(value ?? '');
      const noms = new Set((perimetres.data ?? []).map((p) => p.name));
      if (actuel) noms.add(actuel);
      return (
        <Select
          key={f.key}
          label={f.label}
          searchable
          clearable
          disabled={readonly}
          data={[...noms]}
          value={actuel || null}
          onChange={(v) => onChange(f.key, v ?? '')}
        />
      );
    }
    if (
      smsi &&
      ((ebios && f.key === 'participants') ||
        (filtreRevue && kind === 'management_review' && (f.key === 'participants' || f.key === 'inputs')))
    )
      return (
        <ListeRevue
          key={f.key}
          smsi={smsi}
          participants={f.key === 'participants'}
          label={f.label}
          value={String(value ?? '')}
          onChange={(v) => onChange(f.key, v)}
          readonly={readonly}
        />
      );
    // Porteur typé (ADR 0118) : une personne reste portée par `ownerId`, un groupe ou une fonction par `responsable`.
    if (f.type === 'responsable' && smsi)
      return (
        <SelecteurResponsableTypé
          key={f.key}
          smsi={smsi}
          data={data}
          label={f.label}
          description={f.hint}
          onChange={(patch) => {
            onChange('ownerId', patch.ownerId);
            onChange('responsable', patch.responsable);
          }}
          disabled={readonly}
        />
      );
    if (f.type === 'ligne') {
      const phase = ebios && kind === 'operational_scenario' && PHASES_MODE_OPERATOIRE.find((p) => p.etape === f.key);
      const champ = (
        <TextInput
          key={f.key}
          label={f.label}
          description={f.hint}
          value={String(value ?? '')}
          onChange={(e) => onChange(f.key, e.currentTarget.value)}
          disabled={readonly}
        />
      );
      return phase ? (
        <div key={f.key}>
          {champ}
          <IllustrationPhase phase={phase.id} label={phase.label} data={data} onChange={onChange} readonly={readonly} />
        </div>
      ) : (
        champ
      );
    }
    if ((f.type === 'ref' || f.type === 'refs') && f.cibles && smsi)
      return (
        <ChampLien
          ajout={ebios && f.type === 'refs' ? 'Associer · ' + f.label : undefined}
          key={f.key}
          smsi={smsi}
          f={f}
          value={value}
          onChange={(v) => onChange(f.key, v)}
          readonly={readonly}
        />
      );
    if (f.type === 'niveau')
      return (
        <Select
          key={f.key}
          label={f.label}
          description={f.hint}
          clearable
          data={(f.echelle ?? []).map((l, i) => ({
            value: String(i + 1),
            label: `${i + 1} — ${l.replace(/^\d+ — /, '')}`,
          }))}
          value={typeof value === 'number' ? String(value) : null}
          onChange={(v) => onChange(f.key, v ? Number(v) : null)}
          disabled={readonly}
        />
      );
    if (f.type === 'multi')
      return (
        <MultiSelect
          key={f.key}
          label={f.label}
          data={f.options ?? []}
          value={Array.isArray(value) ? (value as string[]) : []}
          onChange={(v) => onChange(f.key, v)}
          disabled={readonly}
        />
      );
    if (f.type === 'boolean')
      return (
        <Checkbox
          key={f.key}
          label={f.label}
          checked={Boolean(value)}
          onChange={(e) => onChange(f.key, e.currentTarget.checked)}
          disabled={readonly || (kind === 'indicator' && data.auto === true && ['value', 'measuredAt'].includes(f.key))}
        />
      );
    if (f.type === 'number')
      return (
        <NumberInput
          key={f.key}
          label={f.label}
          value={typeof value === 'number' ? value : ''}
          onChange={(v) => onChange(f.key, typeof v === 'number' ? v : null)}
          min={0}
          disabled={readonly || (kind === 'indicator' && data.auto === true && ['value', 'measuredAt'].includes(f.key))}
        />
      );
    if (f.type === 'select')
      return (
        <Select
          allowDeselect={false}
          key={f.key}
          label={f.label}
          data={f.options ?? []}
          value={String(value ?? f.options?.[0]?.value ?? '')}
          onChange={(v) => onChange(f.key, v)}
          disabled={readonly || (kind === 'indicator' && data.auto === true && ['value', 'measuredAt'].includes(f.key))}
        />
      );
    if (f.type === 'refs')
      return (
        <MultiSelect
          key={f.key}
          label={f.label}
          searchable
          data={sources
            .filter((s) => f.key !== 'documentRefs' || s.ref.startsWith('document:'))
            .map((s) => ({ value: s.ref, label: s.name }))}
          value={Array.isArray(value) ? (value as string[]) : []}
          onChange={(v) => onChange(f.key, v)}
          disabled={readonly || (kind === 'indicator' && data.auto === true && ['value', 'measuredAt'].includes(f.key))}
        />
      );
    if (f.type === 'date')
      return (
        <TextInput
          key={f.key}
          type="date"
          label={f.label}
          value={jourDuChamp(value)}
          onChange={(e) => onChange(f.key, e.currentTarget.value)}
          disabled={readonly || (kind === 'indicator' && data.auto === true && ['value', 'measuredAt'].includes(f.key))}
        />
      );
    return (
      <Textarea
        key={f.key}
        label={f.label}
        description={(kind === 'context' && AIDE_CATEGORIES_CONTEXTE[f.key]) || f.hint}
        autosize={ebios}
        minRows={ebios ? 1 : undefined}
        rows={ebios ? undefined : 3}
        value={String(value ?? '')}
        onChange={(e) => onChange(f.key, e.currentTarget.value)}
        disabled={readonly}
        wrapperProps={{ 'data-champ': f.key }}
        data-autofocus={(!readonly && champActif === f.key) || undefined}
      />
    );
  };
  // Champs consécutifs d'un même groupe (mode opératoire structuré, ADR 0118) : présentés ensemble sous leur titre.
  const blocs: { groupe?: string; champs: PilotageField[] }[] = [];
  for (const f of fields) {
    const dernier = blocs.at(-1);
    if (f.groupe && dernier?.groupe === f.groupe) dernier.champs.push(f);
    else blocs.push({ groupe: f.groupe, champs: [f] });
  }
  const configuration = (
    <>
      <SocleEditeur value={data.baseline} onChange={(v) => onChange('baseline', v)} readonly={readonly} />
      <ConfigurationEtude
        value={data.configuration}
        onChange={(v) => onChange('configuration', v)}
        readonly={readonly}
      />
    </>
  );
  return (
    <Stack className="fenetre-champs">
      {blocs.map((b, i) =>
        ebios && b.groupe ? (
          <details key={b.groupe}>
            <summary>{b.groupe}</summary>
            <Stack>{b.champs.map(input)}</Stack>
          </details>
        ) : b.groupe ? (
          <Fieldset key={'groupe-' + i} legend={b.groupe} className="champs-groupe">
            <Stack className="fenetre-champs">{b.champs.map(input)}</Stack>
          </Fieldset>
        ) : (
          b.champs.map(input)
        ),
      )}
      {kind === 'risk_study' &&
        (ebios ? (
          <details>
            <summary>Socle de sécurité et échelles</summary>
            {configuration}
          </details>
        ) : (
          configuration
        ))}
      {echelle && <BlocEchelleScenario echelle={echelle} data={data} onChange={onChange} readonly={readonly} />}
      {gravite && <BlocGravite gravite={gravite} data={data} onChange={onChange} readonly={readonly} />}
      {pertinence && <BlocPertinence pertinence={pertinence} data={data} onChange={onChange} readonly={readonly} />}
      {kind === 'audit' && smsi && (
        <ReferentielsAudites
          smsi={smsi}
          value={data.auditedFrameworks}
          onChange={(v) => onChange('auditedFrameworks', v)}
          readonly={readonly}
        />
      )}
    </Stack>
  );
}
