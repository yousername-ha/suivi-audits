# ADR 0121 — Verre, style unique de l'application

- Statut : acceptée (décision du RSSI du 15/12/2026) ; lot A livré, lot B à faire.
- Date : 2026-12-15
- Numéro : 0121 ; sans migration.
- **Remplace** le choix du style global de l'[ADR 0034](0034-apparence-reference-08.md) (décision 1 : `sage` ou `clair`,
  puis `verre` ajouté le 26/11/2026). **Complète** l'[ADR 0093](0093-refonte-neon-charte-menu-et-accueil.md) (charte Neon,
  socle commun que le style « Verre » habille) ; écran conforme à l'[ADR 0006](0006-front-react-mantine-csp-stricte.md)
  (CSP stricte).

## Contexte

Depuis le 26/11/2026, la section Paramètres > Apparence proposait trois styles pour toute l'instance : « Référence 08 —
Sauge » (`sage`, par défaut), « Clair bleuté » (`clair`) et « Verre » (`verre`). Les écrans de la refonte (critiques Verre
des 08 et 11/12/2026, lots de la session « Codex Verre bleu ») ne sont dessinés et vérifiés qu'en « Verre » ; les deux autres
styles gardent des rendus parallèles (environ 330 branches `verre ? … : …` dans l'interface) qui ne sont plus relus.

Décision du RSSI du 15/12/2026 : « Verre » devient le seul style officiel ; « Sauge » et « Clair bleuté » sont supprimés,
code compris. « Verre » garde ses deux thèmes, sombre (par défaut) et clair (bouton du thème de l'en-tête).

## Décisions

1. **Un seul style**, `verre`. `STYLES` ne contient plus que `verre` (`packages/shared/src/settings.ts`). Le champ
   `apparence.style` reste dans le contrat (réglages et `/api/auth/me`) pour ne rien casser chez un client déjà ouvert ; il
   vaut toujours `verre`.
2. **Lecture tolérante, sans migration** : une valeur enregistrée avant le 15/12/2026 (`sage`, `clair`) ou absente est relue
   comme `verre`, sans erreur ni perte des autres réglages de la section ; un client périmé qui envoie `sage` ou `clair` est
   enregistré en `verre`. Toute autre valeur reste refusée (422). La section `apparence` est un JSON : aucune migration SQL
   (règle « pas de reprise de données » d'AGENTS).
3. **Thème sombre par défaut** : la valeur par défaut de l'instance passe de « Automatique » à « Sombre » ; le thème clair,
   sombre ou automatique reste réglable par l'instance (Paramètres > Apparence) et par chacun (Mon compte, bouton de l'en-tête).
4. **Premier rendu** : `index.html` pose `data-style="verre"` et `data-mantine-color-scheme="dark"` sur `<html>` avant le
   chargement du code ; `MantineProvider` a `defaultColorScheme="dark"`. Connexion, installation et pages d'erreur sont donc en
   « Verre » sans éclair d'un autre style. Attributs seulement : aucune règle de la CSP n'est touchée.
5. **Plus de sélecteur de style** : le choix « Style de l'application (global) » est retiré de Paramètres > Apparence, avec
   son aperçu et l'aide qui le décrivait. Thème, densité, fenêtres (essai) et police (essai) restent réglables. Mon compte et
   l'assistant d'installation n'avaient pas de sélecteur de style.
6. **Droits** : inchangés (`parametres:modifier` pour la section `apparence`).

## Lots

- **Lot A (15/12/2026, livré)** : décisions 1 à 6 ; tests unitaires, API et de bout en bout adaptés ; captures de référence
  des tests de bout en bout à régénérer (elles sont prises en « Verre » désormais).
- **Lot B (à faire)** : retrait du code des anciens styles. Le socle (`styles.css`, feuilles `neon-*.css`, `app.css`) n'est
  **pas** propre à « Sauge » : « Verre » s'y superpose par `html[data-style='verre']` et en dépend ; il reste. Sont à retirer
  le bloc « clair bleuté » de `styles.css` et ses jetons (`tokens.ts`), les branches `verre ? … : …` et `!verre` de
  l'interface (le rendu « Verre » devient le seul), les composants seulement rendus hors « Verre » et les tests qui vérifient
  un rendu « Sauge » ou « Clair bleuté ». Le préfixe `html[data-style='verre']` des feuilles `verre*.css` reste tant que leur
  ordre de chargement et leur spécificité en dépendent ; le retirer serait un troisième lot, à décider à part.

## Conséquences

- Les captures de référence des tests de bout en bout changent toutes d'apparence ; elles sont régénérées dans la CI et
  relues dans la PR (aucune approbation automatique).
- Une instance déjà installée passe en « Verre » au premier démarrage de la nouvelle version, sans action. Le thème
  enregistré de l'instance est gardé ; seule une installation neuve démarre en sombre.
