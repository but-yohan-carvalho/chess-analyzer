import { Chess } from 'chess.js';
import { ChessGame } from './chessApi';

export interface ColorStats {
  total: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
}

export interface OpeningStats {
  played: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
}

export interface AnalysisSummary {
  username: string;
  platform: 'chess.com' | 'lichess';
  totalGames: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  byColor: {
    white: ColorStats;
    black: ColorStats;
  };
  timeClasses: {
    [key: string]: {
      total: number;
      wins: number;
      losses: number;
      draws: number;
      winRate: number;
    }
  };
  openings: {
    white: { [name: string]: OpeningStats };
    black: { [name: string]: OpeningStats };
  };
  defeatReasons: {
    mate: number;      // Échec et mat
    resign: number;    // Abandon
    timeout: number;   // Perte au temps
    other: number;     // Autres raisons (abandon, triche, etc.)
  };
  averageMoves: number;
  earlyLosses: number; // Défaites en moins de 15 coups complets (gaffes d'ouvertures)
}

// Dictionnaire de secours (Fallback) pour identifier les ouvertures par les premiers coups
const COMMON_OPENINGS: { [movesPrefix: string]: string } = {
  'e4 e5 Nf3 Nc6 Bb5': 'Ouverture Espagnole (Ruy Lopez)',
  'e4 e5 Nf3 Nc6 Bc4': 'Ouverture Italienne',
  'e4 e5 Nf3 Nc6 d4': 'Ouverture Écossaise',
  'e4 c5': 'Défense Sicilienne',
  'e4 e6': 'Défense Française',
  'e4 c6': 'Défense Caro-Kann',
  'e4 d6': 'Défense Pirc',
  'e4 g6': 'Défense Moderne',
  'e4 e5 Nf3 Nf6': 'Défense Petrov',
  'd4 d5 c4': 'Gambit Dame',
  'd4 Nf6 c4 e6 Nf3': 'Défense Ouest-Indienne',
  'd4 Nf6 c4 g6 Nc3 Bg7': 'Défense Est-Indienne',
  'd4 Nf6 c4 e6 g3': 'Ouverture Catalane',
  'c4': 'Ouverture Anglaise',
  'Nf3': 'Début Réti',
  'f4': 'Ouverture Bird',
  'b3': 'Ouverture Larsen',
  'g3': 'Ouverture Benko'
};

