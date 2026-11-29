# Rapport d’adoption AGPL-3.0-only — 29 novembre 2026

## État et périmètre

Branche Codex `codex/agpl-3.0-only`, créée depuis
`836ea703d818908984eb78139a9697cf74b142ff` (`main`, version préparée 7.8.0),
dans une copie distincte. Aucun commit de Claude, aucune branche distante
existante et aucun historique n’est réécrit. Aucune fusion ni publication
d’image/version n’est autorisée par cette livraison.

**Conclusion : configuration technique AGPL du code préparée ; validation
juridique et régularisation de contenus tiers encore nécessaires avant
intégration/publication.** Aucun avis d’absence exhaustive de risque n’est émis.

## Modifications

- `LICENSE` : texte anglais officiel GNU intégral, sans modification, récupéré
  sur <https://www.gnu.org/licenses/agpl-3.0.txt>, 34 523 octets,
  SHA-256 `0d96a4ff68ad6d4b6f1f30f713b18d5184912ba8dd389f86aa7710db079abcb0`.
  Ce texte est également vérifié par test ; la déclaration du projet et ses
  manifestes utilisent exactement **AGPL-3.0-only**.
- Six manifestes : racine, API, web, shared, UI, tests E2E. Aucune dépendance
  ou version de dépendance ajoutée ; lockfile préservé.
- README, contribution, attributions et guide de redistribution ; identité
  « suivi-audits », sans introduction d’entreprise. Les noms des titulaires
  de composants tiers sont conservés dans leurs notices, pas utilisés comme
  identité du projet.
- Mention dans l’interface connectée et la connexion, l’installation et l’écran mural, quel que soit le rôle,
  avec licence locale et source correspondant au répertoire réellement compilé.
- Images API, web et updater : métadonnées OCI AGPL, licence, attributions et
  archive du source. Notices npm reproduites sans altération lors du build web ;
  notices des polices conservées dans leurs fichiers d’origine.
- Inventaire npm reproductible et garde de publication des contenus non
  régularisés. La création de nouvelles images est bloquée tant que le contenu
  non commercial reste embarqué sans décision sur les droits.

## Créateur et chaîne de droits

Premier commit : compte `yousername-ha` (reconnu dans `AUTHORS.md`). Le créateur
a déclaré dans la demande du 29/11/2026 : **« Je suis seul contributeur. »**
Cette déclaration est la base de la décision de licence pour ses contributions.
Les identités d’outils présentes dans Git ne sont ni effacées ni réattribuées.
L’absence de cession à un employeur ou d’autres droits concurrents n’a pas fait
l’objet d’une expertise indépendante ; la déclaration ne couvre pas les tiers.
L’adoption actuelle ne réécrit pas les conditions des anciennes versions.

## Dépendances npm

Installation Node 26.13.1 / pnpm 10.34.6, `--frozen-lockfile --ignore-scripts`.
Inventaire `DEPENDANCES.json`, obtenu avec `pnpm licenses list --json` et
`--prod`, **323 couples nom/version installés**, dont **150 en production**.
Aucune licence inconnue ou incompatibilité déclarée détectée dans cet ensemble.
Ce résultat porte sur les métadonnées des paquets, pas sur tous leurs fichiers.

Onze couples nom/version ne livrent pas de fichier LICENSE/COPYING/NOTICE
standard : `@esbuild/linux-x64`, `@humanfs/types`,
`@rolldown/binding-linux-x64-gnu`, `abstract-logging`, `esrecurse`,
`imurmurhash`, `natural-compare`, `pg-types` 2.2.0, `pgpass`,
`qrcode-generator` et `react-remove-scroll-bar`. Les README, manifestes et
points d’entrée disponibles sont également conservés sans modification. Cela
ne prouve pas l’absence de mentions dans leurs sources ; leur suffisance ou la
notice officielle exacte doit être vérifiée. Champ `noticeFiles` de l’inventaire.

