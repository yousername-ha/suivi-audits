# Utiliser, modifier et redistribuer suivi-audits

Le code original est sous **AGPL-3.0-only** : GNU Affero General Public License,
version 3 uniquement, sans clause « ou toute version ultérieure » et sans
restriction commerciale supplémentaire. Le texte anglais officiel de
[LICENSE](../../LICENSE) prévaut sur ce guide pratique.

## Obligations principales

1. Conserver la licence, les notices de copyright, les attributions du créateur
   et des contributeurs, et l’absence de garantie. Identifier les fichiers
   modifiés et la date des modifications (AGPL, sections 4 et 5).
2. Lors de la redistribution d’un objet exécutable, fournir son **Source
   correspondant** complet selon une des modalités de la section 6. Il comprend
   les sources préférées pour modifier l’œuvre et les scripts nécessaires à sa
   compilation, installation et exécution. Un lien vers une branche mouvante,
   une image Docker ou le seul JavaScript minifié ne suffit pas.
3. Lorsqu’une **version modifiée** est utilisée à distance, proposer clairement
   à tous les utilisateurs qui interagissent avec elle par réseau un accès
   gratuit au Source correspondant de cette version (section 13). Le projet
   affiche ce lien aussi pour les installations non modifiées.
4. Placer les œuvres dérivées couvertes sous la même AGPL v3 ; ne pas ajouter de
   clause interdisant le commerce, de NDA sur le source couvert ni de limitation
   supplémentaire des droits accordés par la licence (sections 5 et 10).
5. Vérifier les dispositions relatives à l’information d’installation si un
   « produit utilisateur » au sens de la section 6 est concerné ; examiner
   également les dispositions relatives aux brevets. Les données personnelles et
   secrets d’exploitation ne sont pas automatiquement des sources à publier ;
   examiner séparément les informations ou autorisations d’installation requises
   par la section 6 dans le cas particulier d’un produit utilisateur.

La vente, le support payant et les prestations hébergées sont autorisés sous
réserve de ces obligations. Aucune obligation de céder ses droits à une entreprise
ou au créateur n’est ajoutée. Le simple usage interne d’une version non modifiée
ne déclenche pas à lui seul une obligation de publication générale sur Internet.
L’accès au source se fournit aux destinataires/utilisateurs concernés ; ils
conservent les libertés accordées par la licence.

## Source fourni par les constructions du projet

`pnpm --filter @suivi/web dev` et `build` préparent automatiquement :

- `/legal/LICENSE`, `/legal/NOTICE.md`, `/legal/AUTHORS.md` ;
- `/legal/source.tgz`, archive des fichiers sources **du répertoire de
  construction**, modifications locales comprises, et `/legal/source.json`
  (empreintes des fichiers et de l’archive) ;
- `/legal/polices/`, copies inchangées des quatre notices OFL ;
- `/legal/dependances/`, textes de licence et notices trouvés dans les paquets
  npm installés lors de la compilation web, copiés sans altération.

Le pied de connexion et de l’application expose la licence et l’archive sans
condition de rôle. Les trois images embarquent la licence, les attributions et
l’archive sous `/usr/share/suivi-audits/` ; l’image web la sert aussi sous `/legal/`.
Les dépendances installées, sorties compilées, bases, secrets, captures de référence générées et `.git` sont exclus
de l’archive. Le lockfile et les scripts de construction sont inclus.
Les images web/updater conservent aussi les notices des modules effectivement
liés à Caddy/cosign, sous `/usr/share/suivi-audits/caddy/` et `cosign/` ;
`modules.json` fournit leurs versions, sommes Go et adresses des sources.
La révision Git éventuelle est une information de base ; l’empreinte et les
fichiers archivés décrivent le répertoire effectivement compilé.

Pour redistribuer une image ou modifier le serveur, conserver cet accès au
source complet **de la même construction**, y compris les modifications API,
web et exécutant. Une API redistribuée sans le frontal doit offrir un moyen
équivalent d’accès au source aux destinataires. Les distributeurs restent
responsables des sources des composants tiers lorsque leurs licences l’exigent
(notamment les programmes GPL/LGPL de l’OS), et des modalités/conservation
prévues par la section 6. L’archive du projet ne remplace pas ces sources tierces.

## Composants tiers et contenus métier

Ne pas appliquer l’AGPL aux polices OFL, documents ISO, contenus ANS/CNIL/CLUSIF,
marques, données importées ou bibliothèques tierces par simple assimilation.
Conserver leurs licences et attributions, vérifier leurs autorisations et les
obligations propres aux adaptations, copies et exports. Les données métier des
utilisateurs ne deviennent pas AGPL du seul fait qu’elles sont stockées ici.

**État actuel :** la redistribution présentée comme entièrement libre reste
bloquée par le clausier CC BY-NC-SA embarqué. Le garde de publication refuse
ce statut et les autres réserves non résolues tant que son retrait/remplacement ou une autorisation adaptée n’a
pas été validé et documenté dans `CONTENUS-TIERS.json`. Les autres réserves sont
dans [RAPPORT-AGPL.md](RAPPORT-AGPL.md). Ne pas effacer une réserve uniquement
pour obtenir un contrôle vert.

## Rejouer l’inventaire

```sh
pnpm install --frozen-lockfile
pnpm licenses:audit
pnpm licenses:check
node scripts/licences/verifier-redistribution.mjs
```

La dernière commande est actuellement **bloquante par conception**. L’audit npm
est technique, fondé sur les déclarations des paquets installés ; il ne couvre
pas à lui seul les variantes optionnelles d’autres plateformes, les modules Go,
les paquets OS ou les droits des référentiels. Archiver les SBOM et notices des
digests d’images finaux et les examiner avant publication. Ce guide ne constitue
pas une validation juridique.

En développement avec rechargement à chaud, relancer `pnpm source:prepare` après
les modifications pour actualiser l’archive offerte ; chaque construction de
production la recrée automatiquement. Ne pas présenter une ancienne archive
comme le source d’une version modifiée depuis. Une configuration `.npmrc`
contenant une authentification fait refuser la préparation publique : utiliser
les secrets de construction plutôt que les mettre dans les sources.

La complétude du Source correspondant de l’ensemble combiné doit être vérifiée,
y compris pour les bibliothèques externes : un paquet amont précompilé peut
nécessiter des sources complémentaires. Conserver les versions et leurs
attributions, les adresses exactes et l’accès aux sources aussi longtemps que
les modalités de redistribution choisies l’exigent. L’offre du projet ne vaut
pas validation automatique de toutes les offres de sources tierces.
