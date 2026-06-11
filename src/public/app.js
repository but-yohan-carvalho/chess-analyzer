document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('analyzerForm');
  const submitBtn = document.getElementById('submitBtn');
  const usernameInput = document.getElementById('username');
  
  const loadingSection = document.getElementById('loadingSection');
  const loadingStatusText = document.getElementById('loadingStatusText');
  const errorSection = document.getElementById('errorSection');
  const errorText = document.getElementById('errorText');
  const reportSection = document.getElementById('reportSection');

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
});
