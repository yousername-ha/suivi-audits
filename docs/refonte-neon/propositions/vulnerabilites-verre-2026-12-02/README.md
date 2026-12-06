# Vulnérabilités — proposition de verre bleu nuit

2 décembre 2026, Europe/Paris. Session « Codex » (`01a193c1-316c-7677-831f-2f31592aa052`).

**Maquette de validation graphique.** Le RSSI demande de reprendre le style de son image Patch Management : panneaux bleu
nuit, verre translucide, reflets cyan, couches superposées et profondeur. La référence comporte un fond clair autour de
panneaux sombres ; ce contraste est conservé dans la première proposition, avec une déclinaison sur fond sombre.

Cette maquette HTML/CSS est indépendante du frontend React. **Aucun fichier applicatif n’est modifié** avant validation.
Les valeurs, dates, références CVE contenant « X », noms de produits, scores EPSS et traces sont entièrement fictifs.
La capture fournie par le RSSI n’est pas reproduite dans le dépôt.

## Visuels

![Vue Vulnérabilités — verre sur fond clair](captures/vulnerabilites-verre-clair-1920.png)

- [Vue sombre, 1920×1080](captures/vulnerabilites-verre-sombre-1920.png).
- [Détail HD des cartes de priorité](captures/verre-detail-hd.png), rendu navigateur à deux pixels physiques par pixel CSS.
- 1440 px : [clair](captures/vulnerabilites-verre-clair-1440.png), [sombre](captures/vulnerabilites-verre-sombre-1440.png).
- 1280 px : [clair](captures/vulnerabilites-verre-clair-1280.png), [sombre](captures/vulnerabilites-verre-sombre-1280.png).

Les captures complètes sont rendues en résolution native sans agrandissement d’image. Sur les écrans plus courts, le
document peut défiler verticalement ; aucune réduction globale par zoom ou transform n’est utilisée.

## Résumé technique des modifications proposées

- Composition : six chiffres clés, deux panneaux principaux, trois panneaux secondaires, puis la table des cibles.
- Verre : surfaces bleu nuit opaques au fond, éléments internes translucides, `backdrop-filter`, bords éclairés,
  reflets diagonaux légers et couches légèrement décalées dans les priorités.
- Cyan pour l’identité et les interactions ; rouge/orange/vert gardés pour les états et les variations métier.
  Le violet demeure un accent de marque discret, sans nappes violettes sur les cartes.
- Radar conservé, niveau d’alerte et familles de produits lisibles ; barre de niveau distincte du classement par priorité.
- Priorités présentées sur des plaques de verre ; les nombres de machines restent distincts des scores et des niveaux.
- Variation sur sept jours représentée avant/après, fondée sur la structure existante de deux instantanés. Aucune courbe
  quotidienne n’est inventée comme une donnée disponible dans la réponse VueEnsemble.
- Table sombre assortie, colonnes EPSS, État et Responsable conservées ; les nombres de machines touchées ne remplacent pas ces
  colonnes. Les machines touchées restent dans les faits, comme dans la vue actuelle.
- Recherche, filtres, état vide, clic sur la ligne, clavier et bascule de thème fonctionnent **localement dans la maquette**.
  Ils ne constituent pas une intégration aux services métier.

## Existant examiné avant la proposition

Branche examinée : `claude-suivi-smsi`, commit `fc603e2192eafd7e9fcd280a2cd6640990cf4ad3`, version 7.8.0.
La branche historique Codex `codex/refonte-densite-2026-11-21` n’est pas utilisée pour remplacer cette version plus récente.

| Information | Composants / sources actuels à conserver lors de l’intégration |
| --- | --- |
| Niveau et tuiles | `NiveauAlerteBloc`, `Tuiles`, `BandeauAlerte` dans `VueEnsemble.tsx`. |
| Radar | `RadarTactique`, `Secteurs`, scène de `radar.ts` ; sept familles et anneaux P1 à P4. |
| Priorités | `CiblePrioritaire`, `comparerCibles` ; ouvrir les fiches par le mécanisme existant. |
| Sept jours | `VariationSeptJours`, `VariationSeptJoursDto` ; montrer l’absence de référence si nécessaire. |
| Journal et capteurs | `Journal`, `Capteurs` ; états, dates et permissions existants. |
| Liste des cibles | `CiblesTable` ; filtres, pagination, EPSS, état et responsable du produit. |
| Calcul et droits | `/api/vulnerabilites/vue-ensemble`, DTO et gardes existants, sans modification dans ce lot. |
| Habillage du module | `packages/ui/src/neon-commandement.css`, à adapter dans le thème et les jetons existants. |

Le radar de la maquette comporte 82 points fictifs cohérents avec ses compteurs ; ses positions de démonstration **ne
remplacent pas** le placement stable et les agrégations de la scène réelle. Le niveau d’alerte ne doit jamais être calculé
par une animation ou par une nouvelle règle graphique. Le tableau n’invente pas de responsable ni de score si l’API ne
les fournit pas ; conserver les valeurs absentes et les restrictions de lecture.

La vue propose trois premières cibles plutôt qu’une cible unique : si ce choix est retenu, utiliser les premières cibles
déjà classées par la plateforme, sans ajouter de nouveau classement ou de nouvelle requête métier.
Les bandeaux d’alerte, acquittements, formulaires, parcours et gardes restent ceux de l’application réelle.
Le menu principal et les fenêtres sobres retenues le 22 novembre restent hors périmètre de cette proposition.

## Sources de la maquette

- [index.html](index.html), [style.css](style.css), [apercu.js](apercu.js) : sources indépendantes du produit.
- [Font Lexend](assets/lexend.woff2) et [licence OFL](assets/LICENSE-Lexend) : réutilisées depuis `packages/ui/src/fonts`.
- [Contrôles et empreintes des captures](CONTROLES.json) et [empreintes des sources](SOURCES.json).

Après validation, porter les styles sur les composants React/Mantine actuels et les jetons `packages/ui`, avec des classes
limitées au module. Ne pas importer la maquette comme remplacement de l’application, ni copier ses données de démonstration.
Ne pas réintroduire les anciens prototypes de fiches ou modifier la génération de la cartographie SMSI.

## Vérification de la proposition

Six rendus de présentation : clair/sombre à 1920×1080, 1440×1000 et 1280×900. Vérifications du débordement horizontal,
du contenu des panneaux, de la police, du verre, du contraste texte/fond de page, du défilement interne de la table, des interactions locales et du clavier.
Le détail HD est un rendu supplémentaire. Les résultats exacts sont dans `CONTROLES.json`.

Aucun build du frontend applicatif, test métier/API/base/Docker, test de droits ou validation humaine n’est déclaré.
Les fonctionnalités seront à recetter dans l’application après validation du visuel et intégration réelle.

Pour revoir la maquette sans installer de dépendance de l’application :

```bash
python3 -m http.server 3197 --bind 127.0.0.1 --directory docs/refonte-neon/propositions/vulnerabilites-verre-2026-12-02
```

L’outil [outils/capturer.py](outils/capturer.py) utilise Python, Playwright et Chromium déjà présents dans l’environnement
de recette. Les ressources sont locales et la CSP interdit toute connexion à une API. Aucun secret ni compte réel utilisé.
