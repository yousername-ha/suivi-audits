/* Anciennes adresses de l'Administration (critique Verre, constat F86, décision du RSSI du 12/12/2026) : les écrans
   historiques /admin/<onglet> et /parametres/<section> ne sont plus servis ; leurs adresses (signets, liens des courriels
   d'alerte, anciens liens internes) mènent à la carte correspondante des pages « Plateforme » et « Configuration système »,
   en gardant la recherche et le fragment. La page à cartes applique ses propres droits (cartesVisibles) : une carte que la
   personne ne peut pas lire n'est pas ouverte, la redirection n'ouvre aucun accès. Deux exceptions restent des pages :
   /parametres/configuration-grc (cible de la carte « Échelles et matrices ») et /admin/system, dont la synthèse
   d'exploitation (version et dernière migration, dernière sauvegarde, emplacement et espace disque des données, historique
   des mises à jour du serveur) n'est reprise par aucune carte. */
import { SETTINGS_SECTIONS, type SettingsSection } from '@suivi/shared';
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';

/** Onglets de l'ancien écran Administration (/admin/<onglet>) et carte qui les reprend. « versions » (instantanés de l'état
    de suivi) est rangé dans la carte « Sauvegardes et restauration » depuis la décision du RSSI du 19/11/2026. « system »
    n'y figure pas : voir ONGLETS_ADMIN_SERVIS. */
export const ONGLETS_ADMIN: Readonly<Record<string, string>> = {
  users: '/plateforme/utilisateurs',
  groups: '/plateforme/groupes',
  fonctions: '/plateforme/fonctions',
  roles: '/plateforme/roles',
  murs: '/plateforme/murs',
  import: '/plateforme/import',
  sessions: '/systeme/sessions',
  audit: '/systeme/journal',
  versions: '/systeme/sauvegardes',
};
/** Onglets de l'ancien écran encore servis par lui, faute de carte qui reprenne tout leur contenu : « system » (synthèse
    d'exploitation, voir l'en-tête). */
export const ONGLETS_ADMIN_SERVIS: readonly string[] = ['system'];
/** /admin sans onglet ouvrait le premier onglet, « Utilisateurs ». */
export const ADMIN_SANS_ONGLET = '/plateforme/utilisateurs';

/** Sections de l'ancienne page Paramètres (/parametres/<section>) et carte qui les reprend : chaque section a la sienne
    (une section ajoutée à SETTINGS_SECTIONS sans carte fait échouer la compilation). */
export const SECTIONS_PARAMETRES: Readonly<Record<SettingsSection, string>> = {
  general: '/plateforme/general',
  cycle: '/plateforme/cycle',
  referentiels: '/plateforme/referentiels',
  apparence: '/plateforme/apparence',
  notifications: '/plateforme/notifications',
  import_export: '/plateforme/import',
  sauvegardes: '/systeme/sauvegardes',
  conservation: '/plateforme/conservation',
  courriel: '/systeme/courriel',
  securite: '/systeme/securite',
  etablissement: '/plateforme/etablissement',
};
/** /parametres sans section : la page « Plateforme », sans fenêtre ouverte. */
export const PARAMETRES_SANS_SECTION = '/plateforme';
/** Onglet ou section inconnu : la page « Plateforme », sans fenêtre ouverte. */
export const ADRESSE_INCONNUE = '/plateforme';

const dans = (table: Readonly<Record<string, string>>, cle: string) =>
  Object.hasOwn(table, cle) ? table[cle] : undefined;

/** Carte qui remplace un ancien chemin (sans recherche ni fragment) ; `undefined` pour un chemin qui n'est pas une
    ancienne adresse redirigée (dont /parametres/configuration-grc et /admin/system, qui restent des pages). */
export function cibleAncienneAdresse(chemin: string): string | undefined {
  const segments = chemin.replace(/\/+$/, '').split('/');
  if (segments[0] !== '' || segments.length > 3) return undefined;
  const [, racine, sous] = segments;
  if (racine === 'admin') {
    if (sous === undefined) return ADMIN_SANS_ONGLET;
    if (ONGLETS_ADMIN_SERVIS.includes(sous)) return undefined;
    return dans(ONGLETS_ADMIN, sous) ?? ADRESSE_INCONNUE;
  }
  if (racine === 'parametres') {
    if (sous === undefined) return PARAMETRES_SANS_SECTION;
    if (sous === 'configuration-grc') return undefined;
    return (SETTINGS_SECTIONS as readonly string[]).includes(sous)
      ? SECTIONS_PARAMETRES[sous as SettingsSection]
      : ADRESSE_INCONNUE;
  }
  return undefined;
}

/** Adresse à suivre pour un lien : la carte qui remplace une ancienne adresse (recherche et fragment conservés), sinon
    l'adresse telle quelle. Sert aux liens fournis par le serveur (alertes de sécurité) et aux redirections. */
export function adresseActuelle(adresse: string): string {
  const fin = adresse.search(/[?#]/);
  const chemin = fin < 0 ? adresse : adresse.slice(0, fin);
  const cible = cibleAncienneAdresse(chemin);
  return cible === undefined ? adresse : cible + (fin < 0 ? '' : adresse.slice(fin));
}

/** Route des anciennes adresses /admin/:tab? et /parametres/:section? : remplace l'adresse (pas d'entrée d'historique en
    plus) par la carte correspondante, recherche et fragment compris. Une adresse encore servie (/admin/system) affiche
    `sinon` ; à défaut, la page « Plateforme ». */
export function RedirectionAncienneAdresse({ sinon }: { sinon?: ReactNode }) {
  const { pathname, search, hash } = useLocation();
  const cible = cibleAncienneAdresse(pathname);
  if (cible === undefined && sinon) return sinon;
  return <Navigate to={`${cible ?? ADRESSE_INCONNUE}${search}${hash}`} replace />;
}
