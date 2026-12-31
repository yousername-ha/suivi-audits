/* Métriques demandées à la validation d'une tâche récurrente (ADR 0123) : une tuile par métrique, avec sa valeur à saisir,
   l'écart avec le relevé précédent, la cible et la courbe des derniers relevés, qui suit la saisie. */
import { Text, TextInput, UnstyledButton } from '@mantine/core';
import { dateReleve, formatNombreUnite, horsCible, lireReleve, type MetriqueAttendue } from '@suivi/shared';
import { useId, useState } from 'react';
import { Courbe } from '../components/Courbe';
import { ecartLisible, libelleSeuil } from '../components/trace-courbe';
import { cibleMetrique, FenetreEvolution } from '../pilotage/EvolutionMetrique';
import { nomEtUnite } from '../pilotage/metriques';

/** Même lecture que le serveur, qui reste seul juge. */
export function erreurMetrique(m: { unite: string }, saisie: string): string | undefined {
  const lu = lireReleve(saisie, m.unite);
  return 'erreur' in lu ? lu.erreur : undefined;
}
/** Valeurs lisibles parmi les saisies en cours. */
export const saisiesLisibles = (metriques: readonly MetriqueAttendue[], valeurs: Record<string, string>) =>
  new Map(
    metriques.flatMap((m) => {
      const lu = lireReleve(valeurs[m.id] ?? '', m.unite);
      return 'valeur' in lu ? [[m.id, lu.valeur] as const] : [];
    }),
  );
const dateCourte = (d: string) => d.split('-').reverse().join('/');
/** Relevés tracés dans une tuile, saisie en cours comprise. */
const POINTS_TUILE = 5;

function Tuile({
  m,
  date,
  saisie,
  onChange,
  onEvolution,
}: {
  m: MetriqueAttendue;
  date: string;
  saisie: string;
  onChange: (valeur: string) => void;
  onEvolution: () => void;
}) {
  const idEcart = useId();
  const lu = lireReleve(saisie, m.unite);
  const valeur = 'valeur' in lu ? lu.valeur : null;
  const avant = m.precedents.at(-1);
  const points = m.precedents.map((p) => ({ date: p.date, v: p.valeur }));
  if (valeur !== null) points.push({ date, v: valeur });
  const etat = saisie.trim() ? (valeur === null ? 'faux' : 'ok') : undefined;
  return (
    <div className="metrique-tuile" data-etat={etat}>
      <UnstyledButton
        className="metrique-tuile__nom"
        title="Voir l’évolution"
        aria-label={`Voir l’évolution : ${m.nom}`}
        onClick={onEvolution}
      >
        {m.nom}
      </UnstyledButton>
      <TextInput
        aria-label={nomEtUnite(m)}
        placeholder="Saisir"
        required
        maxLength={120}
        inputMode="decimal"
        autoComplete="off"
        classNames={{ input: 'metrique-tuile__saisie' }}
        rightSection={m.unite ? <span aria-hidden="true">{m.unite}</span> : undefined}
        rightSectionWidth="auto"
        value={saisie}
        error={etat === 'faux'}
        aria-describedby={idEcart}
        onChange={(e) => onChange(e.currentTarget.value)}
      />
      {/* L'erreur prend la place de l'écart : la tuile garde sa hauteur. */}
      <p id={idEcart} className="metrique-tuile__ecart" role={etat === 'faux' ? 'alert' : undefined}>
        {etat === 'faux' ? (
          erreurMetrique(m, saisie)
        ) : !avant ? (
          'Premier relevé'
        ) : valeur === null ? (
          `${formatNombreUnite(avant.valeur, m.unite)} le ${dateCourte(avant.date)}`
        ) : (
          <>
            <strong>{ecartLisible(avant.valeur, valeur)}</strong> par rapport à{' '}
            {formatNombreUnite(avant.valeur, m.unite)}
          </>
        )}
      </p>
      {m.cible && (
        <p className="metrique-tuile__cible" data-hors={(valeur !== null && horsCible(m.cible, valeur)) || undefined}>
          Cible : {libelleSeuil(m.cible, m.unite)}
        </p>
      )}
      {points.length > 1 && (
        <div className="metrique-tuile__courbe" onClick={onEvolution}>
          <Courbe
            compacte
            nom={m.nom}
            points={points.slice(-POINTS_TUILE)}
            unite={m.unite}
            cibleDe={cibleMetrique(m.cible)}
            hauteur={80}
          />
        </div>
      )}
    </div>
  );
}

export function TuilesMetriques({
  smsi,
  metriques,
  dueAt,
  valeurs,
  onChange,
}: {
  smsi: string;
  metriques: MetriqueAttendue[];
  /** Échéance de l'occurrence : date du relevé. */
  dueAt: unknown;
  valeurs: Record<string, string>;
  onChange: (id: string, valeur: string) => void;
}) {
  const [ouverte, setOuverte] = useState<MetriqueAttendue | null>(null);
  if (!metriques.length) return null;
  const remplies = saisiesLisibles(metriques, valeurs).size;
  const date = dateReleve(dueAt);
  return (
    <div className="metriques-tuiles-bloc" role="group" aria-label="Métriques à renseigner">
      <div className="metriques-tuiles-tete">
        <Text className="texte-titre">Métriques</Text>
        <Text size="sm" c="dimmed" role="status">
          {remplies} sur {metriques.length} {metriques.length > 1 ? 'remplies' : 'remplie'}
        </Text>
      </div>
      <div className="metriques-tuiles">
        {metriques.map((m) => (
          <Tuile
            key={m.id}
            m={m}
            date={date}
            saisie={valeurs[m.id] ?? ''}
            onChange={(v) => onChange(m.id, v)}
            onEvolution={() => setOuverte(m)}
          />
        ))}
      </div>
      {ouverte && (
        <FenetreEvolution smsi={smsi} metrique={ouverte} connus={ouverte.precedents} onClose={() => setOuverte(null)} />
      )}
    </div>
  );
}
