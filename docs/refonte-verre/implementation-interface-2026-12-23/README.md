# Dossier d’implémentation · Refonte Verre

**État du 23 décembre 2026, Europe/Paris** · Branche `refonte-verre` · Version déclarée 7.8.0 · Session Codex Verre bleu

[Consulter le code étudié](https://github.com/yousername-ha/suivi-audits/tree/de6d28653a40f1a459b60dd5e81d7df61ebd23df) · [Télécharger les sources à cette date](https://github.com/yousername-ha/suivi-audits/archive/de6d28653a40f1a459b60dd5e81d7df61ebd23df.zip)

La référence fonctionnelle est le commit `de6d2865` du 20 décembre. Cette remise documente aussi la recette Docker des 21 et 22 décembre. Elle ne constitue ni une nouvelle version publiée ni une validation de production.

## Comment reprendre le travail

| Besoin | Document |
| --- | --- |
| Transmettre la mission à une IA ou à un développeur | [Consignes de reprise](PROMPT-IA.md) |
| Conserver le style et les interactions | [Règles d’interface](REGLES-UI.md) |
| Retrouver les composants et les règles métier | [Résumé technique](RESUME-TECHNIQUE.md) |
| Lancer le test, le reproduire et interpréter les résultats | [Intégration et recette](INTEGRATION-ET-RECETTE.md) |

## Périmètre livré sur la branche

- **Tableau de bord** — six flux d’alerte, selon les référentiels actifs et les droits de lecture.
- **Organisation** — fournisseurs, contacts, bastion, rôles, décisions, plans annuels et fiches.
- **Pilotage** — synthèse, objectifs et indicateurs, associations et revues de direction.
- **Risques** — registre, fiche, cartographie et cinq ateliers EBIOS RM. Le plan technique de l’atelier 4 est la présentation retenue.

**À traiter en premier** — après renommage, S1 peut désigner un autre scénario. La fiche reste enregistrée. Utiliser son identifiant métier pour la retrouver. Les essais Windows natifs restent ouverts.

**Mise à jour du 25 décembre 2026** — l’anomalie des repères n’est plus à traiter en premier : chaque scénario reçoit désormais un numéro enregistré par le serveur dans son étude, qui ne change plus au renommage, au tri, à la suppression ni au rechargement ([ADR 0122](../../adr/0122-reperes-enregistres-des-scenarios-ebios.md), migration `111`). Voir la [recette du 25 décembre](INTEGRATION-ET-RECETTE.md#vérifications-consignées). Les essais Windows natifs restent ouverts.

Pour l’historique complet, consulter [HANDOVER](../../../HANDOVER.md), le [journal](../../../CHANGELOG.md) et les [repères visuels](../REPERES-VISUELS.md). L’ancienne [remise Neon](../../refonte-neon/implementation-interface-2026-11-21/README.md) reste une référence historique.
