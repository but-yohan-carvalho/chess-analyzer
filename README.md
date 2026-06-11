# Chess Player Profile Analyzer ♔ ♚

Un moteur d'analyse de profil de joueur d'échecs web. Cet outil permet à un joueur d'entrer son pseudonyme Lichess ou Chess.com afin d'aspirer ses 100 dernières parties via les API publiques des plateformes, d'analyser son jeu à l'aide de `chess.js`, et de lui générer une fiche de coaching personnalisée rédigée en français.

## 🚀 Fonctionnalités

- **Aspiration Multi-plateforme** :
  - **Lichess** : Récupération ultra-rapide au format NDJSON.
  - **Chess.com** : Parcours itératif et intelligent des archives mensuelles.
- **Analyse Statistique Globale** :
  - Taux de victoire général.
  - Comparatif détaillé de la performance Blancs vs Noirs (avec barres de progression visuelles).
  - Taux de victoire par cadence (Blitz, Bullet, Rapid, Daily).
- **Rapport d'Ouvertures** :
  - Identification automatique des ouvertures jouées via les en-têtes PGN ou par détection des premiers coups.
  - Classement des meilleures ouvertures et de celles nécessitant une révision théorique.
- **Régularité & Gestion du Temps** :
  - Longueur moyenne des parties.
  - Détection automatique des gaffes précoces (défaites en moins de 15 coups complets).
  - Mesure des pertes au temps (drapeau tombé) par rapport aux autres causes de défaite (mat, abandon).
- **Fiche de Coaching Interactive** :
  - Diagnostic rédigé.
  - Synthèse claire des forces et des faiblesses.
  - Plan d'action concret avec des exercices pratiques recommandés.
- **Design Moderne & Réactif** :
  - Thème sombre par défaut avec palette de bleus et néons.
  - Interface à effet "glassmorphism" (transparences floues).
  - Graphiques de répartition des défaites et anneau de score en SVG interactif.

---

## 🛠️ Stack Technique

- **Backend** : Node.js, Express, TypeScript, `ts-node-dev` (serveur de développement)
- **Logique d'échecs** : `chess.js` (simulation de l'échiquier et validation des coups)
- **Requêtes API** : `axios`
- **Frontend** : HTML5, CSS3 natif (variables CSS, flexbox, grid, animations), JavaScript ES6 (manipulation dynamique du DOM)

---

## 📁 Structure du Projet

```text
chess-analyzer/
├── dist/                   # Fichiers JavaScript compilés (après build)
├── node_modules/           # Dépendances NPM (ignorées par Git)
├── src/
│   ├── public/             # Fichiers statiques du frontend
│   │   ├── index.html      # Tableau de bord HTML5
│   │   ├── style.css       # Design système et styles CSS
│   │   └── app.js          # Logique interactive côté client
│   ├── routes/
│   │   └── analysis.ts     # Route API Express (/api/analyze)
│   ├── services/
│   │   ├── chessApi.ts     # Aspiration des données Lichess & Chess.com
│   │   ├── analyzer.ts     # Compilation des statistiques avec chess.js
│   │   └── coaching.ts     # Algorithme de diagnostic de coaching
│   └── server.ts           # Point d'entrée du serveur Express
├── .gitignore              # Exclusion des fichiers inutiles
├── notes_apprentissage.md  # Notes de suivi de projet
├── package.json            # Scripts et dépendances NPM
├── tsconfig.json           # Configuration du compilateur TypeScript
└── README.md               # Présentation du projet (ce fichier)
```

---

## 💻 Installation et Lancement

### 1. Prérequis
Assurez-vous d'avoir [Node.js](https://nodejs.org/) installé sur votre machine.

### 2. Cloner le projet et installer les dépendances
```bash
# Installer les modules déclarés dans le package.json
npm install
```

### 3. Lancer en mode de développement
```bash
# Démarre le serveur et recharge automatiquement en cas de modification de fichier
npm run dev
```

### 4. Utiliser l'application
Ouvrez votre navigateur et accédez à :
👉 **[http://localhost:3000](http://localhost:3000)**

Entrez un pseudo valide (par exemple `Hikaru` ou `MagnusCarlsen` pour Chess.com, ou `DrNykterstein` pour Lichess) et cliquez sur **Analyser** !

---

## 📖 Notes d'apprentissage
Pour consulter les concepts théoriques appris lors de la création de ce projet (NDJSON, spécificités d'API, parsing PGN), ouvrez le fichier [notes_apprentissage.md](file:///c:/Users/Yohan/projets_persos/chess-analyzer/notes_apprentissage.md).
