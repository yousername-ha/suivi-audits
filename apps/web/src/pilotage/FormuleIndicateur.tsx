/* Formule d'un indicateur (ADR 0123) : métriques écrites « [Nom] », nombres et + - * / ( ). L'aperçu applique les mêmes règles
   que le serveur ; un mélange d'unités est signalé sans empêcher l'enregistrement. */
import { Select, Stack, Text, Textarea, TextInput } from '@mantine/core';
import {
  coderFormule,
  evaluerFormule,
  formatNombreUnite,
  FORMULE_MAX,
  lireFormule,
  metriquesDe,
  uniteFormule,
  type MetriqueDto,
} from '@suivi/shared';
import { nomEtUnite } from './metriques';

export interface EssaiFormule {
  /** Formule à enregistrer ; vide sans formule. */
  formule: string;
  erreur: string;
  unite: string;
  alertes: string[];
  /** Résultat avec les derniers relevés, quand ils sont tous de la même échéance. */
  resultat: { valeur: number; date: string } | null;
}
export function essayerFormule(saisie: string, metriques: readonly MetriqueDto[]): EssaiFormule {
  const vide: EssaiFormule = { formule: '', erreur: '', unite: '', alertes: [], resultat: null };
  if (!saisie.trim()) return vide;
  const code = coderFormule(saisie, metriques);
  if ('erreur' in code) return { ...vide, erreur: code.erreur };
  const lu = lireFormule(code.formule);
  if ('erreur' in lu) return { ...vide, erreur: lu.erreur };
  const siennes = metriquesDe(lu.expression).map((id) => metriques.find((m) => m.id === id));
  const date = siennes[0]?.dernier?.date;
  const valeur =
    date && siennes.every((m) => m?.dernier?.date === date)
      ? evaluerFormule(lu.expression, new Map(siennes.map((m) => [m!.id, m!.dernier!.valeur])))
      : null;
  return {
    formule: code.formule,
    erreur: '',
    ...uniteFormule(lu.expression, (id) => metriques.find((m) => m.id === id)?.unite ?? ''),
    resultat: date && valeur !== null ? { valeur, date } : null,
  };
}

export function FormuleIndicateur({
  metriques,
  formule,
  unite,
  onFormule,
  onUnite,
  modifiable,
}: {
  metriques: readonly MetriqueDto[];
  formule: string;
  unite: string;
  onFormule: (v: string) => void;
  onUnite: (v: string) => void;
  modifiable: boolean;
}) {
  const essai = essayerFormule(formule, metriques);
  return (
    <Stack gap="xs">
      <Textarea
        label="Formule (facultatif)"
        description="Métriques entre crochets, nombres et + - * / ( ). Sans formule, les valeurs se saisissent à la main."
        descriptionProps={{ 'data-aide-permanente': true }}
        placeholder="ex. [Vulnérabilités exploitables] / [Vulnérabilités de l’organisation] * 100"
        autosize
        minRows={2}
        maxLength={FORMULE_MAX}
        disabled={!modifiable}
        value={formule}
        error={essai.erreur || undefined}
        onChange={(e) => onFormule(e.currentTarget.value)}
      />
      {modifiable && (
        <Select
          label="Insérer une métrique"
          allowDeselect={false}
          placeholder={
            metriques.length ? 'Choisir une métrique' : 'Aucune métrique : créez-la dans une tâche récurrente'
          }
          searchable
          disabled={!metriques.length}
          data={metriques.map((m) => ({ value: m.id, label: nomEtUnite(m) }))}
          value={null}
          onChange={(id) => {
            const m = metriques.find((x) => x.id === id);
            if (m) onFormule(`${formule.trimEnd()}${formule.trim() ? ' ' : ''}[${m.nom}]`);
          }}
        />
      )}
      {essai.formule && (
        <>
          <TextInput
            label="Unité du résultat (facultatif)"
            maxLength={20}
            disabled={!modifiable}
            value={unite}
            onChange={(e) => onUnite(e.currentTarget.value)}
          />
          <div role="status">
            <Text size="sm">
              {essai.resultat
                ? `Avec les relevés du ${essai.resultat.date.split('-').reverse().join('/')}, le résultat est ${formatNombreUnite(essai.resultat.valeur, unite.trim())}.`
                : 'Formule correcte. Le résultat apparaîtra quand toutes ses métriques auront un relevé à la même échéance.'}
            </Text>
            {essai.alertes.map((a) => (
              <Text key={a} size="sm">
                Attention : {a}
              </Text>
            ))}
          </div>
        </>
      )}
    </Stack>
  );
}
