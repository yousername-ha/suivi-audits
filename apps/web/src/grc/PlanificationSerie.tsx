/* Onglet « Planification » d'une tâche récurrente (demande du RSSI, 31/12/2026) : périodicité, première échéance, heure, fin,
   rappel et activation en champs nommés, à la place de l'éditeur générique qui montrait les noms techniques des réglages. */
import { Checkbox, NumberInput, Select, TextInput } from '@mantine/core';
import { validDate, type Recurrence } from '@suivi/shared';
import { FenetreRealisation } from './PlanningSerie';
import { ApercuEcheances, SelecteurPeriodicite } from './SelecteurPeriodicite';

export type FinSerie = 'aucune' | 'date' | 'nombre';
export const finDe = (r: Pick<Recurrence, 'until' | 'count'>): FinSerie =>
  r.until !== null ? 'date' : r.count !== null ? 'nombre' : 'aucune';

/** Un an après la date donnée (29 février ramené au 28). */
const unAnApres = (jour: string) => {
  const d = `${Number(jour.slice(0, 4)) + 1}${jour.slice(4)}`;
  return validDate(d) ? d : `${d.slice(0, 8)}28`;
};
/** Changer la fin de la série remplace l'ancienne limite : une seule règle de fin à la fois. */
export function appliquerFin(r: Recurrence, fin: FinSerie): Recurrence {
  if (fin === 'date') return { ...r, until: r.until ?? (validDate(r.start) ? unAnApres(r.start) : ''), count: null };
  if (fin === 'nombre') return { ...r, until: null, count: r.count ?? 12 };
  return { ...r, until: null, count: null };
}

const fuseaux = (courant: string) => [...new Set([courant, 'Europe/Paris', ...Intl.supportedValuesOf('timeZone')])];

export function PlanificationSerie({
  value,
  onChange,
  readonly,
}: {
  value: Recurrence;
  onChange: (r: Recurrence) => void;
  readonly: boolean;
}) {
  const fin = finDe(value);
  const finAvantDebut = !!value.until && value.until < value.start;
  return (
    <div className="risque-grille">
      <Checkbox
        label="Série active"
        description="Décochée, la série est en pause : elle ne crée plus d’occurrence."
        checked={value.active}
        onChange={(e) => onChange({ ...value, active: e.currentTarget.checked })}
        disabled={readonly}
      />
      <SelecteurPeriodicite value={value} onChange={onChange} disabled={readonly} />
      <NumberInput
        label="Rappel avant l’échéance (jours)"
        min={0}
        max={365}
        allowDecimal={false}
        value={value.reminderDays}
        onChange={(v) => onChange({ ...value, reminderDays: Number(v) || 0 })}
        disabled={readonly}
      />
      <TextInput
        type="date"
        label="Première échéance"
        required
        value={value.start}
        error={validDate(value.start) ? undefined : 'Indiquez une date.'}
        onChange={(e) => onChange({ ...value, start: e.currentTarget.value })}
        disabled={readonly}
      />
      <TextInput
        type="time"
        label="Heure"
        required
        value={value.time}
        error={value.time ? undefined : 'Indiquez une heure.'}
        onChange={(e) => onChange({ ...value, time: e.currentTarget.value.slice(0, 5) })}
        disabled={readonly}
      />
      <Select
        label="Fin de la série"
        allowDeselect={false}
        data={[
          { value: 'aucune', label: 'Sans fin' },
          { value: 'date', label: 'À une date' },
          { value: 'nombre', label: 'Après un nombre d’échéances' },
        ]}
        value={fin}
        onChange={(v) => v && onChange(appliquerFin(value, v as FinSerie))}
        disabled={readonly}
      />
      {value.until !== null && (
        <TextInput
          type="date"
          label="Dernière date possible"
          required
          value={value.until}
          error={
            !validDate(value.until)
              ? 'Indiquez une date.'
              : finAvantDebut
                ? 'La fin précède la première échéance.'
                : undefined
          }
          onChange={(e) => onChange({ ...value, until: e.currentTarget.value })}
          disabled={readonly}
        />
      )}
      {value.count !== null && (
        <NumberInput
          label="Nombre d’échéances"
          min={1}
          max={100000}
          allowDecimal={false}
          value={value.count}
          onChange={(v) => typeof v === 'number' && v >= 1 && onChange({ ...value, count: v })}
          disabled={readonly}
        />
      )}
      <ApercuEcheances value={value} />
      <FenetreRealisation recurrence={value} onChange={onChange} readonly={readonly} />
      <details className="fiche-options">
        <summary>Fuseau horaire · {value.timezone}</summary>
        <div className="risque-grille">
          <Select
            label="Fuseau horaire"
            searchable
            allowDeselect={false}
            data={fuseaux(value.timezone)}
            value={value.timezone}
            onChange={(v) => v && onChange({ ...value, timezone: v })}
            disabled={readonly}
          />
        </div>
      </details>
    </div>
  );
}
