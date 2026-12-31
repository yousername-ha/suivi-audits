import { ActionIcon, Select } from '@mantine/core';
import { useState } from 'react';
import { IconeCorbeille, IconePlus } from './icones-fiche';

export function AssociationsVerre({
  label,
  ajouter,
  options,
  value,
  onChange,
  readonly,
  onSearch,
}: {
  label: string;
  ajouter: string;
  options: { value: string; label: string }[];
  value: string[];
  onChange: (ids: string[]) => void;
  readonly: boolean;
  onSearch?: (texte: string) => void;
}) {
  const [ouvert, ouvrir] = useState(false);
  const [noms, memoriser] = useState<Record<string, string>>({});
  const disponibles = options.filter((o) => !value.includes(o.value));
  const fermer = () => {
    ouvrir(false);
    onSearch?.('');
  };
  return (
    <section className="rd-liste" aria-label={label}>
      <header>
        <strong>{label}</strong>
        {!readonly && (
          <ActionIcon type="button" variant="subtle" aria-label={ajouter} title={ajouter} onClick={() => ouvrir(true)}>
            <IconePlus />
          </ActionIcon>
        )}
      </header>
      {ouvert && !readonly && (
        <Select
          autoFocus
          defaultDropdownOpened
          searchable
          allowDeselect={false}
          aria-label={ajouter}
          placeholder="Rechercher…"
          data={disponibles}
          nothingFoundMessage="Aucun autre élément disponible"
          onSearchChange={onSearch}
          onBlur={fermer}
          onChange={(id, item) => {
            if (id && item) {
              memoriser({ ...noms, [id]: item.label });
              onChange([...value, id]);
            }
            fermer();
          }}
        />
      )}
      {!value.length && !ouvert && <small>Aucune association</small>}
      {value.map((id) => {
        const nom = options.find((o) => o.value === id)?.label || noms[id] || id;
        return (
          <div key={id} className="rd-ligne">
            <span>{nom}</span>
            {!readonly && (
              <ActionIcon
                type="button"
                variant="subtle"
                aria-label={'Dissocier ' + nom}
                title="Retirer le lien"
                onClick={() => onChange(value.filter((v) => v !== id))}
              >
                <IconeCorbeille />
              </ActionIcon>
            )}
          </div>
        );
      })}
    </section>
  );
}
