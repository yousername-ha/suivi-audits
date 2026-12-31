import { z } from 'zod';
import { REMISE_A_VIDE_PHRASES } from './remise-a-vide.js';

/** Instance de test (addendum du 15/12/2026 de l'ADR 0065) : deux actions réservées à une recette locale (adresse du site
    « localhost » ET double authentification désactivée, comme `suivi recette-locale`) et au droit
    `administration:administrer` : charger le jeu de données fictif, et tout effacer pour revenir à une installation neuve
    avec le compte `recette` / `recette` prêt à l'emploi. Hors recette locale, les routes répondent 404. */

/** Identifiant du compte recréé après « Tout effacer » (même compte que `suivi recette-locale`). */
export const COMPTE_INSTANCE_DE_TEST = 'recette';

/** Phrase à recopier pour tout effacer : la même que la portée « tout » de la remise à vide. */
export const PHRASE_INSTANCE_DE_TEST = REMISE_A_VIDE_PHRASES.tout;

/** État lu par l'écran d'administration : le panneau n'apparaît que si `active`. */
export const InstanceDeTestEtat = z.object({
  active: z.boolean(),
  compte: z.string(),
  phrase: z.string(),
});
export type InstanceDeTestEtat = z.infer<typeof InstanceDeTestEtat>;

export const InstanceDeTestEffacement = z.object({ confirm: z.string().min(1).max(60) }).strict();
export type InstanceDeTestEffacement = z.infer<typeof InstanceDeTestEffacement>;

export const InstanceDeTestEffacee = z.object({
  /** Compte recréé, connectable tout de suite (mot de passe identique à l'identifiant). */
  compte: z.string(),
  tables: z.number().int(),
  message: z.string(),
});
export type InstanceDeTestEffacee = z.infer<typeof InstanceDeTestEffacee>;

/** Résultat du chargement : nombres par rubrique (libellé lisible → nombre d'éléments chargés). */
export const InstanceDeTestChargee = z.object({
  rubriques: z.array(z.object({ rubrique: z.string(), nombre: z.number().int() })),
  avertissements: z.array(z.string()),
  message: z.string(),
});
export type InstanceDeTestChargee = z.infer<typeof InstanceDeTestChargee>;
