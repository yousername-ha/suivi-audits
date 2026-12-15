/* Préférences du compte (CARTO-06) : un interrupteur de référentiel de la carte revenait à son ancien état quand un
   enregistrement différé (cadrage de la carte) reprenait une copie périmée des préférences, quand deux écritures
   arrivaient au serveur dans le désordre, ou quand une relecture de la session croisait une écriture. Données fictives. */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { QueryClient } from '@tanstack/react-query';
import { DEFAULT_PREFERENCES, type MeOut, type Preferences } from '@suivi/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enregistrerPreferences, fetchMe, ME_KEY } from '../src/session';

const prefs = (referentiels: ('ISO 27001' | 'HDS')[]): Preferences => ({
  ...DEFAULT_PREFERENCES,
  cartographie: { referentiels },
});
const moi = (preferences: Preferences | null, id = '1'): MeOut => ({
  stage: 'ok',
  csrf: 'csrf-test',
  user: {
    id,
    username: 'test',
    displayName: 'Test',
    roles: [],
    expiresAt: null,
    totpEnabled: true,
    cles: 0,
    mustChangePassword: false,
  },
  permissions: [],
  preferences,
  mfaRequired: true,
  webauthn: true,
  passwordMinLength: 12,
  appName: 'Suivi',
  orgName: 'Test',
  orgSite: '',
  appearance: { theme: 'auto', densite: 'normale', style: 'verre', fenetres: 'barre' },
  version: '3.0.0',
});

/** Réponse du serveur tenue en attente jusqu'à `repondre`. */
interface Appel {
  methode: string;
  url: string;
  corps: unknown;
  repondre: (donnees: unknown) => void;
  refuser: () => void;
}
let appels: Appel[];
const json = (d: unknown) => new Response(JSON.stringify(d), { headers: { 'Content-Type': 'application/json' } });
const fetchDiffere = vi.fn(
  (url: string, init: RequestInit) =>
    new Promise<Response>((resolve) => {
      appels.push({
        methode: init.method ?? 'GET',
        url,
        corps: init.body ? JSON.parse(String(init.body)) : undefined,
        repondre: (d) => resolve(json(d)),
        refuser: () =>
          resolve(new Response('{"error":"Refus"}', { status: 500, headers: { 'Content-Type': 'application/json' } })),
      });
    }),
);
const attendre = () => new Promise((r) => setTimeout(r, 0));
const puts = () => appels.filter((a) => a.methode === 'PUT');
const referentiels = (qc: QueryClient) => qc.getQueryData<MeOut>(ME_KEY)?.preferences?.cartographie.referentiels;

