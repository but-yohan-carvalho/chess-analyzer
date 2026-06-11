# Notes d'Apprentissage - Moteur d'Analyse d'Échecs

Ce document recense les concepts clés, les découvertes et les leçons apprises tout au long du développement de notre projet d'analyseur de profil de joueur d'échecs.

## 1. Architecture du Projet & TypeScript / Node.js
- **Express + TypeScript** : Permet de concevoir un serveur robuste avec un typage fort pour éviter les erreurs lors de la manipulation de structures de données complexes (comme les parties d'échecs).
- **Service d'analyse modulaire** : Séparation des responsabilités (appels API, parsing PGN avec `chess.js`, calcul des statistiques, et génération du diagnostic de coaching).
- **Gestion de Git (.gitignore)** : Exclusion des dossiers lourds générés (`node_modules/`, `dist/`) et des configurations privées (`.env`) pour préserver la sécurité et la propreté du dépôt.

## 2. Intégration des APIs d'Échecs (Lichess vs Chess.com)
- **Lichess API** :
  - Fournit un point d'accès très efficace en format **NDJSON** (Newline Delimited JSON).
  - Évite de devoir parser de longs textes PGN manuellement grâce aux champs intégrés comme `opening.name` et `moves`.
- **Chess.com API** :
  - Ne permet pas de récupérer les "X dernières parties" directement. Il faut interroger des **archives mensuelles**.
  - Nécessite de charger l'archive du mois en cours, puis de remonter dans les mois précédents si l'historique est inférieur à 100 parties.

## 3. Analyse de Parties avec chess.js
- `chess.js` est une bibliothèque incontournable pour simuler un plateau d'échecs, valider la légalité des coups d'un PGN et inspecter l'état final de la partie (mat, pat, abandon).
- Les métadonnées du PGN contiennent souvent le code ECO (Encyclopedia of Chess Openings) et l'URL de l'ouverture, ce qui facilite grandement l'analyse du répertoire de l'utilisateur.

---
*Dernière mise à jour : 11 juin 2026*
