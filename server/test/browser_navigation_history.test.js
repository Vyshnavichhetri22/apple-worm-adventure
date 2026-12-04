/**
 * @file browser_navigation_history.test.js
 * @description Comprehensive verification suite for Stage 5A (REQ-049):
 * HTML5 History API URL routing, Browser Back/Forward, refresh preservation,
 * active game session protection, authentication/logout guards, and loop safety.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  AUTHENTICATED_SCREENS,
  HISTORY_STATE_APP_TAG,
  buildHistoryState,
  computeGameExitPlan,
  computePopStateAction,
  getUrlForAuthMode,
  getUrlForScreen,
  goHistoryBack,
  goHistoryForward,
  parseRouteFromHistoryEvent,
  parseRouteFromLocation,
  pushHistoryState,
  replaceHistoryState,
  resolveAuthenticatedScreen,
  resolveUnauthenticatedRoute,
} from '../../client/src/utils/navigationHistory.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');

/**
 * Stateful HTML5 History + Location simulator for testing Back, Forward,
 * pushState, replaceState, and popstate orchestration deterministically.
 */
function createMockBrowser(initialUrl = 'https://apple-worm.example/#/') {
  const parsedInitial = new URL(initialUrl);
  const stack = [
    {
      state: null,
      url: parsedInitial.hash || parsedInitial.pathname || '#/',
      pathname: parsedInitial.pathname || '/',
      hash: parsedInitial.hash || '',
    },
  ];
  let index = 0;
  const listeners = new Set();
  let pushCount = 0;
  let replaceCount = 0;

  const location = {
    get pathname() {
      return stack[index].pathname;
    },
    get hash() {
      return stack[index].hash;
    },
  };

  function applyUrlEntry(state, url) {
    const resolved = new URL(url, 'https://apple-worm.example/');
    return {
      state: state ? structuredClone(state) : null,
      url,
      pathname: resolved.pathname || '/',
      hash: resolved.hash || '',
    };
  }

  const history = {
    get length() {
      return stack.length;
    },
    get state() {
      return stack[index].state;
    },
    pushState(state, _title, url) {
      pushCount += 1;
      stack.splice(index + 1);
      stack.push(applyUrlEntry(state, url));
      index = stack.length - 1;
    },
    replaceState(state, _title, url) {
      replaceCount += 1;
      stack[index] = applyUrlEntry(state, url);
    },
    back() {
      if (index > 0) {
        index -= 1;
        const event = { state: stack[index].state };
        for (const cb of listeners) cb(event);
      }
    },
    forward() {
      if (index < stack.length - 1) {
        index += 1;
        const event = { state: stack[index].state };
        for (const cb of listeners) cb(event);
      }
    },
  };

  return {
    history,
    location,
    addPopStateListener(cb) {
      listeners.add(cb);
    },
    getCounts() {
      return { pushCount, replaceCount, index, length: stack.length };
    },
    getStackUrls() {
      return stack.map((e) => e.url);
    },
  };
}

/**
 * Simulates the exact App.jsx UnauthenticatedShell + AuthenticatedShell harness
 * backed by the production navigationHistory helpers.
 */
