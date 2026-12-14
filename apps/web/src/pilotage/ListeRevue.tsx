import { ActionIcon, Autocomplete } from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { get } from '../api';
import { useResponsables } from '../components/selecteurs';
import { IconeCorbeille, IconePlus } from './icones-fiche';

const cibles = 'object:risk,object:indicator,object:objective,legacy:risks,legacy:indicators,legacy:objectives';

// La revue garde un instantané textuel pour les rapports. Les anciennes phrases restent intactes.
export function ListeRevue({
  smsi,
  participants,
  label,
  value,
  onChange,
  readonly,
}: {
  smsi: string;
  participants: boolean;
  label: string;
  value: string;
  onChange: (texte: string) => void;
  readonly: boolean;
}) {
  const [index, setIndex] = useState<number | null>(null);
  const lignes = value ? value.split(/\r?\n/) : [];
  const actif = index !== null && !readonly;
  const texte = actif ? (lignes[index] ?? '') : '';
  const [search] = useDebouncedValue(participants ? '' : texte.slice(0, 200), 250);
  const personnes = useResponsables(smsi, actif && participants);
  const sources = useQuery({
    queryKey: ['grc', smsi, 'sources', 'cibles', cibles, search],
    queryFn: () =>
      get<{ items: { name: string }[] }>(
        `/api/grc/${smsi}/sources?search=${encodeURIComponent(search)}&cibles=${encodeURIComponent(cibles)}`,
      ),
    enabled: actif && !participants,
  });
  const propositions = participants
    ? personnes.data?.map((p) => p.displayName || p.username)
    : sources.data?.items.map((s) => s.name);
  const suggestions = [...new Set(propositions)].filter((n) => n && !lignes.includes(n));
  const ajouter = participants ? 'Ajouter un participant' : 'Ajouter un résultat, un risque ou un indicateur';
  const modifier = (i: number, nom: string) => {
    const copie = [...lignes];
    copie[i] = nom;
    onChange(copie.join('\n'));
  };
  const retirer = (i: number) => {
    onChange(lignes.filter((_, j) => j !== i).join('\n'));
    setIndex(null);
  };
  return (
    <section className="rd-liste" data-champ={participants ? 'participants' : 'inputs'} aria-label={label}>
      <header>
        <strong>{label}</strong>
        {!readonly && (
          <ActionIcon
            type="button"
            variant="subtle"
            aria-label={ajouter}
            title={ajouter}
            onClick={() => setIndex(lignes.length)}
          >
            <IconePlus />
          </ActionIcon>
        )}
      </header>
      {!lignes.length && !actif && <small>{participants ? 'Aucun participant' : 'Aucun élément'}</small>}
      {(actif && index === lignes.length ? [...lignes, ''] : lignes).map((nom, i) => (
        <div key={i} className="rd-ligne">
          {readonly ? (
            <span>{nom}</span>
          ) : actif && i === index ? (
            <Autocomplete
              autoFocus
              aria-label={participants ? 'Participant' : 'Élément examiné'}
              placeholder={participants ? 'Rechercher ou saisir un nom' : 'Rechercher ou saisir un résultat'}
              data={suggestions}
              limit={8}
              value={nom}
              onChange={(v) => modifier(i, v)}
              onOptionSubmit={() => setIndex(null)}
              onBlur={() => {
                if (!nom.trim()) retirer(i);
                else setIndex(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.currentTarget.getAttribute('aria-activedescendant')) {
                  e.preventDefault();
                  e.currentTarget.blur();
                }
              }}
            />
          ) : (
            <button type="button" onClick={() => setIndex(i)} aria-label={'Modifier ' + nom}>
              {nom || '—'}
            </button>
          )}
          {!readonly && !(actif && i === index) && (
            <ActionIcon type="button" variant="subtle" aria-label={'Retirer ' + nom} onClick={() => retirer(i)}>
              <IconeCorbeille />
            </ActionIcon>
          )}
        </div>
      ))}
    </section>
  );
}
