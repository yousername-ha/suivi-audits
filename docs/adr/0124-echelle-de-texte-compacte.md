# ADR 0124 — Échelle de texte compacte

- Statut : acceptée (décision du RSSI du 01/01/2027, après comparaison avant et après sur l'application).
- Date : 2027-01-01
- Numéro : 0124 ; aucune migration.
- **Remplace** les tailles de l'échelle du 06/12/2026 et son plancher de 13 px. Le reste de cette échelle (Open Sans,
  graisses, interlignage, casse de phrase) ne change pas.

## Contexte

Le RSSI trouve le texte trop gros. Choisir 90 % dans « Taille d'affichage » n'y changeait presque rien : le texte courant et
les libellés étaient déjà à leur plancher de 14 et 13 px.

## Décision

| Texte, sur un écran de travail                  | Avant        | Après        |
| ----------------------------------------------- | ------------ | ------------ |
| Titre de page                                   | 24 px        | 20 px        |
| Titre de section                                | 20 px        | 17 px        |
| Titre de fenêtre                                | 18 px        | 16 px        |
| Titre de carte                                  | 16 px        | 14 px        |
| Texte courant, champs                           | 14 px        | 13 px        |
| Libellés, aides, menu, graphiques (plancher)    | 13 px        | 12 px        |
| Chiffres clés                                   | 20, 28, 40 px | 17, 22, 32 px |

1. **La base du texte passe à 92,5 %** (`--suivi-compact`, `styles.css`), soit 14,8 px. Tout ce qui est en `rem` suit, y
   compris les espacements : les proportions sont conservées. Les titres et les chiffres baissent un peu plus, par leurs jetons.
   Sur téléphone et tablette, la base reste à 14 px, comme avant : plus bas, des textes passeraient sous 12 px.
2. **Les champs et les boutons gardent leurs 36 px**, les petits boutons 30 px (densités normale et confortable) : le RSSI veut
   des zones de saisie bien visibles. La densité « Compacte », au choix de chacun, suit la base.
3. **Les pages gardent leur largeur** sur un écran de 1920 px. Seul le texte rétrécit.
4. **Les écrans muraux ne changent pas** : ils se lisent de loin.
5. **« Taille d'affichage » reste au choix de chacun.** 115 % redonne à peu près le texte courant d'avant.
6. Les dates sous les petites courbes des métriques sont à 11 px, seule exception au plancher.

## Conséquences

- Le texte de 12 px se lit moins facilement. La compensation est personnelle (point 5) ; les contrastes ne changent pas.
- Le 23/11/2026, le RSSI avait jugé la 7.6.0 « trop compacte et trop petite ». Cette fois les commandes gardent leur hauteur.
- Les noms de la cartographie gardent leur seuil de 13 px, et les dessins aux dimensions fixes (schéma d'une faille, radar)
  leur taille.
- Les captures de référence des parcours changent. Elles sont reprises du rendu de la CI.
