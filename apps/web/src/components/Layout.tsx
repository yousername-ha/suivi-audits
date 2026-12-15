/* Mise en page : barre supérieure, navigation et préférences d'affichage.
   Téléphone : menu en tiroir ; tablette : menu replié en icônes ; bureau : menu déplié (packages/ui/src/styles.css).
   Menu bleu nuit opaque de la refonte Neon (packages/ui/src/neon-menu.css) : même charte dans les deux thèmes, teinte par
   identité d'entrée (data-identite), pictogrammes animés en continu (ADR 0099) ; familles, destinations, compteurs et
   alertes restent ceux de la navigation réelle filtrée par les droits.
   AppShell de Mantine n'est pas utilisé : il injecte des balises <style>, interdites par la CSP. */
import {
  Anchor,
  ActionIcon,
  Badge,
  Burger,
  Button,
  Drawer,
  Group,
  Menu,
  NavLink,
  Stack,
  Text,
  Tooltip,
  useComputedColorScheme,
  useMantineColorScheme,
  VisuallyHidden,
} from '@mantine/core';
import { useDisclosure, useMediaQuery } from '@mantine/hooks';
import { IconeAdministration, IconeMenu, IconeTheme, type IdentiteMenu } from '@suivi/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { errorMessage } from '../api';
import { AssistantGlobal } from '../assistant/AssistantGlobal';
import { ALIAS_ADMINISTRATION, cartesVisibles } from '../administration-droits';
import {
  COMPTE_ET_ADMINISTRATION,
  ESPACE_DE_TRAVAIL,
  familleEntete,
  famillesVisibles,
  localiser,
  type FamilleId,
} from '../navigation';
import { logout as endSession } from '../logout';
import { BandeauCrise } from '../incidents/BandeauCrise';
import { alerteDeFamille, LibelleAlerte, useAlertesMenu } from '../pilotage/alertes-menu';
import { OngletsRubriques } from './OngletsRubriques';
import { useTriMenu } from './tri-menu';
import { AlerteSecuriteNotice } from './AlerteSecuriteNotice';
import { RetexInvitationNotice, useInvitationsRetex } from '../incidents/MesContributionsRetex';
import { CleSecoursNotice } from './CleSecours';
import { UpdateNotice } from './Updates';
import { ErrorAlert } from './common';
import { useLive } from '../realtime';
import { canReadBusiness, useCan, useMe, usePreferences } from '../session';
import { ClocheRappels } from './ClocheRappels';
import { MarqueOrganisation } from './MarqueOrganisation';
import { RechercheMenu } from './RechercheMenu';
import { pagesDuMenu } from './recherche-menu';
import { focaliserTitre } from './focus-titre';
import { COTES, cartesDuCote } from '../pages/Administration';
import { useOngletVisible } from '../parcours-iso/mouvement';
import { FenetreAlerteCritique } from '../vulnerabilites/FenetreAlerteCritique';
import { RappelAlertesCritiques } from '../vulnerabilites/Alertes';
import { RechercheVulnerabilites } from '../vulnerabilites/RechercheVulnerabilites';
import { appliquerStyleFenetres } from '../fenetres';
import { appliquerPolice } from '../police';
import { useFenetresVerre } from '../fenetres-verre';
import { adresseDeFamille, useDernieresDestinations, useMenuEpure } from '../menu-epure';
import { SousPages } from './SousPages';

/** Identité d'une famille pour sa teinte et son pictogramme : la même quel que soit son rang dans le menu. */
const IDENTITE_FAMILLE: Record<FamilleId, IdentiteMenu> = {
  pilotage: 'pilotage',
  organisation: 'organisation',
  risques: 'risques',
  conformite: 'conformite',
  actions: 'actions',
  resilience: 'resilience',
  documents: 'documents',
};
const SCHEME = { auto: 'auto', clair: 'light', sombre: 'dark' } as const;
/* Critique Verre, constat F22 (11/12/2026) : un seul contrôle du thème, dans l'en-tête, avec les trois choix de Mon compte
   (Clair, Sombre, Système) ; la bascule du pied du menu, qui suivait un autre cycle, est retirée. */
