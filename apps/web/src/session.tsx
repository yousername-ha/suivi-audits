/* Session courante : étape d'accès, utilisateur, jeton CSRF. */
import {
  BUSINESS_MODULES,
  DEFAULT_PREFERENCES,
  type Action,
  type MeOut,
  type Module,
  type Preferences,
  type Permission,
} from '@suivi/shared';
import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, type ReactNode } from 'react';
import { api, get, setCsrf } from './api';
import { closeLocalSession, isPrivateSessionQuery, SESSION_CHANNEL } from './logout';

export const ME_KEY = ['me'] as const;

/* Écritures des préférences, communes à toute l'interface. Elles partent dans l'ordre où elles sont faites, pour que le
   serveur garde la dernière. Une lecture de la session qui a croisé une écriture (lancée pendant qu'une écriture était en
   cours, ou avant qu'une nouvelle parte) peut rapporter des préférences plus anciennes que celles affichées : elle garde
   alors les dernières préférences enregistrées depuis cet onglet (CARTO-06 : un interrupteur de référentiel revenait à
   son ancien état). */
const ecritures = {
  file: Promise.resolve() as Promise<unknown>,
  enCours: 0,
  lancees: 0,
  dernieres: null as { user: string; prefs: Preferences } | null,
};

export async function fetchMe(): Promise<MeOut> {
  const lancees = ecritures.lancees,
    calme = ecritures.enCours === 0;
  const me = await get<MeOut>('/api/auth/me');
  setCsrf(me.csrf);
  const d = ecritures.dernieres;
  if (d && me.user?.id === d.user && (!calme || ecritures.lancees !== lancees)) return { ...me, preferences: d.prefs };
  return me;
}

const Ctx = createContext<MeOut | null>(null);

export function SessionProvider({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ME_KEY, queryFn: fetchMe, staleTime: 60_000, retry: 1 });
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel(SESSION_CHANNEL);
    channel.onmessage = (event) => {
      if (event.data === 'logout') void closeLocalSession(qc);
    };
    return () => channel.close();
  }, [qc]);
  useEffect(() => {
    if (q.data?.stage === 'anon') {
      void qc.cancelQueries({ predicate: isPrivateSessionQuery });
      qc.removeQueries({ predicate: isPrivateSessionQuery });
    }
  }, [q.data?.stage, qc]);
  if (!q.data) return <>{fallback}</>;
  return <Ctx.Provider value={q.data}>{children}</Ctx.Provider>;
}

export function useMe(): MeOut {
  const me = useContext(Ctx);
  if (!me) throw new Error('SessionProvider manquant');
  return me;
}

/** Style « Verre » : vrai en session (style unique depuis le 15/12/2026, ADR 0121) ; faux hors session (rendu isolé d'un
    composant, tests), en attendant le retrait des rendus des anciens styles. */
export function useStyleVerre(): boolean {
  return useContext(Ctx)?.appearance?.style === 'verre';
}

/** Recharge la session (après connexion, double authentification, déconnexion…). */
export function useRefreshMe() {
  const qc = useQueryClient();
  return async () => {
    const me = await fetchMe();
    qc.setQueryData(ME_KEY, me);
    return me;
  };
}

/** Droit « module:action » de la session (affichage seulement : le serveur reste seul juge). */
export function useCan() {
  const me = useMe();
  const set = new Set<string>(me.permissions);
  return (m: Module, a: Action) => set.has(`${m}:${a}`);
}

/** Droit précis, y compris un droit réservé hors matrice (veille réglementaire : `veille_reglementaire:dpo`). Affichage
    seulement : le serveur reste seul juge. */
export function usePermission() {
  const me = useMe();
  const set = new Set<string>(me.permissions);
  return (p: Permission) => set.has(p);
}

/** Accès à l'espace d'administration : administration (comptes, journal…) ou import et export. */
export const canAdminArea = (can: (m: Module, a: Action) => boolean) =>
  can('administration', 'lire') || can('import_export', 'lire');

/** Au moins un module métier lisible : accès à l'outil historique. */
export const canReadBusiness = (can: (m: Module, a: Action) => boolean) => BUSINESS_MODULES.some((m) => can(m, 'lire'));

/** Modification des préférences : valeurs à remplacer, ou fonction qui les calcule depuis les préférences les plus récentes
    (pour fusionner une sous-partie, comme les réglages de la cartographie, sans reprendre une copie périmée). */
export type PatchPreferences = Partial<Preferences> | ((actuelles: Preferences) => Partial<Preferences>);

/** Enregistre les préférences : affichage immédiat (cache de la session), puis écriture sur le serveur, à la suite des
    précédentes. Le calcul part du cache et non d'une copie prise au rendu : un enregistrement différé (cadrage de la
    carte) n'efface plus une modification faite entre-temps. */
export async function enregistrerPreferences(qc: QueryClient, patch: PatchPreferences): Promise<void> {
  const me = qc.getQueryData<MeOut>(ME_KEY);
  const actuelles = me?.preferences ?? DEFAULT_PREFERENCES;
  const next = { ...actuelles, ...(typeof patch === 'function' ? patch(actuelles) : patch) };
  qc.setQueryData<MeOut>(ME_KEY, (m) => (m ? { ...m, preferences: next } : m));
  ecritures.lancees++;
  ecritures.enCours++;
  if (me?.user) ecritures.dernieres = { user: me.user.id, prefs: next };
  const envoi = ecritures.file.then(() => api('PUT', '/api/account/preferences', { body: next }));
  ecritures.file = envoi.catch(() => {});
  try {
    await envoi;
  } finally {
    ecritures.enCours--;
  }
}

/** Préférences d'affichage de la personne (enregistrées sur le serveur, communes à tous ses appareils). */
export function usePreferences() {
  const me = useMe();
  const qc = useQueryClient();
  const prefs = me.preferences ?? DEFAULT_PREFERENCES;
  const save = useCallback((patch: PatchPreferences) => enregistrerPreferences(qc, patch), [qc]);
  return { prefs, save };
}
