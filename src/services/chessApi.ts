import axios from 'axios';

// Headers recommandés par Chess.com et Lichess pour éviter d'être bloqué (Rate Limiting / 403)
const REQUEST_HEADERS = {
  'User-Agent': 'Chess-Profile-Analyzer/1.0 (uqac-student-project; mailto:yohan.perso@example.com)'
};

export interface ChessGame {
  platform: 'chess.com' | 'lichess';
  id: string;
  url: string;
  pgn: string;
  moves?: string; // Liste des coups (Lichess fournit directement, Chess.com nécessite le parsing PGN)
  white: {
    username: string;
    rating: number;
    result: string; // 'win', 'loss', 'draw', 'resigned', 'mate', etc.
  };
  black: {
    username: string;
    rating: number;
    result: string;
  };
  timeClass: string; // 'bullet', 'blitz', 'rapid', 'daily'
  rated: boolean;
  openingName?: string;
  eco?: string;
  createdAt: number; // Timestamp Unix en ms
}

/**
 * Service pour récupérer l'historique des parties depuis Chess.com et Lichess
 */
export class ChessApiService {
  /**
   * Récupère les 100 dernières parties d'un joueur sur Lichess
   */
  static async fetchLichessGames(username: string, limit: number = 100): Promise<ChessGame[]> {
    try {
      const url = `https://lichess.org/api/games/user/${encodeURIComponent(username)}`;
      const response = await axios.get(url, {
        params: {
          max: limit,
          opening: true,
          moves: true,
          clocks: false,
          evals: false
        },
        headers: {
          ...REQUEST_HEADERS,
          'Accept': 'application/x-ndjson'
        }
      });

      const ndjsonText = response.data;
      if (!ndjsonText) return [];

      const lines = ndjsonText.split('\n');
      const games: ChessGame[] = [];

      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const rawGame = JSON.parse(line);
          const isWhite = rawGame.players.white.user?.id?.toLowerCase() === username.toLowerCase();
          const playerColor = isWhite ? 'white' : 'black';
          const opponentColor = isWhite ? 'black' : 'white';

          // Déterminer le résultat pour le joueur
          let whiteResult = 'draw';
          let blackResult = 'draw';
          if (rawGame.winner === 'white') {
            whiteResult = 'win';
            blackResult = rawGame.status || 'loss';
          } else if (rawGame.winner === 'black') {
            blackResult = 'win';
            whiteResult = rawGame.status || 'loss';
          } else {
            whiteResult = 'draw';
            blackResult = 'draw';
          }

          games.push({
            platform: 'lichess',
            id: rawGame.id,
            url: `https://lichess.org/${rawGame.id}`,
            pgn: rawGame.moves || '', // Lichess en NDJSON ne donne pas le PGN complet par défaut, mais la liste de coups
            moves: rawGame.moves,
            white: {
              username: rawGame.players.white.user?.name || 'Anonyme',
              rating: rawGame.players.white.rating || 1500,
              result: whiteResult
            },
            black: {
              username: rawGame.players.black.user?.name || 'Anonyme',
              rating: rawGame.players.black.rating || 1500,
              result: blackResult
            },
            timeClass: rawGame.speed || 'blitz',
            rated: rawGame.rated || false,
            openingName: rawGame.opening?.name,
            eco: rawGame.opening?.eco,
            createdAt: rawGame.createdAt
          });
        } catch (err) {
          // Ligne corrompue ou incomplète ignorée
        }
      }

      return games;
    } catch (error: any) {
      console.error(`Erreur de récupération Lichess pour ${username}:`, error.message);
      throw new Error(`Impossible de récupérer les parties Lichess : ${error.response?.data?.error || error.message}`);
    }
  }

  /**
   * Récupère les 100 dernières parties d'un joueur sur Chess.com (en remontant les archives mensuelles)
   */
  static async fetchChessComGames(username: string, limit: number = 100): Promise<ChessGame[]> {
    try {
      // 1. Récupérer la liste des archives mensuelles
      const archivesUrl = `https://api.chess.com/pub/player/${encodeURIComponent(username)}/games/archives`;
      const archivesResponse = await axios.get(archivesUrl, { headers: REQUEST_HEADERS });
      
      const archives: string[] = archivesResponse.data.archives || [];
      if (archives.length === 0) return [];

      // Trier les archives pour avoir les plus récentes en premier (ordre chronologique inverse)
      const reversedArchives = [...archives].reverse();
      let accumulatedGames: any[] = [];

      // 2. Parcourir les archives jusqu'à avoir assez de parties
      for (const archiveUrl of reversedArchives) {
        if (accumulatedGames.length >= limit) break;
        
        try {
          const gameResponse = await axios.get(archiveUrl, { headers: REQUEST_HEADERS });
          const monthlyGames = gameResponse.data.games || [];
          // Les parties d'une archive mensuelle sont chronologiques, on veut les plus récentes à la fin de notre liste
          // On les ajoute au début ou on concatène puis trie à la fin
          accumulatedGames = [...monthlyGames.reverse(), ...accumulatedGames];
        } catch (err: any) {
          console.warn(`Erreur lors de la lecture de l'archive Chess.com ${archiveUrl}:`, err.message);
        }
      }

      // Garder les 'limit' dernières parties
      const gamesToProcess = accumulatedGames.slice(0, limit);

      return gamesToProcess.map((rawGame: any) => {
        const isWhite = rawGame.white.username.toLowerCase() === username.toLowerCase();
        
        // Chess.com donne le résultat sous forme de code string (ex: 'win', 'resigned', 'repetition', etc.)
        // Si le résultat est 'win', c'est une victoire. Sinon, c'est une défaite ou un nul.
        const whiteResult = rawGame.white.result;
        const blackResult = rawGame.black.result;

        return {
          platform: 'chess.com',
          id: rawGame.url.split('/').pop() || Math.random().toString(),
          url: rawGame.url,
          pgn: rawGame.pgn || '',
          white: {
            username: rawGame.white.username,
            rating: rawGame.white.rating,
            result: whiteResult
          },
          black: {
            username: rawGame.black.username,
            rating: rawGame.black.rating,
            result: blackResult
          },
          timeClass: rawGame.time_class || 'blitz',
          rated: rawGame.rated || false,
          createdAt: rawGame.end_time ? rawGame.end_time * 1000 : Date.now() // end_time est en secondes
        };
      });

    } catch (error: any) {
      console.error(`Erreur de récupération Chess.com pour ${username}:`, error.message);
      throw new Error(`Impossible de récupérer les parties Chess.com : ${error.response?.data?.message || error.message}`);
    }
  }
}
