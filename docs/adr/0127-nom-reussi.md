# ADR 0127 — L'application s'appelle « RéuSSI »

- Statut : proposée (demande du RSSI du 01/01/2027 ; nom retenu sur recommandation, à confirmer à la relecture de la PR).
- Date : 2027-01-02
- Numéro : 0127 ; aucune migration.

## Contexte

« Suivi des audits SMSI » ne correspond plus à l'application, qui couvre aussi les risques, les fournisseurs, les documents,
les vulnérabilités et la cartographie. Le RSSI demande un nom logique, avec un jeu de mots si possible.

## Décision

1. Le nom par défaut est **RéuSSI** : « réussi » et SSI (sécurité des systèmes d'information).
2. Il est défini une seule fois, `NOM_APPLICATION` dans `packages/shared/src/nom-application.ts`. Le réglage « Nom de
   l'application » et la variable `APP_NAME` restent prioritaires.
3. Les noms techniques ne changent pas : dépôt, images `suivi-audits-*`, dossier `/srv/suivi-audits`, nom de la pile Docker,
   fichiers de sauvegarde et d'export, clés dérivées. Les renommer casserait les installations, les sauvegardes et les mises
   à jour sans rien apporter à l'écran.
4. La pastille « S » (Suivi) de l'en-tête, de l'installation et de l'onglet du navigateur devient « R ». Le logo déposé par
   l'organisation la remplace toujours.
5. L'onglet proposé « Suivi SMSI » du tableau de bord garde son nom : il désigne un contenu, pas l'application.

## Conséquences

- Une installation existante garde le nom écrit dans son `.env`, jusqu'à ce qu'un administrateur le change.
- Une nouvelle inscription à l'application d'authentification (TOTP) ou à une clé de sécurité porte le nouveau nom ; les
  anciennes restent valables sous l'ancien.
- Mots de passe : « RéuSSI » est un mot interdit, comme l'était l'ancien nom.

## Limite

Une recherche sur le web n'a trouvé aucun logiciel de sécurité de ce nom. Les bases de marques (INPI, TMview) n'étaient pas
accessibles à l'outil : vérification à faire avant toute diffusion hors de l'organisation. « Réussi » est un mot courant.
