import { Chess } from 'https://cdn.jsdelivr.net/npm/chess.js@1.0.0-beta.6/+esm';
import { Chessboard } from 'https://cdn.jsdelivr.net/npm/cm-chessboard@8/src/Chessboard.js';

const FEN_START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const FEN_EMPTY = "8/8/8/8/8/8/8/8";

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('analyzerForm');
  const submitBtn = document.getElementById('submitBtn');
  const usernameInput = document.getElementById('username');
  
  const loadingSection = document.getElementById('loadingSection');
  const loadingStatusText = document.getElementById('loadingStatusText');
  const errorSection = document.getElementById('errorSection');
  const errorText = document.getElementById('errorText');
  const reportSection = document.getElementById('reportSection');

  // VARIABLES D'ÉTAT DU VISUALISEUR DE PARTIES
  let activeGamesList = [];
  let selectedGameIndex = -1;
  let activeBoardInstance = null;
  let activeHistory = [];
  let activeMoveIndex = -1;

  // Messages d'attente dynamiques pendant l'analyse
  const LOADING_MESSAGES = [
    "Connexion aux serveurs de jeu...",
    "Récupération de l'historique des dernières parties...",
    "Téléchargement des archives (cette étape prend quelques secondes)...",
    "Lecture et traitement des PGN...",
    "Reconstitution des coups avec chess.js...",
    "Identification des lignes d'ouvertures (codes ECO)...",
    "Analyse de la répartition des victoires et défaites...",
    "Détection des gaffes de début et des pertes au temps...",
    "Compilation des statistiques détaillées par couleur...",
    "Rédaction de votre fiche de coaching personnalisée..."
  ];

  let loadingInterval = null;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const username = usernameInput.value.trim();
    const platform = document.querySelector('input[name="platform"]:checked').value;

    if (!username) return;

    // Reset des sections
    errorSection.classList.add('hidden');
    reportSection.classList.add('hidden');
    loadingSection.classList.remove('hidden');
    submitBtn.disabled = true;

    // Lancer le défilement des messages de chargement
    let messageIndex = 0;
    loadingStatusText.textContent = LOADING_MESSAGES[0];
    
    if (loadingInterval) clearInterval(loadingInterval);
    loadingInterval = setInterval(() => {
      messageIndex = (messageIndex + 1) % LOADING_MESSAGES.length;
      loadingStatusText.textContent = LOADING_MESSAGES[messageIndex];
    }, 2500);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username, platform })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Une erreur est survenue lors de l'analyse.");
      }

      // Arrêt du chargement et affichage du rapport
      clearInterval(loadingInterval);
      loadingSection.classList.add('hidden');
      submitBtn.disabled = false;
      
      renderReport(data);

    } catch (err) {
      clearInterval(loadingInterval);
      loadingSection.classList.add('hidden');
      submitBtn.disabled = false;

      errorText.textContent = err.message;
      errorSection.classList.remove('hidden');
      console.error(err);
    }
  });

  /**
   * Injecte toutes les données d'analyse dans le DOM
   */
  function renderReport(data) {
    const summary = data.summary;
    const coaching = data.coaching;

    // 1. En-tête du rapport
    document.getElementById('reportUsername').textContent = summary.username;
    
    const platformBadge = document.getElementById('reportPlatform');
    platformBadge.textContent = summary.platform === 'lichess' ? 'Lichess' : 'Chess.com';
    platformBadge.style.color = summary.platform === 'lichess' ? '#3b82f6' : '#10b981';
    platformBadge.style.borderColor = summary.platform === 'lichess' ? 'rgba(59,130,246,0.3)' : 'rgba(16,185,129,0.3)';
    platformBadge.style.backgroundColor = summary.platform === 'lichess' ? 'rgba(59,130,246,0.05)' : 'rgba(16,185,129,0.05)';

    document.getElementById('reportGamesCount').textContent = `${summary.totalGames} parties analysées`;
    
    // Avatar
    const avatar = document.getElementById('playerAvatarLetter');
    avatar.textContent = summary.username.charAt(0);

    // Taux de victoire global (Jauge circulaire)
    const winrate = summary.winRate;
    const circlePath = document.getElementById('radialProgressPath');
    const percentText = document.getElementById('radialProgressPercent');
    
    // Ajuster le tracé du cercle SVG
    circlePath.setAttribute('stroke-dasharray', `${winrate}, 100`);
    percentText.textContent = `${winrate}%`;

    // 2. Grille de score globale
    document.getElementById('statsWins').textContent = summary.wins;
    document.getElementById('statsDraws').textContent = summary.draws;
    document.getElementById('statsLosses').textContent = summary.losses;

    // 3. Fiche de Coaching
    document.getElementById('coachingSummary').textContent = coaching.summary;

    // Remplir les forces
    const strengthsList = document.getElementById('coachingStrengthsList');
    strengthsList.innerHTML = '';
    coaching.strengths.forEach(strength => {
      const li = document.createElement('li');
      li.textContent = strength;
      strengthsList.appendChild(li);
    });

    // Remplir les faiblesses
    const weaknessesList = document.getElementById('coachingWeaknessesList');
    weaknessesList.innerHTML = '';
    coaching.weaknesses.forEach(weakness => {
      const li = document.createElement('li');
      li.textContent = weakness;
      weaknessesList.appendChild(li);
    });

    // 4. Cartes de recommandations et d'exercices
    const recsContainer = document.getElementById('coachingRecommendations');
    recsContainer.innerHTML = '';
    coaching.recommendations.forEach(rec => {
      const card = document.createElement('div');
      card.className = 'rec-card';
      card.innerHTML = `
        <div>
          <h4>🎯 ${rec.title}</h4>
          <p style="margin-top: 8px;">${rec.description}</p>
        </div>
        <div class="action-tip-box">
          <strong>Exercice pratique :</strong>
          <span>${rec.actionableTip}</span>
        </div>
      `;
      recsContainer.appendChild(card);
    });

    // 5. Comparaison par Couleur (Blancs vs Noirs)
    const white = summary.byColor.white;
    const black = summary.byColor.black;

    // Blancs
    document.getElementById('whiteGames').textContent = white.total;
    document.getElementById('whiteWinrate').textContent = `${white.winRate}%`;
    document.getElementById('whiteProgress').style.width = `${white.winRate}%`;
    document.getElementById('whiteWins').textContent = `${white.wins} V`;
    document.getElementById('whiteDraws').textContent = `${white.draws} N`;
    document.getElementById('whiteLosses').textContent = `${white.losses} D`;

    // Noirs
    document.getElementById('blackGames').textContent = black.total;
    document.getElementById('blackWinrate').textContent = `${black.winRate}%`;
    document.getElementById('blackProgress').style.width = `${black.winRate}%`;
    document.getElementById('blackWins').textContent = `${black.wins} V`;
    document.getElementById('blackDraws').textContent = `${black.draws} N`;
    document.getElementById('blackLosses').textContent = `${black.losses} D`;

    // 6. Conseils d'ouvertures
    document.getElementById('openingAdviceWhite').innerHTML = coaching.openingsAdvice.white;
    document.getElementById('openingAdviceBlack').innerHTML = coaching.openingsAdvice.black;

    // Listes d'ouvertures
    renderOpeningsList(summary.openings.white, summary.openings.black, 'bestOpeningsList', true);
    renderOpeningsList(summary.openings.white, summary.openings.black, 'worstOpeningsList', false);

    // 7. Tactique & Gestion de la pendule
    document.getElementById('statsAvgMoves').textContent = summary.averageMoves;
    
    // Gaffes
    const earlyLossesPct = summary.losses > 0 ? Math.round((summary.earlyLosses / summary.losses) * 100) : 0;
    document.getElementById('statsEarlyLosses').innerHTML = `${summary.earlyLosses} <span style="font-size: 0.85rem; font-weight: normal; color: var(--color-text-muted);">(${earlyLossesPct}%)</span>`;
    
    // Temps
    const timeoutLossesPct = summary.losses > 0 ? Math.round((summary.defeatReasons.timeout / summary.losses) * 100) : 0;
    document.getElementById('statsTimeoutLosses').innerHTML = `${summary.defeatReasons.timeout} <span style="font-size: 0.85rem; font-weight: normal; color: var(--color-text-muted);">(${timeoutLossesPct}%)</span>`;

    // Graphique des causes de défaite
    renderDefeatChart(summary);

    // Initialisation du visualiseur de parties
    activeGamesList = data.games || [];
    renderGamesList();
    if (activeGamesList.length > 0) {
      loadGame(0);
    } else {
      document.getElementById('activeGameHeader').textContent = "Aucune partie disponible";
      document.getElementById('gamesList').innerHTML = '<div style="color: var(--color-text-muted); text-align: center; padding: 20px;">Aucune partie trouvée.</div>';
      document.getElementById('movesList').innerHTML = '';
      if (activeBoardInstance) {
        activeBoardInstance.setPosition(FEN_EMPTY);
      }
    }

    // Révéler le rapport final
    reportSection.classList.remove('hidden');
    
    // Faire défiler la page jusqu'au rapport
    reportSection.scrollIntoView({ behavior: 'smooth' });
  }

  /**
   * Génère les listes des meilleures et moins bonnes ouvertures jouées
   */
  function renderOpeningsList(whiteOpenings, blackOpenings, listId, isBest) {
    const listElement = document.getElementById(listId);
    listElement.innerHTML = '';

    // Fusionner toutes les ouvertures (Blancs + Noirs) en une liste consolidée
    const allOpenings = [];
    
    // Traiter les ouvertures blanches
    Object.entries(whiteOpenings).forEach(([name, stats]) => {
      if (stats.played >= 2) { // Uniquement les ouvertures jouées au moins 2 fois pour plus de pertinence
        allOpenings.push({ name, color: 'Blancs', ...stats });
      }
    });

    // Traiter les ouvertures noires
    Object.entries(blackOpenings).forEach(([name, stats]) => {
      if (stats.played >= 2) {
        allOpenings.push({ name, color: 'Noirs', ...stats });
      }
    });

    // Trier les ouvertures
    if (isBest) {
      // Les meilleures : taux de victoire le plus élevé
      allOpenings.sort((a, b) => b.winRate - a.winRate || b.played - a.played);
    } else {
      // Les moins bonnes : taux de victoire le plus bas
      allOpenings.sort((a, b) => a.winRate - b.winRate || b.played - a.played);
    }

    // Garder les 4 plus significatives
    const openingsToShow = allOpenings.slice(0, 4);

    if (openingsToShow.length === 0) {
      const li = document.createElement('li');
      li.className = 'opening-item';
      li.innerHTML = `<span class="opening-name" style="color: var(--color-text-muted);">Pas assez de parties jouées répétitivement.</span>`;
      listElement.appendChild(li);
      return;
    }

    openingsToShow.forEach(op => {
      const li = document.createElement('li');
      li.className = 'opening-item';
      
      const cleanName = op.name.split(' - ').pop() || op.name;
      const pieceSymbol = op.color === 'Blancs' ? '♔' : '♚';
      const pctClass = isBest ? 'best-percent' : 'worst-percent';

      li.innerHTML = `
        <div class="opening-meta">
          <span class="opening-name" title="${cleanName}">${pieceSymbol} ${cleanName}</span>
          <span class="opening-count">${op.played} parties jouées &bull; ${op.wins}V ${op.draws}N ${op.losses}D</span>
        </div>
        <div class="opening-percentage ${pctClass}">${op.winRate}%</div>
      `;
      listElement.appendChild(li);
    });
  }

  /**
   * Met à jour le graphique à barres horizontales des causes de défaites
   */
  function renderDefeatChart(summary) {
    const totalLosses = summary.losses;
    const reasons = summary.defeatReasons;

    const segments = {
      mate: document.querySelector('.segment-mate'),
      resign: document.querySelector('.segment-resign'),
      timeout: document.querySelector('.segment-timeout'),
      other: document.querySelector('.segment-other')
    };

    if (totalLosses === 0) {
      // Cacher le graphique si 0 défaites
      document.getElementById('defeatBarChart').style.display = 'none';
      return;
    }
    document.getElementById('defeatBarChart').style.display = 'flex';

    const matePct = Math.round((reasons.mate / totalLosses) * 100);
    const resignPct = Math.round((reasons.resign / totalLosses) * 100);
    const timeoutPct = Math.round((reasons.timeout / totalLosses) * 100);
    
    // Le reste est dans "autre" pour assurer un total de 100%
    const otherPct = 100 - (matePct + resignPct + timeoutPct);

    // Mettre à jour les largeurs et labels
    updateSegment(segments.mate, matePct, "Mat");
    updateSegment(segments.resign, resignPct, "Abandon");
    updateSegment(segments.timeout, timeoutPct, "Temps");
    updateSegment(segments.other, otherPct, "Autre");
  }

  function updateSegment(element, pct, label) {
    if (pct > 0) {
      element.style.width = `${pct}%`;
      element.style.display = 'flex';
      element.title = `${label} : ${pct}%`;
      element.querySelector('.label').textContent = pct >= 12 ? `${label}: ${pct}%` : `${pct}%`;
    } else {
      element.style.width = '0%';
      element.style.display = 'none';
    }
  }

  // EVENT LISTENERS POUR LA NAVIGATION DE L'ÉCHIQUIER
  document.getElementById('btnStart').addEventListener('click', () => {
    if (activeHistory.length === 0) return;
    activeMoveIndex = -1;
    updateBoardToActiveMove();
  });

  document.getElementById('btnPrev').addEventListener('click', () => {
    if (activeHistory.length === 0) return;
    if (activeMoveIndex >= 0) {
      activeMoveIndex--;
      updateBoardToActiveMove();
    }
  });

  document.getElementById('btnFlip').addEventListener('click', () => {
    if (!activeBoardInstance) return;
    const currentOrientation = activeBoardInstance.getOrientation();
    activeBoardInstance.setOrientation(currentOrientation === 'white' ? 'black' : 'white');
  });

  document.getElementById('btnNext').addEventListener('click', () => {
    if (activeHistory.length === 0) return;
    if (activeMoveIndex < activeHistory.length - 1) {
      activeMoveIndex++;
      updateBoardToActiveMove();
    }
  });

  document.getElementById('btnEnd').addEventListener('click', () => {
    if (activeHistory.length === 0) return;
    activeMoveIndex = activeHistory.length - 1;
    updateBoardToActiveMove();
  });

  // FONCTIONS DU VISUALISEUR
  function renderGamesList() {
    const listEl = document.getElementById('gamesList');
    listEl.innerHTML = '';

    activeGamesList.forEach((game, idx) => {
      const item = document.createElement('div');
      item.className = 'game-item';
      
      const userIsWhite = game.white.username.toLowerCase() === usernameInput.value.trim().toLowerCase();
      const opponent = userIsWhite ? game.black.username : game.white.username;
      const opponentRating = userIsWhite ? game.black.rating : game.white.rating;
      const playerResult = userIsWhite ? game.white.result : game.black.result;
      
      let outcomeClass = 'draw';
      let outcomeLetter = 'N';
      if (playerResult === 'win') {
        outcomeClass = 'win';
        outcomeLetter = 'V';
      } else if (
        playerResult === 'draw' || 
        playerResult === 'agreed' || 
        playerResult === 'stalemate' || 
        playerResult === 'repetition' || 
        playerResult === 'insufficient' || 
        playerResult === '50move'
      ) {
        outcomeClass = 'draw';
        outcomeLetter = 'N';
      } else {
        outcomeClass = 'loss';
        outcomeLetter = 'D';
      }

      const date = new Date(game.createdAt);
      const dateStr = date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: '2-digit' });
      const opening = game.openingName ? game.openingName.split(' - ').pop() : 'Ouverture inconnue';

      item.innerHTML = `
        <div class="game-item-meta">
          <div class="game-item-players" title="vs ${opponent}">vs ${opponent} (${opponentRating})</div>
          <div class="game-item-sub">${game.timeClass.toUpperCase()} &bull; ${dateStr} &bull; ${opening}</div>
        </div>
        <div class="game-item-outcome ${outcomeClass}">${outcomeLetter}</div>
      `;

      item.addEventListener('click', () => {
        loadGame(idx);
      });

      listEl.appendChild(item);
    });
  }

  function loadGame(gameIndex) {
    selectedGameIndex = gameIndex;
    const game = activeGamesList[gameIndex];
    if (!game) return;

    document.querySelectorAll('.game-item').forEach((item, idx) => {
      if (idx === gameIndex) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    const userIsWhite = game.white.username.toLowerCase() === usernameInput.value.trim().toLowerCase();
    const platform = game.platform === 'lichess' ? 'Lichess' : 'Chess.com';
    const activeHeader = document.getElementById('activeGameHeader');
    
    let outcomeText = "";
    const pResult = userIsWhite ? game.white.result : game.black.result;
    if (pResult === 'win') outcomeText = "Victoire";
    else if (pResult === 'draw' || pResult === 'agreed' || pResult === 'stalemate' || pResult === 'repetition' || pResult === 'insufficient' || pResult === '50move') outcomeText = "Nul";
    else outcomeText = "Défaite";

    activeHeader.innerHTML = `
      <div style="font-weight: 700; color: var(--color-text-primary); margin-bottom: 4px;">
        ${game.white.username} (${game.white.rating}) vs ${game.black.username} (${game.black.rating})
      </div>
      <div style="font-size: 0.85rem; color: var(--color-text-secondary);">
        Plateforme : ${platform} &bull; Résultat : <strong>${outcomeText}</strong> &bull; Ouverture : ${game.openingName || 'Inconnue'}
      </div>
    `;

    const chess = new Chess();
    activeHistory = [];
    activeMoveIndex = -1;

    let moves = [];
    if (game.platform === 'lichess' && game.moves) {
      moves = game.moves.split(' ');
    } else if (game.pgn) {
      try {
        chess.loadPgn(game.pgn);
        moves = chess.history();
      } catch (e) {
        if (game.moves) {
          moves = game.moves.split(' ');
        }
      }
    }

    chess.reset();
    for (let i = 0; i < moves.length; i++) {
      try {
        const moveObj = chess.move(moves[i]);
        activeHistory.push({
          fen: chess.fen(),
          san: moveObj.san,
          color: moveObj.color,
          num: Math.floor(i / 2) + 1
        });
      } catch (e) {
        console.error("Erreur de rejeu de coup:", moves[i], e);
        break;
      }
    }

    const playerIsWhite = game.white.username.toLowerCase() === usernameInput.value.trim().toLowerCase();
    const boardEl = document.getElementById('chessboard');
    
    if (!activeBoardInstance) {
      activeBoardInstance = new Chessboard(boardEl, {
        position: FEN_START,
        orientation: playerIsWhite ? "white" : "black",
        assetsUrl: "https://cdn.jsdelivr.net/npm/cm-chessboard@8/assets/"
      });
    } else {
      activeBoardInstance.setOrientation(playerIsWhite ? "white" : "black");
      activeBoardInstance.setPosition(FEN_START, false);
    }

    const movesListEl = document.getElementById('movesList');
    movesListEl.innerHTML = '';

    if (activeHistory.length === 0) {
      movesListEl.innerHTML = '<div style="color: var(--color-text-muted); font-style: italic;">Pas de coups enregistrés pour cette partie.</div>';
      return;
    }

    let currentTurnDiv = null;
    activeHistory.forEach((step, idx) => {
      if (step.color === 'w') {
        currentTurnDiv = document.createElement('div');
        currentTurnDiv.className = 'move-turn';
        
        const turnNum = document.createElement('span');
        turnNum.className = 'move-turn-num';
        turnNum.textContent = `${step.num}.`;
        currentTurnDiv.appendChild(turnNum);
        
        const whitePly = document.createElement('span');
        whitePly.className = 'move-ply';
        whitePly.textContent = step.san;
        whitePly.addEventListener('click', () => {
          activeMoveIndex = idx;
          updateBoardToActiveMove();
        });
        currentTurnDiv.appendChild(whitePly);
        movesListEl.appendChild(currentTurnDiv);
      } else {
        if (!currentTurnDiv) {
          currentTurnDiv = document.createElement('div');
          currentTurnDiv.className = 'move-turn';
          
          const turnNum = document.createElement('span');
          turnNum.className = 'move-turn-num';
          turnNum.textContent = `${step.num}...`;
          currentTurnDiv.appendChild(turnNum);
          
          const emptyWhite = document.createElement('span');
          emptyWhite.className = 'move-ply';
          emptyWhite.style.visibility = 'hidden';
          currentTurnDiv.appendChild(emptyWhite);
          movesListEl.appendChild(currentTurnDiv);
        }
        
        const blackPly = document.createElement('span');
        blackPly.className = 'move-ply';
        blackPly.textContent = step.san;
        blackPly.addEventListener('click', () => {
          activeMoveIndex = idx;
          updateBoardToActiveMove();
        });
        currentTurnDiv.appendChild(blackPly);
      }
    });

    activeMoveIndex = -1;
    updateBoardToActiveMove();
  }

  function updateBoardToActiveMove() {
    if (!activeBoardInstance) return;
    
    let fen = FEN_START;
    if (activeMoveIndex >= 0) {
      fen = activeHistory[activeMoveIndex].fen;
    }
    
    activeBoardInstance.setPosition(fen, true);
    
    document.querySelectorAll('.move-ply').forEach((el, idx) => {
      if (idx === activeMoveIndex) {
        el.classList.add('active');
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } else {
        el.classList.remove('active');
      }
    });
  }
});
