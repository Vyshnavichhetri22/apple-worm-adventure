/**
 * LevelNodeButton component (Stage 2 Enhanced).
 * Renders a tactile, circular mobile-game-style adventure map level node.
 * Features:
 * - 4 distinct visual states: Locked, Unlocked (Ready), Current (Active), and Completed
 * - Milestone level indicators (Levels 10, 20, 30, 40, 50) with golden laurel/crown emphasis
 * - Gentle floating caterpillar mascot and breathing glow on the current active level
 * - Infrequent, staggered star shimmer on completed nodes
 * - Semantic <button> ensuring full keyboard and screen reader accessibility
 */
export function LevelNodeButton({
  level,
  isUnlocked,
  isCompleted,
  isCurrent,
  completionRecord,
  onSelect,
}) {
  const levelTitle = level.title || `Level ${level.levelNumber}`;
  const difficulty = level.difficulty || 'easy';
  const starsEarned = completionRecord?.stars || 0;
  const leastMoves = completionRecord?.leastMoves;
  const highScore = completionRecord?.highScore;

  // Milestone boss / world boundary levels: 10, 20, 30, 40, 50
  const isMilestone = level.levelNumber % 10 === 0 || level.levelNumber === 50;

  const moveLimitText =
    level.moveLimit !== undefined && level.moveLimit !== null
      ? `${level.moveLimit} moves`
      : 'No move limit';

  const handleClick = () => {
    if (onSelect) {
      onSelect(level, isUnlocked);
    }
  };

  // Accessible labeling for screen readers with milestone emphasis
  const prefix = isMilestone ? `Milestone ` : '';
  const accessibleLabel = `${prefix}${levelTitle}, Difficulty: ${difficulty}. ${
    isCompleted
      ? `Completed with ${starsEarned} of 3 stars. Fewest moves: ${leastMoves ?? 'N/A'}. High score: ${
          highScore ?? 'N/A'
        }.`
      : isCurrent
      ? `Current available level! Move limit: ${moveLimitText}. Click to play.`
      : isUnlocked
      ? `Unlocked. Move limit: ${moveLimitText}. Click to play.`
      : `Locked. Complete Level ${level.levelNumber - 1} to unlock.`
  }`;

  // Determine state class
  let stateClass = 'locked';
  if (isCompleted) {
    stateClass = 'completed';
  } else if (isCurrent) {
    stateClass = 'current';
  } else if (isUnlocked) {
    stateClass = 'unlocked';
  }

  return (
    <div
      className={`level-node-wrapper state-${stateClass} ${
        isMilestone ? 'is-milestone-wrapper' : ''
      }`}
    >
      {/* Current Active Indicator Mascot Badge */}
      {isCurrent && (
        <div className="current-level-beacon-tag" aria-hidden="true">
          <span className="beacon-mascot">🐛</span>
          <span className="beacon-pulse-label">PLAY</span>
        </div>
      )}

      {/* Milestone Crown Indicator Badge for end-of-world levels */}
      {isMilestone && !isCurrent && (
        <div className="milestone-crown-tag" aria-hidden="true" title="Milestone Stage">
          <span className="crown-icon">👑</span>
        </div>
      )}

      <button
        type="button"
        className={`level-node-btn node-${stateClass} diff-${difficulty.toLowerCase()} ${
          isMilestone ? 'is-milestone-node' : ''
        }`}
        onClick={handleClick}
        aria-label={accessibleLabel}
        aria-disabled={!isUnlocked}
        title={accessibleLabel}
      >
        {/* Glowing Aura Ring for Current Node */}
        {isCurrent && <div className="node-glow-ring" aria-hidden="true" />}

        {/* Milestone Decorative Laurel Ring */}
        {isMilestone && <div className="milestone-ring-accent" aria-hidden="true" />}

        {/* Inner tactile button face */}
        <div className="node-inner-face">
          {isCompleted ? (
            <span className="node-number">{level.levelNumber}</span>
          ) : isCurrent ? (
            <span className="node-number">{level.levelNumber}</span>
          ) : isUnlocked ? (
            <span className="node-number">{level.levelNumber}</span>
          ) : (
            <div className="node-lock-content">
              <span className="node-lock-icon" aria-hidden="true">🔒</span>
              <span className="node-lock-number">#{level.levelNumber}</span>
            </div>
          )}
        </div>

        {/* 3D Gloss Highlight */}
        <div className="node-gloss-highlight" aria-hidden="true" />
      </button>

      {/* Earned Stars Badge for Completed Nodes with Staggered Shimmer */}
      {isCompleted && (
        <div className="node-stars-ribbon" aria-hidden="true">
          {[1, 2, 3].map((starIdx) => (
            <span
              key={starIdx}
              className={`ribbon-star ribbon-star-${starIdx} ${
                starIdx <= starsEarned ? 'earned' : 'empty'
              }`}
            >
              ★
            </span>
          ))}
        </div>
      )}

      {/* Mini info tag for unlocked unplayed levels */}
      {!isCompleted && isUnlocked && !isCurrent && (
        <div className="node-ready-pill" aria-hidden="true">
          Ready
        </div>
      )}
    </div>
  );
}

export default LevelNodeButton;
