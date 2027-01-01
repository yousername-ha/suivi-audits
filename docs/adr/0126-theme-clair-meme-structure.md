# ADR 0126 — Thème clair : mêmes fenêtres que le thème sombre, seules les couleurs changent

- Statut : proposée (demande du RSSI du 01/01/2027, rendu à relire avant fusion).
- Date : 2027-01-01
- Numéro : 0126 ; aucune migration.
- **Complète** l'[ADR 0121](0121-verre-style-unique.md) (Verre, style unique).

## Contexte

Le thème sombre avait reçu un menu horizontal, des boutons et des champs à angles courts, des onglets soulignés et des
fenêtres d'une seule surface. Le thème clair avait gardé le menu latéral, les pilules et l'accent violet. Le RSSI, devant la
page « Mon travail » en clair : « le thème clair, c'est les mêmes fenêtres que bleu/sombre, c'est juste couleur et
contraste ».

## Décision

1. **Une seule structure.** Le menu horizontal s'affiche dès 1 024 px dans les deux thèmes ; la largeur de l'écran en décide,
   jamais le thème. Les règles de forme réservées au sombre valent pour les deux. Tablette et téléphone ne changent pas.
2. **Une règle propre à un thème ne porte que des couleurs.** Le test `verre-parite-themes-css.test.ts` refuse une dimension,
   une marge, un arrondi ou une disposition dans une règle limitée au clair ou au sombre.
3. **Trois plans en clair** : fond bleuté (`#e6eef7`), panneaux blancs au bord net, champs au bord foncé. Encre marine.
4. **Un seul accent**, le bleu canard du sombre (`#005f79` en clair), pour l'action principale, la sélection et le focus. Le
   violet reste une couleur de catégorie.
5. **Contrastes** : 4,5:1 au moins pour les textes, 3:1 au moins pour le bord des champs hors fenêtre et le trait bas des
   champs en fenêtre.

## Conséquences

- La rangée de boutons ronds « Compte et administration » du menu latéral est retirée : ces entrées sont dans le menu en haut
  à droite, avec leur nom complet, comme en sombre. « Déconnexion » s'y trouve aussi.
- Le thème sombre ne change pas.
- Les captures de référence en clair sont à refaire.
