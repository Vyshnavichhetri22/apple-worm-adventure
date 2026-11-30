import { useState, useEffect, useMemo } from 'react';
import { GAME_NAME } from '../config/gameConfig.js';
import levelService from '../services/levelService.js';
import audioManager from '../utils/audioManager.js';
import WorldSection from '../components/levels/WorldSection.jsx';
import LevelMapTopBar from '../components/levels/LevelMapTopBar.jsx';
import '../components/levels/LevelMap.css';

/**
 * The 5 Themed Worlds of Apple Worm Adventure.
 * Partitions the 50 hand-crafted puzzles into distinct thematic adventure zones.
 */
const WORLDS = [
  {
    id: 'world-1',
    worldNumber: 1,
    name: 'Emerald Orchard',
    difficulty: 'tutorial',
    themeClass: 'theme-emerald-orchard',
    icon: '🍏',
    description: 'Gentle puzzle orchards, sunlit vines, and fresh beginnings.',
    levelRange: 'Levels 1–10',
    minLevel: 1,
    maxLevel: 10,
    decorations: ['🌿', '🍎', '🌱'],
  },
  {
    id: 'world-2',
    worldNumber: 2,
    name: 'Boulder Canyon',
    difficulty: 'easy',
    themeClass: 'theme-boulder-canyon',
    icon: '🪨',
    description: 'Heavy stone pushing, desert ravines, and bridge construction.',
    levelRange: 'Levels 11–20',
    minLevel: 11,
    maxLevel: 20,
    decorations: ['🏜️', '🧱', '🌵'],
  },
  {
    id: 'world-3',
    worldNumber: 3,
    name: 'Bramble Grotto',
    difficulty: 'medium',
    themeClass: 'theme-bramble-grotto',
    icon: '🍄',
    description: 'Bioluminescent caverns, razor-sharp spike hazards, and treacherous gaps.',
    levelRange: 'Levels 21–30',
    minLevel: 21,
    maxLevel: 30,
    decorations: ['⚡', '🔮', '🕸️'],
  },
  {
    id: 'world-4',
    worldNumber: 4,
    name: 'Clockwork Ruins',
    difficulty: 'hard',
    themeClass: 'theme-clockwork-ruins',
    icon: '⚙️',
    description: 'Ancient mechanical patrol blocks, keys, gates, and rhythmic timing.',
    levelRange: 'Levels 31–40',
    minLevel: 31,
    maxLevel: 40,
    decorations: ['🗝️', '🕰️', '🏛️'],
  },
  {
    id: 'world-5',
    worldNumber: 5,
    name: 'Cosmic Nexus',
    difficulty: 'expert',
    themeClass: 'theme-cosmic-nexus',
    icon: '🌌',
    description: 'Interdimensional portals, wormhole anomalies, and deep space master puzzles.',
    levelRange: 'Levels 41–50',
    minLevel: 41,
    maxLevel: 50,
    decorations: ['🌀', '✨', '🪐'],
  },
];

/**
 * Derives a human-readable objective string from authoritative backend fields.
 */
function formatObjective(objective, targetValue) {
  if (!objective) return 'Reach the Exit Portal';

  switch (objective) {
    case 'eat_all_apples':
      return 'Eat All Apples & Reach Portal';
    case 'reach_portal':
      return 'Reach the Exit Portal';
    case 'collect_keys':
      return 'Collect Keys to Open Gate';
    case 'collect_apple_count':
      return targetValue ? `Collect at least ${targetValue} Apples` : 'Collect Target Apples';
    case 'reach_length':
      return targetValue ? `Grow Worm to Length ${targetValue}` : 'Grow to Target Length';
    case 'limited_moves':
      return targetValue ? `Reach Portal in ≤ ${targetValue} Moves` : 'Complete in Limited Moves';
    case 'perfect_route':
      return 'Reach Portal via Optimal Route';
    default:
      return String(objective)
        .split('_')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
  }
}