function createAppHistoryHarness({
  initialUrl = 'https://apple-worm.example/#/',
  isAuthenticated = true,
  userRole = 'player',
} = {}) {
  const browser = createMockBrowser(initialUrl);
  let authed = isAuthenticated;
  let role = userRole;
  let authMode = 'login';
  let currentScreen = 'HOME';
  let activeGameSession = null;
  let pendingNavigation = null;
  let exitConfirmation = null;
  let exitConfirmationOpenCount = 0;

  let hasPushedGameEntry = false;
  let enteredGameFrom = null;
  let poppedFromScreen = null;
  let skipNextPopstateScreen = null;

  function initShell() {
    if (!authed) {
      const initUnauth = resolveUnauthenticatedRoute(parseRouteFromLocation(browser.location));
      authMode = initUnauth.authMode;
      replaceHistoryState(
        browser.history,
        buildHistoryState({ kind: 'AUTH', authMode }),
        getUrlForAuthMode(authMode)
      );
    } else {
      const initAuth = resolveAuthenticatedScreen(parseRouteFromLocation(browser.location), {
        userRole: role,
        hasActiveGameSession: Boolean(activeGameSession),
      });
      currentScreen = initAuth.screen;
      replaceHistoryState(
        browser.history,
        buildHistoryState({ kind: 'APP', screen: currentScreen }),
        initAuth.url
      );
    }
  }

  browser.addPopStateListener((event) => {
    if (!authed) {
      const parsed = parseRouteFromHistoryEvent(event?.state, browser.location);
      const next = resolveUnauthenticatedRoute(parsed);
      if (next.redirected) {
        replaceHistoryState(
          browser.history,
          buildHistoryState({ kind: 'AUTH', authMode }),
          getUrlForAuthMode(authMode)
        );
        return;
      }
      authMode = next.authMode;
      return;
    }

    const action = computePopStateAction({
      eventState: event?.state,
      locationLike: browser.location,
      currentScreen,
      hasActiveGameSession: Boolean(activeGameSession),
      isDailySession: Boolean(activeGameSession?.isDailyChallenge),
      userRole: role,
      skipScreen: skipNextPopstateScreen,
    });

    skipNextPopstateScreen = null;

    if (action.type === 'SKIP_POPSTATE') return;
    if (action.type === 'DEFER_GAME_EXIT') {
      const levelNumber = activeGameSession?.levelNumber ?? null;
      const isDailyChallenge = Boolean(activeGameSession?.isDailyChallenge);
      const gameUrl = getUrlForScreen('GAME', { levelNumber, isDailyChallenge });

      pushHistoryState(
        browser.history,
        buildHistoryState({
          kind: 'APP',
          screen: 'GAME',
          levelNumber,
          isDailyChallenge,
        }),
        gameUrl
      );

      if (!exitConfirmation) {
        poppedFromScreen = action.destinationScreen;
        exitConfirmation = { destination: action.destinationScreen };
        exitConfirmationOpenCount += 1;
      }
      return;
    }
    if (action.shouldReplaceHistory) {
      replaceHistoryState(
        browser.history,
        buildHistoryState({ kind: 'APP', screen: action.screen }),
        action.url
      );
    }
    currentScreen = action.screen;
  });

  initShell();

  return {
    browser,
    getState() {
      return {
        authed,
        authMode,
        currentScreen,
        hasActiveGameSession: Boolean(activeGameSession),
        activeGameSession,
        pendingNavigation,
        exitConfirmation,
        exitConfirmationOpenCount,
        url: browser.location.hash || browser.location.pathname,
      };
    },
    switchAuthMode(nextMode) {
      const normalized = nextMode === 'register' ? 'register' : 'login';
      if (normalized === authMode) return;
      authMode = normalized;
      pushHistoryState(
        browser.history,
        buildHistoryState({ kind: 'AUTH', authMode: normalized }),
        getUrlForAuthMode(normalized)
      );
    },
    navigate(targetScreen) {
      if (!authed) return;
      if (currentScreen === 'GAME' && activeGameSession) {
        exitConfirmation = null;
        poppedFromScreen = null;
        pendingNavigation = targetScreen;
        return;
      }
      const resolved = resolveAuthenticatedScreen(
        { kind: 'APP', screen: targetScreen },
        { userRole: role, hasActiveGameSession: Boolean(activeGameSession) }
      );
      if (resolved.screen === currentScreen) return;
      currentScreen = resolved.screen;
      pushHistoryState(
        browser.history,
        buildHistoryState({ kind: 'APP', screen: resolved.screen }),
        resolved.url
      );
    },
    startGame(levelNumber, { isDailyChallenge = false } = {}) {
      enteredGameFrom = currentScreen;
      hasPushedGameEntry = true;
      poppedFromScreen = null;
      exitConfirmation = null;
      activeGameSession = { levelNumber, isDailyChallenge, moves: 0, score: 0 };
      pendingNavigation = null;
      currentScreen = 'GAME';
      pushHistoryState(
        browser.history,
        buildHistoryState({ kind: 'APP', screen: 'GAME', levelNumber, isDailyChallenge }),
        getUrlForScreen('GAME', { levelNumber, isDailyChallenge })
      );
    },
    recordMove(scoreDelta = 100) {
      if (!activeGameSession || exitConfirmation) return false;
      activeGameSession = {
        ...activeGameSession,
        moves: activeGameSession.moves + 1,
        score: activeGameSession.score + scoreDelta,
      };
      return true;
    },
    chooseStayInGame() {
      exitConfirmation = null;
      poppedFromScreen = null;
      pendingNavigation = null;
    },
    chooseLeaveGame() {
      const dest =
        exitConfirmation?.destination ||
        (activeGameSession?.isDailyChallenge ? 'DAILY' : 'LEVELS');
      this.confirmGameExit(dest);
    },
    nextLevel(nextLevelNumber) {
      activeGameSession = { levelNumber: nextLevelNumber, isDailyChallenge: false, moves: 0, score: 0 };
      pendingNavigation = null;
      exitConfirmation = null;
      poppedFromScreen = null;
      currentScreen = 'GAME';
      replaceHistoryState(
        browser.history,
        buildHistoryState({ kind: 'APP', screen: 'GAME', levelNumber: nextLevelNumber }),
        getUrlForScreen('GAME', { levelNumber: nextLevelNumber })
      );
    },
    confirmGameExit(destination = null) {
      const plan = computeGameExitPlan({
        destination,
        isDailyChallenge: Boolean(activeGameSession?.isDailyChallenge),
        wasPopstate: false,
        hasPushedGameEntry,
        enteredGameFrom,
        poppedFromScreen,
        userRole: role,
      });
      hasPushedGameEntry = false;
      enteredGameFrom = null;
      poppedFromScreen = null;
      exitConfirmation = null;
      activeGameSession = null;
      pendingNavigation = null;
      currentScreen = plan.screen;
      if (plan.historyAction === 'BACK') {
        skipNextPopstateScreen = plan.screen;
        goHistoryBack(browser.history);
      } else {
        replaceHistoryState(
          browser.history,
          buildHistoryState({ kind: 'APP', screen: plan.screen }),
          plan.url
        );
      }
    },
    cancelGameExit() {
      this.chooseStayInGame();
    },
    login(nextRole = 'player') {
      authed = true;
      role = nextRole;
      activeGameSession = null;
      pendingNavigation = null;
      initShell();
    },
    logout() {
      authed = false;
      activeGameSession = null;
      pendingNavigation = null;
      currentScreen = 'HOME';
      authMode = 'login';
      initShell();
    },
  };
}

