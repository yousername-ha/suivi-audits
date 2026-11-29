# Diagnostic préalable — adoption de l’AGPL v3

Base analysée : `836ea703d818908984eb78139a9697cf74b142ff` (`main`, 29 novembre 2026).
Travail exclusivement dans `/workspace/codex-suivi-audits-agpl`, branche
`codex/agpl-3.0-only`. Les dossiers et branches de Claude ne sont pas modifiés.

- Pas de fichier LICENSE racine ; manifeste racine et images API/web marqués
  `UNLICENSED`, cinq autres manifestes sans licence.
- Application React/Mantine, API Fastify, bibliothèques communes et exécutant
  Python distinct. Les trois images applicatives doivent conserver licence,
  attributions et accès aux sources correspondantes.
- Le créateur déclare le 29/11/2026 être le seul contributeur humain. Le premier
  commit attribue le dépôt au compte public `yousername-ha`. Conserver cette
  reconnaissance et tout l’historique ; ne pas réattribuer les composants tiers.
- Blocage identifié : `apps/api/src/historique/clausier-club-rssi-sante-2026.ts`
  redistribue du texte CC BY-NC-SA 4.0, compilé dans l’API. L’AGPL ne permet pas
  de supprimer les conditions du titulaire de ce contenu. Une autorisation ou
  son retrait/remplacement doit être décidé avant une livraison déclarée libre
  pour tout usage. Aucune restriction commerciale n’est ajoutée au code du projet.
- Les quatre familles de polices possèdent leurs notices OFL ; vérifier aussi
  les contenus ISO/HDS, ANSSI, CLUSIF, ANS, CNIL et les archives/captures.
- Les métadonnées des dépendances doivent être auditées depuis le lockfile et
  l’installation figée, en distinguant production et outils de développement.
  Une déclaration SPDX n’est pas à elle seule une preuve juridique exhaustive.
- Le lien de sources doit donner la version réellement distribuée, y compris
  lors d’une compilation locale modifiée. Prévoir une archive du source de
  construction, accessible sans compte dans l’interface et embarquée dans les images.

Le rapport final doit conserver les réserves juridiques. Aucune fusion, nouvelle
version ni image ne sera publiée par ce travail.
