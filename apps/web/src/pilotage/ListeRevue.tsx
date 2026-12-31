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
  const [recherche, chercher] = useState<string | null>(null);
  const actif = recherche !== null && !readonly;
  const texte = recherche ?? '';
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
  return (
    <ListeTexte
      label={label}
      value={value}
      onChange={onChange}
      readonly={readonly}
      propositions={propositions}
      rechercher={chercher}
      ajouter={participants ? 'Ajouter un participant' : 'Ajouter un résultat, un risque ou un indicateur'}
      champ={participants ? 'Participant' : 'Élément examiné'}
      exemple={participants ? 'Rechercher ou saisir un nom' : 'Rechercher ou saisir un résultat'}
      vide={participants ? 'Aucun participant' : 'Aucun élément'}
    />
  );
}
export function ListeTexte({
  label,
  value,
  onChange,
  readonly,
  propositions,
  ajouter,
  champ,
  exemple,
  vide = 'Aucun élément',
  rechercher,
}: {
  label: string;
  value: string;
  onChange: (texte: string) => void;
  readonly: boolean;
  propositions?: string[];
  ajouter: string;
  champ: string;
  exemple: string;
  vide?: string;
  rechercher?: (texte: string | null) => void;
}) {
  const [index, setIndex] = useState<number | null>(null);
  const lignes = value ? value.split(/\r?\n/) : [];
  const actif = index !== null && !readonly;
  const choisir = (i: number | null) => {
    setIndex(i);
    rechercher?.(i === null ? null : (lignes[i] ?? ''));
  };
  const suggestions = [...new Set(propositions)].filter((n) => n && !lignes.includes(n));
  const modifier = (i: number, nom: string) => {
    const copie = [...lignes];
    rechercher?.(nom);
    copie[i] = nom;
    onChange(copie.join('\n'));
  };
  const retirer = (i: number) => {
    onChange(lignes.filter((_, j) => j !== i).join('\n'));
    choisir(null);
  };
  return (
    <section className="rd-liste" data-champ={champ} aria-label={label}>
      <header>
        <strong>{label}</strong>
        {!readonly && (
          <ActionIcon
            type="button"
            variant="subtle"
            aria-label={ajouter}
            title={ajouter}
            onClick={() => choisir(lignes.length)}
          >
            <IconePlus />
          </ActionIcon>
        )}
      </header>
      {!lignes.length && !actif && <small>{vide}</small>}
      {(actif && index === lignes.length ? [...lignes, ''] : lignes).map((nom, i) => (
        <div key={i} className="rd-ligne">
          {readonly ? (
            <span>{nom}</span>
          ) : actif && i === index ? (
            <Autocomplete
              autoFocus
              aria-label={champ}
              placeholder={exemple}
              data={suggestions}
              limit={8}
              value={nom}
              onChange={(v) => modifier(i, v)}
              onOptionSubmit={() => choisir(null)}
              onBlur={() => {
                if (!nom.trim()) retirer(i);
                else choisir(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.currentTarget.getAttribute('aria-activedescendant')) {
                  e.preventDefault();
                  e.currentTarget.blur();
                }
              }}
            />
          ) : (
            <button type="button" onClick={() => choisir(i)} aria-label={'Modifier ' + nom}>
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
