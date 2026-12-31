/* Métriques d'une tâche récurrente (ADR 0123) : le pilote choisit celles à relever quand une occurrence est déclarée
   réalisée. On tape leur nom, elles s'ajoutent en étiquettes ; un nom inconnu crée la métrique, avec son unité si elle est
   écrite entre parenthèses (« Postes à jour (%) »). La cible et la formule se règlent dans l'indicateur. */
import { Combobox, Pill, PillsInput, Text, useCombobox } from '@mantine/core';
import { METRIQUES_SERIE_MAX, type Metrique } from '@suivi/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../api';
import { ErrorAlert } from '../components/common';
import { METRIQUES_KEY, nomEtUnite, useMetriques } from '../pilotage/metriques';
import { useCan } from '../session';

const cle = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .replace(/’/g, "'")
    .trim()
    .toLocaleLowerCase('fr');
/** « Postes à jour (%) » : le nom et l'unité. */
export function lireNouvelle(saisie: string): { nom: string; unite: string } {
  const s = saisie.trim();
  const debut = s.endsWith(')') ? s.lastIndexOf('(') : -1;
  const [nom, unite] = [s.slice(0, Math.max(debut, 0)).trim(), s.slice(debut + 1, -1).trim()];
  return debut > 0 && nom && unite && !/\d/.test(unite) && unite.length <= 20 ? { nom, unite } : { nom: s, unite: '' };
}
/** Métriques proposées pour la saisie, et la création si aucune ne porte déjà ce nom. */
export function proposer(metriques: readonly Metrique[], value: readonly string[], saisie: string) {
  const nouvelle = lireNouvelle(saisie);
  const connue = metriques.some((m) => cle(m.nom) === cle(nouvelle.nom));
  return {
    choix: metriques.filter((m) => !value.includes(m.id) && cle(nomEtUnite(m)).includes(cle(saisie))),
    creation: nouvelle.nom && !connue ? nouvelle : null,
  };
}

function ChampEtiquettes({
  smsi,
  metriques,
  value,
  onChange,
  modifiable,
}: {
  smsi: string;
  metriques: readonly Metrique[];
  value: string[];
  onChange: (v: string[]) => void;
  modifiable: boolean;
}) {
  const qc = useQueryClient();
  const combobox = useCombobox({ onDropdownClose: () => combobox.resetSelectedOption() });
  const [saisie, setSaisie] = useState('');
  const [erreur, setErreur] = useState<unknown>(null);
  const [envoi, setEnvoi] = useState(false);
  const [quitte, setQuitte] = useState(false);
  const { choix, creation } = proposer(metriques, value, saisie);
  const plein = value.length >= METRIQUES_SERIE_MAX;
  const ajouter = async (v: string) => {
    setErreur(null);
    if (v !== 'creer') {
      onChange([...value, v]);
      setSaisie('');
      return;
    }
    if (!creation || envoi) return;
    setEnvoi(true);
    try {
      const m = await api<Metrique>('POST', `/api/grc/${smsi}/pilotage/metriques`, { body: creation });
      await qc.invalidateQueries({ queryKey: METRIQUES_KEY(smsi) });
      onChange([...value, m.id]);
      setSaisie('');
    } catch (e) {
      setErreur(e);
    } finally {
      setEnvoi(false);
    }
  };
  return (
    <>
      <ErrorAlert error={erreur} />
      <Combobox store={combobox} onOptionSubmit={(v) => void ajouter(v)} withinPortal>
        <Combobox.DropdownTarget>
          <PillsInput
            label="Métriques à relever"
            description="Tapez un nom, puis Entrée. Pour une nouvelle métrique avec une unité, écrivez par exemple « Postes à jour (%) »."
            descriptionProps={{ 'data-aide-permanente': true }}
            inputWrapperOrder={['label', 'input', 'description', 'error']}
            classNames={{ input: 'metriques-etiquettes' }}
            disabled={!modifiable}
            error={
              quitte && saisie.trim()
                ? `« ${saisie.trim()} » n’est pas ajouté : choisissez dans la liste ou effacez le texte.`
                : plein
                  ? `${METRIQUES_SERIE_MAX} métriques au plus par tâche.`
                  : undefined
            }
          >
            <Pill.Group>
              {value.map((id) => {
                const m = metriques.find((x) => x.id === id);
                const nom = m ? nomEtUnite(m) : 'Métrique supprimée';
                return (
                  <Pill
                    key={id}
                    withRemoveButton={modifiable}
                    removeButtonProps={{ 'aria-label': `Retirer ${nom}`, 'aria-hidden': false, tabIndex: 0 }}
                    onRemove={() => onChange(value.filter((x) => x !== id))}
                  >
                    {nom}
                  </Pill>
                );
              })}
              {modifiable && (
                <Combobox.EventsTarget>
                  <PillsInput.Field
                    aria-label="Ajouter une métrique"
                    placeholder={value.length ? undefined : 'Exemple : vulnérabilités critiques'}
                    maxLength={140}
                    disabled={plein}
                    value={saisie}
                    onFocus={() => {
                      setQuitte(false);
                      combobox.openDropdown();
                    }}
                    onBlur={() => {
                      setQuitte(true);
                      combobox.closeDropdown();
                    }}
                    onChange={(e) => {
                      setSaisie(e.currentTarget.value);
                      combobox.openDropdown();
                      combobox.updateSelectedOptionIndex();
                      // Entrée prend la première proposition sans passer par les flèches.
                      requestAnimationFrame(() => combobox.selectFirstOption());
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Backspace' && !saisie && value.length) {
                        e.preventDefault();
                        onChange(value.slice(0, -1));
                      }
                    }}
                  />
                </Combobox.EventsTarget>
              )}
            </Pill.Group>
          </PillsInput>
        </Combobox.DropdownTarget>
        <Combobox.Dropdown>
          <Combobox.Options aria-label="Métriques proposées" className="metriques-propositions">
            {choix.map((m) => (
              <Combobox.Option key={m.id} value={m.id}>
                {nomEtUnite(m)}
              </Combobox.Option>
            ))}
            {creation && (
              <Combobox.Option value="creer" disabled={envoi}>
                Créer « {nomEtUnite(creation)} »
              </Combobox.Option>
            )}
            {!choix.length && !creation && (
              <Combobox.Empty>
                {saisie.trim() ? 'Cette métrique est déjà associée.' : 'Tapez le nom d’une nouvelle métrique.'}
              </Combobox.Empty>
            )}
          </Combobox.Options>
        </Combobox.Dropdown>
      </Combobox>
    </>
  );
}

export function MetriquesSerie({
  smsi,
  value,
  onChange,
  readonly,
}: {
  smsi: string;
  value: string[];
  onChange: (v: string[]) => void;
  readonly: boolean;
}) {
  const can = useCan();
  const lisible = can('pilotage', 'lire');
  const q = useMetriques(smsi, lisible);
  if (!lisible)
    return value.length ? (
      <Text size="sm">
        {value.length > 1 ? `${value.length} métriques sont demandées` : 'Une métrique est demandée'} à la validation.
      </Text>
    ) : null;
  if (!q.data) return <ErrorAlert error={q.error} />;
  return (
    <ChampEtiquettes
      smsi={smsi}
      metriques={q.data}
      value={value}
      onChange={onChange}
      modifiable={!readonly && can('pilotage', 'modifier')}
    />
  );
}