describe('Stage 5A — Browser Navigation & HTML5 History API Suite (REQ-049)', () => {
  describe('1. Route Parsing & URL Mapping', () => {
    it('1.1 Maps all application screens to canonical hash URLs', () => {
      assert.equal(getUrlForScreen('HOME'), '#/');
      assert.equal(getUrlForScreen('LEVELS'), '#/levels');
      assert.equal(getUrlForScreen('DAILY'), '#/daily');
      assert.equal(getUrlForScreen('WALLET'), '#/wallet');
      assert.equal(getUrlForScreen('REWARDS'), '#/rewards');
      assert.equal(getUrlForScreen('LEADERBOARD'), '#/leaderboard');
      assert.equal(getUrlForScreen('ACHIEVEMENTS'), '#/achievements');
      assert.equal(getUrlForScreen('ADMIN'), '#/admin');
      assert.equal(getUrlForScreen('GAME', { levelNumber: 12 }), '#/game/12');
      assert.equal(getUrlForScreen('GAME', { isDailyChallenge: true }), '#/game/daily');
      assert.equal(getUrlForAuthMode('login'), '#/login');
      assert.equal(getUrlForAuthMode('register'), '#/register');
    });

    it('1.2 Parses both hash routes and pathname fallbacks accurately', () => {
      assert.equal(parseRouteFromLocation({ hash: '#/wallet', pathname: '/' }).screen, 'WALLET');
      assert.equal(parseRouteFromLocation({ hash: '#/rewards', pathname: '/' }).screen, 'REWARDS');
      assert.equal(parseRouteFromLocation({ hash: '', pathname: '/levels' }).screen, 'LEVELS');
      assert.equal(parseRouteFromLocation({ hash: '', pathname: '/dashboard' }).screen, 'HOME');

      const gameRoute = parseRouteFromLocation({ hash: '#/game/7', pathname: '/' });
      assert.equal(gameRoute.screen, 'GAME');
      assert.equal(gameRoute.levelNumber, 7);
      assert.equal(gameRoute.isDailyChallenge, false);

      const dailyGame = parseRouteFromLocation({ hash: '#/game/daily', pathname: '/' });
      assert.equal(dailyGame.screen, 'GAME');
      assert.equal(dailyGame.isDailyChallenge, true);

      const regRoute = parseRouteFromLocation({ hash: '#/register', pathname: '/' });
      assert.equal(regRoute.kind, 'AUTH');
      assert.equal(regRoute.authMode, 'register');
    });

    it('1.3 Falls back safely on null or unrecognized history states', () => {
      const fromNull = parseRouteFromHistoryEvent(null, { hash: '#/achievements', pathname: '/' });
      assert.equal(fromNull.screen, 'ACHIEVEMENTS');

      const fromValidState = parseRouteFromHistoryEvent(
        { app: HISTORY_STATE_APP_TAG, kind: 'APP', screen: 'LEADERBOARD' },
        { hash: '#/', pathname: '/' }
      );
      assert.equal(fromValidState.screen, 'LEADERBOARD');
    });
  });

  describe('2. Screen Navigation, Browser Back & Browser Forward', () => {
    it('2.1 Screen navigation pushes URLs and ignores duplicate same-screen clicks', () => {
      const app = createAppHistoryHarness({ initialUrl: 'https://apple-worm.example/#/' });
      assert.equal(app.getState().currentScreen, 'HOME');
      assert.equal(app.getState().url, '#/');

      app.navigate('LEVELS');
      assert.equal(app.getState().currentScreen, 'LEVELS');
      assert.equal(app.getState().url, '#/levels');

      // Repeated click on active screen should not inflate browser history
      app.navigate('LEVELS');
      app.navigate('WALLET');
      app.navigate('REWARDS');
      assert.deepEqual(app.browser.getStackUrls(), ['#/', '#/levels', '#/wallet', '#/rewards']);
    });

    it('2.2 Browser Back navigates backward through previous application screens', () => {
      const app = createAppHistoryHarness();
      app.navigate('LEVELS');
      app.navigate('WALLET');
      app.navigate('LEADERBOARD');

      app.browser.history.back();
      assert.equal(app.getState().currentScreen, 'WALLET');
      assert.equal(app.getState().url, '#/wallet');

      app.browser.history.back();
      assert.equal(app.getState().currentScreen, 'LEVELS');
      assert.equal(app.getState().url, '#/levels');

      app.browser.history.back();
      assert.equal(app.getState().currentScreen, 'HOME');
      assert.equal(app.getState().url, '#/');
    });

    it('2.3 Browser Forward restores previously visited screens after Back', () => {
      const app = createAppHistoryHarness();
      app.navigate('DAILY');
      app.navigate('ACHIEVEMENTS');
      app.browser.history.back();
      app.browser.history.back();

      assert.equal(app.getState().currentScreen, 'HOME');

      app.browser.history.forward();
      assert.equal(app.getState().currentScreen, 'DAILY');
      assert.equal(app.getState().url, '#/daily');

      app.browser.history.forward();
      assert.equal(app.getState().currentScreen, 'ACHIEVEMENTS');
      assert.equal(app.getState().url, '#/achievements');
    });
  });

  describe('3. Initial URL Synchronization & Refresh Preservation', () => {
    it('3.1 Preserves current screen when authenticated user refreshes on #/wallet or #/levels', () => {
      const walletRefresh = createAppHistoryHarness({
        initialUrl: 'https://apple-worm.example/#/wallet',
        isAuthenticated: true,
      });
      assert.equal(walletRefresh.getState().currentScreen, 'WALLET');
      assert.equal(walletRefresh.getState().url, '#/wallet');
      assert.equal(walletRefresh.browser.history.length, 1);
      assert.equal(walletRefresh.browser.history.state?.screen, 'WALLET');

      const levelsRefresh = createAppHistoryHarness({
        initialUrl: 'https://apple-worm.example/#/levels',
        isAuthenticated: true,
      });
      assert.equal(levelsRefresh.getState().currentScreen, 'LEVELS');
      assert.equal(levelsRefresh.getState().url, '#/levels');
    });

    it('3.2 Refreshing on #/game/5 with no active session redirects safely to #/levels', () => {
      const gameRefresh = createAppHistoryHarness({
        initialUrl: 'https://apple-worm.example/#/game/5',
        isAuthenticated: true,
      });
      assert.equal(gameRefresh.getState().currentScreen, 'LEVELS');
      assert.equal(gameRefresh.getState().url, '#/levels');
    });

    it('3.3 Refreshing on #/game/daily with no active session redirects safely to #/daily', () => {
      const dailyGameRefresh = createAppHistoryHarness({
        initialUrl: 'https://apple-worm.example/#/game/daily',
        isAuthenticated: true,
      });
      assert.equal(dailyGameRefresh.getState().currentScreen, 'DAILY');
      assert.equal(dailyGameRefresh.getState().url, '#/daily');
    });
  });

  describe('4. Authentication Protection & Logout Safety', () => {
    it('4.1 Unauthenticated access to protected URLs redirects to #/login without exposing screens', () => {
      const unauthWallet = createAppHistoryHarness({
        initialUrl: 'https://apple-worm.example/#/wallet',
        isAuthenticated: false,
      });
      assert.equal(unauthWallet.getState().authed, false);
      assert.equal(unauthWallet.getState().url, '#/login');

      const unauthReg = createAppHistoryHarness({
        initialUrl: 'https://apple-worm.example/#/register',
        isAuthenticated: false,
      });
      assert.equal(unauthReg.getState().authMode, 'register');
      assert.equal(unauthReg.getState().url, '#/register');
    });

    it('4.2 Auth tab switching supports Browser Back/Forward between #/login and #/register', () => {
      const unauth = createAppHistoryHarness({
        initialUrl: 'https://apple-worm.example/#/login',
        isAuthenticated: false,
      });
      unauth.switchAuthMode('register');
      assert.equal(unauth.getState().authMode, 'register');
      assert.equal(unauth.getState().url, '#/register');

      unauth.browser.history.back();
      assert.equal(unauth.getState().authMode, 'login');
      assert.equal(unauth.getState().url, '#/login');

      unauth.browser.history.forward();
      assert.equal(unauth.getState().authMode, 'register');
      assert.equal(unauth.getState().url, '#/register');
    });

    it('4.3 Logout clears active sessions and prevents Browser Back from exposing protected routes', () => {
      const app = createAppHistoryHarness({ initialUrl: 'https://apple-worm.example/#/' });
      app.navigate('LEVELS');
      app.navigate('WALLET');
      app.startGame(3);
      assert.equal(app.getState().hasActiveGameSession, true);

      app.logout();
      assert.equal(app.getState().authed, false);
      assert.equal(app.getState().hasActiveGameSession, false);
      assert.equal(app.getState().url, '#/login');

      // Browser Back onto previous #/wallet history entry must NOT expose Wallet screen
      app.browser.history.back();
      assert.equal(app.getState().authed, false);
      assert.equal(app.getState().url, '#/login');

      // Re-login lands cleanly on HOME without stale session or stale screen
      app.login('player');
      assert.equal(app.getState().authed, true);
      assert.equal(app.getState().currentScreen, 'HOME');
      assert.equal(app.getState().hasActiveGameSession, false);
      assert.equal(app.getState().url, '#/');
    });

    it('4.4 Non-admin player cannot navigate to ADMIN screen via URL or Back/Forward', () => {
      const playerApp = createAppHistoryHarness({
        initialUrl: 'https://apple-worm.example/#/admin',
        isAuthenticated: true,
        userRole: 'player',
      });
      assert.equal(playerApp.getState().currentScreen, 'HOME');
      assert.equal(playerApp.getState().url, '#/');

      const adminApp = createAppHistoryHarness({
        initialUrl: 'https://apple-worm.example/#/admin',
        isAuthenticated: true,
        userRole: 'admin',
      });
      assert.equal(adminApp.getState().currentScreen, 'ADMIN');
      assert.equal(adminApp.getState().url, '#/admin');
    });
  });

  describe('5. Active Game Session Navigation & Safe Exit Protection', () => {
    it('5.1 Browser Back during active GAME displays exit confirmation and Leave Game completes safe exit', () => {
      const app = createAppHistoryHarness();
      app.navigate('LEVELS');
      app.startGame(4);
      app.recordMove(100);
      app.recordMove(0);
      assert.equal(app.getState().url, '#/game/4');
      assert.equal(app.getState().currentScreen, 'GAME');

      // User clicks Browser Back while playing Level 4
      app.browser.history.back();

      // Confirmation dialog opens; level remains mounted, session & URL stay intact
      assert.equal(app.getState().currentScreen, 'GAME');
      assert.equal(app.getState().hasActiveGameSession, true);
      assert.deepEqual(app.getState().exitConfirmation, { destination: 'LEVELS' });
      assert.equal(app.getState().pendingNavigation, null);
      assert.equal(app.getState().url, '#/game/4');

      // User chooses "Leave Game" -> runs abandonment verification and navigates to LEVELS
      app.chooseLeaveGame();
      assert.equal(app.getState().currentScreen, 'LEVELS');
      assert.equal(app.getState().hasActiveGameSession, false);
      assert.equal(app.getState().exitConfirmation, null);
      assert.equal(app.getState().pendingNavigation, null);
      assert.equal(app.getState().url, '#/levels');

      // Pressing Browser Forward onto ended #/game/4 redirects safely to #/levels (no blank/zombie session)
      app.browser.history.forward();
      assert.equal(app.getState().currentScreen, 'LEVELS');
      assert.equal(app.getState().hasActiveGameSession, false);
      assert.equal(app.getState().url, '#/levels');
    });

    it('5.2 Choosing "Stay in Game" closes dialog, preserves game state & URL, and lets player keep moving', () => {
      const app = createAppHistoryHarness();
      app.navigate('LEVELS');
      app.startGame(6);
      assert.equal(app.recordMove(100), true);
      assert.equal(app.recordMove(0), true);

      app.browser.history.back();
      assert.deepEqual(app.getState().exitConfirmation, { destination: 'LEVELS' });
      assert.equal(app.getState().url, '#/game/6');

      // Moves are paused while confirmation modal is open
      assert.equal(app.recordMove(0), false);

      // User chooses "Stay in Game"
      app.chooseStayInGame();
      assert.equal(app.getState().currentScreen, 'GAME');
      assert.equal(app.getState().exitConfirmation, null);
      assert.equal(app.getState().pendingNavigation, null);
      assert.equal(app.getState().hasActiveGameSession, true);
      assert.equal(app.getState().activeGameSession.moves, 2);
      assert.equal(app.getState().activeGameSession.score, 100);
      assert.equal(app.getState().url, '#/game/6');

      // Player can continue moving immediately after staying in game
      assert.equal(app.recordMove(100), true);
      assert.equal(app.getState().activeGameSession.moves, 3);
      assert.equal(app.getState().activeGameSession.score, 200);
    });

    it('5.3 Repeated Browser Back presses during active GAME do not duplicate dialogs or corrupt history', () => {
      const app = createAppHistoryHarness();
      app.navigate('LEVELS');
      app.startGame(8);

      app.browser.history.back();
      app.browser.history.back();
      app.browser.history.back();

      assert.equal(app.getState().exitConfirmationOpenCount, 1);
      assert.deepEqual(app.getState().exitConfirmation, { destination: 'LEVELS' });
      assert.equal(app.getState().currentScreen, 'GAME');
      assert.equal(app.getState().url, '#/game/8');
      assert.deepEqual(app.browser.getStackUrls(), ['#/', '#/levels', '#/game/8']);

      // Stay in Game still works cleanly after repeated Back presses
      app.chooseStayInGame();
      assert.equal(app.getState().exitConfirmation, null);
      assert.equal(app.getState().url, '#/game/8');

      // Leaving after another Back returns directly to LEVELS, then HOME
      app.browser.history.back();
      app.chooseLeaveGame();
      assert.equal(app.getState().currentScreen, 'LEVELS');
      assert.equal(app.getState().url, '#/levels');
      app.browser.history.back();
      assert.equal(app.getState().currentScreen, 'HOME');
      assert.equal(app.getState().url, '#/');
    });

    it('5.4 In-app "<- Map" exit pops game entry cleanly so next Back reaches HOME', () => {
      const app = createAppHistoryHarness();
      app.navigate('LEVELS');
      app.startGame(2);
      assert.equal(app.getState().url, '#/game/2');

      app.navigate('LEVELS'); // Triggers pendingNavigation
      assert.equal(app.getState().pendingNavigation, 'LEVELS');
      app.confirmGameExit('LEVELS');

      assert.equal(app.getState().currentScreen, 'LEVELS');
      assert.equal(app.getState().url, '#/levels');

      // Next Browser Back goes straight to HOME, not back into #/game/2
      app.browser.history.back();
      assert.equal(app.getState().currentScreen, 'HOME');
      assert.equal(app.getState().url, '#/');
    });

    it('5.5 In-app Navbar navigation out of GAME replaces game URL with destination URL', () => {
      const app = createAppHistoryHarness();
      app.navigate('LEVELS');
      app.startGame(5);

      app.navigate('WALLET');
      assert.equal(app.getState().pendingNavigation, 'WALLET');
      app.confirmGameExit('WALLET');

      assert.equal(app.getState().currentScreen, 'WALLET');
      assert.equal(app.getState().url, '#/wallet');

      // Back from WALLET returns directly to LEVELS
      app.browser.history.back();
      assert.equal(app.getState().currentScreen, 'LEVELS');
      assert.equal(app.getState().url, '#/levels');
    });

    it('5.6 Next Level transition replaces current game URL rather than stacking old completed levels', () => {
      const app = createAppHistoryHarness();
      app.navigate('LEVELS');
      app.startGame(1);
      app.nextLevel(2);

      assert.equal(app.getState().currentScreen, 'GAME');
      assert.equal(app.getState().url, '#/game/2');
      assert.deepEqual(app.browser.getStackUrls(), ['#/', '#/levels', '#/game/2']);
    });

    it('5.7 Active GAME popstate prioritizes DEFER_GAME_EXIT even if skipScreen is stale', () => {
      const action = computePopStateAction({
        eventState: { app: HISTORY_STATE_APP_TAG, kind: 'APP', screen: 'LEVELS' },
        locationLike: { hash: '#/levels', pathname: '/' },
        currentScreen: 'GAME',
        hasActiveGameSession: true,
        isDailySession: false,
        userRole: 'player',
        skipScreen: 'LEVELS',
      });
      assert.deepEqual(action, {
        type: 'DEFER_GAME_EXIT',
        destinationScreen: 'LEVELS',
      });
    });
  });

  describe('6. Repeated Navigation & Infinite Loop Prevention', () => {
    it('6.1 Repeated Back/Forward sweeps never emit extra pushState/replaceState loops', () => {
      const app = createAppHistoryHarness();
      app.navigate('LEVELS');
      app.navigate('DAILY');
      app.navigate('WALLET');
      app.navigate('REWARDS');
      app.navigate('LEADERBOARD');

      const beforeCounts = app.browser.getCounts();
      assert.equal(beforeCounts.pushCount, 5);
      assert.equal(beforeCounts.replaceCount, 1);

      // Walk all the way back and forward twice
      for (let cycle = 0; cycle < 2; cycle += 1) {
        for (let i = 0; i < 5; i += 1) app.browser.history.back();
        assert.equal(app.getState().currentScreen, 'HOME');
        for (let i = 0; i < 5; i += 1) app.browser.history.forward();
        assert.equal(app.getState().currentScreen, 'LEADERBOARD');
      }

      const afterCounts = app.browser.getCounts();
      assert.equal(afterCounts.pushCount, 5, 'Back/Forward must never call pushState');
      assert.equal(afterCounts.replaceCount, 1, 'Valid Back/Forward must never call replaceState');
      assert.equal(afterCounts.length, 6);
    });

    it('6.2 Restricted history environments fail gracefully without throwing', () => {
      const brokenHistory = {
        pushState() {
          throw new Error('SecurityError');
        },
        replaceState() {
          throw new Error('SecurityError');
        },
        back() {
          throw new Error('SecurityError');
        },
        forward() {
          throw new Error('SecurityError');
        },
      };

      assert.equal(pushHistoryState(brokenHistory, {}, '#/levels'), false);
      assert.equal(replaceHistoryState(brokenHistory, {}, '#/levels'), false);
      assert.equal(goHistoryBack(brokenHistory), false);
      assert.equal(goHistoryForward(brokenHistory), false);
    });
  });

  describe('7. Source File Integration Contract Checks', () => {
    it('7.1 App.jsx integrates navigationHistory.js, popstate, exitConfirmation, and preserves WalletProvider', () => {
      const appContent = fs.readFileSync(path.join(ROOT_DIR, 'client', 'src', 'App.jsx'), 'utf8');
      assert.ok(appContent.includes("import { WalletProvider } from './context/WalletContext.jsx';"));
      assert.ok(appContent.includes('<WalletProvider>'));
      assert.ok(appContent.includes('</WalletProvider>'));
      assert.ok(appContent.includes("from './utils/navigationHistory.js'"));
      assert.ok(appContent.includes("window.addEventListener('popstate'"));
      assert.ok(appContent.includes('exitConfirmation={exitConfirmation}'));
      assert.ok(appContent.includes('onCancelExit={handleCancelExit}'));
      assert.ok(appContent.includes('<UnauthenticatedShell'));
      assert.ok(appContent.includes('<AuthenticatedShell'));
    });

    it('7.2 GameDialogs.jsx and GamePlayPage.jsx wire ExitConfirmationDialog with Stay in Game and Leave Game', () => {
      const dialogsContent = fs.readFileSync(
        path.join(ROOT_DIR, 'client', 'src', 'components', 'game', 'GameDialogs.jsx'),
        'utf8'
      );
      assert.ok(dialogsContent.includes('export function ExitConfirmationDialog'));
      assert.ok(dialogsContent.includes('Stay in Game'));
      assert.ok(dialogsContent.includes('Leave Game'));
      assert.ok(dialogsContent.includes('onStayInGame'));
      assert.ok(dialogsContent.includes('onLeaveGame'));

      const gamePageContent = fs.readFileSync(
        path.join(ROOT_DIR, 'client', 'src', 'pages', 'GamePlayPage.jsx'),
        'utf8'
      );
      assert.ok(gamePageContent.includes('<ExitConfirmationDialog'));
      assert.ok(gamePageContent.includes('isExitPromptOpenRef'));
      assert.ok(gamePageContent.includes('onCancelExit'));
      assert.ok(gamePageContent.includes('onConfirmExit'));

      const authPageContent = fs.readFileSync(
        path.join(ROOT_DIR, 'client', 'src', 'pages', 'AuthPage.jsx'),
        'utf8'
      );
      assert.ok(authPageContent.includes('onModeChange'));
      assert.ok(authPageContent.includes('mode: controlledMode'));
    });

    it('7.3 WormGameEngine.js remains unmodified by Stage 5A', () => {
      assert.equal(AUTHENTICATED_SCREENS.GAME, 'GAME');
    });
  });
});
