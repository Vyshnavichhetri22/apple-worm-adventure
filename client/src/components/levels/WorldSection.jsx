import { useMemo } from 'react';
import LevelNodeButton from './LevelNodeButton.jsx';

/**
 * Zigzag alignment classes for winding adventure path.
 * Snakes back and forth across 5 horizontal anchor positions.
 */
const ZIGZAG_TRACK_CLASSES = [
  'track-pos-center',
  'track-pos-right',
  'track-pos-far-right',
  'track-pos-right',
  'track-pos-center',
  'track-pos-left',
  'track-pos-far-left',
  'track-pos-left',
  'track-pos-center',
  'track-pos-right',
];

/**
 * Structured Environmental Scenery Manifest for the 5 Worlds.
 * Decorative only; strictly non-blocking (pointer-events: none).
 */
const WORLD_SCENERY = {
  1: [
    { type: 'apple-tree', icon: '🌳', label: 'Orchard Tree', pos: 'top-left', anim: 'sway-slow' },
    { type: 'floating-leaf', icon: '🍃', label: 'Falling Leaf', pos: 'top-right', anim: 'leaf-float-1' },
    { type: 'apple-bunch', icon: '🍎', label: 'Crisp Apple', pos: 'mid-left', anim: 'pulse-subtle' },
    { type: 'blossom', icon: '🌸', label: 'Apple Blossom', pos: 'mid-right', anim: 'sway-gentle' },
    { type: 'grass', icon: '🌿', label: 'Wild Grass', pos: 'bot-left', anim: 'sway-slow' },
    { type: 'sprout', icon: '🌱', label: 'Sprout', pos: 'bot-right', anim: 'leaf-float-2' },
  ],
  2: [
    { type: 'boulder-stack', icon: '🪨', label: 'Canyon Boulder', pos: 'top-left', anim: 'static' },
    { type: 'desert-cactus', icon: '🌵', label: 'Saguaro', pos: 'top-right', anim: 'sway-slow' },
    { type: 'stone-slab', icon: '🧱', label: 'Sandstone Pillar', pos: 'mid-left', anim: 'static' },
    { type: 'dust-drift', icon: '🏜️', label: 'Desert Dune', pos: 'mid-right', anim: 'dust-drift' },
    { type: 'canyon-rock', icon: '⛰️', label: 'Red Rock Mesa', pos: 'bot-left', anim: 'static' },
    { type: 'dry-brush', icon: '🌾', label: 'Tumbleweed Brush', pos: 'bot-right', anim: 'sway-gentle' },
  ],
  3: [
    { type: 'crystal-cluster', icon: '💎', label: 'Amethyst Crystal', pos: 'top-left', anim: 'crystal-pulse' },
    { type: 'biolum-shroom', icon: '🍄', label: 'Glowing Shroom', pos: 'top-right', anim: 'glow-spore' },
    { type: 'spark-hazard', icon: '⚡', label: 'Spike Danger', pos: 'mid-left', anim: 'spark-flicker' },
    { type: 'crystal-orb', icon: '🔮', label: 'Void Orb', pos: 'mid-right', anim: 'orb-float' },
    { type: 'grotto-web', icon: '🕸️', label: 'Cavern Web', pos: 'bot-left', anim: 'static' },
    { type: 'cave-sparkle', icon: '✨', label: 'Cave Sparkle', pos: 'bot-right', anim: 'star-shimmer' },
  ],
  4: [
    { type: 'clockwork-gear-lg', icon: '⚙️', label: 'Brass Gear Large', pos: 'top-left', anim: 'gear-rotate-cw' },
    { type: 'ancient-pillar', icon: '🏛️', label: 'Stone Column', pos: 'top-right', anim: 'static' },
    { type: 'clockwork-gear-sm', icon: '⚙️', label: 'Bronze Gear Small', pos: 'mid-left', anim: 'gear-rotate-ccw' },
    { type: 'dungeon-key', icon: '🗝️', label: 'Mechanism Key', pos: 'mid-right', anim: 'key-hover' },
    { type: 'steampunk-clock', icon: '🕰️', label: 'Ancient Chronometer', pos: 'bot-left', anim: 'tick-pendulum' },
    { type: 'compass-dial', icon: '🧭', label: 'Brass Compass', pos: 'bot-right', anim: 'sway-gentle' },
  ],
  5: [
    { type: 'rift-portal', icon: '🌀', label: 'Wormhole Rift', pos: 'top-left', anim: 'portal-swirl' },
    { type: 'cosmic-star', icon: '⭐', label: 'Pulsar Star', pos: 'top-right', anim: 'star-shimmer' },
    { type: 'ringed-planet', icon: '🪐', label: 'Cosmic Sphere', pos: 'mid-left', anim: 'orb-float' },
    { type: 'starlight-cluster', icon: '✨', label: 'Nebula Starlight', pos: 'mid-right', anim: 'star-twinkle' },
    { type: 'deep-galaxy', icon: '🌌', label: 'Void Galaxy', pos: 'bot-left', anim: 'galaxy-drift' },
    { type: 'comet-spark', icon: '☄️', label: 'Stellar Fragment', pos: 'bot-right', anim: 'comet-glide' },
  ],
};

/**
 * WorldSection component (Stage 2 Enhanced).
 * Renders a themed adventure zone featuring:
 * - Themed world header with progression stats
 * - Rich atmospheric environmental scenery with subtle, GPU-accelerated CSS animations
 * - Polished winding/zigzag adventure path with progressive trail illumination
 * - Celebratory milestone gate divider between worlds
 */