export class ChessAnalyzer {
  /**
   * Analyse un ensemble de parties pour un joueur donné et retourne un rapport statistique
   */
  static analyzeGames(username: string, games: ChessGame[], platform: 'chess.com' | 'lichess'): AnalysisSummary {
    const summary: AnalysisSummary = {
      username,
      platform,
      totalGames: games.length,
      wins: 0,
      losses: 0,
      draws: 0,
      winRate: 0,
      byColor: {
        white: { total: 0, wins: 0, losses: 0, draws: 0, winRate: 0 },
        black: { total: 0, wins: 0, losses: 0, draws: 0, winRate: 0 }
      },
      timeClasses: {},
      openings: {
        white: {},
        black: {}
      },
      defeatReasons: {
        mate: 0,
        resign: 0,
        timeout: 0,
        other: 0
      },
      averageMoves: 0,
      earlyLosses: 0
    };

    if (games.length === 0) return summary;

    let totalMovesSum = 0;

    for (const game of games) {
      const isWhite = game.white.username.toLowerCase() === username.toLowerCase();
      const playerColor = isWhite ? 'white' : 'black';
      
      // 1. Déterminer le résultat (Victoire, Défaite, Nul)
      const playerResult = isWhite ? game.white.result : game.black.result;
      const opponentResult = isWhite ? game.black.result : game.white.result;

      let gameOutcome: 'win' | 'loss' | 'draw' = 'draw';
      
      // Normalisation des résultats de Chess.com et Lichess
      if (playerResult === 'win') {
        gameOutcome = 'win';
      } else if (
        playerResult === 'draw' || 
        playerResult === 'agreed' || 
        playerResult === 'stalemate' || 
        playerResult === 'repetition' || 
        playerResult === 'insufficient' || 
        playerResult === '50move' ||
        playerResult === 'timecheck'
      ) {
        gameOutcome = 'draw';
      } else {
        gameOutcome = 'loss';
      }

      // 2. Compter les scores globaux et par couleur
      if (gameOutcome === 'win') {
        summary.wins++;
        summary.byColor[playerColor].wins++;
      } else if (gameOutcome === 'loss') {
        summary.losses++;
        summary.byColor[playerColor].losses++;
        
        // Raisons de la défaite
        const defeatReasonCode = playerResult.toLowerCase();
        if (defeatReasonCode === 'checkmated' || defeatReasonCode === 'mate') {
          summary.defeatReasons.mate++;
        } else if (defeatReasonCode === 'timeout' || defeatReasonCode === 'outoftime') {
          summary.defeatReasons.timeout++;
        } else if (defeatReasonCode === 'resigned' || defeatReasonCode === 'resign') {
          summary.defeatReasons.resign++;
        } else {
          summary.defeatReasons.other++;
        }
      } else {
        summary.draws++;
        summary.byColor[playerColor].draws++;
      }

      summary.byColor[playerColor].total++;

      // 3. Catégorisation par cadence (Time Class)
      const tc = game.timeClass.toLowerCase();
      if (!summary.timeClasses[tc]) {
        summary.timeClasses[tc] = { total: 0, wins: 0, losses: 0, draws: 0, winRate: 0 };
      }
      summary.timeClasses[tc].total++;
      if (gameOutcome === 'win') summary.timeClasses[tc].wins++;
      else if (gameOutcome === 'loss') summary.timeClasses[tc].losses++;
      else summary.timeClasses[tc].draws++;

      // 4. Extraction du PGN et calcul du nombre de coups avec chess.js
      let moveCount = 0;
      let movesString = game.moves || '';
      let detectedOpening = game.openingName;
      let detectedEco = game.eco;

      const chess = new Chess();
      
      if (game.platform === 'chess.com' && game.pgn) {
        try {
          chess.loadPgn(game.pgn);
          const history = chess.history();
          moveCount = Math.ceil(history.length / 2);
          
          // Extraire l'ouverture du PGN de Chess.com
          const headers = chess.header();
          detectedEco = headers['ECO'] || undefined;
          
          if (headers['Opening']) {
            detectedOpening = headers['Opening'] || undefined;
          } else if (headers['ECOUrl']) {
            // Extraction depuis l'URL de l'ouverture : https://www.chess.com/openings/C00-French-Defense
            const urlParts = headers['ECOUrl'].split('/');
            const lastPart = urlParts[urlParts.length - 1];
            if (lastPart) {
              const openingPart = lastPart.replace(/^[A-E]\d{2}-/, ''); // Retire le préfixe ECO (ex. "C00-")
              detectedOpening = openingPart.split('-').join(' ');
            }
          }
          
          movesString = history.join(' ');
        } catch (e) {
          // Si chess.js échoue à charger le PGN complet, on tente un parsing basique
          const match = game.pgn.match(/\[Opening "(.*?)"\]/);
          if (match) detectedOpening = match[1];
          const ecoMatch = game.pgn.match(/\[ECO "(.*?)"\]/);
          if (ecoMatch) detectedEco = ecoMatch[1];
        }
      } else if (game.platform === 'lichess' && game.moves) {
        // Pour Lichess en NDJSON, on a la liste des coups. On peut les rejouer dans chess.js
        const moves = game.moves.split(' ');
        moveCount = Math.ceil(moves.length / 2);
        try {
          for (const move of moves) {
            chess.move(move);
          }
        } catch (e) {
          // Erreur de rejeu ignorée
        }
      }

      totalMovesSum += moveCount;

      // 5. Détecter si c'est une défaite prématurée (blunder en moins de 15 coups complets)
      if (gameOutcome === 'loss' && moveCount > 0 && moveCount < 15) {
        summary.earlyLosses++;
      }

      // 6. Résoudre le nom de l'ouverture si non détecté
      if (!detectedOpening && movesString) {
        detectedOpening = this.detectOpeningByMoves(movesString);
      }

      const openingName = detectedOpening || 'Ouverture Inconnue';
      const openingKey = detectedEco ? `${detectedEco} - ${openingName}` : openingName;

      // 7. Enregistrer les statistiques d'ouverture
      const openingStatsMap = summary.openings[playerColor];
      if (!openingStatsMap[openingKey]) {
        openingStatsMap[openingKey] = { played: 0, wins: 0, losses: 0, draws: 0, winRate: 0 };
      }
      openingStatsMap[openingKey].played++;
      if (gameOutcome === 'win') openingStatsMap[openingKey].wins++;
      else if (gameOutcome === 'loss') openingStatsMap[openingKey].losses++;
      else openingStatsMap[openingKey].draws++;
    }

    // 8. Calculer les taux finaux
    summary.winRate = Math.round((summary.wins / summary.totalGames) * 100);
    
    if (summary.byColor.white.total > 0) {
      summary.byColor.white.winRate = Math.round((summary.byColor.white.wins / summary.byColor.white.total) * 100);
    }
    if (summary.byColor.black.total > 0) {
      summary.byColor.black.winRate = Math.round((summary.byColor.black.wins / summary.byColor.black.total) * 100);
    }

    // Taux de victoire par cadence
    for (const key in summary.timeClasses) {
      const tc = summary.timeClasses[key];
      tc.winRate = Math.round((tc.wins / tc.total) * 100);
    }

    // Taux de victoire par ouverture
    const calculateOpeningsWinRates = (openingsMap: { [name: string]: OpeningStats }) => {
      for (const key in openingsMap) {
        const op = openingsMap[key];
        op.winRate = Math.round((op.wins / op.played) * 100);
      }
    };
    calculateOpeningsWinRates(summary.openings.white);
    calculateOpeningsWinRates(summary.openings.black);

    // Calcul de la longueur moyenne des parties
    summary.averageMoves = Math.round(totalMovesSum / summary.totalGames);

    return summary;
  }

  /**
   * Tente d'identifier une ouverture en comparant les premiers coups avec le dictionnaire de secours
   */
  private static detectOpeningByMoves(movesString: string): string | undefined {
    const moves = movesString.split(' ');
    // On vérifie de façon décroissante (les premiers coups)
    for (let plies = Math.min(8, moves.length); plies > 0; plies--) {
      const prefix = moves.slice(0, plies).join(' ');
      if (COMMON_OPENINGS[prefix]) {
        return COMMON_OPENINGS[prefix];
      }
    }
    return undefined;
  }
}