let qc: QueryClient;
beforeEach(() => {
  appels = [];
  qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  vi.stubGlobal('fetch', fetchDiffere);
});
afterEach(() => {
  qc.clear();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('préférences du compte : écritures et relectures', () => {
  it('fusionne depuis les préférences les plus récentes, pas depuis une copie prise avant la bascule', async () => {
    qc.setQueryData(ME_KEY, moi(prefs(['ISO 27001', 'HDS'])));
    // Bascule d'un référentiel, puis enregistrement différé du cadrage (minuterie de la carte).
    const bascule = enregistrerPreferences(qc, (p) => ({
      cartographie: { ...p.cartographie, referentiels: ['HDS'] },
    }));
    const cadrage = enregistrerPreferences(qc, (p) => ({
      cartographie: { ...p.cartographie, viewport: { context: { x: 1, y: 2, k: 1 } } },
    }));
    expect(referentiels(qc)).toEqual(['HDS']);
    for (let i = 0; i < 2; i++) {
      await attendre();
      puts()[i]!.repondre({});
    }
    await Promise.all([bascule, cadrage]);
    expect(puts().map((a) => (a.corps as Preferences).cartographie)).toEqual([
      { referentiels: ['HDS'] },
      { referentiels: ['HDS'], viewport: { context: { x: 1, y: 2, k: 1 } } },
    ]);
  });

  it('envoie les écritures dans l’ordre : la suivante part après la réponse à la précédente', async () => {
    qc.setQueryData(ME_KEY, moi(prefs(['ISO 27001', 'HDS'])));
    const a = enregistrerPreferences(qc, { cartographie: { referentiels: ['ISO 27001'] } });
    const b = enregistrerPreferences(qc, { cartographie: { referentiels: ['ISO 27001', 'HDS'] } });
    await attendre();
    expect(puts()).toHaveLength(1);
    expect((puts()[0]!.corps as Preferences).cartographie.referentiels).toEqual(['ISO 27001']);
    puts()[0]!.repondre({});
    await a;
    await attendre();
    expect(puts()).toHaveLength(2);
    expect((puts()[1]!.corps as Preferences).cartographie.referentiels).toEqual(['ISO 27001', 'HDS']);
    puts()[1]!.repondre({});
    await b;
    expect(referentiels(qc)).toEqual(['ISO 27001', 'HDS']);
  });

  it('une relecture de la session lancée avant la bascule et reçue après ne ramène pas l’ancien état', async () => {
    qc.setQueryData(ME_KEY, moi(prefs(['ISO 27001', 'HDS'])));
    const relecture = qc.fetchQuery({ queryKey: ME_KEY, queryFn: fetchMe, staleTime: 0 });
    await attendre();
    const ecriture = enregistrerPreferences(qc, { cartographie: { referentiels: ['HDS'] } });
    expect(referentiels(qc)).toEqual(['HDS']);
    // Le serveur a lu les préférences avant l'écriture : sa réponse porte l'ancien état.
    appels.find((a) => a.methode === 'GET')!.repondre(moi(prefs(['ISO 27001', 'HDS'])));
    await relecture;
    expect(referentiels(qc)).toEqual(['HDS']);
    await attendre();
    puts()[0]!.repondre({});
    await ecriture;
    expect(referentiels(qc)).toEqual(['HDS']);
  });

  it('une relecture lancée pendant une écriture en cours et reçue après sa fin garde l’état local', async () => {
    qc.setQueryData(ME_KEY, moi(prefs(['ISO 27001', 'HDS'])));
    const ecriture = enregistrerPreferences(qc, { cartographie: { referentiels: ['ISO 27001'] } });
    const relecture = qc.fetchQuery({ queryKey: ME_KEY, queryFn: fetchMe, staleTime: 0 });
    await attendre();
    puts()[0]!.repondre({});
    await ecriture;
    appels.find((a) => a.methode === 'GET')!.repondre(moi(prefs(['ISO 27001', 'HDS'])));
    await relecture;
    expect(referentiels(qc)).toEqual(['ISO 27001']);
  });

  it('hors de toute écriture, la relecture rapporte les préférences du serveur (autre appareil)', async () => {
    qc.setQueryData(ME_KEY, moi(prefs(['ISO 27001', 'HDS'])));
    const ecriture = enregistrerPreferences(qc, { cartographie: { referentiels: ['HDS'] } });
    await attendre();
    puts()[0]!.repondre({});
    await ecriture;
    const relecture = qc.fetchQuery({ queryKey: ME_KEY, queryFn: fetchMe, staleTime: 0 });
    await attendre();
    appels.find((a) => a.methode === 'GET')!.repondre(moi(prefs(['ISO 27001'])));
    await relecture;
    expect(referentiels(qc)).toEqual(['ISO 27001']);
  });

  it('ne prête pas les préférences locales à un autre compte', async () => {
    qc.setQueryData(ME_KEY, moi(prefs(['ISO 27001', 'HDS'])));
    const relecture = fetchMe();
    await attendre();
    const ecriture = enregistrerPreferences(qc, { cartographie: { referentiels: ['HDS'] } });
    appels.find((a) => a.methode === 'GET')!.repondre(moi(prefs(['ISO 27001']), '2'));
    expect((await relecture).preferences?.cartographie.referentiels).toEqual(['ISO 27001']);
    await attendre();
    puts()[0]!.repondre({});
    await ecriture;
  });

  it('une écriture refusée n’empêche pas les suivantes de partir', async () => {
    qc.setQueryData(ME_KEY, moi(prefs(['ISO 27001', 'HDS'])));
    const a = enregistrerPreferences(qc, { cartographie: { referentiels: ['HDS'] } });
    const b = enregistrerPreferences(qc, { cartographie: { referentiels: ['ISO 27001'] } });
    await attendre();
    puts()[0]!.refuser();
    await expect(a).rejects.toThrow('Refus');
    await attendre();
    expect(puts()).toHaveLength(2);
    puts()[1]!.repondre({});
    await b;
    expect(referentiels(qc)).toEqual(['ISO 27001']);
  });

  it('la carte fusionne ses réglages depuis les préférences les plus récentes, pas depuis la copie du rendu', () => {
    const src = readFileSync(
      path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/pages/Cartographie.tsx'),
      'utf8',
    );
    // Avant le correctif, la minuterie du cadrage enregistrait `{ ...pc, viewport }` avec la copie `pc` prise au moment du
    // cadrage : les référentiels basculés pendant les 1,5 s suivantes revenaient à leur ancien état.
    expect(src).not.toMatch(/save\(\{\s*cartographie:\s*\{\s*\.\.\.pc\b/);
    expect(src.match(/save\(\(p\) => \(\{\s*cartographie: \{ \.\.\.\(p\.cartographie \?\? \{\}\)/g)).toHaveLength(2);
  });
});
