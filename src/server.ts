import express from 'express';
import cors from 'cors';
import path from 'path';
import dotenv from 'dotenv';
import analysisRouter from './routes/analysis';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Servir le dossier public statique (le frontend)
// Gère à la fois l'exécution en développement (via ts-node depuis src/) et en production (depuis dist/)
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.static(path.join(__dirname, '../src/public')));
app.use(express.static(path.join(__dirname, '../public')));

// Enregistrer les routes de l'API
app.use('/api', analysisRouter);

// Fallback pour servir index.html si l'utilisateur rafraîchit une route SPA
app.get('*', (req, res) => {
  const possiblePaths = [
    path.join(__dirname, 'public', 'index.html'),
    path.join(__dirname, '../src/public', 'index.html'),
    path.join(__dirname, '../public', 'index.html')
  ];

  for (const htmlPath of possiblePaths) {
    try {
      res.sendFile(htmlPath);
      return;
    } catch (e) {
      // Ignorer et essayer le suivant
    }
  }

  res.status(404).send("Erreur : Fichiers statiques du frontend introuvables.");
});

app.listen(PORT, () => {
  console.log(`==================================================`);
  console.log(`  Chess Player Analyzer est démarré avec succès !`);
  console.log(`  Disponible à l'adresse : http://localhost:${PORT}`);
  console.log(`==================================================`);
});
