/* Essai du menu épuré de la refonte Verre : « Rail fixe + sous-pages en onglets » (décision du RSSI du 02/12/2026, qui
   rejette la variante B du même jour : « le menu qui vient dessus » est gênant ; la variante A du 30/11/2026 gardait la
   largeur du menu). Un bouton de l'en-tête, après ceux des autres essais, bascule entre le menu complet et le menu épuré,
   pour comparer. Menu épuré, sur ordinateur : un rail fin d'icônes de 76 px toujours visible (pictogramme de la marque,
   loupe, icônes centrées, famille de la page marquée, alertes en point sur l'icône, boutons de « Compte et
   administration » empilés, bascule du thème) ; le nom de chaque entrée s'affiche en info-bulle au survol ou au focus,
   et rien ne s'ouvre par-dessus la page au survol ni au focus. Un clic sur une famille mène à la dernière destination
   visitée de cette famille (mémorisée dans ce navigateur), sinon à sa première destination. Les destinations d'une
   famille deviennent des onglets en haut de la page (SousPages.tsx), quand la personne en lit plus d'une. Le choix est
   une commodité d'affichage propre au navigateur (stockage local), pas un réglage de l'instance ; il vaut avec le style
   « Verre », en mode sombre comme en mode clair, avec ou sans l'essai « Nuit technique » (packages/ui/src/verre.css,
   attribut data-menu-verre de <html>). Tablette et téléphone gardent leur menu. */
import { useCallback, useEffect, useState } from 'react';
import { localiser, type Destination, type Famille } from './navigation';

export type MenuVerre = 'complet' | 'epure';

const CLE = 'suivi.verre.menu';
/** Dernière destination visitée de chaque famille, en menu épuré : { famille: destination }. */
const CLE_DESTINATIONS = 'suivi.verre.menu.destinations';

export function lireMenu(stockage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): MenuVerre {
  try {
    return stockage?.getItem(CLE) === 'epure' ? 'epure' : 'complet';
  } catch {
    return 'complet';
  }
}

export function ecrireMenu(menu: MenuVerre, stockage: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage) {
  try {
    stockage?.setItem(CLE, menu);
  } catch {
    /* Navigation privée ou stockage bloqué : le choix vaut pour la page ouverte seulement. */
  }
}

export function appliquerMenu(html: HTMLElement, menu: MenuVerre) {
  if (menu === 'epure') html.dataset.menuVerre = 'epure';
  else delete html.dataset.menuVerre;
}

export const menuSuivant = (menu: MenuVerre): MenuVerre => (menu === 'epure' ? 'complet' : 'epure');

/** Menu choisi et bascule ; l'attribut de <html> suit le choix. */
export function useMenuEpure(): [MenuVerre, () => void] {
  const [menu, setMenu] = useState<MenuVerre>(() => lireMenu());
  useEffect(() => appliquerMenu(document.documentElement, menu), [menu]);
  const basculer = useCallback(
    () =>
      setMenu((actuel) => {
        const suivant = menuSuivant(actuel);
        ecrireMenu(suivant);
        return suivant;
      }),
    [],
  );
  return [menu, basculer];
}

export type DernieresDestinations = Record<string, string>;
const IDENTIFIANT = /^[a-z][a-z0-9-]{0,63}$/;

/** Dernières destinations mémorisées ; une valeur illisible ou étrangère est ignorée (aucune adresse n'est stockée :
    seulement des identifiants, recoupés avec le menu de la personne avant usage). */
export function lireDernieres(
  stockage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage,
): DernieresDestinations {
  try {
    const brut: unknown = JSON.parse(stockage?.getItem(CLE_DESTINATIONS) ?? '{}');
    if (!brut || typeof brut !== 'object' || Array.isArray(brut)) return {};
    return Object.fromEntries(
      Object.entries(brut).filter(
        (e): e is [string, string] => IDENTIFIANT.test(e[0]) && typeof e[1] === 'string' && IDENTIFIANT.test(e[1]),
      ),
    );
  } catch {
    return {};
  }
}

export function ecrireDernieres(
  dernieres: DernieresDestinations,
  stockage: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage,
) {
  try {
    stockage?.setItem(CLE_DESTINATIONS, JSON.stringify(dernieres));
  } catch {
    /* Stockage bloqué : la famille mène à sa première destination. */
  }
}

/** Adresse d'une famille dans le rail : sa dernière destination visitée si la personne la lit encore, sinon la
    première de ses destinations lisibles. */
export const adresseDeFamille = (destinations: readonly { id: string; to: string }[], derniere?: string) =>
  (destinations.find((d) => d.id === derniere) ?? destinations[0])?.to;

/** Retient la destination de la page affichée pour sa famille (en menu épuré seulement : `lieu` est absent sinon). */
export function useDernieresDestinations(lieu?: { famille: string; destination: string }): DernieresDestinations {
  const [dernieres, setDernieres] = useState<DernieresDestinations>(() => lireDernieres());
  const famille = lieu?.famille;
  const destination = lieu?.destination;
  useEffect(() => {
    if (!famille || !destination || dernieres[famille] === destination) return;
    const suivantes = { ...dernieres, [famille]: destination };
    ecrireDernieres(suivantes);
    setDernieres(suivantes);
  }, [famille, destination, dernieres]);
  return dernieres;
}

export interface OngletSousPage {
  id: string;
  label: string;
  to: string;
  actif: boolean;
}

/** Onglets de la barre de sous-pages : les destinations lisibles de la famille de la page, dans l'ordre du menu de la
    personne ; rien hors du menu ou quand la famille n'a qu'une destination lisible. */
export function sousPages(
  familles: readonly { famille: Famille; destinations: readonly (Destination & { to: string })[] }[],
  chemin: string,
): { famille: Famille; onglets: OngletSousPage[] } | undefined {
  const lieu = localiser(chemin);
  if (!lieu) return undefined;
  const visible = familles.find((f) => f.famille.id === lieu.famille.id);
  if (!visible || visible.destinations.length < 2) return undefined;
  return {
    famille: visible.famille,
    onglets: visible.destinations.map((d) => ({
      id: d.id,
      label: d.label,
      to: d.to,
      actif: d.id === lieu.destination.id,
    })),
  };
}
