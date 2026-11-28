/**
 * @file LevelOneOnboardingBanner.jsx
 * @description Beginner-friendly, responsive in-game onboarding guide for Level 1.
 * Educates first-time players on movement controls (WASD/Arrows on desktop, Swipe/D-Pad on mobile),
 * the first apple location and growth mechanic, and the exit portal objective.
 */

import PropTypes from 'prop-types';

export function LevelOneOnboardingBanner({ onDismiss }) {
  return (
    <aside
      className="level-onboarding-banner"
      role="region"
      aria-label="Level 1 Tutorial Guide"
    >
      <div className="onboarding-header">
        <div className="onboarding-title-group">
          <span className="onboarding-icon" aria-hidden="true">🐛</span>
          <h3 className="onboarding-title">Welcome! Let&apos;s get started.</h3>
        </div>
        <button
          type="button"
          className="onboarding-close-btn"
          onClick={onDismiss}
          aria-label="Dismiss tutorial"
          title="Dismiss tutorial"
        >
          ✕
        </button>
      </div>

      <div className="onboarding-content">
        {/* Desktop Controls (WASD / Arrows) */}
        <div className="onboarding-row onboarding-desktop-hint">
          <span className="onboarding-badge" aria-hidden="true">⌨️ Controls</span>
          <span className="onboarding-text">
            Use <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or <kbd>Arrow Keys</kbd> to move your worm.
          </span>
        </div>

        {/* Mobile / Touch Controls (Swipe / Virtual D-Pad) */}
        <div className="onboarding-row onboarding-mobile-hint">
          <span className="onboarding-badge" aria-hidden="true">📱 Controls</span>
          <span className="onboarding-text">
            <strong>Swipe</strong> on the game board or tap the <strong>D-Pad</strong> below to move.
          </span>
        </div>

        {/* Contextual Objective & Apple Hint */}
        <div className="onboarding-row onboarding-objective-hint">
          <span className="onboarding-badge badge-apple" aria-hidden="true">🍎 Objective</span>
          <span className="onboarding-text">
            Move <strong>Right</strong> to eat your first apple and grow, then navigate to the <strong>Portal 🌀</strong>!
          </span>
        </div>
      </div>

      <div className="onboarding-footer">
        <button
          type="button"
          className="btn btn-primary onboarding-dismiss-btn"
          onClick={onDismiss}
        >
          Got it!
        </button>
      </div>
    </aside>
  );
}

LevelOneOnboardingBanner.propTypes = {
  onDismiss: PropTypes.func.isRequired,
};

export default LevelOneOnboardingBanner;
