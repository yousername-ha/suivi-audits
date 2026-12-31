/* Aperçu des indicateurs que la validation d'une tâche va alimenter (ADR 0123) : leur valeur suit la saisie, rien n'est
   enregistré avant la validation. Montré à qui peut consulter le Pilotage ; le serveur recalcule à l'enregistrement. */
import {
  cibleSuivie,
  etatIndicateur,
  evaluerFormule,
  formatNombreUnite,
  lireFormule,
  metriquesDe,
  type MetriqueAttendue,
} from '@suivi/shared';
import { useQuery } from '@tanstack/react-query';
import { get } from '../api';
import { libelleSeuil } from '../components/trace-courbe';
import { LIBELLES_ETAT } from '../pilotage/objectifs-presentation';
import { useMetriques } from '../pilotage/metriques';
import { etatDePerimetre } from '../pilotage/perimetre-etat';

type Ligne = Record<string, unknown>;
export interface Apercu {
  id: string;
  nom: string;
  cible: string;
  avant: string | null;
  apres: string | null;
  etat: keyof typeof LIBELLES_ETAT;
}

/** Indicateurs dont la formule utilise une des métriques de la tâche. `valeurs` : saisies lisibles et relevés des autres
    métriques à la même date. */
export function apercuIndicateurs(
  indicateurs: readonly Ligne[],
  metriques: readonly Pick<MetriqueAttendue, 'id'>[],
  valeurs: ReadonlyMap<string, number>,
  date: string,
): Apercu[] {
  return indicateurs.flatMap((i) => {
    const lu = typeof i.formule === 'string' && i.formule ? lireFormule(i.formule) : null;
    if (!lu || !('expression' in lu)) return [];
    if (!metriquesDe(lu.expression).some((id) => metriques.some((m) => m.id === id))) return [];
    const unite = typeof i.unite === 'string' ? i.unite : '';
    const passees = (Array.isArray(i.values) ? (i.values as Ligne[]) : [])
      .filter((v) => !v.hist && typeof v.v === 'number' && String(v.date) < date)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const avant = passees.at(-1)?.v as number | undefined;
    const apres = evaluerFormule(lu.expression, valeurs);
    const v = apres ?? avant;
    const cible = cibleSuivie(i);
    return [
      {
        id: String(i.id),
        nom: String(i.name || i.id),
        cible: cible ? libelleSeuil(cible, unite) : 'à définir',
        avant: avant === undefined ? null : formatNombreUnite(avant, unite),
        apres: apres === null ? null : formatNombreUnite(apres, unite),
        etat: etatIndicateur({ ...i, values: v === undefined ? [] : [{ date, v }] }, {}),
      },
    ];
  });
}

export function IndicateursAlimentes({
  smsi,
  metriques,
  saisies,
  date,
}: {
  smsi: string;
  metriques: readonly MetriqueAttendue[];
  saisies: ReadonlyMap<string, number>;
  date: string;
}) {
  // Même clé que la page « Objectifs et indicateurs ».
  const etat = useQuery({
    queryKey: ['grc', smsi, 'legacy-objectifs'],
    queryFn: async () => etatDePerimetre(await get<Record<string, unknown>>('/api/suivi/etat'), smsi),
  });
  const autres = useMetriques(smsi);
  if (!etat.data || !autres.data) return null;
  const valeurs = new Map(saisies);
  for (const m of autres.data)
    if (m.dernier?.date === date && !metriques.some((x) => x.id === m.id)) valeurs.set(m.id, m.dernier.valeur);
  const liste = apercuIndicateurs((etat.data.indicators as Ligne[] | undefined) ?? [], metriques, valeurs, date);
  return (
    <section className="indicateurs-alimentes" aria-label="Indicateurs alimentés">
      <h3>Indicateurs alimentés</h3>
      <p>
        {liste.length
          ? 'Ils suivent la saisie. Rien n’est enregistré avant la validation.'
          : 'Aucun indicateur n’utilise encore ces métriques.'}
      </p>
      <ul>
        {liste.map((i) => (
          <li key={i.id}>
            <span>
              <strong>{i.nom}</strong>
              <small>Cible : {i.cible}</small>
            </span>
            <span className="indicateurs-alimentes__valeur" data-etat={i.etat}>
              <span>
                {i.apres && i.avant && <small>{i.avant} → </small>}
                <strong>{i.apres ?? i.avant ?? 'Aucune valeur'}</strong>
              </span>
              <small>{LIBELLES_ETAT[i.etat]}</small>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
