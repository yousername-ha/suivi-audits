/* Vue Liste : les mêmes étapes, sous-actions et identifiants que l'arbre (une seule source de contenu), en index des
   étapes à gauche (avec recherche) et détail de l'étape choisie à droite. */
import { Button } from '@mantine/core';
import { useMemo, useState } from 'react';
import { BRANCHE_LABELS, BRANCHES_PARCOURS, etapesAffichees } from '@suivi/shared';
import { ContenuEtape } from './FicheEtape';
import { type TravauxDuType } from './travaux';

const norme = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('fr');

export function ListeEtapes({
  smsi,
  hds,
  travaux,
}: {
  smsi: string;
  hds: boolean;
  travaux: Record<string, TravauxDuType>;
}) {
  const [choix, setChoix] = useState('');
  const [recherche, setRecherche] = useState('');
  const etapes = useMemo(() => {
    const q = norme(recherche.trim());
    return etapesAffichees(hds).filter(
      (e) =>
        !q ||
        norme(
          [e.titre, e.sousTitre, e.reference, e.module, ...e.sousActions.flatMap((s) => [s.titre, s.description])].join(
            ' ',
          ),
        ).includes(q),
    );
  }, [recherche, hds]);
  const active = etapes.find((e) => e.id === choix) ?? etapes[0];
  return (
    <div className="pg-bureau">
      <nav aria-label="Étapes du parcours" className="pg-index">
        <input
          type="search"
          aria-label="Rechercher dans les étapes et sous-actions"
          placeholder="Rechercher une étape…"
          value={recherche}
          onChange={(e) => setRecherche(e.currentTarget.value)}
        />
        {BRANCHES_PARCOURS.map((b) => {
          const groupe = etapes.filter((e) => e.branche === b);
          return (
            groupe.length > 0 && (
              <section key={b} data-branche={b}>
                <h3>
                  {BRANCHE_LABELS[b].nom} <small>{groupe.length}</small>
                </h3>
                {groupe.map((e) => (
                  <button
                    type="button"
                    key={e.id}
                    data-etape={e.id}
                    aria-current={e === active ? 'step' : undefined}
                    onClick={() => setChoix(e.id)}
                  >
                    {e.titre}
                  </button>
                ))}
              </section>
            )
          );
        })}
      </nav>
      {active ? (
        <section className="pg-contenu" aria-label="Détail de l’étape">
          <h2 aria-live="polite">{active.titre}</h2>
          <ContenuEtape
            key={active.id}
            smsi={smsi}
            etape={active}
            travaux={travaux}
            onOuvrirEtape={(id) => {
              setRecherche('');
              setChoix(id);
            }}
          />
        </section>
      ) : (
        <div role="status">
          Aucune étape trouvée.{' '}
          <Button variant="subtle" onClick={() => setRecherche('')}>
            Effacer la recherche
          </Button>
        </div>
      )}
    </div>
  );
}
