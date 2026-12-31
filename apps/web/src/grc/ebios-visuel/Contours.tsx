import type { LigneRegistre, NiveauMethode } from '../gestion-risques';
import type { ObjetEtude } from '../Ebios';

export type Evaluation = Pick<
  LigneRegistre,
  'id' | 'name' | 'brut' | 'residuel' | 'appreciationValidee' | 'ecartMatrice'
>;
export type Echelle = Pick<NiveauMethode, 'label' | 'color'>[];
export const modes = { brut: 'Initial', residuel: 'Résiduel', comparaison: 'Comparaison' };
export type Mode = keyof typeof modes;
export type MesureRisque = { nom: string; brut: string | null; residuel: string | null; note: string };
export type Cotations = Map<string, MesureRisque[]>;

export function relierCotations(risques: ObjetEtude[], registre: Evaluation[]): Cotations {
  const parId = new Map(registre.map((r) => [r.id, r]));
  const result: Cotations = new Map();
  for (const r of risques) {
    const ref = r.data.scenarioRef;
    if (typeof ref !== 'string' || !ref.startsWith('object:')) continue;
    const lien = ref.slice(7);
    const e = parId.get(r.id);
    const note = !e
      ? 'Indisponible'
      : !e.brut && !e.residuel
        ? 'Non évalué'
        : [!e.appreciationValidee ? 'Brouillon' : '', e.ecartMatrice ? 'Écart de matrice' : '']
            .filter(Boolean)
            .join(' · ');
    const lignes = result.get(lien) ?? [];
    lignes.push({ nom: r.name, brut: e?.brut ?? null, residuel: e?.residuel ?? null, note });
    result.set(lien, lignes);
  }
  return result;
}

export function niveauCommun(groupes: (MesureRisque[] | undefined)[], champ: 'brut' | 'residuel') {
  const valeurs = new Set(groupes.flatMap((g) => (g?.length ? g.map((e) => e[champ]) : [null])));
  return valeurs.size > 1 ? 'Variable' : ([...valeurs][0] ?? 'Non évalué');
}
export function libelle(e: MesureRisque) {
  return (
    e.nom + ' · Initial ' + (e.brut ?? '—') + ' → Résiduel ' + (e.residuel ?? '—') + (e.note ? ' · ' + e.note : '')
  );
}
export function Contours({
  groupes,
  mode,
  echelle,
}: {
  groupes: (MesureRisque[] | undefined)[];
  mode: Mode;
  echelle: Echelle;
}) {
  const initial = niveauCommun(groupes, 'brut'),
    residuel = niveauCommun(groupes, 'residuel');
  const libelles = mode === 'comparaison' ? [initial, residuel] : [mode === 'brut' ? initial : residuel];
  return (
    <>
      {libelles.map((label, i) => {
        const couleur =
          label === 'Variable' || label === 'Non évalué'
            ? undefined
            : echelle.find((n) => n.label.trim().toLowerCase() === label.trim().toLowerCase())?.color;
        return (
          <svg className="co-contour" key={i} aria-hidden="true">
            <rect
              width="100%"
              height="100%"
              rx="6"
              fill="none"
              stroke={couleur ?? 'var(--verre-secondaire)'}
              strokeDasharray={couleur ? undefined : '4 4'}
              strokeWidth="3"
            />
          </svg>
        );
      })}
    </>
  );
}
