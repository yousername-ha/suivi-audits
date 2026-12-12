/* Module Vulnérabilités, critique Verre, constat F27 (11/12/2026) : l'adresse de « Failles détectées », « Machines » et
   « Alertes » suit les filtres et la fiche ouverte (adresse partageable, rechargement fidèle). Même règle que les filtres de
   liste du Pilotage (R06, components/filtre-url.ts) : un filtre remplace l'adresse (pas d'entrée d'historique par réglage) ;
   une fiche ouverte ajoute une entrée, que le retour arrière referme ; fermer la fiche revient à l'entrée précédente quand
   elle a été ouverte ici, sinon retire seulement son paramètre (fiche ouverte par un lien ou par la recherche du module). */
import { useCallback } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';

/** Valeurs à écrire dans l'adresse : une chaîne vide, `null` ou `undefined` retire le paramètre. */
export type ModifsAdresse = Record<string, string | null | undefined>;

/** Paramètres de `recherche` modifiés par `modifs` ; les autres paramètres sont gardés tels quels. */
export function avecParametres(recherche: string | URLSearchParams, modifs: ModifsAdresse): URLSearchParams {
  const suivant = new URLSearchParams(recherche);
  for (const [cle, v] of Object.entries(modifs)) {
    if (v === null || v === undefined || v === '') suivant.delete(cle);
    else suivant.set(cle, v);
  }
  return suivant;
}

/** Marque de l'entrée d'historique ajoutée par l'ouverture d'une fiche. */
const FICHE_OUVERTE_ICI = 'vulnerabilitesFicheOuverte';

/** Vrai si l'entrée courante de l'historique a été ajoutée par l'ouverture d'une fiche sur cette page. */
export const ficheOuverteIci = (etat: unknown): boolean =>
  typeof etat === 'object' && etat !== null && (etat as Record<string, unknown>)[FICHE_OUVERTE_ICI] === true;

export function useAdresseModule() {
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  // Part de l'adresse réelle, pas des paramètres du dernier rendu (même raison que filtre-url.ts : deux réglages coup sur
  // coup avant le rendu suivant ne se perdent pas).
  // `flushSync` : la case ou la liste réglée affiche son nouvel état tout de suite ; sans lui, la transition différée du
  // routeur la faisait d'abord revenir à l'ancien état (case qui ne se coche qu'après un battement).
  const regler = useCallback(
    (modifs: ModifsAdresse) =>
      setParams(() => avecParametres(window.location.search, modifs), { replace: true, flushSync: true }),
    [setParams],
  );
  const ouvrir = useCallback(
    (cle: string, id: string) =>
      setParams(() => avecParametres(window.location.search, { [cle]: id }), { state: { [FICHE_OUVERTE_ICI]: true } }),
    [setParams],
  );
  const ici = ficheOuverteIci(state);
  const fermer = useCallback(
    (cle: string) => {
      if (ici) void navigate(-1);
      else setParams(() => avecParametres(window.location.search, { [cle]: null }), { replace: true });
    },
    [ici, navigate, setParams],
  );
  return { params, regler, ouvrir, fermer };
}