| Famille | Appréciation et obligations |
|---|---|
| MIT, ISC, BSD 2/3 clauses, 0BSD, BlueOak | Compatibilité technique attendue ; conserver textes et copyrights, sans prétendre relicencier les composants |
| Apache-2.0 | Compatible avec le régime AGPL v3 ; conserver LICENSE/NOTICE applicables, mentions de modifications et dispositions brevets |
| CC-BY-4.0 | Ressource déclarée : attribution et indication des modifications ; ne pas remplacer sa licence par AGPL |
| `(MIT OR CC0-1.0)` | Alternative MIT disponible ; conserver la déclaration originale |
| MPL-2.0 | Quatre entrées d’outillage : `@axe-core/playwright`, `axe-core`, `lightningcss`, variante Linux x64 ; obligations par fichier si redistribués/modifiés, aucune présence déclarée dans l’inventaire production |

Les variantes optionnelles non installées sur Linux ne sont pas attestées.
Les sources, notices et dépendances incorporées par les générateurs/outils
restent à vérifier dans les artefacts finaux. Aucun remplacement de paquet
n’est justifié par une incompatibilité npm confirmée à ce stade.

## Contenus et composants tiers

| Élément | Constat | Suite requise |
|---|---|---|
| Clausier Club RSSI Santé 2026 | Texte compilé dans l’API, CC BY-NC-SA 4.0. Restriction non commerciale incompatible avec une présentation de toute la livraison comme libre pour tout usage | **Bloquant** : permission adaptée des titulaires ou retrait/remplacement du contenu et adaptation de la fonction ; ne pas supprimer l’attribution ni convertir la notice en AGPL |
| Lexend, Figtree, Public Sans, IBM Plex Sans | Huit WOFF2, quatre notices OFL présentes ; usages embarqués autorisés sous réserve de conserver OFL/copyrights et noms réservés applicables | Notices conservées, pas de relicenciement des fontes ; contrôler les exports qui les incorporeraient |
| ISO 27001/27005/9001, HDS, HAS, CaRE | Intitulés/références/extraits et données historiques ; la documentation existante annonce l’absence de normes intégrales | Vérifier chaque source et l’étendue réellement reproduite, notamment le seed et l’extrait de référence historique. Un document public ou une citation courte n’est pas automatiquement librement redistribuable |
| ANSSI EBIOS RM | Source et mention existante de Licence Ouverte dans le catalogue GRC | Confirmer la version applicable et l’attribution des extraits ; conserver distinction entre référentiel officiel et modèle configurable |
| CLUSIF MÉHARI | Copyright et courtes citations annoncés | Vérifier étendue/autorisations et droit d’adaptation ; aucun droit libre général déduit du téléchargement public |
| Flux CNIL / ANS | Récupération à l’exécution, CNIL annoncé CC BY-ND, textes non tronqués par le code existant | Vérifier les conditions courantes, l’attribution, le caractère non adapté et les exports ; l’AGPL du logiciel ne change pas les droits des flux |
| Fond `apps/web/src/assets/parcours-gondor.webp` | Image décorative embarquée, aucune licence ou autorisation établie à côté du fichier | Confirmer sa provenance et les droits, ou la remplacer par une création aux droits établis ; l’appellation ne prouve ni propriété ni autorisation |
| Pictogrammes et SVG du projet | Dessins annoncés originaux dans les ADR ; favicon et captures conservés | Confirmer provenance et absence de droits concurrents ; les captures peuvent contenir des contenus métier/normatifs distincts |
| Archives et références historiques | Conservées dans Git, non réécrites | Les nouvelles déclarations ne régularisent pas rétroactivement des contenus sous d’autres droits |
| Node, Alpine, Caddy, Go, cosign, CLI Docker/Git et utilitaires | Images/binaires et licences multiples ; Caddy/cosign sous Apache, Go/Node à licences multiples, utilitaires pouvant être GPL/LGPL | Audit des SBOM des **digests finaux**, notices et sources correspondantes exigées par les licences respectives. Inventaire local APK/Go dans `IMAGES.json`, distinct de l’inventaire npm ; conditions et offres de source à valider |

