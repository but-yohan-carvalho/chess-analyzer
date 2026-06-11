import { AnalysisSummary, OpeningStats } from './analyzer';

export interface CoachingTip {
  title: string;
  description: string;
  actionableTip: string;
}

export interface CoachingReport {
  summary: string;
  strengths: string[];
  weaknesses: string[];
  recommendations: CoachingTip[];
  openingsAdvice: {
    white: string;
    black: string;
  };
}

export class ChessCoachingEngine {
  /**
   * Génère un rapport de coaching complet en français basé sur le résumé d'analyse
   */
  static generateReport(summary: AnalysisSummary): CoachingReport {
    const strengths: string[] = [];
    const weaknesses: string[] = [];
    const recommendations: CoachingTip[] = [];
    
    const whiteWinRate = summary.byColor.white.winRate;
    const blackWinRate = summary.byColor.black.winRate;
    const totalLosses = summary.losses;
    
    const timeoutRate = totalLosses > 0 ? Math.round((summary.defeatReasons.timeout / totalLosses) * 100) : 0;
    const mateRate = totalLosses > 0 ? Math.round((summary.defeatReasons.mate / totalLosses) * 100) : 0;
    const resignRate = totalLosses > 0 ? Math.round((summary.defeatReasons.resign / totalLosses) * 100) : 0;
    const earlyLossRate = totalLosses > 0 ? Math.round((summary.earlyLosses / totalLosses) * 100) : 0;

    // --- 1. ÉVALUATION DES FORCES ---
    if (summary.winRate >= 52) {
      strengths.push(`Excellent niveau global avec un taux de victoire de ${summary.winRate}%, ce qui démontre une nette supériorité sur vos adversaires récents.`);
    } else if (summary.winRate >= 48) {
      strengths.push(`Profil équilibré et combatif avec un taux de victoire de ${summary.winRate}%, vous jouez à votre juste niveau.`);
    }

    if (whiteWinRate >= 55) {
      strengths.push(`Forte efficacité avec les Blancs (${whiteWinRate}% de victoires). Vous savez exploiter l'avantage du premier coup et mener l'initiative de la partie.`);
    }
    
    if (blackWinRate >= 50) {
      strengths.push(`Excellente résilience avec les Noirs (${blackWinRate}% de victoires). Gagner autant avec les Noirs est une grande force, révélant de bonnes capacités défensives et de contre-attaque.`);
    }

    if (summary.averageMoves >= 35) {
      strengths.push(`Endurance tactique : Vos parties durent en moyenne ${summary.averageMoves} coups. Cela montre que vous êtes à l'aise dans les phases de milieu de jeu tardif et de finale.`);
    }

    if (earlyLossRate <= 8 && totalLosses > 0) {
      strengths.push(`Solidité dans l'ouverture : Très peu de vos défaites surviennent prématurément (moins de 15 coups). Vous évitez efficacement les pièges de début.`);
    }

    if (strengths.length === 0) {
      strengths.push("Volonté de fer : Vous complétez vos parties et accumulez de l'expérience, base essentielle pour toute progression.");
    }

    // --- 2. ÉVALUATION DES FAIBLESSES ---
    if (whiteWinRate < 45 && summary.byColor.white.total > 10) {
      weaknesses.push(`Sous-performance avec les Blancs (${whiteWinRate}% de victoires). Vous ne parvenez pas assez à imposer votre rythme lorsque vous avez le premier coup.`);
    }

    if (blackWinRate < 40 && summary.byColor.black.total > 10) {
      weaknesses.push(`Vulnérabilité avec les Noirs (${blackWinRate}% de victoires). Vous subissez trop le jeu adverse et manquez de contre-jeu satisfaisant.`);
    }

    if (timeoutRate >= 20) {
      weaknesses.push(`Gestion du temps défaillante : ${timeoutRate}% de vos défaites sont dues à la pendule. Vous réfléchissez trop dans des positions qui demanderaient plus de spontanéité.`);
    }

    if (earlyLossRate >= 15) {
      weaknesses.push(`Sensibilité tactique précoce : ${earlyLossRate}% de vos défaites ont lieu en moins de 15 coups (gaffes majeures dans l'ouverture).`);
    }

    if (mateRate >= 40) {
      weaknesses.push(`Manque de vigilance pour la sécurité du Roi : ${mateRate}% de vos défaites se terminent par un échec et mat direct. Vous manquez parfois les réseaux de mat adverses.`);
    }

    if (weaknesses.length === 0) {
      weaknesses.push("Pas de faille statistique majeure flagrante. Votre progression passera par le perfectionnement général de vos calculs de variantes.");
    }

    // --- 3. RECOMMANDATIONS ET CONSEILS PRATIQUES ---
    // Conseil Gestion du Temps
    if (timeoutRate >= 20) {
      recommendations.push({
        title: "Optimiser la gestion de la pendule",
        description: "Vous perdez trop souvent sur des positions gagnantes ou jouables par manque de temps. C'est un problème classique de prise de décision.",
        actionableTip: "Privilégiez les cadences avec incrément (ex: 3+2 ou 5+3 secondes par coup) afin de toujours disposer d'un sursis en finale. Forcez-vous à jouer plus vite les coups forcés ou évidents."
      });
    }

    // Conseil Gaffes et Tactiques rapides
    if (earlyLossRate >= 15 || mateRate >= 40) {
      recommendations.push({
        title: "Instaurer une 'check-list' de sécurité",
        description: "Vos défaites rapides ou par mat direct indiquent des gaffes tactiques non détectées provoquées par des coups impulsifs.",
        actionableTip: "Avant chaque coup, posez-vous systématiquement trois questions : Que menace mon adversaire avec son dernier coup ? Quel est son plan ? Mon roi ou mes pièces sont-ils en prise après mon coup prévu ?"
      });
    }

    // Déséquilibre Blancs / Noirs
    if (blackWinRate < 40 && summary.byColor.black.total > 10) {
      recommendations.push({
        title: "Sécuriser le répertoire avec les Noirs",
        description: "Vos résultats avec les Noirs freinent votre progression. Il vous faut un système simple et solide pour égaliser rapidement.",
        actionableTip: "Apprenez une défense unique et structurée contre 1.e4 (comme la Défense Caro-Kann, très solide) et contre 1.d4 (comme le Gambit Dame Décliné ou la Défense Slave). Évitez les lignes trop tranchantes pour le moment."
      });
    }

    if (whiteWinRate < 45 && summary.byColor.white.total > 10) {
      recommendations.push({
        title: "Imposer l'initiative avec les Blancs",
        description: "Vos ouvertures avec les Blancs manquent d'agressivité ou de clarté stratégique, ce qui permet à l'adversaire de s'installer confortablement.",
        actionableTip: "Choisissez une ouverture blanche agressive mais saine (comme la Partie Italienne ou le Gambit Dame) et étudiez les 5 premiers coups des variantes principales pour savoir où placer vos pièces."
      });
    }

    // Recommandation générale par défaut
    if (recommendations.length < 2) {
      recommendations.push({
        title: "Entraînement tactique quotidien",
        description: "La tactique représente plus de 80% des décisions à votre niveau. L'amélioration du calcul brut est le moyen le plus rapide de gagner des points Elo.",
        actionableTip: "Faites 5 à 10 exercices de tactique par jour sur Lichess ou Chess.com en prenant le temps de calculer toute la variante dans votre tête avant de bouger la première pièce."
      });
    }

    // --- 4. CONSEILS D'OUVERTURE PERSONNALISÉS ---
    const openingsAdvice = this.generateOpeningsAdvice(summary);

    // --- 5. RÉSUMÉ DE SYNTHÈSE (SUMMARY TEXT) ---
    let summaryText = "";
    if (summary.winRate >= 53) {
      summaryText = `Félicitations pour vos performances ! Votre profil témoigne d'un jeu solide avec un taux de réussite de ${summary.winRate}%. `;
      if (whiteWinRate > blackWinRate + 10) {
        summaryText += "Vous tirez grandement profit des pièces blanches, mais un travail de stabilisation avec les Noirs consolidera votre classement.";
      } else {
        summaryText += "Votre répartition des victoires montre une bonne polyvalence que peu de joueurs possèdent à ce niveau.";
      }
    } else if (summary.winRate >= 47) {
      summaryText = `Votre profil est stable avec un taux de victoire de ${summary.winRate}%. Vous livrez de belles batailles. `;
      if (timeoutRate >= 20) {
        summaryText += "Votre principal frein n'est pas votre vision du jeu, mais votre gestion du temps. En accélérant votre prise de décision, vous convertirez plus de parties.";
      } else if (earlyLossRate >= 15) {
        summaryText += "Quelques erreurs d'inattention dans l'ouverture plombent vos statistiques. Un focus sur la rigueur tactique au début de la partie vous fera franchir un cap.";
      } else {
        summaryText += "Pour passer au palier supérieur, il s'agira d'approfondir votre compréhension positionnelle et d'affiner votre répertoire d'ouvertures.";
      }
    } else {
      summaryText = `Vous traversez une phase plus difficile avec un taux de victoire de ${summary.winRate}%. C'est tout à fait normal et propice à l'apprentissage. `;
      if (earlyLossRate >= 15) {
        summaryText += "Une grande partie de vos défaites provient de gaffes dans l'ouverture. En sécurisant vos premiers coups, vous éviterez de jouer des parties déjà compromises.";
      } else {
        summaryText += "Concentrez-vous sur la sécurité du Roi et la résolution de tactiques simples. La régularité défensive est votre meilleure clé de progression.";
      }
    }

    return {
      summary: summaryText,
      strengths,
      weaknesses,
      recommendations,
      openingsAdvice
    };
  }

