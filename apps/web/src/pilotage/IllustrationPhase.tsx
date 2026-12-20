import { Select } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { get } from '../api';
import { useCan } from '../session';
import { Icone, LogoPhase, Palette, symbole } from '../grc/ebios-visuel/IconesPhase';
import { useLogosFournisseurs } from './LogoFournisseur';

export function IllustrationPhase({
  phase,
  label,
  data,
  onChange,
  readonly,
}: {
  phase: string;
  label: string;
  data: Record<string, unknown>;
  onChange: (cle: string, v: unknown) => void;
  readonly: boolean;
}) {
  const can = useCan();
  const permis = can('fournisseurs', 'lire');
  const [ouvert, ouvrir] = useState(false);
  const cle = phase + 'Icon',
    lien = phase + 'SupplierRef';
  const valeur = data[cle];
  const ref = typeof data[lien] === 'string' ? data[lien] : null;
  const logos = useLogosFournisseurs(permis && !!ref);
  const fournisseurs = useQuery({
    queryKey: ['suppliers'],
    queryFn: () => get<{ id: string; name: string }[]>('/api/suppliers'),
    enabled: permis && (ouvert || !!ref),
  });
  const options =
    permis && Array.isArray(fournisseurs.data)
      ? fournisseurs.data.map((f) => ({ value: 'legacy:suppliers:' + f.id, label: f.name }))
      : [];
  const nom = options.find((o) => o.value === ref)?.label;
  return (
    <details className="co-edition" onToggle={(e) => ouvrir(e.currentTarget.open)}>
      <summary aria-label={'Illustration · ' + label}>
        <Icone valeur={valeur} />
        <LogoPhase valeur={ref} logos={logos} />
        {[symbole(valeur), nom].filter(Boolean).join(' · ') || 'Icône et logo'}
      </summary>
      {!readonly && <Palette valeur={valeur} changer={(v) => onChange(cle, v)} />}
      {permis && (
        <Select
          label="Logo du fournisseur"
          description="Le logo se modifie dans la fiche fournisseur."
          searchable
          clearable
          placeholder="Choisir un fournisseur"
          data={options}
          disabled={readonly}
          value={ref}
          onChange={(v) => onChange(lien, v)}
        />
      )}
      {permis && nom && ref && !logos.has(ref.slice('legacy:suppliers:'.length)) && (
        <small>Logo indisponible pour ce fournisseur.</small>
      )}
    </details>
  );
}
