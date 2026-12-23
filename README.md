# Point d'Encre

Simulateur de salon de tatouage en 3D (Three.js), pensé pour l'iPad, avec une vraie mécanique de précision.

## Jouer sur iPad
Ouvrir le lien du jeu dans Safari, puis Partager > Sur l'écran d'accueil. Le jeu fonctionne ensuite hors ligne.

## Jouer sur PC
`npx serve .` puis ouvrir l'adresse affichée. ZQSD/WASD ou flèches pour marcher, glisser pour regarder, E pour agir.

## Tatouage
1. Essuyer le savon au chiffon : le stencil se pose.
2. Suivre le tracé. **Doigt** : l'aiguille est décalée au-dessus du doigt, maintenir la pédale pour piquer. **Apple Pencil** : pique dès le contact ; la pression compte si le modèle la transmet (Pencil Pro).
3. Tremper l'aiguille quand le godet est vide, essuyer les gouttes, laisser souffler le client.

Deux doigts : zoomer, déplacer, tourner. Note : précision, proportions, contours, régularité, remplissage, homogénéité, soin.

## Salon
30 motifs en 5 styles et 5 difficultés, clients habitués et recommandations, trois locaux, équipe, techniques à améliorer, décor personnalisable.

## Code
Aucune compilation : fichiers statiques. `js/tattoo.js` contient la mécanique et la notation, `js/designs.js` les motifs, `js/state.js` l'économie, `js/clients.js` clients et équipe, `js/world.js` le salon, `js/kit.js` et `js/items.js` les objets 3D, `js/people.js` les personnages, `js/post.js` le rendu final. Ajouter `#debug` à l'adresse expose `window.game`.

Les personnages et parties du corps (`assets/people.*`) sont sculptés par `python tools/build_people.py` (numpy, scipy, scikit-image, fast-simplification).

Three.js r188 (licence MIT) est inclus dans `vendor/`.