  /**
   * Analyse les ouvertures jouées pour recommander des actions spécifiques
   */
  private static generateOpeningsAdvice(summary: AnalysisSummary): { white: string; black: string } {
    let whiteAdvice = "Aucune ouverture blanche significative n'a été détectée dans vos 100 dernières parties.";
    let blackAdvice = "Aucune ouverture noire significative n'a été détectée dans vos 100 dernières parties.";

    // Blancs
    const whiteOpenings = Object.entries(summary.openings.white)
      .sort((a, b) => b[1].played - a[1].played); // Trier par fréquence d'utilisation

    if (whiteOpenings.length > 0) {
      const [favoriteWhite, stats] = whiteOpenings[0];
      const winRate = stats.winRate;
      
      const cleanName = favoriteWhite.split(' - ').pop() || favoriteWhite;

      if (winRate >= 55) {
        whiteAdvice = `Votre ouverture blanche favorite est **${cleanName}** (${stats.played} parties). Elle vous réussit extrêmement bien avec **${winRate}%** de victoires. Continuez à l'utiliser et cherchez à explorer des variantes plus pointues pour consolider vos acquis.`;
      } else if (winRate >= 45) {
        whiteAdvice = `Vous jouez régulièrement **${cleanName}** avec les Blancs (${stats.played} parties, **${winRate}%** de victoires). Les résultats sont corrects mais perfectibles. Essayez de réviser les plans typiques du milieu de jeu associés à cette structure.`;
      } else {
        whiteAdvice = `Vous tentez souvent **${cleanName}** (${stats.played} parties) mais votre réussite y est faible (**${winRate}%** de victoires). Il se peut que vous commettiez une imprécision récurrente dans les premiers coups. Pensez à réétudier les lignes de base ou à basculer vers un système plus intuitif.`;
      }

      // Si une autre ouverture blanche a un excellent winrate mais moins jouée
      const efficientWhite = whiteOpenings.find(([_, s]) => s.played >= 3 && s.winRate >= 60);
      if (efficientWhite && efficientWhite[0] !== favoriteWhite) {
        const cleanEffName = efficientWhite[0].split(' - ').pop() || efficientWhite[0];
        whiteAdvice += ` Notez également que vous avez une excellente réussite avec **${cleanEffName}** (${efficientWhite[1].winRate}% sur ${efficientWhite[1].played} parties), une piste intéressante à creuser !`;
      }
    }

    // Noirs
    const blackOpenings = Object.entries(summary.openings.black)
      .sort((a, b) => b[1].played - a[1].played);

    if (blackOpenings.length > 0) {
      const [favoriteBlack, stats] = blackOpenings[0];
      const winRate = stats.winRate;
      
      const cleanName = favoriteBlack.split(' - ').pop() || favoriteBlack;

      if (winRate >= 50) {
        blackAdvice = `Avec les Noirs, vous répondez souvent par **${cleanName}** (${stats.played} parties) avec une belle efficacité de **${winRate}%** de victoires. C'est une excellente arme défensive dans votre répertoire.`;
      } else if (winRate >= 40) {
        blackAdvice = `Votre réponse noire privilégiée est **${cleanName}** (${stats.played} parties, **${winRate}%** de victoires). Vous obtenez des résultats mitigés. Pensez à regarder des vidéos explicatives sur les thèmes stratégiques majeurs de cette ouverture.`;
      } else {
        blackAdvice = `Vous jouez **${cleanName}** (${stats.played} parties) avec les Noirs, mais votre taux de réussite est très bas (**${winRate}%**). Les Noirs subissent peut-être trop tôt. Nous vous suggérons d'étudier des alternatives plus compactes et sécurisantes (comme la Défense Caro-Kann ou la Française).`;
      }

      // Si une autre ouverture noire a un excellent winrate
      const efficientBlack = blackOpenings.find(([_, s]) => s.played >= 3 && s.winRate >= 55);
      if (efficientBlack && efficientBlack[0] !== favoriteBlack) {
        const cleanEffName = efficientBlack[0].split(' - ').pop() || efficientBlack[0];
        blackAdvice += ` De plus, votre taux de victoire avec **${cleanEffName}** est très encourageant (${efficientBlack[1].winRate}% sur ${efficientBlack[1].played} parties).`;
      }
    }

    return {
      white: whiteAdvice,
      black: blackAdvice
    };
  }
}
