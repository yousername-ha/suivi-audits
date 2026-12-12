/* État du second facteur d'un compte local, dit de la même façon dans Administration (liste des comptes) et dans Mon
   compte (critique Verre, constat F74, 11/12/2026). Une seule source : l'indicateur « application d'authentification
   configurée » du compte (`totp_enabled` de la liste des comptes, `user.totpEnabled` de /api/me). Mon compte, qui connaît
   aussi le nombre de clés de sécurité et l'obligation, précise ; Administration affiche le même libellé court. */

export const LIBELLE_TOTP_A_CONFIGURER = 'Application d’authentification à configurer';

export interface EtatSecondFacteur {
  /** Libellé court, identique dans les deux écrans pour le même état. */
  libelle: string;
  /** Phrase de Mon compte. */
  detail: string;
  ton: 'succes' | 'attention' | 'neutre';
}

export function etatSecondFacteur(c: { totp: boolean; cles?: number; obligatoire?: boolean }): EtatSecondFacteur {
  const cles = c.cles ?? 0;
  if (c.totp)
    return {
      libelle: 'Application d’authentification configurée',
      detail: `Application d’authentification configurée${c.obligatoire ? ' ; le second facteur est obligatoire' : ''}. Pour changer de téléphone, configurez le nouveau ci-dessous (votre mot de passe est demandé).`,
      ton: 'succes',
    };
  if (cles > 0)
    return {
      libelle: LIBELLE_TOTP_A_CONFIGURER,
      detail: `${LIBELLE_TOTP_A_CONFIGURER} : votre second facteur est pour l’instant une clé de sécurité (${cles}). Vous pouvez ajouter une application ci-dessous (votre mot de passe est demandé).`,
      ton: 'neutre',
    };
  return {
    libelle: LIBELLE_TOTP_A_CONFIGURER,
    detail: `${LIBELLE_TOTP_A_CONFIGURER}${c.obligatoire ? ' : le second facteur est obligatoire' : ''}. Configurez-la ci-dessous (votre mot de passe est demandé).`,
    ton: 'attention',
  };
}