L’inventaire `RESSOURCES.json` recense **342 fichiers** graphiques/binaires suivis
avec leurs empreintes ; huit WOFF2 portent une notice OFL connue. Les empreintes
identifient les ressources, elles ne constituent pas des autorisations.

### Images reconstruites et notices liées

Les trois images ont été **construites localement**, puis inspectées sans réseau
ni démarrage des services métier. `IMAGES.json` consigne leurs identités,
empreintes d’archives, licences déclarées des APK, origines/commits de recettes
Alpine et modules Go effectivement liés.

| Image | Paquets APK observés | Modules Go liés |
|---|---:|---:|
| API | 19 | — |
| Web / Caddy | 32 | 160 |
| Exécutant / cosign | 100 | 251 |

Les notices originales des modules Go trouvées dans le cache vérifié sont
copiées **sans modification** dans les images, avec la licence Go. Les adresses
des sources précises par version sont consignées. Tous les modules Go liés de
ces images possèdent une notice copiée, y compris le cas du README explicité
ci-dessous. Les candidats SPDX sont
inférés de textes racine et restent à confirmer ; une mention inconnue ou un
NOTICE d’attribution n’est pas automatiquement une incompatibilité.

**Cas vérifié dans la source exacte :** le module
`github.com/alibabacloud-go/cr-20160607` **v1.0.1**, lié à cosign, ne possède pas
le fichier `LICENSE` attendu (HTTP 404 sur le tag officiel). Le zip Go exact a
cependant été examiné : ses README déclarent **Apache-2.0** et le copyright
Alibaba Cloud. Le collecteur conserve désormais ces README sans modification.
L’absence d’un fichier standard ne vaut donc pas absence de licence ; preuve
et empreinte du zip dans `CONTENUS-TIERS.json`. Cette attribution tierce ne
modifie pas l’identité du projet suivi-audits.

Les APK déclarent notamment GPL v1/v2/v3, LGPL, MPL, Apache, MIT/BSD et des
licences particulières. Ces programmes/bibliothèques ne sont pas relicenciés
sous AGPL. Il reste à vérifier leurs notices et modalités d’offre du source,
les candidats Go non univoques, ainsi que les conditions des œuvres combinées.
L’inventaire local n’est pas présenté comme un SBOM SPDX exhaustif ni une
validation juridique de l’ensemble des images. Aucune image n’a été publiée.

La présence d’un programme GPL v2 autonome dans une image ne constitue pas
automatiquement une incompatibilité du logiciel AGPL : distinguer agrégation,
liaison et œuvre dérivée, puis respecter ses propres obligations de source.
La conclusion sur cette articulation reste juridique et dépend des artefacts.

## Avant intégration dans main

1. Arbitrer le contenu CC BY-NC-SA et consigner la permission ou le remplacement.
2. Valider droits et périmètre de redistribution des contenus normatifs,
   extraits, ressources et archives signalés dans `CONTENUS-TIERS.json`.
3. Contrôler les SBOM, licences et offres de source des images effectivement
   reconstruites ; vérifier les modules Go et dépendances OS exacts.
4. Vérifier l’offre de Source correspondant dans la pile complète, y compris
   les modifications propres à chaque redistribution et les notices générées.
5. Faire relire les réserves et la chaîne de droits par une personne compétente,
   puis intégrer par PR explicite. Aucun changement de statut ne doit servir
   uniquement à faire passer le garde de publication.

Les [obligations détaillées](REDISTRIBUTION.md), l’inventaire npm et le
registre des tiers sont livrés avec les sources. Les tests réellement exécutés
et leurs limites sont consignés dans `VERIFICATION.md`.
