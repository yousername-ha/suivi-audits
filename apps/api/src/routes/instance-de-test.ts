/* Instance de test (ADR 0065, addendum du 15/12/2026 ; demande du RSSI du 15/12/2026) : deux actions de l'administration,
   réservées à une recette locale (adresse du site « localhost » ET double authentification désactivée, la condition de
   `suivi recette-locale`) et au droit `administration:administrer`. Hors recette locale, les deux actions répondent 404
   (elles n'existent pas sur un serveur réel) ; l'état répond `active: false` pour que l'écran n'affiche rien.
   - « Charger les données de test » : le jeu fictif complet (`chargerJeuDeTest`, par l'API publique, au nom de la personne
     qui le demande). Refusé (409) si l'instance contient déjà des données de pilotage : l'écran propose « Tout effacer ».
   - « Tout effacer » : remise à vide « tout » sans interrupteur, sans sauvegarde récente ni code (la double authentification
     est désactivée en recette locale), réglages à valeur unique remis à l'état d'une installation neuve, puis amorçage et
     compte administrateur `recette` / `recette` recréé, comme `suivi recette-locale` (aucun assistant d'installation,
     aucun changement de mot de passe imposé). La session de la personne disparaît avec les comptes : l'écran revient à la
     connexion.
   Une seule action à la fois sur l'instance (409 sinon). Journal : `instance_de_test.*`, en plus de
   `remise_a_vide.executee` et de `jeu-de-test.loaded`. */
import {
  COMPTE_INSTANCE_DE_TEST,
  InstanceDeTestChargee,
  InstanceDeTestEffacee,
  InstanceDeTestEffacement,
  InstanceDeTestEtat,
  PHRASE_INSTANCE_DE_TEST,
} from '@suivi/shared';
import { HttpError } from '../http/errors.js';
import { route } from '../http/route.js';
import { installerRecetteLocale, recetteLocaleActive } from '../recette-locale.js';
import type { Services } from '../services.js';
import { prepareDatabase } from '../startup.js';
import type { BilanChargement } from '../jeu-de-test.js';

const tags = ['Administration'];
let occupee = false;

function exigerRecetteLocale(svc: Services) {
  if (!recetteLocaleActive(svc))
    throw new HttpError(404, 'Instance de test réservée à une recette locale.', { reason: 'recette_locale_inactive' });
}

/** Une action à la fois : un double clic ou un second onglet ne lance pas deux chargements ou effacements. */
async function seule<T>(fn: () => Promise<T>): Promise<T> {
  if (occupee)
    throw new HttpError(409, 'Une action sur l’instance de test est déjà en cours : patientez.', { reason: 'occupee' });
  occupee = true;
  try {
    return await fn();
  } finally {
    occupee = false;
  }
}

/** Nombres par rubrique, pour la notification de l'écran. */
export function rubriquesChargees(b: BilanChargement): { rubrique: string; nombre: number }[] {
  const v = b.vulnerabilites;
  const r = b.rubriques;
  const lignes: [string, number][] = [
    ['Risques appréciés', b.risques + (b.normes?.risquesEbios ?? 0)],
    ['Actions', b.actions],
    ['Écarts', b.ecarts],
    ['Critères et évaluations des fournisseurs', b.criteres + b.evaluations],
    ['Matrices RACI des fournisseurs', b.matricesRaci],
    ['Machines (Tenable fictif)', v?.machines ?? 0],
    ['Failles détectées', v?.constats ?? 0],
    ['Groupes de machines', r?.groupesMachines ?? 0],
    ['Produits surveillés', r?.produits ?? 0],
    ['Hôtes exposés (Silène fictif)', r?.hotesSilene ?? 0],
    ['Imports de l’Active Directory', r?.importsAd ?? 0],
    ['Instantanés des tendances', r?.instantanes ?? 0],
    ['Contacts des fournisseurs', r?.contactsFournisseurs ?? 0],
    ['Décisions « Qui décide quoi »', r?.decisionsRaci ?? 0],
    ['Documents et liens', (r?.documents ?? 0) + (r?.liens ?? 0)],
  ];
  return lignes.map(([rubrique, nombre]) => ({ rubrique, nombre }));
}