export function WorldSection({
  world,
  levels,
  completedMap,
  checkIsUnlocked,
  highestUnlockedLevel,
  onSelectLevel,
  isLastWorld,
}) {
  // World progression metrics
  const { completedCount, worldStars, totalPossibleStars } = useMemo(() => {
    let completed = 0;
    let stars = 0;
    levels.forEach((lvl) => {
      const rec = completedMap.get(lvl.levelNumber);
      if (rec) {
        completed += 1;
        stars += rec.stars || 0;
      }
    });
    return {
      completedCount: completed,
      worldStars: stars,
      totalPossibleStars: levels.length * 3,
    };
  }, [levels, completedMap]);

  const isWorldUnlocked = levels.some((lvl) => checkIsUnlocked(lvl.levelNumber));
  const isWorldCompleted = levels.length > 0 && completedCount === levels.length;

  // Retrieve scenery items for this world (fallback to world.decorations if not matched)
  const sceneryItems = WORLD_SCENERY[world.worldNumber] || [];

  return (
    <section
      id={world.id}
      className={`world-section ${world.themeClass} ${isWorldUnlocked ? 'unlocked' : 'locked'} ${
        isWorldCompleted ? 'world-completed' : ''
      }`}
      aria-label={`${world.name} - ${world.levelRange}`}
    >
      {/* Themed World Header Banner */}
      <div className="world-header-card">
        <div className="world-header-main">
          <div className="world-badge-group">
            <span className="world-num-badge">WORLD {world.worldNumber}</span>
            <span className={`world-diff-pill diff-${world.difficulty.toLowerCase()}`}>
              {world.difficulty.toUpperCase()}
            </span>
            {isWorldCompleted && (
              <span className="world-mastered-badge">CONQUERED ★</span>
            )}
          </div>
          <h2 className="world-title">
            <span className="world-icon" aria-hidden="true">{world.icon}</span>
            {world.name}
          </h2>
          <p className="world-desc">{world.description}</p>
        </div>

        {/* World Stat Progression Pill */}
        <div className="world-stats-pill">
          <div className="world-stat-item">
            <span className="stat-label">Levels</span>
            <span className="stat-value">{completedCount}/{levels.length}</span>
          </div>
          <div className="world-stat-divider" />
          <div className="world-stat-item">
            <span className="stat-label">Stars</span>
            <span className="stat-value gold-text">★ {worldStars}/{totalPossibleStars}</span>
          </div>
        </div>
      </div>

      {/* Atmospheric Ambient World Backdrop with Subtle Environmental Scenery */}
      <div className="world-ambient-canvas">
        {/* Floating Environmental Scenery Props */}
        <div className="world-decorations" aria-hidden="true">
          {sceneryItems.map((item, idx) => (
            <span
              key={idx}
              className={`ambient-prop scenery-pos-${item.pos} anim-${item.anim}`}
              title={item.label}
            >
              {item.icon}
            </span>
          ))}
        </div>

        {/* Winding Zigzag Level Nodes Path */}
        <div className="world-path-track">
          {levels.map((lvl, index) => {
            const isUnlocked = checkIsUnlocked(lvl.levelNumber);
            const isCompleted = completedMap.has(lvl.levelNumber);
            const record = completedMap.get(lvl.levelNumber);

            // Current level is the highest unlocked level if not already completed, or exact match
            const isCurrent =
              isUnlocked &&
              !isCompleted &&
              (lvl.levelNumber === highestUnlockedLevel ||
                (!completedMap.has(lvl.levelNumber) &&
                  (lvl.levelNumber === 1 || completedMap.has(lvl.levelNumber - 1))));

            const trackPosClass =
              ZIGZAG_TRACK_CLASSES[index % ZIGZAG_TRACK_CLASSES.length];

            // Determine connector trail state leading into this node
            const isPrevCompleted = index > 0 && completedMap.has(levels[index - 1].levelNumber);
            let connectorState = 'path-inactive';
            if (isCompleted || isPrevCompleted) {
              connectorState = isCompleted ? 'path-completed' : 'path-active';
            }

            return (
              <div
                key={lvl.levelNumber}
                className={`path-node-step ${trackPosClass}`}
              >
                {/* Winding dashed connector trail leading into this node (for index > 0) */}
                {index > 0 && (
                  <div
                    className={`path-connector-line ${connectorState}`}
                    aria-hidden="true"
                  />
                )}

                <LevelNodeButton
                  level={lvl}
                  isUnlocked={isUnlocked}
                  isCompleted={isCompleted}
                  isCurrent={isCurrent}
                  completionRecord={record}
                  onSelect={onSelectLevel}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* World Transition / Milestone Gate (between worlds) */}
      {!isLastWorld && (
        <div
          className={`world-transition-gate ${isWorldCompleted ? 'gate-unlocked' : 'gate-locked'}`}
          aria-hidden="true"
        >
          <div className="gate-arch-line" />
          <div className="gate-milestone-emblem">
            <span className="gate-lock-icon">
              {isWorldCompleted ? '🌟' : '⛩️'}
            </span>
            <span className="gate-text">
              {isWorldCompleted
                ? `World ${world.worldNumber} Conquered — Portal Open!`
                : `Gateway to World ${world.worldNumber + 1}`}
            </span>
          </div>
          <div className="gate-arch-line" />
        </div>
      )}
    </section>
  );
}

export default WorldSection;