const THEMES = [
  ['clair', 'Clair'],
  ['sombre', 'Sombre'],
  ['auto', 'Système'],
] as const;
/** Pages hors menu rattachées à une entrée du menu pour sa surbrillance (critique Verre, constat F95, 11/12/2026) : le
    suivi de l'assistant RSSI, rangé dans « Espace de travail » (surtitre), allume le tableau de bord. */
const RATTACHEMENT_MENU: Record<string, RegExp> = { '/': /^\/assistant(?:\/|$)/ };
/* Écart (en pixels, mesuré depuis l'entrée) entre une entrée du rail du menu épuré et son info-bulle : la bulle se pose
   au-delà du bord du rail au lieu de le chevaucher (lot typographie et menus du style « Verre », 06/12/2026). */
const BULLE_RAIL_ECART = 26;

/** Applique taille d'affichage, densité et thème : préférences de la personne, sinon valeurs de l'organisation. */
function useAffichage() {
  const me = useMe();
  const { prefs } = usePreferences();
  // keepTransitions : sinon Mantine injecte une balise <style> (refusée par la CSP) à chaque changement de thème.
  const { colorScheme, setColorScheme } = useMantineColorScheme({ keepTransitions: true });
  const theme = prefs.theme === 'organisation' ? me.appearance.theme : prefs.theme;
  const densite = prefs.densite === 'organisation' ? me.appearance.densite : prefs.densite;
  useEffect(() => {
    const html = document.documentElement;
    html.dataset.taille = prefs.taille;
    html.dataset.densite = densite;
    // Style « Verre » unique (ADR 0121), déjà posé par index.html : réaffirmé ici, la valeur du serveur est toujours « verre ».
    html.dataset.style = me.appearance.style;
    // Fenêtres : style à l'essai pour toute l'instance (Plateforme > Apparence, barre d'accent par défaut).
    appliquerStyleFenetres(html, me.appearance.fenetres);
    // Police : à l'essai pour toute l'instance (Plateforme > Apparence, Lexend par défaut).
    appliquerPolice(html, me.appearance.police);
    // Onglets de page : une seule forme, la barre. Le réglage est retiré de Mon compte (critique Verre, constat F89,
    // 11/12/2026) ; une préférence « pastilles » déjà enregistrée n'est plus appliquée, faute de moyen d'en revenir.
    html.dataset.onglets = 'barre';
    if (colorScheme !== SCHEME[theme]) setColorScheme(SCHEME[theme]);
  }, [
    prefs.taille,
    densite,
    me.appearance.style,
    me.appearance.fenetres,
    me.appearance.police,
    theme,
    colorScheme,
    setColorScheme,
  ]);
  return theme;
}

/** Délai avant de signaler une coupure du temps réel : une reconnexion brève (chargement, changement de réseau)
    n'affiche rien. */
const DELAI_COUPURE_MS = 8000;
/** Vrai quand le flux temps réel est coupé depuis plus de quelques secondes. L'en-tête n'affiche plus de pastille
    « En direct » permanente ; seule la coupure qui dure est signalée, pour que personne ne travaille sans le savoir sur
    un écran qui ne se met plus à jour. */
function useCoupureDurable(connecte: boolean) {
  const [echue, setEchue] = useState(false);
  useEffect(() => {
    if (connecte) return;
    const minuterie = setTimeout(() => setEchue(true), DELAI_COUPURE_MS);
    return () => {
      clearTimeout(minuterie);
      setEchue(false);
    };
  }, [connecte]);
  return !connecte && echue;
}

