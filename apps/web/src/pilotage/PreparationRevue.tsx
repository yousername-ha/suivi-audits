/* Préparation d'une revue de direction (ISO/IEC 27001:2022, 9.3.2) : faits chiffrés tirés des données de la plateforme, repris
   dans une nouvelle fiche de revue. Rien n'est interprété : la direction apprécie, conclut et décide (9.3.3).
   Habillage : dalles en verre du tableau de bord (classe tdb : même fond de page, clair ou sombre), codes graphiques de la
   chronologie RETEX (bandeau téléscripteur, voyant, teintes retex-c-*) et boutons en capsule de verre ; les entrées sont
   regroupées en trois temps de lecture et affichées d'emblée, chiffres mis en évidence. */
import { useQuery } from '@tanstack/react-query';
import { cleEntree, type EntreeRevue } from '@suivi/shared';
import { get } from '../api';
import { ErrorAlert } from '../components/common';
import { Button } from '@mantine/core';
import { EntreeVerre } from './RevueVerre';
import { useCan, useStyleVerre } from '../session';

/** Trois temps de lecture, dans l'ordre de 9.3.2 de l'ISO/IEC 27001:2022 (a à c, puis d, puis e à g), chacun dans une
    teinte de la charte. Une entrée se range par la lettre de son point (`c`, `d1`…) : aucune n'est masquée, même si la
    liste des entrées évolue côté serveur (7.6.1 : les entrées c, d1 à d4 et g n'apparaissaient plus). */
export const TEMPS: readonly { titre: string; resume: string; teinte: string; lettres: string }[] = [
  {
    titre: 'Suites et contexte',
    resume: 'Les décisions passées, le contexte et les attentes.',
    teinte: 'bleu',
    lettres: 'abc',
  },
  {
    titre: 'Performance de sécurité',
    resume: 'Écarts, mesures, audits et objectifs.',
    teinte: 'vert',
    lettres: 'd',
  },
  {
    titre: 'Retours, risques et amélioration',
    resume: 'Les retours, les risques et les pistes de progrès.',
    teinte: 'violet',
    lettres: 'efg',
  },
];
export const tempsDe = (id: string) => {
  const n = TEMPS.findIndex((t) => t.lettres.includes(id.charAt(0)));
  return n < 0 ? TEMPS.length - 1 : n;
};

/** Dates et nombres d'un fait (hors identifiants comme IND-001) : mis en évidence sans rien recalculer. */
const CHIFFRE = /(?<![\p{L}\d-])(\d{2}\/\d{2}\/\d{4}|\d+(?:[.,]\d+)?(?:\/\d+)?(?:\s?%)?)(?![\p{L}\d-])/u;
function Fait({ texte }: { texte: string }) {
  return (
    <li>
      {texte.split(CHIFFRE).map((morceau, i) =>
        i % 2 ? (
          <strong key={i} className="revue-chiffre">
            {morceau}
          </strong>
        ) : (
          morceau
        ),
      )}
    </li>
  );
}

/** Dans la colonne « Performance de sécurité », le titre d'une entrée ne répète pas le nom de la colonne (le nom accessible de
    la dalle garde le titre complet). */
export const titreCourt = (titre: string) => {
  const reste = titre.replace(/^Performance de sécurité\s*:\s*/u, '');
  return reste === titre ? titre : reste.charAt(0).toLocaleUpperCase('fr') + reste.slice(1);
};

function DalleEntree({ entree, teinte }: { entree: EntreeRevue; teinte: string }) {
  return (
    <article
      className={`tdb-dalle revue-dalle retex-c-${entree.aSaisir ? 'orange' : teinte}`}
      data-etat={entree.aSaisir ? 'a-saisir' : 'faits'}
      aria-label={entree.titre}
    >
      <div className="revue-dalle__tete">
        <span className="verre-pilule revue-dalle__article">{entree.article}</span>
        {entree.aSaisir && (
          <span className="verre-pilule revue-pastille">
            <span className="retex-bandeau__voyant" aria-hidden="true" />À apprécier par la direction
          </span>
        )}
      </div>
      <h4 className="revue-dalle__titre">{titreCourt(entree.titre)}</h4>
      <span className="revue-dalle__souligne" aria-hidden="true" />
      {entree.faits.length > 0 && (
        <ul className="revue-faits">
          {entree.faits.map((f) => (
            <Fait key={f} texte={f} />
          ))}
        </ul>
      )}
    </article>
  );
}

