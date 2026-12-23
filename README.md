# Point d'Encre

Simulateur de salon de tatouage en 3D (Three.js), pensé pour l'iPad, avec une vraie mécanique de précision.

## Jouer sur iPad
Ouvrir le lien du jeu dans Safari, puis Partager > Sur l'écran d'accueil. Le jeu fonctionne ensuite hors ligne.

## Jouer sur PC
`npx serve .` puis ouvrir l'adresse affichée. ZQSD/WASD ou flèches pour marcher, glisser pour regarder, E pour agir.

## Tatouage
1. Garnir la desserte : prendre gants, stencils, cartouches, encres, savon et papier dans la réserve, puis les poser près du fauteuil.
2. Essuyer le savon, faire glisser et tourner la feuille de stencil sur le repère du client, puis la coller.
3. Choisir la cartouche (3RL, 5RL ou 9RL pour le tracé, magnums pour le remplissage) et suivre le tracé ; toucher le modèle l'agrandit. **Doigt** : l'aiguille est décalée au-dessus et pique après un court instant. **Apple Pencil** : pique dès le contact ; plus il est penché, plus le trait est large. La pression compte si le modèle la transmet (Pencil Pro).
4. Tremper l'aiguille quand le godet est vide, essuyer les gouttes, laisser souffler le client.

Deux doigts : zoomer, déplacer, tourner. Dix zones du corps, chacune avec sa forme. Un tatouage réussi rapporte pourboires, série et bouche à oreille ; un raté coûte un remboursement, un laser, une retouche et la réputation.

## Salon
69 flashs gothiques de difficulté croissante, piercings, crème cicatrisante et bijoux à vendre, clients habitués et recommandations, trois locaux, équipe, techniques à améliorer, 26 goodies gothiques à placer sur 19 emplacements, nom du salon modifiable en touchant l'enseigne.

## Code
Aucune compilation : fichiers statiques. `js/tattoo.js` contient la mécanique et la notation, `js/flash*.js` et `js/designs.js` les motifs, `js/piercing.js` piercings et bijoux, `js/state.js` l'économie, `js/clients.js` clients et équipe, `js/world.js` le salon, `js/city.js` la rue, `js/goth.js` les goodies, `js/kit.js` et `js/items.js` les objets 3D, `js/people.js` les personnages, `js/post.js` le rendu final. Ajouter `#debug` à l'adresse expose `window.game`.

Les personnages et parties du corps (`assets/people.*`) sont sculptés par `python tools/build_people.py` (numpy, scipy, scikit-image, fast-simplification).

Après avoir modifié un motif, lancer `node tools/flash-work.mjs` (Playwright requis) pour recalculer son travail et ses aiguilles.

Three.js r188 (licence MIT) est inclus dans `vendor/`, la police Pirata One (licence OFL) dans `fonts/`.
