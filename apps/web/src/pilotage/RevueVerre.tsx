import { Tabs } from '@mantine/core';
import { cleEntree, ENTREES_REVUE, type EntreeRevue } from '@suivi/shared';
import { useState, type ReactNode } from 'react';

const LIBELLES: Record<string, string> = {
  a: 'Décisions précédentes',
  b: 'Enjeux internes et externes',
  c: 'Besoins et attentes',
  d1: 'Écarts et actions correctives',
  d2: 'Mesures et incidents',
  d3: 'Audits',
  d4: 'Objectifs de sécurité',
  e: 'Retours des parties intéressées',
  f: 'Risques et traitement',
  g: 'Pistes d’amélioration',
};

export function EntreeVerre({ entree, children }: { entree: EntreeRevue; children: ReactNode }) {
  return (
    <details className="rd-point">
      <summary aria-label={entree.titre}>
        <span>{entree.article.replace('9.3.2 ', '')}</span>
        <strong>{LIBELLES[entree.id] ?? entree.titre}</strong>
        <small>{entree.aSaisir ? 'À apprécier' : entree.faits.length ? entree.faits.length : '—'}</small>
      </summary>
      <div>
        <p>
          {entree.titre} · {entree.article}
        </p>
        {entree.faits.length ? children : <p>Aucun fait disponible.</p>}
      </div>
    </details>
  );
}

export function FicheRevue({
  identite,
  liens,
  historique,
  champs,
}: {
  identite: ReactNode;
  liens: ReactNode;
  historique: ReactNode;
  champs: (filtre: (cle: string) => boolean) => ReactNode;
}) {
  const [choix, setChoix] = useState(ENTREES_REVUE[0]!.id);
  const entree = ENTREES_REVUE.find((e) => e.id === choix)!;
  const reunion = ['heldAt', 'participants', 'status', 'inputs'];
  return (
    <Tabs defaultValue="reunion" keepMounted={false} className="rd-fiche">
      <Tabs.List aria-label="Fiche de revue">
        <Tabs.Tab value="reunion">Réunion</Tabs.Tab>
        <Tabs.Tab value="entrees">Points à examiner</Tabs.Tab>
        <Tabs.Tab value="decisions">Décisions et suivi</Tabs.Tab>
        <Tabs.Tab value="liens">Justificatifs</Tabs.Tab>
        {historique && <Tabs.Tab value="historique">Historique</Tabs.Tab>}
      </Tabs.List>
      <Tabs.Panel value="reunion">
        <div className="rd-reunion">
          {identite}
          {champs((k) => reunion.includes(k))}
        </div>
      </Tabs.Panel>
      <Tabs.Panel value="entrees">
        <div className="rd-edition">
          <nav aria-label="Entrées de la revue">
            {ENTREES_REVUE.map((e) => (
              <button
                type="button"
                key={e.id}
                aria-current={choix === e.id ? 'step' : undefined}
                onClick={() => setChoix(e.id)}
              >
                <span>{e.article.replace('9.3.2 ', '')}</span>
                {LIBELLES[e.id] ?? e.titre}
              </button>
            ))}
          </nav>
          <div>{champs((k) => k === cleEntree(entree.id))}</div>
        </div>
      </Tabs.Panel>
      <Tabs.Panel value="decisions" className="rd-decisions">
        {champs((k) => !reunion.includes(k) && !k.startsWith('entree_'))}
      </Tabs.Panel>
      <Tabs.Panel value="liens">{liens}</Tabs.Panel>
      {historique && <Tabs.Panel value="historique">{historique}</Tabs.Panel>}
    </Tabs>
  );
}
