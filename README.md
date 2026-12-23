# Portfolio 3D – Jean-Claude Dinong

Un portfolio interactif en 3D : on conduit une petite voiture sur une île et on s'arrête devant les bâtiments pour découvrir mes expériences, mes formations et mon profil.

**Voir le site : https://jaydinong.github.io/portfolio-3d/**

Une **version simple**, en texte, présente le même contenu sans la 3D. On y accède avec le bouton en haut de la page ou par l'adresse `#simple`. Elle s'affiche aussi automatiquement si la 3D ne peut pas se charger.

## Commandes

| Action | Clavier | Écran tactile |
| --- | --- | --- |
| Avancer / reculer | ↑ ↓ ou Z S (W S en QWERTY) | Joystick |
| Tourner | ← → ou Q D (A D en QWERTY) | Joystick |
| Freiner | Espace | Bouton « Frein » |
| Ouvrir un lieu | Entrée | Bouton « Ouvrir » |

## Technologies

- [Three.js](https://threejs.org/) pour le rendu 3D
- [Vite](https://vite.dev/) pour le développement et la compilation
- JavaScript, HTML et CSS, sans framework

## Lancer le projet en local

Prérequis : [Node.js](https://nodejs.org/) version 20.19 ou plus récente.

```bash
npm install
npm run dev
```

Ouvrez ensuite l'adresse affichée dans le terminal (par défaut http://localhost:5173).

Autres commandes :

- `npm run build` compile le site dans le dossier `dist/`
- `npm run preview` affiche la version compilée

> Sous Windows, installez et lancez le projet dans le même environnement : soit PowerShell, soit WSL. Les dépendances installées dans l'un ne fonctionnent pas dans l'autre.

## Structure

```
index.html          Page d'accueil
src/
  main.js           Démarrage, bascule entre la version jeu et la version simple
  content.js        Tout le texte du portfolio (utilisé par les deux versions)
  render.js         Affichage des fiches et de la version simple
  style.css         Styles
  game/             Jeu 3D : monde, voiture, bâtiments, collisions, commandes
public/models/      Modèles 3D
```

Pour modifier le contenu du portfolio, il suffit d'éditer `src/content.js`.

## Déploiement

Chaque push sur la branche `main` publie automatiquement le site sur GitHub Pages, grâce au workflow `.github/workflows/deploy.yml`.

Ce réglage est à faire une seule fois sur GitHub : **Settings → Pages → Source → GitHub Actions**.

## Crédits

Modèles 3D : [Kenney](https://www.kenney.nl/) (Car Kit, City Kit Commercial, City Kit Suburban, Cube Pets, Mini Characters, Nature Kit), sous licence [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
