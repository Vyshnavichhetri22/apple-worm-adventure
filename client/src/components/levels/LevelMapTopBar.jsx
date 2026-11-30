/**
 * LevelMapTopBar component.
 * Provides a sticky HUD containing:
 * - Back to Dashboard navigation
 * - Real-time progression statistics (Completed levels, Total Stars, Highest Unlocked)
 * - Coexisting difficulty filters and quick-jump world navigation pills
 */
export function LevelMapTopBar({
  onNavigate,
  totalLevelsCount,
  completedCount,
  totalStarsEarned,
  highestUnlocked,
  isLoading,
  selectedDifficulty,
  onSelectDifficulty,
  worlds,
  activeWorldId,
  onJumpToWorld,
  isMuted = false,
  onToggleMute = null,
}) {
  const difficultyTabs = [
    { key: 'ALL', label: `All (${totalLevelsCount})` },
    { key: 'tutorial', label: 'Tutorial' },
    { key: 'easy', label: 'Easy' },
    { key: 'medium', label: 'Medium' },
    { key: 'hard', label: 'Hard' },
    { key: 'expert', label: 'Expert' },
  ];

  return (
    <header className="level-map-topbar">
      {/* Upper Bar: Navigation, Title & Global Player Progression */}
      <div className="topbar-main-row">
        <div className="topbar-left">
          <div className="topbar-nav-actions" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              className="btn btn-secondary back-btn"
              onClick={() => onNavigate('HOME')}
              title="Return to Main Dashboard"
            >
              ← Back to Dashboard
            </button>
            {onToggleMute && (
              <button
                type="button"
                className="btn btn-secondary topbar-audio-btn"
                onClick={onToggleMute}
                title={isMuted ? 'Audio Muted — Click to unmute' : 'Audio Active — Click to mute'}
                aria-label={isMuted ? 'Unmute Audio' : 'Mute Audio'}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  borderColor: isMuted ? 'rgba(239, 68, 68, 0.4)' : 'rgba(34, 197, 94, 0.4)',
                  background: isMuted ? 'rgba(239, 68, 68, 0.12)' : 'rgba(34, 197, 94, 0.12)',
                  color: isMuted ? '#f87171' : '#4ade80',
                }}
              >
                <span>{isMuted ? '🔇' : '🔊'}</span>
                <span>{isMuted ? 'Off' : 'On'}</span>
              </button>
            )}
          </div>
          <div className="topbar-title-group">
            <h1 className="levels-title">Adventure Map</h1>
            <p className="levels-subtitle">
              Conquer 50 hand-crafted puzzles across 5 themed puzzle worlds.
            </p>
          </div>
        </div>

        {/* Global Progression Stats Widget */}
        <div className="levels-progression-card" aria-label="Progression Summary">
          <div className="prog-stat">
            <span className="prog-val">
              {isLoading ? '...' : `${completedCount} / ${totalLevelsCount}`}
            </span>
            <span className="prog-lbl">Completed</span>
          </div>
          <div className="prog-divider" />
          <div className="prog-stat">
            <span className="prog-val gold-text">★ {totalStarsEarned}</span>
            <span className="prog-lbl">Stars</span>
          </div>
          <div className="prog-divider" />
          <div className="prog-stat">
            <span className="prog-val green-text">Lvl {highestUnlocked}</span>
            <span className="prog-lbl">Unlocked</span>
          </div>
        </div>
      </div>

      {/* Navigation Controls: World Quick-Jump & Difficulty Filter Tabs */}
      <div className="topbar-controls-panel">
        {/* World Quick-Jumper Pills */}
        <div className="world-quickjump-bar" role="navigation" aria-label="World Navigation">
          <span className="quickjump-label">Worlds:</span>
          <div className="quickjump-chips">
            {worlds.map((w) => {
              const isActive = activeWorldId === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  className={`world-jump-chip ${isActive ? 'active' : ''} ${w.themeClass}`}
                  onClick={() => onJumpToWorld(w)}
                  title={`Jump to ${w.name}`}
                >
                  <span className="jump-icon" aria-hidden="true">{w.icon}</span>
                  <span className="jump-name">W{w.worldNumber}: {w.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Difficulty Filter Bar */}
        <div className="difficulty-filter-bar" role="tablist" aria-label="Difficulty Filter">
          {difficultyTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={selectedDifficulty === tab.key}
              className={`filter-chip ${selectedDifficulty === tab.key ? 'active' : ''}`}
              onClick={() => onSelectDifficulty(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}

export default LevelMapTopBar;
