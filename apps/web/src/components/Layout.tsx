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
import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { errorMessage } from '../api';
import { AssistantGlobal } from '../assistant/AssistantGlobal';
import { ALIAS_ADMINISTRATION, cartesVisibles } from '../administration-droits';
import { famillesVisibles, localiser, type FamilleId } from '../navigation';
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
import type { PageMenu } from './recherche-menu';
import { useOngletVisible } from '../parcours-iso/mouvement';
import { FenetreAlerteCritique } from '../vulnerabilites/FenetreAlerteCritique';
import { RappelAlertesCritiques } from '../vulnerabilites/Alertes';
import { RechercheVulnerabilites } from '../vulnerabilites/RechercheVulnerabilites';
import { appliquerStyleFenetres } from '../fenetres';
import { appliquerPolice } from '../police';
import { useFenetresVerre } from '../fenetres-verre';
import { useFondVerre } from '../fond-verre';
import { adresseDeFamille, useDernieresDestinations, useMenuEpure } from '../menu-epure';
import { SousPages } from './SousPages';
import { useTeinteVerre } from '../teinte-verre';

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
const THEME_SUIVANT = { clair: 'sombre', sombre: 'auto', auto: 'clair' } as const;
const THEME_LIBELLE = { clair: 'clair', sombre: 'sombre', auto: 'automatique' } as const;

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
    html.dataset.style = me.appearance.style;
    // Fenêtres : style à l'essai pour toute l'instance (Plateforme > Apparence, barre d'accent par défaut).
    appliquerStyleFenetres(html, me.appearance.fenetres);
    // Police : à l'essai pour toute l'instance (Plateforme > Apparence, Lexend par défaut).
    appliquerPolice(html, me.appearance.police);
    // Onglets de page : forme à l'essai (préférence « onglets », barre bleu nuit par défaut).
    html.dataset.onglets = prefs.onglets ?? 'barre';
    if (colorScheme !== SCHEME[theme]) setColorScheme(SCHEME[theme]);
  }, [
    prefs.taille,
    densite,
    me.appearance.style,
    me.appearance.fenetres,
    me.appearance.police,
    prefs.onglets,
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
  const [fond, basculerFond] = useFondVerre();
  // Essai des fenêtres et icônes en verre (29/11/2026) : même bascule que le fond, mêmes conditions d'affichage.
  const [fenetres, basculerFenetres] = useFenetresVerre();
  // Essai du menu épuré (« Rail fixe + sous-pages en onglets », 02/12/2026) : même bascule, en mode sombre comme en mode
  // clair ; effet sur ordinateur seulement.
  const [menu, basculerMenu] = useMenuEpure();
  const essaiMenu = me.appearance.style === 'verre';
  const essaiFond = me.appearance.style === 'verre' && schema === 'dark';
  // Essai du style « Nuit technique » (02/12/2026) : même bascule que le fond, mais en mode sombre comme en mode clair.
  const [teinte, basculerTeinte] = useTeinteVerre();
  const essaiTeinte = me.appearance.style === 'verre';
  const tablette = useMediaQuery('(min-width: 36em) and (max-width: 63.99em)');
  // Style « Verre » sur ordinateur : « Compte et administration » devient une rangée de boutons ronds à icône seule
  // (verre.css) ; le libellé reste lu par les lecteurs d'écran et s'affiche en info-bulle au survol ou au focus.
  const ordinateur = useMediaQuery('(min-width: 64em)');
  const rangeeVerre = me.appearance.style === 'verre' && !!ordinateur;
  // Pictogrammes animés en continu, sans bouton de pause (ADR 0099) : arrêtés quand l'onglet est masqué ; le mouvement
  // réduit du système et l'impression les arrêtent par neon-menu.css.
  const ongletVisible = useOngletVisible();

  type Item = [string, string, IdentiteMenu | 'retex'];
  const accueil: Item[] = [['/', 'Tableau de bord', 'dashboard']];
  const administration: Item[] = [];
  if (cartesVisibles(can, 'plateforme').length > 0) administration.push(['/plateforme', 'Plateforme', 'plateforme']);
  if (cartesVisibles(can, 'systeme').length > 0)
    administration.push(['/systeme', 'Configuration système', 'parametres']);
  const invitationsRetex = useInvitationsRetex();
  const outils: Item[] = [['/account', 'Mon compte', 'compte']];
  outils.push(['/aide', 'Guide d’utilisation', 'aide']);
  if (canReadBusiness(can)) outils.push(['/mur', 'Écran mural', 'mur']);
  // Demandes de contribution à un RETEX : visibles pour toute personne invitée, même sans droit sur les incidents.
  if (invitationsRetex.data?.length) outils.push(['/retex', 'Mes contributions RETEX', 'retex']);
  // Assistant RSSI (ADR 0086) : présence flottante (AssistantGlobal), pas une entrée du menu.
  const active = (to: string) =>
    to === '/'
      ? loc.pathname === '/'
      : ALIAS_ADMINISTRATION[to]
        ? ALIAS_ADMINISTRATION[to].test(loc.pathname)
        : loc.pathname.startsWith(to);
  const alertes = useAlertesMenu();
  const tri = useTriMenu();
  const familles = famillesVisibles(can, tri.ordre);
  const idsFamilles = familles.map((f) => f.famille.id);
  // Pages proposées par la recherche du menu : les mêmes destinations que le menu, avec les droits de la personne.
  const pagesMenu: PageMenu[] = [
    ...accueil.map(([to, label]) => ({ to, label, groupe: 'Espace de travail' })),
    ...familles.flatMap(({ famille, destinations }) =>
      destinations.map((d) => ({ to: d.to, label: d.label, groupe: famille.label })),
    ),
    ...[...administration, ...outils].map(([to, label]) => ({ to, label, groupe: 'Compte et administration' })),
  ];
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
  const withTip = (label: string, node: ReactNode, rangee = false) => (
    <Tooltip
      key={label}
      label={label}
      position={rangee && !rail ? 'top' : 'right'}
      disabled={!tablette && !rangee && !rail}
      events={rangee || rail ? { hover: true, focus: true, touch: false } : undefined}
    >
      <div>{node}</div>
    </Tooltip>
  );

  const navigationItems = (entries: Item[], rangee = false) =>
    entries.map(([to, label, identite]) =>
      withTip(
        label,
        <NavLink
          component={Link}
          to={to}
          label={<span className="nav-libelle">{label}</span>}
          leftSection={<IconeMenu identite={identite} />}
          active={active(to)}
          onClick={close}
          data-identite={identite}
        />,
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
      {!tablette && (
        <RechercheMenu
          pages={pagesMenu}
          onAller={(to) => {
            void nav(to);
            close();
          }}
        />
      )}
      <Text className="nav-caption nav-annexe">Espace de travail</Text>
      <Stack gap="2xs">
        {navigationItems(accueil)}
        {familles.map(({ famille, destinations }) => {
          const identite = IDENTITE_FAMILLE[famille.id];
          const dansLaFamille = familleDeLaPage === famille.id;
          // Menu épuré : un lien simple vers la dernière destination visitée (ou la première), sans destinations
          // dépliables ; ses destinations sont les onglets de la barre de sous-pages.
          const depliable = !tablette && !rail;
          const lien = (
            <NavLink
              key={famille.id}
              component={Link}
              to={rail ? adresseDeFamille(destinations, dernieres[famille.id])! : destinations[0]!.to}
              className="nav-famille"
              data-famille={famille.id}
              data-identite={identite}
              label={
                <span className="nav-famille__libelle">
                  <LibelleAlerte libelle={famille.label} alerte={alerteDeFamille(alertes, destinations)} />
                  {/* Nombre de destinations lisibles avec les droits de la personne (même source que le menu). */}
                  <small className="nav-compte nav-annexe" aria-hidden="true">
                    {destinations.length}
                  </small>
                </span>
              }
              leftSection={<IconeMenu identite={identite} />}
              active={dansLaFamille}
              aria-expanded={rail ? undefined : !tablette && ouvert === famille.id}
              opened={depliable && ouvert === famille.id}
              onChange={rail ? undefined : (o) => basculer(famille.id, o)}
              // Tablette : le menu est replié en icônes, un clic mène à la première destination de la famille.
              onClick={tablette ? () => close() : undefined}
              {...tri.deplacable({ id: famille.id }, idsFamilles, famille.label)}
            >
              {depliable &&
                destinations.map((d) => (
                  <NavLink
                    key={d.id}
                    component={Link}
                    to={d.to}
                    className="nav-destination"
                    data-identite={identite}
                    label={<LibelleAlerte libelle={d.label} alerte={alertes[d.id]} />}
                    active={localiser(loc.pathname)?.destination.id === d.id}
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
        <div className="nav-commandes">
          <Tooltip
            label={`Thème ${THEME_LIBELLE[theme]} · passer en mode ${THEME_LIBELLE[THEME_SUIVANT[theme]]}`}
            events={{ hover: true, focus: true, touch: false }}
          >
            <ActionIcon
              variant="subtle"
              className="theme-bascule"
              aria-label={`Activer le mode ${THEME_LIBELLE[THEME_SUIVANT[theme]]}`}
              onClick={() => void save({ theme: THEME_SUIVANT[theme] })}
            >
              <IconeTheme />
            </ActionIcon>
          </Tooltip>
        </div>
        <Text size="xs" c="dimmed" ta="center" className="app-version nav-annexe">
          Version {me.version}
        </Text>
      </Stack>
    </nav>
  );

  const destination = familleDeLaPage ? localiser(loc.pathname)?.destination.id : undefined;
  const moduleMaintenance =
    destination === 'vulnerabilites' || destination === 'veille-reglementaire' ? destination : undefined;
  return (
    <div className="shell" data-assistant-pinned={assistantPinned || undefined}>
      <div className="shell-top">
        <UpdateNotice />
        <CleSecoursNotice />
        <AlerteSecuriteNotice />
        <RetexInvitationNotice />
        <header className="shell-header" data-temps-reel={live.connected ? 'connecte' : 'reconnexion'}>
          <Group h="100%" px="md" justify="space-between" wrap="nowrap">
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
            <Group gap="xs" wrap="nowrap">
              {coupure && (
                <Tooltip label="Temps réel déconnecté : reconnexion en cours. Les changements des autres personnes n’apparaissent plus sans recharger la page.">
                  <Badge color="orange" variant="dot" className="live-badge" role="status">
                    Hors ligne
                  </Badge>
                </Tooltip>
              )}
              <Tooltip
                label={schema === 'dark' ? 'Activer le mode clair' : 'Activer le mode sombre'}
                events={{ hover: true, focus: true, touch: false }}
              >
                <ActionIcon
                  variant="default"
                  className="theme-bascule"
                  aria-label={schema === 'dark' ? 'Activer le mode clair' : 'Activer le mode sombre'}
                  onClick={() => void save({ theme: schema === 'dark' ? 'clair' : 'sombre' })}
                >
                  <IconeTheme />
                </ActionIcon>
              </Tooltip>
              {essaiFond && (
                <Tooltip
                  label={
                    fond === 'bleu' ? 'Fond bleu nuit (essai) · revenir au fond actuel' : 'Essayer le fond bleu nuit'
                  }
                  events={{ hover: true, focus: true, touch: false }}
                >
                  <ActionIcon
                    variant="default"
                    className="theme-bascule fond-bascule"
                    aria-label={fond === 'bleu' ? 'Revenir au fond actuel' : 'Essayer le fond bleu nuit'}
                    aria-pressed={fond === 'bleu'}
                    onClick={basculerFond}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <path d="M12 3.5c3 3.6 5.5 6.7 5.5 10a5.5 5.5 0 01-11 0c0-3.3 2.5-6.4 5.5-10z" />
                      <path d="M9.5 14.5a2.6 2.6 0 002.5 2.4" />
                    </svg>
                  </ActionIcon>
                </Tooltip>
              )}
              {essaiTeinte && (
                <Tooltip
                  label={
                    teinte === 'nuit'
                      ? 'Style Nuit technique (essai) · revenir au style actuel'
                      : 'Essayer le style Nuit technique'
                  }
                  events={{ hover: true, focus: true, touch: false }}
                >
                  <ActionIcon
                    variant="default"
                    className="theme-bascule teinte-bascule"
                    aria-label="Style Nuit technique (essai)"
                    aria-pressed={teinte === 'nuit'}
                    onClick={basculerTeinte}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <path d="M12 3.5l1.9 5.6 5.6 1.9-5.6 1.9-1.9 5.6-1.9-5.6-5.6-1.9 5.6-1.9z" />
                      <path d="M18.5 16.5v4M16.5 18.5h4" />
                    </svg>
                  </ActionIcon>
                </Tooltip>
              )}
              {essaiFond && (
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
              <Text size="sm" visibleFrom="sm" className="texte-fort header-user">
                {me.user?.displayName || me.user?.username}
              </Text>
              <Badge variant="light" visibleFrom="md">
                {me.user?.roles.join(', ') || 'Aucun rôle'}
              </Badge>
              <Button size="xs" variant="default" loading={loggingOut} onClick={() => void logout()}>
                Déconnexion
              </Button>
            </Group>
          </Group>
        </header>
      </div>
      <div className="shell-body">
        <aside className="shell-nav">{navigation}</aside>
        {/* Vulnérabilités et veille réglementaire : style de la page de maintenance, limité à ces deux modules
            (neon-vulnerabilites.css). */}
        {/* Famille du menu de la page (refonte « Verre », lot 2) : surtitre de l'en-tête et habillage par famille. */}
        <main
          className="shell-main app-main"
          data-module={moduleMaintenance}
          data-famille={familleDeLaPage}
          data-famille-libelle={localiser(loc.pathname)?.famille.label}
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
      {/* Fenêtre d'alerte critique (ADR 0100, lot V6) : sur toutes les pages, au-dessus de la page sans la démonter. */}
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