export function Layout({ children }: { children: ReactNode }) {
  const me = useMe();
  const [assistantPinned, setAssistantPinned] = useState(false);
  const [opened, { toggle, close }] = useDisclosure();
  const loc = useLocation();
  const nav = useNavigate();
  const qc = useQueryClient();
  const live = useLive();
  const coupure = useCoupureDurable(live.connected);
  const can = useCan();
  const { save } = usePreferences();
  const theme = useAffichage();
  const schema = useComputedColorScheme('light');
  // Essai des fenêtres et icônes en verre (29/11/2026) : style « Verre » en mode sombre seulement.
  const [fenetres, basculerFenetres] = useFenetresVerre();
  // Essai du menu épuré (« Rail fixe + sous-pages en onglets », 02/12/2026) : même bascule, en mode sombre comme en mode
  // clair ; effet sur ordinateur seulement.
  const [menu, basculerMenu] = useMenuEpure();
  const essaiMenu = me.appearance.style === 'verre';
  const essaiFenetres = me.appearance.style === 'verre' && schema === 'dark';
  const tablette = useMediaQuery('(min-width: 36em) and (max-width: 63.99em)');
  // Style « Verre » sur ordinateur : « Compte et administration » devient une rangée de boutons ronds à icône seule
  // (verre.css) ; le libellé reste lu par les lecteurs d'écran et s'affiche en info-bulle au survol ou au focus.
  const ordinateur = useMediaQuery('(min-width: 64em)');
  const rangeeVerre = me.appearance.style === 'verre' && !!ordinateur;
  // Pictogrammes animés en continu, sans bouton de pause (ADR 0099) : arrêtés quand l'onglet est masqué ; le mouvement
  // réduit du système et l'impression les arrêtent par neon-menu.css.
  const ongletVisible = useOngletVisible();

  /** Adresse, libellé, pictogramme, libellé court (rangée « Compte et administration » du style « Verre », sous le
      bouton rond : critique Verre, constat F23, 11/12/2026) et mots trouvés aussi par la recherche du menu (F24). */
  type Item = [string, string, IdentiteMenu | 'retex', string, string?];
  const accueil: Item[] = [['/', 'Tableau de bord', 'dashboard', 'Accueil']];
  const administration: Item[] = [];
  // « Paramètres » et « Administration » : anciens noms des deux pages de cartes, trouvés par la recherche du menu.
  if (cartesVisibles(can, 'plateforme').length > 0)
    administration.push(['/plateforme', 'Plateforme', 'plateforme', 'Plateforme', 'Paramètres Administration']);
  if (cartesVisibles(can, 'systeme').length > 0)
    administration.push(['/systeme', 'Configuration système', 'parametres', 'Système', 'Administration Paramètres']);
  const invitationsRetex = useInvitationsRetex();
  const outils: Item[] = [['/account', 'Mon compte', 'compte', 'Compte', 'Préférences Thème Mot de passe']];
  outils.push(['/aide', 'Guide d’utilisation', 'aide', 'Aide']);
  if (canReadBusiness(can)) outils.push(['/mur', 'Écran mural', 'mur', 'Mural']);
  // Demandes de contribution à un RETEX : visibles pour toute personne invitée, même sans droit sur les incidents.
  if (invitationsRetex.data?.length) outils.push(['/retex', 'Mes contributions RETEX', 'retex', 'RETEX']);
  // Assistant RSSI (ADR 0086) : présence flottante (AssistantGlobal), pas une entrée du menu.
  const active = (to: string) =>
    (to === '/'
      ? loc.pathname === '/'
      : ALIAS_ADMINISTRATION[to]
        ? ALIAS_ADMINISTRATION[to].test(loc.pathname)
        : loc.pathname.startsWith(to)) || !!RATTACHEMENT_MENU[to]?.test(loc.pathname);
  // La page affichée elle-même (aria-current) : pas une page rattachée à l'entrée pour sa seule surbrillance.
  const courante = (to: string) => active(to) && !RATTACHEMENT_MENU[to]?.test(loc.pathname);
  const alertes = useAlertesMenu();
  const tri = useTriMenu();
  const familles = famillesVisibles(can, tri.ordre);
  const idsFamilles = familles.map((f) => f.famille.id);
  // Pages proposées par la recherche du menu : les mêmes destinations que le menu, leurs rubriques (onglets) et les
  // cartes de Plateforme et de Configuration système, avec les droits de la personne (critique Verre, constat F24).
  const pagesMenu = pagesDuMenu({
    accueil: accueil.map(([to, label]) => ({ to, label, groupe: ESPACE_DE_TRAVAIL.label })),
    familles,
    compte: [...administration, ...outils].map(([to, label, , , motsCles]) => ({
      to,
      label,
      groupe: COMPTE_ET_ADMINISTRATION.label,
      motsCles,
    })),
    cartes: (['plateforme', 'systeme'] as const).flatMap((cote) =>
      cartesDuCote(can, cote).map((c) => ({
        to: c.lien ?? `${COTES[cote].route}/${c.id}`,
        label: c.titre,
        groupe: COTES[cote].titre,
      })),
    ),
  });
  // Après une page ouverte par la recherche du menu (Entrée ou clic), le focus va sur le titre de la nouvelle page ; la
  // recherche fermée, il ne reste pas sur un champ vidé (critique Verre, constat F24).
  const titreApresNavigation = useRef<string | null>(null);
  const annulerFocusTitre = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (titreApresNavigation.current === null || titreApresNavigation.current === loc.pathname) return;
    titreApresNavigation.current = null;
    annulerFocusTitre.current?.();
    annulerFocusTitre.current = focaliserTitre(document.getElementById('contenu'));
  }, [loc.pathname]);
  useEffect(() => () => annulerFocusTitre.current?.(), []);
  const allerDepuisRecherche = (to: string) => {
    close();
    annulerFocusTitre.current?.();
    if (to === loc.pathname) {
      annulerFocusTitre.current = focaliserTitre(document.getElementById('contenu'));
      return;
    }
    const depuis = loc.pathname;
    titreApresNavigation.current = depuis;
    // Une navigation bloquée (modifications non enregistrées) ne change pas d'adresse : la demande expire, pour ne pas
    // déplacer le focus lors d'une navigation ordinaire plus tard (revue de code du 11/12/2026).
    setTimeout(() => {
      if (titreApresNavigation.current === depuis) titreApresNavigation.current = null;
    }, 2000);
    void nav(to);
  };
  // Une seule famille dépliée à la fois : ouvrir une famille referme la précédente. La page affichée déplie la sienne.
  const familleDeLaPage = localiser(loc.pathname)?.famille.id;
  const [ouvert, setOuvert] = useState<string | null>(familleDeLaPage ?? null);
  useEffect(() => {
    if (familleDeLaPage) setOuvert(familleDeLaPage);
  }, [familleDeLaPage]);
  const basculer = (cle: string, ouvre: boolean) =>
    setOuvert((courant) => (ouvre ? cle : courant === cle ? null : courant));
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const logout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError(null);
    try {
      await endSession(qc);
      nav('/login', { replace: true });
    } catch (e) {
      setLogoutError(errorMessage(e));
    } finally {
      setLoggingOut(false);
    }
  };
  // Menu épuré (rail fixe) : sur ordinateur, avec le style « Verre » et l'essai activé. Le nom de chaque entrée du rail
  // s'affiche en info-bulle, à droite, au survol ou au focus clavier ; rien d'autre ne s'ouvre.
  const menuEpureActif = menu === 'epure' && essaiMenu && !!ordinateur;
  const rail = menuEpureActif;
  const horizontal = essaiFenetres && ordinateur && !rail;
  const withTip = (label: string, node: ReactNode, rangee = false) => (
    <Tooltip
      key={label}
      label={label}
      position={rangee && !rail ? 'top' : 'right'}
      offset={rail ? BULLE_RAIL_ECART : undefined}
      disabled={!tablette && !rangee && !rail}
      events={rangee || rail ? { hover: true, focus: true, touch: false } : undefined}
    >
      <div className={rangee && !rail ? 'nav-rangee__entree' : undefined}>{node}</div>
    </Tooltip>
  );

  const navigationItems = (entries: Item[], rangee = false) =>
    entries.map(([to, label, identite, court]) =>
      withTip(
        label,
        <>
          <NavLink
            component={Link}
            to={to}
            label={<span className="nav-libelle">{label}</span>}
            leftSection={<IconeMenu identite={identite} />}
            active={active(to)}
            // Entrée de la page affichée : annoncée aux lecteurs d'écran (sans effet visuel, data-active garde le rendu).
            aria-current={courante(to) ? 'page' : undefined}
            onClick={close}
            data-identite={identite}
          />
          {/* Rangée du style « Verre » (hors rail) : libellé court visible sous le bouton rond (critique Verre, constat
              F23). Le nom complet reste celui du lien ; ce double du lien est masqué aux lecteurs d'écran et hors de
              l'ordre du clavier. */}
          {rangee && !rail && (
            <Link to={to} className="nav-rangee__libelle" aria-hidden="true" tabIndex={-1} onClick={close}>
              {court}
            </Link>
          )}
        </>,
        rangee,
      ),
    );
  // Menu épuré : la destination de la page est retenue pour sa famille ; un clic sur l'icône de la famille y ramène.
  const lieu = localiser(loc.pathname);
  const dernieres = useDernieresDestinations(
    rail && lieu ? { famille: lieu.famille.id, destination: lieu.destination.id } : undefined,
  );
  const navigation = (
    <nav
      aria-label="Navigation principale"
      className="shell-nav-inner nav-neon"
      data-tri-actif={tri.glisse || undefined}
      data-mouvement={ongletVisible ? 'anime' : 'pause'}
      onClickCapture={tri.surClicCapture}
    >
      <Link to="/" className="nav-marque" onClick={close} aria-label={`${me.appName} — accueil`}>
        <MarqueOrganisation />
        <span>
          <strong>{me.appName}</strong>
          <small>Qualité, sécurité et référentiels</small>
        </span>
      </Link>
      {!tablette && <RechercheMenu pages={pagesMenu} onAller={allerDepuisRecherche} />}
      <Text className="nav-caption nav-annexe">Espace de travail</Text>
      {/* Zone des familles : sur ordinateur, elle défile seule quand une famille dépliée ne tient pas ; « Compte et
          administration » et le pied restent visibles (critique Verre, constat F76, styles.css). */}
      <Stack gap="2xs" className="nav-familles">
        {navigationItems(accueil)}
        {familles.map(({ famille, destinations }) => {
          const identite = IDENTITE_FAMILLE[famille.id];
          const dansLaFamille = familleDeLaPage === famille.id;
          // Menu épuré : un lien simple vers la dernière destination visitée (ou la première), sans destinations
          // dépliables ; ses destinations sont les onglets de la barre de sous-pages.
          const depliable = !tablette && !rail;
          const commun = {
            className: 'nav-famille',
            'data-famille': famille.id,
            'data-identite': identite,
            label: (
              <span className="nav-famille__libelle">
                <LibelleAlerte libelle={famille.label} alerte={alerteDeFamille(alertes, destinations)} />
                {/* Nombre de destinations lisibles avec les droits de la personne (même source que le menu). */}
                <small className="nav-compte nav-annexe" aria-hidden="true">
                  {destinations.length}
                </small>
              </span>
            ),
            leftSection: <IconeMenu identite={identite} />,
            active: dansLaFamille,
            ...tri.deplacable({ id: famille.id }, idsFamilles, famille.label),
          };
          // Rail et tablette : un lien vers une destination de la famille. Menu complet : la famille ne mène nulle part,
          // elle déplie ses destinations ; c'est un bouton qui annonce son état (aria-expanded), pas un lien (critique
          // Verre, constat F81, 11/12/2026).
          const lien = !depliable ? (
            <NavLink
              key={famille.id}
              component={Link}
              to={rail ? adresseDeFamille(destinations, dernieres[famille.id])! : destinations[0]!.to}
              {...commun}
              // Tablette : le menu est replié en icônes, un clic mène à la première destination de la famille.
              onClick={tablette ? () => close() : undefined}
            />
          ) : (
            <NavLink
              key={famille.id}
              component="button"
              type="button"
              {...commun}
              aria-expanded={ouvert === famille.id}
              opened={ouvert === famille.id}
              onChange={(o) => basculer(famille.id, o)}
            >
              {destinations.map((d) => (
                <NavLink
                  key={d.id}
                  component={Link}
                  to={d.to}
                  className="nav-destination"
                  data-identite={identite}
                  label={<LibelleAlerte libelle={d.label} alerte={alertes[d.id]} />}
                  active={localiser(loc.pathname)?.destination.id === d.id}
                  aria-current={localiser(loc.pathname)?.destination.id === d.id ? 'page' : undefined}
                  onClick={close}
                  {...tri.deplacable(
                    { famille: famille.id, id: d.id },
                    destinations.map((x) => x.id),
                    d.label,
                  )}
                />
              ))}
            </NavLink>
          );
          if (!rail) return lien;
          const alerte = alerteDeFamille(alertes, destinations);
          return (
            <Tooltip
              key={famille.id}
              label={alerte ? `${famille.label} · ${alerte.detail}` : famille.label}
              position="right"
              events={{ hover: true, focus: true, touch: false }}
              offset={BULLE_RAIL_ECART}
            >
              {lien}
            </Tooltip>
          );
        })}
      </Stack>
      <VisuallyHidden aria-live="polite">{tri.annonce}</VisuallyHidden>
      <Stack gap="2xs" className="nav-administration">
        <Text className="nav-caption nav-annexe">Compte et administration</Text>
        {navigationItems(administration, rangeeVerre)}
        {navigationItems(outils, rangeeVerre)}
      </Stack>
      <Stack mt="xl" gap="2xs" className="nav-footer">
        <div className="nav-signature nav-annexe">
          <span className="nav-signature__mark" aria-hidden="true">
            <IconeAdministration />
          </span>
          <div>
            <Text className="texte-fort" size="sm">
              {me.orgName}
            </Text>
            <Text size="xs">Pilotage de l’organisation</Text>
          </div>
        </div>
        <Text size="xs" c="dimmed" ta="center" className="app-version nav-annexe">
          Version {me.version}
        </Text>
      </Stack>
    </nav>
  );

  const destination = familleDeLaPage ? localiser(loc.pathname)?.destination.id : undefined;
  // Surtitre de la page (décision du RSSI du 08/12/2026, « Surtitre partout ») : la famille du menu, ou, hors menu, celle
  // de la table des pages hors menu (accueil, compte, administration, RETEX…). Le menu, lui, ne suit que `familleDeLaPage`.
  const surtitre = familleEntete(loc.pathname);
  const moduleMaintenance =
    destination === 'vulnerabilites' || destination === 'veille-reglementaire' ? destination : undefined;
  return (
    <div className="shell" data-bandeau={horizontal || undefined} data-assistant-pinned={assistantPinned || undefined}>
      {/* Lien d'évitement (critique Verre, constat F81) : premier arrêt du clavier, visible au focus, il mène à la zone
          principale sans parcourir l'en-tête ni le menu. */}
      <a
        href="#contenu"
        className="lien-evitement"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('contenu')?.focus();
        }}
      >
        Aller au contenu
      </a>
      <div className="shell-top">
        <UpdateNotice />
        <CleSecoursNotice />
        <AlerteSecuriteNotice />
        <RetexInvitationNotice />
        <header className="shell-header" data-temps-reel={live.connected ? 'connecte' : 'reconnexion'}>
          <Group h="100%" px="md" justify="space-between" wrap="nowrap">
            {horizontal ? (
              <nav className="bandeau-nav" aria-label="Navigation principale" onClickCapture={tri.surClicCapture}>
                <Link to="/" className="bandeau-marque" aria-label={me.appName}>
                  <MarqueOrganisation />
                  <span>{me.appName}</span>
                </Link>
                <Link to="/" aria-current={active('/') ? 'page' : undefined}>
                  Tableau de bord
                </Link>
                {familles.map(({ famille, destinations }) => (
                  <Menu key={famille.id} position="bottom-start" withinPortal={false} offset={4}>
                    <Menu.Target>
                      <button
                        type="button"
                        className="bandeau-famille"
                        data-actif={familleDeLaPage === famille.id || undefined}
                        {...tri.deplacable({ id: famille.id }, idsFamilles, famille.label)}
                      >
                        <LibelleAlerte libelle={famille.label} alerte={alerteDeFamille(alertes, destinations)} />
                      </button>
                    </Menu.Target>
                    <Menu.Dropdown className="bandeau-liste">
                      {destinations.map((d) => (
                        <Menu.Item
                          key={d.id}
                          component={Link}
                          to={d.to}
                          aria-current={destination === d.id ? 'page' : undefined}
                          {...tri.deplacable(
                            { famille: famille.id, id: d.id },
                            destinations.map((x) => x.id),
                            d.label,
                          )}
                        >
                          <LibelleAlerte libelle={d.label} alerte={alertes[d.id]} />
                        </Menu.Item>
                      ))}
                    </Menu.Dropdown>
                  </Menu>
                ))}
                <VisuallyHidden aria-live="polite">{tri.annonce}</VisuallyHidden>
              </nav>
            ) : (
              <Group gap="sm" wrap="nowrap">
                <Burger opened={opened} onClick={toggle} hiddenFrom="xs" size="sm" aria-label="Ouvrir le menu" />
                <Anchor
                  component={Link}
                  to="/"
                  underline="never"
                  c="inherit"
                  className="entete-marque"
                  aria-label={`${me.appName} — accueil`}
                >
                  <Group gap="xs" wrap="nowrap">
                    <MarqueOrganisation />
                    <div className="brand-wordmark">
                      <Text className="texte-appuye" visibleFrom="xs">
                        {me.appName}
                      </Text>
                      <Text className="brand-subtitle" size="xs" visibleFrom="sm">
                        Qualité, sécurité et référentiels
                      </Text>
                    </div>
                  </Group>
                </Anchor>
              </Group>
            )}
            <Group gap="xs" wrap="nowrap" className="entete-commandes">
              {/* Emplacement du « Bonjour » de l'accueil en style Verre (Home.tsx l'y place par un portail). */}
              {essaiMenu && <div id="entete-bonjour" className="entete-bonjour" />}
              {coupure && (
                <Tooltip label="Temps réel déconnecté : reconnexion en cours. Les changements des autres personnes n’apparaissent plus sans recharger la page.">
                  <Badge color="orange" variant="dot" className="live-badge" role="status">
                    Hors ligne
                  </Badge>
                </Tooltip>
              )}
              {/* Thème : Clair, Sombre ou Système, la même préférence que Mon compte > Affichage (critique Verre, constat
                  F22). « Organisation » (valeur par défaut) reste choisie tant que la personne n'a rien coché ici. */}
              <Menu position="bottom-end" withinPortal>
                <Menu.Target>
                  <ActionIcon
                    variant="default"
                    className="theme-bascule"
                    aria-label={`Thème : ${THEMES.find(([v]) => v === theme)?.[1] ?? 'Clair'}`}
                  >
                    <IconeTheme />
                  </ActionIcon>
                </Menu.Target>
                <Menu.Dropdown>
                  <Menu.Label>Thème</Menu.Label>
                  {THEMES.map(([valeur, libelle]) => (
                    <Menu.Item
                      key={valeur}
                      className="theme-choix"
                      data-choisi={theme === valeur || undefined}
                      leftSection={
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                          {theme === valeur && <path d="m5 12 5 5 9-10" />}
                        </svg>
                      }
                      onClick={() => void save({ theme: valeur })}
                    >
                      {libelle}
                      {theme === valeur && <VisuallyHidden> (choix actuel)</VisuallyHidden>}
                    </Menu.Item>
                  ))}
                </Menu.Dropdown>
              </Menu>
              {essaiFenetres && (
                <Tooltip
                  label={
                    fenetres === 'verre2'
                      ? 'Fenêtres et icônes en verre (essai) · revenir au rendu actuel'
                      : 'Essayer les fenêtres et icônes en verre'
                  }
                  events={{ hover: true, focus: true, touch: false }}
                >
                  <ActionIcon
                    variant="default"
                    className="theme-bascule fenetres-bascule"
                    aria-label="Fenêtres et icônes en verre (essai)"
                    aria-pressed={fenetres === 'verre2'}
                    onClick={basculerFenetres}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <rect x="4" y="4" width="16" height="16" rx="5" />
                      <path d="M7.5 9.5c.4-1.3 1.4-2.1 2.8-2.3" />
                      <path d="M4 12.5h16" />
                    </svg>
                  </ActionIcon>
                </Tooltip>
              )}
              {essaiMenu && (
                <Tooltip
                  label={menu === 'epure' ? 'Menu épuré (essai) · revenir au menu complet' : 'Essayer le menu épuré'}
                  events={{ hover: true, focus: true, touch: false }}
                >
                  <ActionIcon
                    variant="default"
                    className="theme-bascule menu-bascule"
                    aria-label="Menu épuré (essai)"
                    aria-pressed={menu === 'epure'}
                    onClick={basculerMenu}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <circle cx="6" cy="6" r="1.8" />
                      <circle cx="6" cy="12" r="1.8" />
                      <circle cx="6" cy="18" r="1.8" />
                      <path d="M11 6h9" />
                    </svg>
                  </ActionIcon>
                </Tooltip>
              )}
              {can('pilotage', 'lire') && <ClocheRappels />}
              {horizontal ? (
                <>
                  <div className="bandeau-recherche nav-neon">
                    <RechercheMenu pages={pagesMenu} onAller={(to) => void nav(to)} />
                  </div>
                  <Menu position="bottom-end">
                    <Menu.Target>
                      <ActionIcon variant="subtle" aria-label="Compte et administration">
                        <svg viewBox="0 0 18 18" width="18" height="18" fill="currentColor" aria-hidden="true">
                          {Array.from({ length: 9 }, (_, i) => (
                            <rect
                              key={i}
                              x={1 + 6 * (i % 3)}
                              y={1 + 6 * Math.floor(i / 3)}
                              width="4"
                              height="4"
                              rx="0.75"
                            />
                          ))}
                        </svg>
                      </ActionIcon>
                    </Menu.Target>
                    <Menu.Dropdown className="bandeau-liste">
                      <Menu.Label>
                        {me.user?.displayName || me.user?.username} · {me.user?.roles.join(', ') || 'Aucun rôle'}
                      </Menu.Label>
                      {[...administration, ...outils].map(([to, label, identite]) => (
                        <Menu.Item
                          key={to}
                          component={Link}
                          to={to}
                          aria-current={active(to) ? 'page' : undefined}
                          leftSection={
                            identite === 'retex' ? <IconeAdministration /> : <IconeMenu identite={identite} />
                          }
                        >
                          {label}
                        </Menu.Item>
                      ))}
                      <Menu.Divider />
                      <Menu.Label>
                        {me.orgName} · {me.version}
                      </Menu.Label>
                      <Menu.Item disabled={loggingOut} onClick={() => void logout()}>
                        Déconnexion
                      </Menu.Item>
                    </Menu.Dropdown>
                  </Menu>
                </>
              ) : (
                <>
                  <Text size="sm" visibleFrom="sm" className="texte-fort header-user">
                    {me.user?.displayName || me.user?.username}
                  </Text>
                  <Badge variant="light" visibleFrom="md">
                    {me.user?.roles.join(', ') || 'Aucun rôle'}
                  </Badge>
                  <Button size="xs" variant="default" loading={loggingOut} onClick={() => void logout()}>
                    Déconnexion
                  </Button>
                </>
              )}
            </Group>
          </Group>
        </header>
      </div>
      <div className="shell-body">
        {!horizontal && <aside className="shell-nav">{navigation}</aside>}
        {/* Vulnérabilités et veille réglementaire : style de la page de maintenance, limité à ces deux modules
            (neon-vulnerabilites.css). */}
        {/* Famille de la page (refonte « Verre », lot 2 ; pages hors menu depuis le 08/12/2026) : surtitre de l'en-tête et
            habillage par famille. */}
        <main
          id="contenu"
          tabIndex={-1}
          className="shell-main app-main"
          data-module={moduleMaintenance}
          data-famille={surtitre?.id}
          data-famille-libelle={surtitre?.label}
        >
          {/* Menu épuré (rail fixe) : destinations de la famille de la page en onglets, sous l'en-tête. */}
          {rail && <SousPages familles={familles} alertes={alertes} />}
          <ErrorAlert error={logoutError} />
          <BandeauCrise />
          {/* Lot R1 : barre de recherche globale du module, en tête de toutes ses pages (droit de lire le module).
              7.6.1 (« trop de menu tue le menu ») : réduite à sa loupe, elle se place au bout de la rangée des onglets
              (conteneur commun, sans effet sur les autres pages). */}
          <div className="entete-module">
            <OngletsRubriques />
            {familleDeLaPage && localiser(loc.pathname)?.destination.id === 'vulnerabilites' && (
              <RechercheVulnerabilites />
            )}
          </div>
          {/* Module Vulnérabilités (lot V6) : rappel discret dans l'en-tête du module quand une alerte critique est en cours ;
              la Vue d'ensemble (lot PC1) a son propre bandeau, plus complet. */}
          {familleDeLaPage &&
            localiser(loc.pathname)?.destination.id === 'vulnerabilites' &&
            loc.pathname !== '/vulnerabilites/vue' && <RappelAlertesCritiques />}
          {children}
        </main>
      </div>
      {/* Hors de l’Outlet : l’instance et ses brouillons survivent aux changements de rubrique. */}
      <AssistantGlobal onPinned={setAssistantPinned} />
      {/* Fenêtre d'alerte critique (ADR 0100, lot V6) : sur toutes les pages, au-dessus de la page sans la démonter, pour le
          seul rôle RSSI (décision du RSSI du 10/12/2026) ; les autres lecteurs ont la pastille rouge du menu. */}
      <FenetreAlerteCritique />
      <Drawer
        opened={opened}
        onClose={close}
        title="Menu"
        size="xs"
        hiddenFrom="xs"
        classNames={{ content: 'nav-tiroir' }}
      >
        {navigation}
      </Drawer>
    </div>
  );
}
