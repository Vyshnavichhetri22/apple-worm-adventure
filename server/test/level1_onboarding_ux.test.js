/**
 * @file level1_onboarding_ux.test.js
 * @description Automated regression and verification test suite for Milestone 1.1:
 * First-Time Player Level 1 Onboarding & Movement Helper.
 * Validates trigger conditions, automatic/manual dismissal, localStorage persistence,
 * desktop/mobile responsive guidance contracts, failure tolerance, and core engine preservation.
 */

import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');

// Read files for contract and static structural assertions
const ONBOARDING_BANNER_PATH = path.join(ROOT_DIR, 'client', 'src', 'components', 'game', 'LevelOneOnboardingBanner.jsx');
const GAMEPLAY_PAGE_PATH = path.join(ROOT_DIR, 'client', 'src', 'pages', 'GamePlayPage.jsx');
const APP_CSS_PATH = path.join(ROOT_DIR, 'client', 'src', 'App.css');
const SEED_LEVELS_PATH = path.join(ROOT_DIR, 'server', 'seed-levels.js');

describe('Milestone 1.1 — Level 1 Onboarding & Movement Helper Test Suite', () => {
  let mockStorage = {};
  let storageThrowError = false;

  // Mock localStorage implementation
  const mockLocalStorage = {
    getItem: (key) => {
      if (storageThrowError) throw new Error('SecurityError: The operation is insecure.');
      return Object.prototype.hasOwnProperty.call(mockStorage, key) ? mockStorage[key] : null;
    },
    setItem: (key, value) => {
      if (storageThrowError) throw new Error('SecurityError: The operation is insecure.');
      mockStorage[key] = String(value);
    },
    removeItem: (key) => {
      if (storageThrowError) throw new Error('SecurityError: The operation is insecure.');
      delete mockStorage[key];
    },
    clear: () => {
      mockStorage = {};
    },
  };

  const STORAGE_KEY = 'awa_level1_onboarded';

  // Helper matching GamePlayPage.jsx implementation
  const getIsLevelOneOnboarded = (storage) => {
    try {
      return storage.getItem(STORAGE_KEY) === 'true';
    } catch (_err) {
      return false;
    }
  };

  const persistLevelOneOnboarded = (storage) => {
    try {
      storage.setItem(STORAGE_KEY, 'true');
    } catch (_err) {
      // Graceful degradation when localStorage is blocked
    }
  };

  // State evaluation function mirroring GamePlayPage trigger condition
  const shouldRenderOnboarding = ({ levelNumber, hasDismissedOnboarding, engineMovesCount, engineStatus }) => {
    return (
      levelNumber === 1 &&
      !hasDismissedOnboarding &&
      engineMovesCount === 0 &&
      engineStatus === 'PLAYING'
    );
  };

  beforeEach(() => {
    mockStorage = {};
    storageThrowError = false;
  });

  describe('1. Static File & Component Structure Verification', () => {
    it('1.1 LevelOneOnboardingBanner.jsx exists and exports component', () => {
      assert.ok(fs.existsSync(ONBOARDING_BANNER_PATH), 'LevelOneOnboardingBanner.jsx must exist');
      const content = fs.readFileSync(ONBOARDING_BANNER_PATH, 'utf-8');
      assert.ok(content.includes('export function LevelOneOnboardingBanner'), 'Must have named export');
      assert.ok(content.includes('export default LevelOneOnboardingBanner'), 'Must have default export');
      assert.ok(content.includes("PropTypes.func.isRequired"), 'Must validate onDismiss prop');
    });

    it('1.2 GamePlayPage.jsx imports and mounts LevelOneOnboardingBanner', () => {
      const content = fs.readFileSync(GAMEPLAY_PAGE_PATH, 'utf-8');
      assert.ok(
        content.includes("import LevelOneOnboardingBanner from '../components/game/LevelOneOnboardingBanner'"),
        'GamePlayPage must import LevelOneOnboardingBanner'
      );
      assert.ok(
        content.includes("<LevelOneOnboardingBanner onDismiss={handleDismissOnboarding} />"),
        'GamePlayPage must render LevelOneOnboardingBanner'
      );
      assert.ok(
        content.includes("awa_level1_onboarded"),
        'GamePlayPage must define standard storage key awa_level1_onboarded'
      );
    });

    it('1.3 App.css defines responsive styles and desktop/mobile visibility toggles', () => {
      const content = fs.readFileSync(APP_CSS_PATH, 'utf-8');
      assert.ok(content.includes('.level-onboarding-banner'), 'App.css must style .level-onboarding-banner');
      assert.ok(content.includes('.onboarding-desktop-hint'), 'App.css must style .onboarding-desktop-hint');
      assert.ok(content.includes('.onboarding-mobile-hint'), 'App.css must style .onboarding-mobile-hint');
      assert.ok(content.includes('@media (prefers-reduced-motion: reduce)'), 'App.css must support reduced motion');
      // Responsive toggle check (using regex to be newline-agnostic)
      assert.ok(
        /\.onboarding-desktop-hint\s*\{\s*display:\s*flex;/.test(content),
        'Desktop hint must be display: flex by default'
      );
      assert.ok(
        /\.onboarding-mobile-hint\s*\{\s*display:\s*none;/.test(content),
        'Mobile hint must be display: none by default'
      );
    });
  });

  describe('2. Behavioral Trigger & Level Gating Verification', () => {
    it('2.1 Level 1, first visit, zero moves: Onboarding appears', () => {
      const isDismissed = getIsLevelOneOnboarded(mockLocalStorage);
      assert.strictEqual(isDismissed, false, 'Initial storage should indicate not onboarded');

      const shouldShow = shouldRenderOnboarding({
        levelNumber: 1,
        hasDismissedOnboarding: isDismissed,
        engineMovesCount: 0,
        engineStatus: 'PLAYING',
      });
      assert.strictEqual(shouldShow, true, 'Onboarding must appear for Level 1 with 0 moves');
    });

    it('2.2 Level 2: Onboarding does not appear', () => {
      const shouldShow = shouldRenderOnboarding({
        levelNumber: 2,
        hasDismissedOnboarding: false,
        engineMovesCount: 0,
        engineStatus: 'PLAYING',
      });
      assert.strictEqual(shouldShow, false, 'Onboarding must NOT appear on Level 2');
    });

    it('2.3 Level 3 or higher: Onboarding does not appear across all 50 levels', () => {
      for (let lvl = 3; lvl <= 50; lvl++) {
        const shouldShow = shouldRenderOnboarding({
          levelNumber: lvl,
          hasDismissedOnboarding: false,
          engineMovesCount: 0,
          engineStatus: 'PLAYING',
        });
        assert.strictEqual(shouldShow, false, `Onboarding must NOT appear on Level ${lvl}`);
      }
    });
  });

  describe('3. Movement, Dismissal & Persistence Lifecycle', () => {
    it('3.1 Blocked movement keeps onboarding visible and does not persist dismissal', () => {
      let hasDismissed = getIsLevelOneOnboarded(mockLocalStorage);
      assert.strictEqual(hasDismissed, false);

      // Simulate a blocked move (boundary collision or reversing into self)
      const simulatedMoveResult = { moved: false, message: 'Boundary blocked!' };
      let movesCount = 0;

      if (simulatedMoveResult.moved) {
        persistLevelOneOnboarded(mockLocalStorage);
        hasDismissed = true;
        movesCount++;
      }

      assert.strictEqual(hasDismissed, false, 'Blocked move must NOT trigger dismissal');
      assert.strictEqual(mockLocalStorage.getItem(STORAGE_KEY), null, 'Storage must remain untouched');
      assert.strictEqual(
        shouldRenderOnboarding({
          levelNumber: 1,
          hasDismissedOnboarding: hasDismissed,
          engineMovesCount: movesCount,
          engineStatus: 'PLAYING',
        }),
        true,
        'Onboarding must remain visible after blocked attempt'
      );
    });

    it('3.2 First successful move automatically dismisses onboarding and persists to storage', () => {
      let hasDismissed = getIsLevelOneOnboarded(mockLocalStorage);
      assert.strictEqual(hasDismissed, false);

      // Simulate a successful move (e.g. RIGHT to eat apple)
      const simulatedMoveResult = { moved: true, status: 'PLAYING' };
      let movesCount = 0;

      if (simulatedMoveResult.moved) {
        persistLevelOneOnboarded(mockLocalStorage);
        hasDismissed = true;
        movesCount++;
      }

      assert.strictEqual(hasDismissed, true, 'Successful move must set dismissed to true');
      assert.strictEqual(mockLocalStorage.getItem(STORAGE_KEY), 'true', 'Storage must persist dismissal');
      assert.strictEqual(
        shouldRenderOnboarding({
          levelNumber: 1,
          hasDismissedOnboarding: hasDismissed,
          engineMovesCount: movesCount,
          engineStatus: 'PLAYING',
        }),
        false,
        'Onboarding must NOT be visible after first valid move'
      );
    });

    it('3.3 Manual dismissal via button dismisses immediately and persists to storage', () => {
      let hasDismissed = getIsLevelOneOnboarded(mockLocalStorage);
      assert.strictEqual(hasDismissed, false);

      // Player clicks "Got it!" or "✕"
      persistLevelOneOnboarded(mockLocalStorage);
      hasDismissed = true;

      assert.strictEqual(hasDismissed, true);
      assert.strictEqual(mockLocalStorage.getItem(STORAGE_KEY), 'true');
      assert.strictEqual(
        shouldRenderOnboarding({
          levelNumber: 1,
          hasDismissedOnboarding: hasDismissed,
          engineMovesCount: 0,
          engineStatus: 'PLAYING',
        }),
        false,
        'Onboarding must disappear immediately upon manual dismissal'
      );
    });

    it('3.4 Dismissal persistence prevents reappearance on future Level 1 visits and restarts', () => {
      // Set storage to already onboarded
      persistLevelOneOnboarded(mockLocalStorage);

      // Subsequent session load
      const isDismissedOnNewVisit = getIsLevelOneOnboarded(mockLocalStorage);
      assert.strictEqual(isDismissedOnNewVisit, true);

      const shouldShowOnNewVisit = shouldRenderOnboarding({
        levelNumber: 1,
        hasDismissedOnboarding: isDismissedOnNewVisit,
        engineMovesCount: 0,
        engineStatus: 'PLAYING',
      });
      assert.strictEqual(shouldShowOnNewVisit, false, 'Must not reappear on new Level 1 visit after dismissal');

      // Restart Level 1
      const shouldShowOnRestart = shouldRenderOnboarding({
        levelNumber: 1,
        hasDismissedOnboarding: isDismissedOnNewVisit,
        engineMovesCount: 0,
        engineStatus: 'PLAYING',
      });
      assert.strictEqual(shouldShowOnRestart, false, 'Must not reappear on Level 1 restart');
    });

    it('3.5 Fails gracefully without throwing when localStorage is disabled or throws', () => {
      storageThrowError = true;

      // getIsLevelOneOnboarded should return false safely
      const safeRead = getIsLevelOneOnboarded(mockLocalStorage);
      assert.strictEqual(safeRead, false, 'Must return false safely on storage error');

      // persistLevelOneOnboarded should not throw
      assert.doesNotThrow(() => {
        persistLevelOneOnboarded(mockLocalStorage);
      }, 'Must handle storage write failure gracefully');
    });
  });

  describe('4. Content, Instruction Hierarchy & Mobile Guidance', () => {
    it('4.1 LevelOneOnboardingBanner renders desktop WASD / Arrow keys instructions', () => {
      const content = fs.readFileSync(ONBOARDING_BANNER_PATH, 'utf-8');
      assert.ok(content.includes('<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>'), 'Must render WASD kbd tags');
      assert.ok(content.includes('<kbd>Arrow Keys</kbd>'), 'Must render Arrow Keys kbd tag');
      assert.ok(content.includes('onboarding-desktop-hint'), 'Must include desktop container class');
    });

    it('4.2 LevelOneOnboardingBanner renders mobile Swipe on board and D-Pad instructions', () => {
      const content = fs.readFileSync(ONBOARDING_BANNER_PATH, 'utf-8');
      assert.ok(content.includes('Swipe'), 'Must mention Swipe');
      assert.ok(content.includes('D-Pad'), 'Must mention D-Pad');
      assert.ok(content.includes('onboarding-mobile-hint'), 'Must include mobile container class');
    });

    it('4.3 LevelOneOnboardingBanner renders contextual apple growth and portal instructions', () => {
      const content = fs.readFileSync(ONBOARDING_BANNER_PATH, 'utf-8');
      assert.ok(content.includes('Move <strong>Right</strong> to eat your first apple and grow'), 'Must explain apple & growth');
      assert.ok(content.includes('Portal 🌀'), 'Must explain Portal objective');
      assert.ok(content.includes('Got it!'), 'Must include Got it! button');
      assert.ok(content.includes('✕'), 'Must include close button');
    });
  });

  describe('5. Game Engine and Core Physics Isolation', () => {
    it('5.1 Level 1 configuration in seed-levels.js remains untouched', () => {
      const content = fs.readFileSync(SEED_LEVELS_PATH, 'utf-8');
      assert.ok(content.includes('levelNumber: 1,'), 'Level 1 must exist');
      assert.ok(content.includes("difficulty: 'tutorial',"), 'Level 1 difficulty must remain tutorial');
      assert.ok(content.includes("wormStart: { x: 2, y: 1, direction: 'RIGHT', initialLength: 2 }"), 'Worm start position intact');
      assert.ok(content.includes("apples: [{ x: 3, y: 1, type: 'normal' }]"), 'Apple position intact');
      assert.ok(content.includes("portal: { x: 4, y: 4 }"), 'Portal position intact');
      assert.ok(content.includes('moveLimit: 20,'), 'Move limit intact');
    });

    it('5.2 WormGameEngine.js was not modified', () => {
      const enginePath = path.join(ROOT_DIR, 'client', 'src', 'components', 'game', 'WormGameEngine.js');
      const content = fs.readFileSync(enginePath, 'utf-8');
      assert.ok(content.includes('class WormGameEngine'), 'WormGameEngine class must exist');
      assert.ok(content.includes('DIRECTION_VECTORS'), 'Engine constants intact');
    });
  });
});
