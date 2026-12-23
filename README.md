# Point d'Encre

Simulateur de salon de tatouage en 3D (Three.js), pensé pour l'iPad, avec une vraie mécanique de précision.

## Jouer sur iPad
Ouvrir le lien du jeu dans Safari, puis Partager > Sur l'écran d'accueil. Le jeu fonctionne ensuite hors ligne.

## Jouer sur PC
`npx serve .` puis ouvrir l'adresse affichée. ZQSD/WASD ou flèches pour marcher, glisser pour regarder, E pour agir.

## Tatouage
- **Doigt** : l'aiguille est décalée au-dessus du doigt ; maintenir la pédale pour piquer.
- **Apple Pencil** : pique dès le contact. La pression compte si le modèle la transmet (Pencil Pro).
- Note : précision, lignes couvertes, couleur, régularité de la vitesse, soin.

## Code
Aucune compilation : fichiers statiques. `js/tattoo.js` contient la mécanique et la notation, `js/designs.js` les motifs, `js/state.js` l'économie, `js/world.js` le décor. Ajouter `#debug` à l'adresse expose `window.game`.

Three.js r188 (licence MIT) est inclus dans `vendor/`.
