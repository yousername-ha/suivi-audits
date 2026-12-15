/* Recette locale (poste de test) : crée le premier compte administrateur sans passer par l'assistant d'installation, pour
   essayer une branche sur « localhost ». Aucune authentification n'est contournée : la commande émet un jeton d'installation
   comme `setup-token`, puis appelle la route d'installation normale avec un poivre, une clé de secours et un mot de passe
   tirés au hasard. Elle est refusée hors de « localhost » et dès qu'un administrateur existe. Le poivre et la clé de secours
   ne sont pas conservés : une recette locale est jetable, ses sauvegardes ne sont pas restaurables.
   Le compte reçoit ensuite le mot de passe fixe « recette » (décision du RSSI du 13/12/2026, pour ne pas le ressaisir à
   chaque essai), posé directement en base hors de la politique des mots de passe : seulement sur « localhost » ET avec la
   double authentification désactivée (MFA_REQUIRED=false). Relancée sur un poste où le compte existe déjà, la commande
   remet ce mot de passe et déverrouille le compte. */
import { randomBytes } from 'node:crypto';
import { finPoivre, canoniquePoivre, genererCleSecours, genererPoivre } from '@suivi/shared';
import type { FastifyInstance } from 'fastify';
import type { Services } from './services.js';

export const COMPTE_RECETTE = 'recette';
/** Mot de passe fixe du compte de recette locale (poste de test jetable, jamais sur un serveur réel). */
export const MOT_DE_PASSE_RECETTE = 'recette';

/** Raison du refus hors d'un poste de test (adresse « localhost » et double authentification désactivée exigées), ou null
    sur un poste de test. Sert à la commande et aux actions « Instance de test » de l'administration (ADR 0065, addendum du
    15/12/2026). */
export function refusPosteDeTest(svc: Pick<Services, 'cfg'>): string | null {
  let hote = '';
  try {
    hote = new URL(svc.cfg.publicUrl).hostname;
  } catch {
    /* adresse absente ou invalide : refus ci-dessous */
  }
  if (hote !== 'localhost') return 'Réservé à une recette locale : l’adresse du site doit être « localhost ».';
  if (svc.cfg.mfaRequired)
    return 'Réservé à une recette locale : la double authentification doit être désactivée (MFA_REQUIRED=false).';
  return null;
}

/** Recette locale active : même condition que la commande `suivi recette-locale`. */
export const recetteLocaleActive = (svc: Pick<Services, 'cfg'>): boolean => refusPosteDeTest(svc) === null;

/** Refus hors d'un poste de test. */
function exigerPosteDeTest(svc: Services) {
  const refus = refusPosteDeTest(svc);
  if (refus) throw new Error(refus.replace(/^Réservé/, 'Commande réservée'));
}

/** Pose le mot de passe fixe du compte de recette, sans changement imposé, et le déverrouille ; ferme ses sessions. */
async function poserMotDePasseRecette(svc: Services): Promise<boolean> {
  const u = await svc.db.k.selectFrom('users').select(['id']).where('username', '=', COMPTE_RECETTE).executeTakeFirst();
  if (!u) return false;
  const empreinte = await svc.motsDePasse.hacher(u.id, MOT_DE_PASSE_RECETTE);
  await svc.db.tx(async (c, k) => {
    await k
      .updateTable('users')
      .set((eb) => ({
        password_hash: empreinte,
        must_change_password: false,
        failed_logins: 0,
        locked_until: null,
        version: eb('version', '+', 1),
      }))
      .where('id', '=', u.id)
      .execute();
    await svc.auth.destroyUserSessions(u.id, null, c);
  }, 'cli');
  await svc.db.audit({ username: 'cli' }, null, 'cli.recette_mot_de_passe', COMPTE_RECETTE);
  return true;
}

export async function installerRecetteLocale(
  svc: Services,
  app: FastifyInstance,
): Promise<{ identifiant: string; motDePasse: string; dejaCree: boolean }> {
  exigerPosteDeTest(svc);
  if (await svc.auth.adminExists()) {
    // Poste déjà installé : on remet le mot de passe fixe du compte de recette, s'il existe.
    if (await poserMotDePasseRecette(svc))
      return { identifiant: COMPTE_RECETTE, motDePasse: MOT_DE_PASSE_RECETTE, dejaCree: true };
    throw new Error('Un administrateur existe déjà, sans compte « recette » : connectez-vous normalement.');
  }
  const { token } = await svc.auth.issueSetupToken('recette-locale', () => {});
  const poivre = genererPoivre();
  // Mot de passe long et aléatoire, avec les quatre familles de caractères.
  const motDePasse = 'Rl-' + randomBytes(15).toString('base64url') + '-9a';
  const r = await app.inject({
    method: 'POST',
    url: '/api/setup',
    headers: { 'content-type': 'application/json' },
    payload: {
      token,
      username: COMPTE_RECETTE,
      displayName: 'Compte de recette',
      orgName: 'Organisation fictive de recette',
      password: motDePasse,
      // Comme l'assistant : le poivre et la clé de secours ne sont fournis que s'ils ne sont pas déjà définis.
      ...((await svc.motsDePasse.defini())
        ? {}
        : {
            poivre: {
              mode: 'genere',
              valeur: poivre,
              engagement: { coffre: true, fin: finPoivre(canoniquePoivre(poivre)) },
            },
          }),
      ...((await svc.cleSecours.definie())
        ? {}
        : { cleSecours: { publique: (await genererCleSecours()).publique, coffre: true } }),
    },
  });
  if (r.statusCode !== 201) throw new Error(`Installation refusée (${r.statusCode}) : ${r.body.slice(0, 300)}`);
  await poserMotDePasseRecette(svc);
  return { identifiant: COMPTE_RECETTE, motDePasse: MOT_DE_PASSE_RECETTE, dejaCree: false };
}