export function PreparationRevue({
  smsi,
  onCreer,
}: {
  smsi: string;
  onCreer: (initial: Record<string, unknown>) => void;
}) {
  const can = useCan();
  const q = useQuery({
    queryKey: ['grc', smsi, 'revue-entrees'],
    queryFn: () =>
      get<{ precedente: { id: string; date: string } | null; entrees: EntreeRevue[] }>(
        `/api/grc/${smsi}/pilotage/revue/entrees`,
      ),
    retry: false,
  });
  const entrees = q.data?.entrees ?? [];
  const precedente = q.data?.precedente;
  const aApprecier = entrees.filter((e) => e.aSaisir).length;
  const creer = () =>
    onCreer(
      Object.fromEntries(entrees.filter((e) => e.faits.length).map((e) => [cleEntree(e.id), e.faits.join('\n')])),
    );
  const verre = useStyleVerre();
  if (verre)
    return (
      <section className="rd-preparation" aria-label="Entrées de la revue de direction">
        <ErrorAlert error={q.error} />
        {q.isPending && <p role="status">Préparation des points à examiner…</p>}
        {q.data && (
          <>
            <header>
              <div>
                <h2>Prochaine revue</h2>
                <span>ISO/IEC 27001:2022 · 9.3.2</span>
              </div>
              <dl>
                <div>
                  <dt>Dernière revue</dt>
                  <dd>{precedente ? precedente.date.split('-').reverse().join('/') : 'Aucune'}</dd>
                </div>
                <div>
                  <dt>Points à examiner</dt>
                  <dd>{entrees.length}</dd>
                </div>
                {aApprecier > 0 && (
                  <div>
                    <dt>À apprécier</dt>
                    <dd>{aApprecier}</dd>
                  </div>
                )}
              </dl>
              {can('pilotage', 'modifier') && entrees.length > 0 && <Button onClick={creer}>Préparer la revue</Button>}
            </header>
            {entrees.length ? (
              <div className="rd-groupes">
                {TEMPS.map((t, n) => {
                  const points = entrees.filter((e) => tempsDe(e.id) === n);
                  return points.length ? (
                    <section key={t.titre}>
                      <h3>{t.titre}</h3>
                      {points.map((e) => (
                        <EntreeVerre entree={e} key={e.id}>
                          <ul>
                            {e.faits.map((f, i) => (
                              <Fait key={i} texte={f} />
                            ))}
                          </ul>
                        </EntreeVerre>
                      ))}
                    </section>
                  ) : null;
                })}
              </div>
            ) : (
              <p>Aucun point disponible pour ce périmètre.</p>
            )}
            {entrees.length > 0 && (
              <p>
                Les chiffres indiquent le nombre de faits par point. La direction consigne ses décisions dans la fiche
                de revue (9.3.3).
              </p>
            )}
          </>
        )}
      </section>
    );
  return (
    <section className="tdb revue-ecran" aria-label="Entrées de la revue de direction">
      <header className="tdb-dalle retex-bandeau revue-bandeau">
        <div className="retex-bandeau__titre">
          <span className="verre-pilule revue-bandeau__sur">
            <span className="retex-bandeau__voyant" aria-hidden="true" />
            Revue de direction · ISO/IEC 27001:2022, 9.3.2
          </span>
          <h2 className="retex-bandeau__nom">Préparer la prochaine revue</h2>
          <p className="revue-bandeau__texte">
            Des faits tirés de vos données, sans interprétation. La direction apprécie et décide dans la fiche de revue
            (9.3.3).
          </p>
        </div>
        <div className="revue-bandeau__droite">
          {q.data && (
            <dl className="retex-bandeau__chiffres">
              <div className="retex-c-bleu">
                <dt>Dernière revue</dt>
                <dd>{precedente ? precedente.date.split('-').reverse().join('/') : 'Aucune'}</dd>
              </div>
              <div className="retex-c-vert">
                <dt>Entrées préparées</dt>
                <dd>{entrees.length}</dd>
              </div>
              <div className={aApprecier ? 'retex-c-orange' : 'retex-c-gris'}>
                <dt>À apprécier</dt>
                <dd>{aApprecier}</dd>
              </div>
            </dl>
          )}
          {can('pilotage', 'modifier') && entrees.length > 0 && (
            <button type="button" className="verre-bouton" data-principal="oui" onClick={creer}>
              Préparer une revue avec ces entrées
            </button>
          )}
        </div>
      </header>
      <ErrorAlert error={q.error} />
      {entrees.length > 0 && (
        <div className="revue-temps-grille">
          {TEMPS.map((t, n) => {
            const dalles = entrees.filter((e) => tempsDe(e.id) === n);
            if (!dalles.length) return null;
            return (
              <section key={t.titre} className={`revue-temps retex-c-${t.teinte}`} aria-labelledby={`revue-temps-${n}`}>
                <div className="revue-temps__tete">
                  <span className="verre-pilule revue-temps__anneau" aria-hidden="true">
                    {n + 1}
                  </span>
                  <div>
                    <span className="revue-temps__sur">Temps {n + 1}</span>
                    <h3 id={`revue-temps-${n}`} className="revue-temps__titre">
                      {t.titre}
                    </h3>
                    <p className="revue-temps__resume">{t.resume}</p>
                  </div>
                </div>
                <div className="revue-dalles">
                  {dalles.map((e) => (
                    <DalleEntree key={e.id} entree={e} teinte={t.teinte} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </section>
  );
}