export const instanceDeTestRoutes = [
  route({
    method: 'GET',
    url: '/api/admin/instance-de-test',
    summary:
      'Instance de test : recette locale active (adresse « localhost » et double authentification désactivée) ou non ; lecture seule',
    tags,
    access: 'administration:administrer',
    response: InstanceDeTestEtat,
    handler: async ({ svc }) => ({
      active: recetteLocaleActive(svc),
      compte: COMPTE_INSTANCE_DE_TEST,
      phrase: PHRASE_INSTANCE_DE_TEST,
    }),
  }),
  route({
    method: 'POST',
    url: '/api/admin/instance-de-test/donnees',
    summary:
      'Charger le jeu de données de test fictif (recette locale seulement, sinon 404) ; refusé (409) si l’instance contient déjà des données de pilotage ; journalisé',
    tags,
    access: 'administration:administrer',
    response: InstanceDeTestChargee,
    handler: async ({ svc, s, ip, req }) => {
      exigerRecetteLocale(svc);
      const user = s!.user;
      return seule(async () => {
        const { chargerJeuDeTest } = await import('../jeu-de-test.js');
        let bilan: BilanChargement;
        try {
          bilan = await chargerJeuDeTest(svc, req.server, user.username, {
            publicUrl: svc.cfg.publicUrl || 'https://localhost',
          });
        } catch (e) {
          const message = (e as Error).message;
          if (/contient déjà des données/.test(message)) {
            await svc.db.audit(user, ip, 'instance_de_test.donnees_refusees', '', { raison: 'non_vide' });
            throw new HttpError(
              409,
              'L’instance contient déjà des données : utilisez d’abord « Tout effacer », puis rechargez les données de test.',
              { reason: 'non_vide' },
            );
          }
          svc.log.error({ err: message }, 'instance de test : chargement des données interrompu');
          await svc.db.audit(user, ip, 'instance_de_test.donnees_echec', '', { erreur: message.slice(0, 500) });
          throw new HttpError(
            500,
            'Le chargement des données de test a échoué (détail au journal d’audit). Utilisez « Tout effacer », puis recommencez.',
            { reason: 'echec' },
          );
        }
        await svc.db.audit(user, ip, 'instance_de_test.donnees_chargees');
        return {
          rubriques: rubriquesChargees(bilan),
          avertissements: bilan.rubriques?.avertissements ?? [],
          message: 'Données de test fictives chargées.',
        };
      });
    },
  }),
  route({
    method: 'POST',
    url: '/api/admin/instance-de-test/effacement',
    summary:
      'Tout effacer et revenir à une installation neuve, compte « recette » recréé (recette locale seulement, sinon 404) ; phrase recopiée ; la session courante disparaît ; journalisé',
    tags,
    access: 'administration:administrer',
    body: InstanceDeTestEffacement,
    response: InstanceDeTestEffacee,
    handler: async ({ svc, s, ip, body, req }) => {
      exigerRecetteLocale(svc);
      if (body.confirm !== PHRASE_INSTANCE_DE_TEST)
        throw new HttpError(422, `Recopiez exactement : ${PHRASE_INSTANCE_DE_TEST}`, { reason: 'phrase' });
      const user = s!.user;
      return seule(async () => {
        const { tables } = await svc.remiseAVide.executer('tout', user, ip, { installationNeuve: true });
        // Amorçage comme au démarrage, sans jeton : le compte de recette est recréé tout de suite par la route d'installation
        // normale (installerRecetteLocale), poivre et clé de secours compris.
        await prepareDatabase(svc, { issueToken: false });
        const c = await installerRecetteLocale(svc, req.server);
        await svc.db.audit({ username: user.username }, ip, 'instance_de_test.effacee', c.identifiant, { tables });
        return {
          compte: c.identifiant,
          tables,
          message: `Instance remise à neuf. Reconnectez-vous avec le compte « ${c.identifiant} » (mot de passe « ${c.motDePasse} »).`,
        };
      });
    },
  }),
];
