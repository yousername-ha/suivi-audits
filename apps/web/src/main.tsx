import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';
import './generated/mantine-vars.css';
import '@suivi/ui/styles.css';
import './app.css';
import '@suivi/ui/neon.css';
import '@suivi/ui/neon-menu.css';
import '@suivi/ui/neon-analytics.css';
import '@suivi/ui/neon-fenetres.css';
import '@suivi/ui/lignes-fiches.css';
import '@suivi/ui/neon-perimetres.css';
import '@suivi/ui/neon-objectifs.css';
import '@suivi/ui/neon-dda.css';
import '@suivi/ui/neon-bibliotheque.css';
import '@suivi/ui/neon-swot.css';
import '@suivi/ui/neon-pestel.css';
import '@suivi/ui/neon-parties.css';
import '@suivi/ui/neon-processus.css';
import '@suivi/ui/neon-fournisseurs.css';
import '@suivi/ui/neon-taches.css';
import '@suivi/ui/neon-surface.css';
import '@suivi/ui/neon-commandement.css';
import '@suivi/ui/neon-parc.css';
import '@suivi/ui/neon-fiche.css';
import '@suivi/ui/neon-recherche.css';
import '@suivi/ui/neon-ergonomie.css';
import '@suivi/ui/neon-tendances.css';
import '@suivi/ui/neon-veille.css';
import '@suivi/ui/neon-densite.css';
import '@suivi/ui/neon-verre.css';
import '@suivi/ui/neon-harmonisation.css';
import '@suivi/ui/neon-fiches-pages.css';
import '@suivi/ui/neon-fiches-sobres.css';
// Vulnérabilités et veille réglementaire : feuille limitée à ces modules (zone principale), chargée en dernier.
import '@suivi/ui/neon-vulnerabilites.css';
// Style « Verre » (décision du RSSI du 26/11/2026), style unique depuis le 15/12/2026 (ADR 0121) : chaque règle est limitée
// à html[data-style='verre'], attribut posé dans index.html dès le premier rendu. Chargé en dernier.
import '@suivi/ui/verre.css';
// Complément « Verre » de la famille Documents (dessins validés par le RSSI le 28/11/2026), mêmes règles que verre.css.
import '@suivi/ui/verre-documents.css';
// Complément « Verre » des rôles et responsabilités (fenêtre d'un rôle, matrice « Qui décide quoi »), 28/11/2026.
import '@suivi/ui/verre-roles.css';
// Complément « Verre » du SWOT par processus (vue compacte à la hauteur de l'écran), 28/11/2026.
import '@suivi/ui/verre-swot.css';
// Complément « Verre » du PESTEL des enjeux externes (vue compacte à la hauteur de l'écran), 29/11/2026.
import '@suivi/ui/verre-pestel.css';
// Complément « Verre » de la vue « Scénarios » EBIOS RM de la carte des risques (ADR 0118, lot 3), 05/12/2026.
import '@suivi/ui/verre-scenarios.css';
// Typographie sobre du style « Verre », modes clair et sombre (demandes du RSSI du 02/12/2026) : chaque règle est limitée
// à html[data-style='verre'][data-mantine-color-scheme] ; graisses de 500 à 700, 12 px au moins, capitales peu espacées.
import '@suivi/ui/verre-sobre.css';
// Module Vulnérabilités, refonte visuelle du 15/12/2026 (demande du RSSI) : feuille propre au module (zone principale du
// module et fenêtres ouvertes depuis elle), chaque règle limitée à html[data-style='verre'][data-mantine-color-scheme]
// .app-main[data-module='vulnerabilites']. Chargée avant le mode clair, le système, la gouvernance, la lisibilité et la
// typographie, qui restent en dernier (ses sélecteurs, plus précis, gardent la main dans le module).
import '@suivi/ui/verre-vulnerabilites.css';
// Page Tâches récurrentes, refonte visuelle du 15/12/2026 (demande du RSSI), même vocabulaire que le module Vulnérabilités :
// feuille propre à la page (enveloppe .page-recurrences, fenêtres et volet ouverts depuis elle), chaque règle limitée à
// html[data-style='verre'][data-mantine-color-scheme] … .page-recurrences:not(#_). Même place que la feuille du module.
import '@suivi/ui/verre-recurrences.css';
// Registre en fenêtre des pages Plan d'actions et Tâches récurrentes (16/12/2026) : feuille propre à la fenêtre (classe
// « registre-verre » posée sur la fenêtre elle-même), même rendu sur les deux pages, juste après celle des récurrences.
import '@suivi/ui/verre-registre.css';
// Métriques (ADR 0123) : courbes, tuiles de saisie, étiquettes et page « Métriques » ; classes propres à ces composants.
import '@suivi/ui/verre-metriques.css';
// Page « Mon travail » (ADR 0125) ; classes propres à la page.
import '@suivi/ui/verre-travail.css';
import '@suivi/ui/verre-conformite.css';
import '@suivi/ui/verre-mesure.css';
import '@suivi/ui/verre-trajectoire.css';
// Mode clair sobre du style « Verre » (02/12/2026) : couleurs et surfaces propres au mode clair, chaque règle limitée à
// html[data-style='verre'][data-mantine-color-scheme='light']. Chargé en dernier.
import '@suivi/ui/verre-clair.css';
// Cohérence du système visuel du style « Verre » (critique du 11/12/2026, lot S) : compteurs, puces d'état, boutons,
// tableaux et contrastes, en clair et en sombre ; règles limitées à html[data-style='verre'][data-mantine-color-scheme],
// chargées avant la gouvernance, la lisibilité et la typographie (leurs règles propres à un écran gardent la main).
import '@suivi/ui/verre-systeme.css';
// Gouvernance et plateforme du style « Verre » (critique du 11/12/2026, lot R2) : déclaration d'applicabilité à plat,
// périmètres, parcours ISO, plateforme, exports, bibliothèque ; règles limitées à
// html[data-style='verre'][data-mantine-color-scheme], chargées avant la lisibilité et la typographie (qui restent en dernier).
import '@suivi/ui/verre-gouvernance.css';
// Lisibilité et sobriété du style « Verre » (critique du 05/12/2026) : rampe graduée des niveaux, 12 px au moins, casse de
// phrase des Vulnérabilités, dalles « À traiter » et « Vulnérabilités » ; chaque règle est limitée à
// html[data-style='verre'][data-mantine-color-scheme]. Chargé en dernier.
import '@suivi/ui/verre-lisibilite.css';
// Typographie et menus du style « Verre » (lot du 06/12/2026, échelle compacte ADR 0124) : une seule échelle en jetons (titres
// de page 20 px, sections 17 px, cartes 14 px, corps 13 px, 12 px au moins), Open Sans partout, chasse fixe réservée au code, menu à 12 px ;
// chaque règle est limitée à html[data-style='verre'][data-mantine-color-scheme]. Chargé après toutes les autres feuilles.
import '@suivi/ui/verre-bureau.css';
import '@suivi/ui/verre-typo.css';
import { FichesSansDefilement } from './components/FichesSansDefilement';
import { Center, Loader, MantineProvider } from '@mantine/core';
import { Notifications } from '@mantine/notifications';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { lazy, Suspense, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Navigate, Outlet, useLocation } from 'react-router';
// Fournisseur de `react-router/dom` : lui seul applique l'option `flushSync` des réglages de filtres (filtre-url.ts,
// vulnerabilites/adresse.ts) ; les autres navigations restent des transitions, comme avant.
import { RouterProvider } from 'react-router/dom';
import { ApiError } from './api';
import { MesContributionsRetexPage } from './incidents/MesContributionsRetex';
import { RedirectionQualifier, RedirectionRetex } from './incidents/anciennes-adresses';
import { Layout } from './components/Layout';
import { RedirectionAncienneAdresse } from './anciennes-adresses';
import { AccountPage } from './pages/Account';
import { AdminPage } from './pages/Admin';
import { PageCartes } from './pages/Administration';
import { CartographiePage } from './pages/Cartographie';
import { ConfigurationGrcPage } from './pages/ConfigurationGrc';
import { DocumentsPage } from './pages/Documents';
const PilotagePage = lazy(() => import('./pages/Pilotage').then((m) => ({ default: m.PilotagePage })));
import { HomePage } from './pages/Home';
import { ExportsPage } from './pages/Exports';
import { RegistresPage } from './registres/Registres';
import { MonTravailPage } from './travail/MonTravail';
import { ConformiteProuveePage } from './conformite/ConformiteProuvee';
import { FicheMesurePage } from './conformite/FicheMesure';
import { TrajectoireRisquePage } from './grc/TrajectoireRisque';
import { ProduitsSurveillesPage } from './vulnerabilites/ProduitsSurveilles';
import { VeillePage } from './vulnerabilites/Veille';
import { VeilleReglementairePage } from './veille-reglementaire/VeilleReglementaire';
import { FaillesDetecteesPage } from './vulnerabilites/FaillesDetectees';
import { MachinesPage } from './vulnerabilites/Machines';
import { SurfaceExternePage } from './vulnerabilites/SurfaceExterne';
import { AnnuaireAdPage } from './vulnerabilites/AnnuaireAd';
import { SeuilsPrioritePage } from './vulnerabilites/SeuilsPriorite';
import { MotsNonMasquesPage } from './vulnerabilites/MotsNonMasques';
import { AlertesPage } from './vulnerabilites/Alertes';
import { DelaisExceptionsPage } from './vulnerabilites/DelaisExceptions';
import { VueEnsemblePage } from './vulnerabilites/VueEnsemble';
import { PerimetresPage } from './vulnerabilites/Perimetres';
import { TendancesPage } from './vulnerabilites/Tendances';
import { RapportPage } from './vulnerabilites/Rapport';
import { ANCIENNE_ADRESSE_INTEGRATIONS, LIEN_INTEGRATIONS } from './integrations/integrations';
import { AssistantPage } from './assistant/AssistantPage';
import { HelpPage } from './pages/Help';
import { LoginPage } from './pages/Login';
import { MurActiverPage, MurPage } from './pages/Mur';
import { ErrorPage, NotFoundPage } from './pages/NotFound';
import { SetupPage } from './pages/Setup';
import { QuestionsFluxPage } from './pages/QuestionsFlux';
import { RealtimeProvider } from './realtime';
import { canAdminArea, SessionProvider, useCan, useMe } from './session';
import { theme } from '@suivi/ui/theme';
import { surveillerRefus } from '@suivi/ui';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: true,
      retry: (n, e) => !(e instanceof ApiError && e.status >= 400 && e.status < 500) && n < 2,
    },
  },
});

