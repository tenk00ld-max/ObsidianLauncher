# ObsidianLauncher (OL)

Launcher Windows personnel pour Yo-kai Watch (Clockwork, YW4 Recomp) et Skylanders (Core of Light). Aucun jeu n'est fourni : il faut les copies de ses propres jeux.

- `npm install`, puis `node node_modules/electron/install.js`, puis `npm start` : lancer en développement
- `npm test` : tests
- `npm run dist` : crée `dist/ObsidianLauncher-Setup.exe`
- `site/` : le site vitrine, dont le bouton cherche `site/downloads/ObsidianLauncher-Setup.exe`

## Mettre le site sur Render

Render > New > Blueprint, puis choisir ce dépôt. Pour protéger le site, ajouter une variable `OL_PASSWORD` (10 caractères minimum) dans Environment ; le nom d'utilisateur est libre.

Après `npm run dist`, l'installateur est à redécouper dans `site/downloads/`, car GitHub refuse les fichiers de plus de 100 Mo :

    split -b 45M -d dist/ObsidianLauncher-Setup.exe site/downloads/ObsidianLauncher-Setup.exe.part-

## Images des jeux

Les visuels des jeux (`covers/`) et les captures (`site/compare/`) appartiennent à Level-5, Nintendo et Activision. Les captures viennent du projet YW4 Recomp. Sans fichier dans `src/renderer/covers/`, OL dessine ses propres éclats. Sur chaque page de jeu, « Changer l'image » permet de mettre la sienne.

Projet personnel, sans lien avec Nintendo, Level-5 ou Activision. Aucun jeu ni ROM n'est fourni.
