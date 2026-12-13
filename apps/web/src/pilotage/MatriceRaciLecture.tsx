/* Matrice RACI d'un fournisseur, lecture « qui décide quoi » (fiche en style « Verre », critique de la fenêtre, lot 1,
   décision du RSSI du 13/12/2026) : affichée par défaut, une ligne par activité avec ses acteurs précédés de leur pastille
   R / A / C / I, et une alerte quand l'activité n'a pas exactement un A ou n'a aucun R. Lisible dans la largeur de la
   fenêtre, sans défilement horizontal ; la grille de saisie s'ouvre par « Modifier la matrice ».
   Indice de défilement de la grille de saisie : quand elle dépasse la largeur, une phrase le dit et le bord qui cache
   la suite s'estompe (attributs posés par le DOM, aucun style en ligne : ADR 0006). */
import { VisuallyHidden } from '@mantine/core';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { RACI_LETTRES_LIBELLES, libelleControleRaci, type ControleActiviteRaci } from '@suivi/shared';
import { lectureRaci, type ColonneGrilleRaci, type ContenuRaci } from './raci';

export function LectureRaci({
  contenu,
  colonnes,
  controles: liste,
  label,
}: {
  contenu: ContenuRaci;
  colonnes: readonly ColonneGrilleRaci[];
  controles: readonly ControleActiviteRaci[];
  label: string;
}) {
  const controles = new Map(liste.map((c) => [c.activite, c]));
  return (
    <ul className="fsv-raci-lecture" aria-label={label}>
      {lectureRaci(contenu, colonnes).map((ligne) => {
        const controle = controles.get(ligne.id);
        const aRevoir = !!controle?.ecarts.length;
        return (
          <li key={ligne.id} className="fsv-raci-lecture__ligne" data-controle={aRevoir ? 'a-revoir' : 'conforme'}>
            <span className="fsv-raci-lecture__activite">{ligne.libelle}</span>
            <span className="fsv-raci-lecture__acteurs">
              {ligne.acteurs.length ? (
                ligne.acteurs.map((a) => (
                  <span key={a.id} className="fsv-raci-lecture__acteur">
                    <span className="raci-v-pastille" data-lettre={a.lettre} aria-hidden="true">
                      {a.lettre}
                    </span>
                    <VisuallyHidden>
                      {a.lettre} ({RACI_LETTRES_LIBELLES[a.lettre]}) :
                    </VisuallyHidden>{' '}
                    {a.libelle}
                  </span>
                ))
              ) : (
                <span className="fsv-texte--discret">Aucun acteur désigné</span>
              )}
            </span>
            {aRevoir && controle && (
              <span className="fsv-puce" data-tone="warn">
                <span aria-hidden="true">⚠ </span>
                {libelleControleRaci(controle)}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Vrai tant qu'une partie de l'élément reste cachée à droite (défilement horizontal). */
export const resteADroite = (e: Pick<HTMLElement, 'scrollWidth' | 'clientWidth' | 'scrollLeft'>) =>
  e.scrollWidth - e.clientWidth - Math.abs(e.scrollLeft) > 1;

/** Cadre de la grille de saisie : repère le cadre défilant du tableau (.table-wrap), annonce le défilement quand la grille
    dépasse la largeur et pose data-suite-droite tant que la suite est cachée (estompage du bord, verre.css). */
export function CadreDefilementRaci({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [deborde, setDeborde] = useState(false);
  useEffect(() => {
    const cadre = ref.current?.querySelector<HTMLElement>('.table-wrap');
    if (!cadre) return;
    const mesurer = () => {
      setDeborde(cadre.scrollWidth - cadre.clientWidth > 1);
      cadre.toggleAttribute('data-suite-droite', resteADroite(cadre));
    };
    mesurer();
    const observer = new ResizeObserver(mesurer);
    observer.observe(cadre);
    cadre.addEventListener('scroll', mesurer, { passive: true });
    return () => {
      observer.disconnect();
      cadre.removeEventListener('scroll', mesurer);
    };
  }, [children]);
  return (
    <div ref={ref} className="fsv-raci-saisie">
      {deborde && (
        <p className="fsv-texte fsv-texte--discret fsv-raci-saisie__indice">
          La grille est plus large que la fenêtre : faites-la défiler horizontalement pour voir toutes les colonnes.
        </p>
      )}
      {children}
    </div>
  );
}