/** Accès réservé aux sessions complètes (double authentification faite), éventuellement à l'administration.
    Confort d'affichage seulement : chaque appel reste contrôlé par le serveur. */
function RequireAuth() {
  const me = useMe();
  const loc = useLocation();
  if (me.stage !== 'ok')
    return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  return (
    <RealtimeProvider>
      <Layout>
        <Outlet />
      </Layout>
    </RealtimeProvider>
  );
}

/** Garde d’administration dans le cadre authentifié commun : le cadre, donc l’assistant et ses brouillons, n’est pas
    recréé en entrant dans l’administration. Confort d’affichage : le serveur contrôle chaque appel. */
function RequireAdministration() {
  const can = useCan();
  return canAdminArea(can) ? <Outlet /> : <Navigate to="/" replace />;
}

const router = createBrowserRouter([
  { path: '/setup', element: <SetupPage />, errorElement: <ErrorPage /> },
  { path: '/login', element: <LoginPage />, errorElement: <ErrorPage /> },
  // Écran mural : hors coquille (sans menu), accessible avec une session ou un appareil activé.
  { path: '/mur', element: <MurPage />, errorElement: <ErrorPage /> },
  { path: '/mur/activer', element: <MurActiverPage />, errorElement: <ErrorPage /> },
  {
    element: <RequireAuth />,
    errorElement: <ErrorPage />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/documents', element: <DocumentsPage /> },
      { path: '/documents/:id', element: <DocumentsPage /> },
      { path: '/cartographie/:vue?', element: <CartographiePage /> },
      { path: '/account', element: <AccountPage /> },
      // Dernière étape de l'installation (ADR 0097, lot 3) : proposée une fois, à la première connexion complète.
      { path: '/installation/flux-externes', element: <QuestionsFluxPage /> },
      // Anciennes rubriques du menu Résilience, devenues des onglets de la fiche de l'incident (ADR 0091).
      { path: '/pilotage/incidents-retex', element: <RedirectionRetex /> },
      { path: '/pilotage/incidents-qualifier', element: <RedirectionQualifier /> },
      { path: '/pilotage/mesures/:smsi/:id', element: <FicheMesurePage /> },
      { path: '/pilotage/risques/:smsi/:id', element: <TrajectoireRisquePage /> },
      {
        path: '/pilotage/:section?',
        element: (
          <Suspense
            fallback={
              <Center>
                <Loader aria-label="Chargement du pilotage" />
              </Center>
            }
          >
            <PilotagePage />
          </Suspense>
        ),
      },
      { path: '/grc', element: <Navigate to="/pilotage" replace /> },
      { path: '/exports', element: <ExportsPage /> },
      { path: '/mon-travail', element: <MonTravailPage /> },
      { path: '/conformite-prouvee', element: <ConformiteProuveePage /> },
      { path: '/registres/:id?', element: <RegistresPage /> },
      { path: '/vulnerabilites', element: <Navigate to="/vulnerabilites/vue" replace /> },
      { path: '/vulnerabilites/vue', element: <VueEnsemblePage /> },
      { path: '/vulnerabilites/produits', element: <ProduitsSurveillesPage /> },
      { path: '/vulnerabilites/veille', element: <VeillePage /> },
      { path: '/veille-reglementaire', element: <VeilleReglementairePage /> },
      { path: '/vulnerabilites/failles', element: <FaillesDetecteesPage /> },
      { path: '/vulnerabilites/machines', element: <MachinesPage /> },
      { path: '/vulnerabilites/perimetres', element: <PerimetresPage /> },
      { path: '/vulnerabilites/surface-externe', element: <SurfaceExternePage /> },
      { path: '/vulnerabilites/annuaire', element: <AnnuaireAdPage /> },
      { path: '/vulnerabilites/alertes', element: <AlertesPage /> },
      { path: '/vulnerabilites/delais', element: <DelaisExceptionsPage /> },
      { path: '/vulnerabilites/tendances', element: <TendancesPage /> },
      { path: '/vulnerabilites/rapport', element: <RapportPage /> },
      { path: '/vulnerabilites/priorite', element: <SeuilsPrioritePage /> },
      { path: '/vulnerabilites/masque', element: <MotsNonMasquesPage /> },
      // Ancienne rubrique « Intégrations » du Pilotage : devenue une carte de la page Plateforme (ADR 0076, addendum du
      // 19/11/2026) ; les signets ouvrent la carte.
      { path: ANCIENNE_ADRESSE_INTEGRATIONS, element: <Navigate to={LIEN_INTEGRATIONS} replace /> },
      { path: '/aide', element: <HelpPage /> },
      { path: '/assistant/:id?', element: <AssistantPage /> },
      { path: '/retex/:incident?', element: <MesContributionsRetexPage /> },
      { path: '/plateforme/:carte?', element: <PageCartes cote="plateforme" /> },
      { path: '/systeme/:carte?', element: <PageCartes cote="systeme" /> },
      // Configuration GRC : reste une page (cible de la carte « Échelles et matrices »).
      { path: '/parametres/configuration-grc/:kind?', element: <ConfigurationGrcPage /> },
      // Anciennes adresses des écrans Paramètres et Administration (critique Verre, constat F86, décision du RSSI du
      // 12/12/2026) : elles ouvrent la carte correspondante de « Plateforme » ou « Configuration système »
      // (anciennes-adresses.tsx). /admin reste sous la garde d'administration, comme avant ; la page à cartes applique
      // ensuite les droits de chaque carte. /admin/system reste servi par l'écran historique : aucune carte n'en reprend
      // la synthèse d'exploitation.
      { path: '/parametres/:section?', element: <RedirectionAncienneAdresse /> },
      {
        element: <RequireAdministration />,
        children: [{ path: '/admin/:tab?', element: <RedirectionAncienneAdresse sinon={<AdminPage />} /> }],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]);

const loading = (
  <Center h="100vh" aria-busy="true">
    <Loader aria-label="Chargement" />
  </Center>
);

// Après un enregistrement refusé, le focus rejoint le premier champ invalide ou le message d'erreur (focus-erreur.ts).
surveillerRefus();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Aucune balise <style> injectée (CSP stricte) : variables et classes dans src/generated/mantine-vars.css. Thème sombre
        par défaut (style « Verre » unique, ADR 0121), comme l'attribut posé dans index.html avant le premier rendu. */}
    <MantineProvider theme={theme} defaultColorScheme="dark" withCssVariables={false} withGlobalClasses={false}>
      <Notifications position="top-right" />
      <FichesSansDefilement />
      <QueryClientProvider client={queryClient}>
        <SessionProvider fallback={loading}>
          <RouterProvider router={router} />
        </SessionProvider>
      </QueryClientProvider>
    </MantineProvider>
  </StrictMode>,
);
