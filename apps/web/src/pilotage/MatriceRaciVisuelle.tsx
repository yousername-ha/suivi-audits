/* Matrice RACI visuelle (style « Verre », 12/12/2026) : la matrice « Qui décide quoi » en grille de pastilles colorées,
   une ligne par décision, une colonne par rôle, à la place des listes déroulantes alignées. Une pastille se change d'un
   clic (— → R → A → C → I → —) quand la personne peut modifier ; le nom, l'ordre et le retrait des lignes restent dans
   la grille de saisie (GrilleRaci, « Modifier les décisions »). Aucun style en ligne : tout passe par data-lettre. */
import { VisuallyHidden } from '@mantine/core';
import { RACI_LETTRES, libelleControleRaci, type ControleActiviteRaci, type LettreRaci } from '@suivi/shared';
import type { MotsRaci } from './MatriceRaci';
import { avecLettre, lettreRaci, nomCaseRaci, type ColonneGrilleRaci, type ContenuRaci } from './raci';

/** Lettre suivante d'une case : — → R → A → C → I → —. */
export function lettreSuivante(l: LettreRaci | null): LettreRaci | null {
  if (l === null) return RACI_LETTRES[0] ?? null;
  return RACI_LETTRES[RACI_LETTRES.indexOf(l) + 1] ?? null;
}
/** Nombre de cases d'une colonne qui portent une lettre donnée (pied de la matrice). */
export const compteLettres = (c: ContenuRaci, acteur: string, lettre: LettreRaci) =>
  c.cases.filter((k) => k.acteur === acteur && k.lettre === lettre && c.activites.some((a) => a.id === k.activite))
    .length;

export function LegendeRaciVisuelle({ libelles }: { libelles: Record<LettreRaci, string> }) {
  return (
    <ul className="raci-v-legende" aria-label="Légende">
      {RACI_LETTRES.map((l) => (
        <li key={l}>
          <span className="raci-v-pastille" data-lettre={l} aria-hidden="true">
            {l}
          </span>
          <span>
            <VisuallyHidden>{l} : </VisuallyHidden>
            {libelles[l]}
          </span>
        </li>
      ))}
      <li>
        <span className="raci-v-pastille" data-lettre="" aria-hidden="true" />
        <span>non concerné</span>
      </li>
    </ul>
  );
}

export function MatriceRaciVisuelle({
  label,
  contenu,
  colonnes,
  controles: liste,
  modifiable,
  onChange,
  mots,
  libelles,
}: {
  label: string;
  contenu: ContenuRaci;
  colonnes: readonly ColonneGrilleRaci[];
  controles: readonly ControleActiviteRaci[];
  modifiable: boolean;
  onChange: (c: ContenuRaci) => void;
  mots: MotsRaci;
  libelles: Record<LettreRaci, string>;
}) {
  const controles = new Map(liste.map((c) => [c.activite, c]));
  const dit = (l: LettreRaci | null) => (l ? `${l}, ${libelles[l]}` : 'non concerné');
  return (
    <div className="raci-v-cadre" role="region" aria-label={label} tabIndex={0}>
      <table className="raci-v">
        <thead>
          <tr>
            <th scope="col" className="raci-v-coin">
              {mots.entete}
            </th>
            {colonnes.map((col) => (
              <th scope="col" key={col.id} data-retiree={col.retiree || undefined}>
                <span className="raci-v-role">{col.libelle}</span>
              </th>
            ))}
            <th scope="col" className="raci-v-controle">
              Contrôle
            </th>
          </tr>
        </thead>
        <tbody>
          {contenu.activites.map((ligne) => {
            const controle = controles.get(ligne.id);
            const conforme = !controle?.ecarts.length;
            return (
              <tr key={ligne.id}>
                <th scope="row">{ligne.libelle}</th>
                {colonnes.map((col) => {
                  const l = lettreRaci(contenu, ligne.id, col.id);
                  const nom = `${nomCaseRaci(ligne.libelle, col.libelle)} : ${dit(l)}`;
                  return (
                    <td key={col.id}>
                      {modifiable ? (
                        <button
                          type="button"
                          className="raci-v-pastille"
                          data-lettre={l ?? ''}
                          aria-label={`${nom}. Changer pour ${dit(lettreSuivante(l))}`}
                          title={l ? libelles[l] : 'non concerné'}
                          onClick={() => onChange(avecLettre(contenu, ligne.id, col.id, lettreSuivante(l)))}
                        >
                          {l}
                        </button>
                      ) : (
                        <span className="raci-v-pastille" data-lettre={l ?? ''} title={l ? libelles[l] : undefined}>
                          {l ?? <VisuallyHidden>non concerné</VisuallyHidden>}
                        </span>
                      )}
                    </td>
                  );
                })}
                <td className="raci-v-controle" data-controle={conforme ? 'conforme' : 'a-revoir'}>
                  <span className="raci-v-etat">{controle ? libelleControleRaci(controle) : '—'}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Charge par rôle</th>
            {colonnes.map((col) => (
              <td key={col.id}>
                <span className="raci-v-charge">
                  {RACI_LETTRES.map((l) => {
                    const n = compteLettres(contenu, col.id, l);
                    return n ? (
                      <span key={l} data-lettre={l}>
                        {n} {l}
                      </span>
                    ) : null;
                  })}
                </span>
              </td>
            ))}
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
