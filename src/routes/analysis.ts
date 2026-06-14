import { Router, Request, Response } from 'express';
import { ChessApiService } from '../services/chessApi';
import { ChessAnalyzer } from '../services/analyzer';
import { ChessCoachingEngine } from '../services/coaching';

const router = Router();

router.post('/analyze', async (req: Request, res: Response) => {
  const { username, platform } = req.body;

  // Validation des données d'entrée
  if (!username || typeof username !== 'string' || !username.trim()) {
    return res.status(400).json({ error: 'Le pseudonyme du joueur est requis.' });
  }

  if (platform !== 'chess.com' && platform !== 'lichess') {
    return res.status(400).json({ error: "La plateforme doit être 'chess.com' ou 'lichess'." });
  }

  const cleanedUsername = username.trim();

  try {
    let games = [];

    if (platform === 'lichess') {
      games = await ChessApiService.fetchLichessGames(cleanedUsername);
    } else {
      games = await ChessApiService.fetchChessComGames(cleanedUsername);
    }

    if (games.length === 0) {
      return res.status(404).json({ 
        error: `Aucune partie récente n'a pu être récupérée pour le joueur '${cleanedUsername}' sur ${platform}.` 
      });
    }

    // Effectuer l'analyse des parties
    const analysisSummary = ChessAnalyzer.analyzeGames(cleanedUsername, games, platform);
    
    // Générer le rapport de coaching personnalisé
    const coachingReport = ChessCoachingEngine.generateReport(analysisSummary);

    return res.json({
      summary: analysisSummary,
      coaching: coachingReport,
      games: games
    });

  } catch (error: any) {
    console.error(`Erreur d'analyse pour ${cleanedUsername} sur ${platform}:`, error);
    
    // Renvoyer un message d'erreur clair à l'utilisateur
    const status = error.response?.status || 500;
    const errorMessage = error.message || "Une erreur inattendue est survenue lors de l'analyse.";
    
    return res.status(status === 404 ? 404 : 500).json({ 
      error: errorMessage 
    });
  }
});

export default router;