export function LevelSelectionPage({ onNavigate, onStartGame }) {
  const [levels, setLevels] = useState([]);
  const [progress, setProgress] = useState(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState('ALL');
  const [activeWorldId, setActiveWorldId] = useState('world-1');

  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  // Selected level details modal state
  const [inspectedLevel, setInspectedLevel] = useState(null);
  const [isStartingSession, setIsStartingSession] = useState(false);
  const [startError, setStartError] = useState('');
  const [isMuted, setIsMuted] = useState(audioManager.isMuted());

  const handleToggleMute = () => {
    const next = audioManager.toggleMute();
    setIsMuted(next);
  };

  // Start peaceful adventure map ambience on first user interaction; clean up on unmount
  useEffect(() => {
    if (audioManager.hasUserInteracted && !audioManager.isMuted()) {
      audioManager.startMusic('adventure_map');
    } else {
      const handleFirstInteraction = () => {
        audioManager.initContext();
        if (!audioManager.isMuted()) {
          audioManager.startMusic('adventure_map');
        }
        window.removeEventListener('pointerdown', handleFirstInteraction);
        window.removeEventListener('keydown', handleFirstInteraction);
      };
      window.addEventListener('pointerdown', handleFirstInteraction, { once: true });
      window.addEventListener('keydown', handleFirstInteraction, { once: true });
      return () => {
        window.removeEventListener('pointerdown', handleFirstInteraction);
        window.removeEventListener('keydown', handleFirstInteraction);
        audioManager.stopMusic();
      };
    }

    return () => {
      audioManager.stopMusic();
    };
  }, []);

  // Fetch levels and player progress concurrently
  const loadData = async () => {
    setIsLoading(true);
    setFetchError('');
    try {
      const [levelsRes, progressRes] = await Promise.all([
        levelService.getPublishedLevels(),
        levelService.getPlayerProgress(),
      ]);

      if (levelsRes && levelsRes.success && Array.isArray(levelsRes.data)) {
        setLevels(levelsRes.data);
      } else {
        throw new Error('Failed to retrieve level manifest from backend.');
      }

      if (progressRes && progressRes.success && progressRes.data) {
        setProgress(progressRes.data);
      }
    } catch (err) {
      setFetchError(err.message || 'Unable to connect to the game server.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Map completed level records using authoritative PlayerProgress field names
  const completedMap = useMemo(() => {
    const map = new Map();
    if (progress && Array.isArray(progress.completedLevels)) {
      progress.completedLevels.forEach((rec) => {
        map.set(rec.levelNumber, rec);
      });
    }
    return map;
  }, [progress]);

  // Determine unlock state using backend progression logic
  const checkIsUnlocked = (levelNum) => {
    if (levelNum === 1) return true;
    if (progress?.highestUnlockedLevel && levelNum <= progress.highestUnlockedLevel) {
      return true;
    }
    return completedMap.has(levelNum - 1);
  };

  // Filter levels by difficulty category
  const filteredLevels = useMemo(() => {
    if (selectedDifficulty === 'ALL') {
      return levels;
    }
    return levels.filter((lvl) => lvl.difficulty === selectedDifficulty);
  }, [levels, selectedDifficulty]);

  // Handle card click with accessible locked feedback
  const handleSelectLevel = (level, isUnlocked) => {
    if (!isUnlocked) {
      setStartError(`Level ${level.levelNumber} is locked. Complete Level ${level.levelNumber - 1} first.`);
      return;
    }
    setStartError('');
    setInspectedLevel(level);
  };

  // Handle initiating a session via POST /api/games/start
  const handleStartSession = async (level) => {
    if (isStartingSession) return;
    setIsStartingSession(true);
    setStartError('');

    try {
      const response = await levelService.startLevelSession(level.levelNumber);
      if (response && response.success && response.data) {
        audioManager.stopMusic();
        setInspectedLevel(null);
        onStartGame(response.data, level);
      } else {
        throw new Error(response.message || 'Failed to start game session.');
      }
    } catch (err) {
      setStartError(err.message || 'Error initiating game session.');
    } finally {
      setIsStartingSession(false);
    }
  };

  const totalLevelsCount = levels.length;
  const completedCount = completedMap.size;
  const totalStarsEarned = progress?.totalStars || 0;
  const highestUnlocked = progress?.highestUnlockedLevel || 1;

  // Jump to specific world section and ensure it is visible
  const handleJumpToWorld = (world) => {
    setActiveWorldId(world.id);
    if (selectedDifficulty !== 'ALL' && selectedDifficulty !== world.difficulty) {
      setSelectedDifficulty('ALL');
    }
    setTimeout(() => {
      const el = document.getElementById(world.id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 50);
  };

  // Partition filtered levels by world
  const visibleWorlds = useMemo(() => {
    return WORLDS.map((world) => {
      const worldLevels = filteredLevels.filter(
        (lvl) => lvl.levelNumber >= world.minLevel && lvl.levelNumber <= world.maxLevel
      );
      return {
        ...world,
        levels: worldLevels,
      };
    }).filter((world) => world.levels.length > 0);
  }, [filteredLevels]);

  // Star threshold values from backend (supports threeStar/threeStars schema)
  const threeStarGoal =
    inspectedLevel?.starThresholds?.threeStar ?? inspectedLevel?.starThresholds?.threeStars;
  const twoStarGoal =
    inspectedLevel?.starThresholds?.twoStar ?? inspectedLevel?.starThresholds?.twoStars;
  const oneStarGoal =
    inspectedLevel?.starThresholds?.oneStar ?? inspectedLevel?.starThresholds?.oneStars;

  return (
    <div className="level-map-container">
      {/* Polished Adventure Map Topbar HUD */}
      <LevelMapTopBar
        onNavigate={onNavigate}
        totalLevelsCount={totalLevelsCount}
        completedCount={completedCount}
        totalStarsEarned={totalStarsEarned}
        highestUnlocked={highestUnlocked}
        isLoading={isLoading}
        selectedDifficulty={selectedDifficulty}
        onSelectDifficulty={setSelectedDifficulty}
        worlds={WORLDS}
        activeWorldId={activeWorldId}
        onJumpToWorld={handleJumpToWorld}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
      />

      {/* Global alert for locked level attempt or connection issue */}
      {startError && !inspectedLevel && (
        <div className="alert alert-error" role="alert">
          <span>⚠️ {startError}</span>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="levels-loading-state" role="status">
          <div className="spinner-dot large"></div>
          <p>Loading adventure map from {GAME_NAME} server...</p>
        </div>
      )}

      {/* Error State with Retry Button */}
      {fetchError && !isLoading && (
        <div className="levels-error-state" role="alert">
          <span className="error-icon">⚠️</span>
          <h3>Failed to Load Adventure Map</h3>
          <p>{fetchError}</p>
          <button type="button" className="btn btn-primary" onClick={loadData}>
            Retry Connection
          </button>
        </div>
      )}

      {/* Themed Worlds Adventure Map Stream */}
      {!isLoading && !fetchError && visibleWorlds.length > 0 && (
        <div className="adventure-worlds-stream">
          {visibleWorlds.map((world, index) => (
            <WorldSection
              key={world.id}
              world={world}
              levels={world.levels}
              completedMap={completedMap}
              checkIsUnlocked={checkIsUnlocked}
              highestUnlockedLevel={highestUnlocked}
              onSelectLevel={handleSelectLevel}
              isLastWorld={index === visibleWorlds.length - 1}
            />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !fetchError && visibleWorlds.length === 0 && (
        <div className="levels-empty-state">
          <p>No levels found matching category "{selectedDifficulty}".</p>
        </div>
      )}

      {/* Level Details & Launch Modal */}
      {inspectedLevel && (
        <div className="modal-backdrop" onClick={() => !isStartingSession && setInspectedLevel(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <span className={`diff-badge diff-${inspectedLevel.difficulty}`}>
                  {inspectedLevel.difficulty?.toUpperCase()}
                </span>
                <h2>{inspectedLevel.title || `Level ${inspectedLevel.levelNumber}`}</h2>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setInspectedLevel(null)}
                disabled={isStartingSession}
                title="Close level preview"
              >
                ✕
              </button>
            </div>

            <div className="modal-body">
              {startError && (
                <div className="alert alert-error">
                  <span>{startError}</span>
                </div>
              )}

              <div className="level-spec-grid">
                <div className="spec-item">
                  <span className="spec-label">Grid Dimensions</span>
                  <span className="spec-val">
                    {inspectedLevel.grid?.cols !== undefined && inspectedLevel.grid?.rows !== undefined
                      ? `${inspectedLevel.grid.cols} × ${inspectedLevel.grid.rows}`
                      : 'Not configured'}
                  </span>
                </div>
                <div className="spec-item">
                  <span className="spec-label">Move Limit</span>
                  <span className="spec-val">
                    {inspectedLevel.moveLimit !== undefined && inspectedLevel.moveLimit !== null
                      ? `${inspectedLevel.moveLimit} moves`
                      : 'Not configured'}
                  </span>
                </div>
                <div className="spec-item">
                  <span className="spec-label">Apples</span>
                  <span className="spec-val">
                    {Array.isArray(inspectedLevel.apples)
                      ? `${inspectedLevel.apples.length} apples`
                      : 'Not configured'}
                  </span>
                </div>
                <div className="spec-item spec-item-wide">
                  <span className="spec-label">Objective</span>
                  <span className="spec-val">
                    {formatObjective(inspectedLevel.objective, inspectedLevel.targetValue)}
                  </span>
                </div>
              </div>

              {/* Star Threshold Goals */}
              <div className="star-threshold-box">
                <h4>Star Thresholds:</h4>
                <div className="star-goal-row">
                  <span>
                    ★★★ 3 Stars:{' '}
                    {threeStarGoal !== undefined ? `≤ ${threeStarGoal} moves` : 'Not configured'}
                  </span>
                  <span>
                    ★★☆ 2 Stars:{' '}
                    {twoStarGoal !== undefined ? `≤ ${twoStarGoal} moves` : 'Not configured'}
                  </span>
                  <span>
                    ★☆☆ 1 Star:{' '}
                    {oneStarGoal !== undefined ? `≤ ${oneStarGoal} moves` : 'Complete the level'}
                  </span>
                </div>
              </div>

              {/* Personal Record from PlayerProgress */}
              {completedMap.has(inspectedLevel.levelNumber) && (
                <div className="personal-record-box">
                  <h4>Your Best Performance:</h4>
                  <p>
                    Stars: <strong>{completedMap.get(inspectedLevel.levelNumber).stars} ★</strong> | Fewest Moves:{' '}
                    <strong>{completedMap.get(inspectedLevel.levelNumber).leastMoves ?? 'N/A'}</strong> | High Score:{' '}
                    <strong>
                      {completedMap.get(inspectedLevel.levelNumber).highScore !== undefined
                        ? completedMap.get(inspectedLevel.levelNumber).highScore.toLocaleString()
                        : 'N/A'}
                    </strong>
                  </p>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setInspectedLevel(null)}
                disabled={isStartingSession}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary btn-play-modal"
                onClick={() => handleStartSession(inspectedLevel)}
                disabled={isStartingSession}
              >
                {isStartingSession ? 'Initiating Session...' : 'Play Level ▶'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default LevelSelectionPage;
