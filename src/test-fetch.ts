import { ChessApiService } from './services/chessApi';
import { ChessAnalyzer } from './services/analyzer';
import { ChessCoachingEngine } from './services/coaching';

async function runTest() {
  console.log("==================================================");
  console.log(" Début du test CLI de récupération et d'analyse ");
  console.log("==================================================");
  
  // 1. Test de récupération Lichess (Magnus Carlsen)
  const lichessUser = "DrNykterstein";
  console.log(`\n1. Récupération des 10 dernières parties Lichess pour '${lichessUser}'...`);
  try {
    const games = await ChessApiService.fetchLichessGames(lichessUser, 10);
    console.log(`   [Succès] ${games.length} parties récupérées.`);
    if (games.length > 0) {
      console.log(`   Première partie : Blancs (${games[0].white.username}) vs Noirs (${games[0].black.username})`);
      const summary = ChessAnalyzer.analyzeGames(lichessUser, games, 'lichess');
      console.log(`   Taux de victoire global analysé : ${summary.winRate}%`);
      const coaching = ChessCoachingEngine.generateReport(summary);
      console.log(`   Coaching - Résumé : ${coaching.summary}`);
    }
  } catch (e: any) {
    console.error(`   [Erreur Lichess]`, e.message);
  }

  // 2. Test de récupération Chess.com (Hikaru Nakamura)
  const chessComUser = "Hikaru";
  console.log(`\n2. Récupération des 10 dernières parties Chess.com pour '${chessComUser}'...`);
  try {
    const games = await ChessApiService.fetchChessComGames(chessComUser, 10);
    console.log(`   [Succès] ${games.length} parties récupérées.`);
    if (games.length > 0) {
      console.log(`   Première partie : Blancs (${games[0].white.username}) vs Noirs (${games[0].black.username})`);
      const summary = ChessAnalyzer.analyzeGames(chessComUser, games, 'chess.com');
      console.log(`   Taux de victoire global analysé : ${summary.winRate}%`);
      const coaching = ChessCoachingEngine.generateReport(summary);
      console.log(`   Coaching - Résumé : ${coaching.summary}`);
    }
  } catch (e: any) {
    console.error(`   [Erreur Chess.com]`, e.message);
  }
  
  console.log("\n==================================================");
  console.log(" Fin du test CLI de récupération et d'analyse ");
  console.log("==================================================");
}

runTest();
