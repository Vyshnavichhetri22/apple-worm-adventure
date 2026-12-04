/**
 * @file navigationHistory.js
 * @description Pure HTML5 History API route parsing, authorization/session guards,
 * and safe history state helpers for Apple Worm Adventure.
 */

export const HISTORY_STATE_APP_TAG = 'apple-worm-adventure';

export const AUTHENTICATED_SCREENS = Object.freeze({
  HOME: 'HOME',
  LEVELS: 'LEVELS',
  DAILY: 'DAILY',
  WALLET: 'WALLET',
  REWARDS: 'REWARDS',
  LEADERBOARD: 'LEADERBOARD',
  ACHIEVEMENTS: 'ACHIEVEMENTS',
  ADMIN: 'ADMIN',
  GAME: 'GAME',
  GAME_READY: 'GAME_READY',
});

const STATIC_SCREEN_HASHES = Object.freeze({
  HOME: '#/',
  LEVELS: '#/levels',
  DAILY: '#/daily',
  WALLET: '#/wallet',
  REWARDS: '#/rewards',
  LEADERBOARD: '#/leaderboard',
  ACHIEVEMENTS: '#/achievements',
  ADMIN: '#/admin',
});

const PATH_TO_SCREEN = Object.freeze({
  '/': 'HOME',
  '/home': 'HOME',
  '/dashboard': 'HOME',
  '/levels': 'LEVELS',
  '/daily': 'DAILY',
  '/wallet': 'WALLET',
  '/rewards': 'REWARDS',
  '/leaderboard': 'LEADERBOARD',
  '/achievements': 'ACHIEVEMENTS',
  '/admin': 'ADMIN',
});

/**
 * Computes canonical hash-based URL for an authenticated application screen.
 * Hash routes preserve Vercel static hosting refreshes without server rewrites.
 */
export function getUrlForScreen(screen, options = {}) {
  if (Object.prototype.hasOwnProperty.call(STATIC_SCREEN_HASHES, screen)) {
    return STATIC_SCREEN_HASHES[screen];
  }

  const levelNum =
    options?.levelNumber !== undefined && options?.levelNumber !== null
      ? Number(options.levelNumber)
      : null;

  if (screen === AUTHENTICATED_SCREENS.GAME) {
    if (options?.isDailyChallenge) {
      return '#/game/daily';
    }
    if (Number.isInteger(levelNum) && levelNum > 0) {
      return `#/game/${levelNum}`;
    }
    return '#/game';
  }

  if (screen === AUTHENTICATED_SCREENS.GAME_READY) {
    if (Number.isInteger(levelNum) && levelNum > 0) {
      return `#/game/${levelNum}/ready`;
    }
    return '#/levels';
  }

  return '#/';
}

/**
 * Computes canonical hash-based URL for unauthenticated AuthPage modes.
 */
export function getUrlForAuthMode(authMode = 'login') {
  return authMode === 'register' ? '#/register' : '#/login';
}

/**
 * Extracts normalized route descriptor from a Location-like object.
 * Prefers hash routes (`#/levels`, `#/game/3`) and falls back to pathname (`/levels`).
 */
export function parseRouteFromLocation(locationLike) {
  const hash = typeof locationLike?.hash === 'string' ? locationLike.hash : '';
  const pathname = typeof locationLike?.pathname === 'string' ? locationLike.pathname : '/';

  let rawPath = '/';
  if (hash && hash.startsWith('#')) {
    rawPath = hash.slice(1) || '/';
    if (!rawPath.startsWith('/')) {
      rawPath = `/${rawPath}`;
    }
  } else if (pathname) {
    rawPath = pathname;
  }

  const cleanPath = rawPath.split('?')[0].replace(/\/+$/, '') || '/';
  const lower = cleanPath.toLowerCase();

  if (lower === '/login') {
    return {
      kind: 'AUTH',
      authMode: 'login',
      screen: AUTHENTICATED_SCREENS.HOME,
      levelNumber: null,
      isDailyChallenge: false,
    };
  }

  if (lower === '/register' || lower === '/signup') {
    return {
      kind: 'AUTH',
      authMode: 'register',
      screen: AUTHENTICATED_SCREENS.HOME,
      levelNumber: null,
      isDailyChallenge: false,
    };
  }

  if (Object.prototype.hasOwnProperty.call(PATH_TO_SCREEN, lower)) {
    return {
      kind: 'APP',
      authMode: 'login',
      screen: PATH_TO_SCREEN[lower],
      levelNumber: null,
      isDailyChallenge: false,
    };
  }

  if (lower === '/game/daily') {
    return {
      kind: 'APP',
      authMode: 'login',
      screen: AUTHENTICATED_SCREENS.GAME,
      levelNumber: null,
      isDailyChallenge: true,
    };
  }

  const readyMatch = lower.match(/^\/game\/(\d+)\/ready$/);
  if (readyMatch) {
    return {
      kind: 'APP',
      authMode: 'login',
      screen: AUTHENTICATED_SCREENS.GAME_READY,
      levelNumber: Number(readyMatch[1]),
      isDailyChallenge: false,
    };
  }

  const gameMatch = lower.match(/^\/game\/(\d+)$/);
  if (gameMatch) {
    return {
      kind: 'APP',
      authMode: 'login',
      screen: AUTHENTICATED_SCREENS.GAME,
      levelNumber: Number(gameMatch[1]),
      isDailyChallenge: false,
    };
  }

  if (lower === '/game') {
    return {
      kind: 'APP',
      authMode: 'login',
      screen: AUTHENTICATED_SCREENS.GAME,
      levelNumber: null,
      isDailyChallenge: false,
    };
  }

  return {
    kind: 'APP',
    authMode: 'login',
    screen: AUTHENTICATED_SCREENS.HOME,
    levelNumber: null,
    isDailyChallenge: false,
  };
}

/**
 * Extracts a route descriptor from popstate `event.state` when valid,
 * otherwise falls back safely to parsing `locationLike`.
 */
export function parseRouteFromHistoryEvent(eventState, locationLike) {
  if (
    eventState &&
    typeof eventState === 'object' &&
    eventState.app === HISTORY_STATE_APP_TAG
  ) {
    if (eventState.kind === 'AUTH') {
      return {
        kind: 'AUTH',
        authMode: eventState.authMode === 'register' ? 'register' : 'login',
        screen: AUTHENTICATED_SCREENS.HOME,
        levelNumber: null,
        isDailyChallenge: false,
      };
    }

    if (
      eventState.kind === 'APP' &&
      typeof eventState.screen === 'string' &&
      Object.prototype.hasOwnProperty.call(AUTHENTICATED_SCREENS, eventState.screen)
    ) {
      return {
        kind: 'APP',
        authMode: 'login',
        screen: eventState.screen,
        levelNumber:
          eventState.levelNumber !== undefined && eventState.levelNumber !== null
            ? Number(eventState.levelNumber)
            : null,
        isDailyChallenge: Boolean(eventState.isDailyChallenge),
      };
    }
  }

  return parseRouteFromLocation(locationLike);
}

/**
 * Applies role and active-session guards for an authenticated user.
 * Ensures unstarted GAME URLs, admin-only routes, and auth routes resolve safely.
 */
export function resolveAuthenticatedScreen(
  routeInput,
  { userRole = 'player', hasActiveGameSession = false } = {}
) {
  const inputScreen = routeInput?.screen;
  const isDaily = Boolean(routeInput?.isDailyChallenge);
  const levelNumber =
    routeInput?.levelNumber !== undefined && routeInput?.levelNumber !== null
      ? Number(routeInput.levelNumber)
      : null;

  if (!routeInput || routeInput.kind === 'AUTH') {
    return {
      screen: AUTHENTICATED_SCREENS.HOME,
      levelNumber: null,
      isDailyChallenge: false,
      url: STATIC_SCREEN_HASHES.HOME,
      redirected: true,
    };
  }

  const isKnownScreen =
    typeof inputScreen === 'string' &&
    Object.prototype.hasOwnProperty.call(AUTHENTICATED_SCREENS, inputScreen);

  if (!isKnownScreen) {
    return {
      screen: AUTHENTICATED_SCREENS.HOME,
      levelNumber: null,
      isDailyChallenge: false,
      url: STATIC_SCREEN_HASHES.HOME,
      redirected: true,
    };
  }

  if (inputScreen === AUTHENTICATED_SCREENS.ADMIN && userRole !== 'admin') {
    return {
      screen: AUTHENTICATED_SCREENS.HOME,
      levelNumber: null,
      isDailyChallenge: false,
      url: STATIC_SCREEN_HASHES.HOME,
      redirected: true,
    };
  }

  if (
    (inputScreen === AUTHENTICATED_SCREENS.GAME ||
      inputScreen === AUTHENTICATED_SCREENS.GAME_READY) &&
    !hasActiveGameSession
  ) {
    const fallbackScreen = isDaily
      ? AUTHENTICATED_SCREENS.DAILY
      : AUTHENTICATED_SCREENS.LEVELS;
    return {
      screen: fallbackScreen,
      levelNumber: null,
      isDailyChallenge: false,
      url: getUrlForScreen(fallbackScreen),
      redirected: true,
    };
  }

  return {
    screen: inputScreen,
    levelNumber,
    isDailyChallenge: isDaily,
    url: getUrlForScreen(inputScreen, { levelNumber, isDailyChallenge: isDaily }),
    redirected: false,
  };
}

/**
 * Ensures unauthenticated visitors never view or retain protected routes.
 */
export function resolveUnauthenticatedRoute(routeInput) {
  const isAuth = routeInput?.kind === 'AUTH';
  const authMode = routeInput?.authMode === 'register' ? 'register' : 'login';
  return {
    kind: 'AUTH',
    authMode,
    url: getUrlForAuthMode(authMode),
    redirected: !isAuth,
  };
}

/**
 * Builds a structured serializable History API state payload.
 */
export function buildHistoryState({
  kind = 'APP',
  screen = AUTHENTICATED_SCREENS.HOME,
  authMode = 'login',
  levelNumber = null,
  isDailyChallenge = false,
} = {}) {
  if (kind === 'AUTH') {
    return {
      app: HISTORY_STATE_APP_TAG,
      kind: 'AUTH',
      authMode: authMode === 'register' ? 'register' : 'login',
    };
  }

  return {
    app: HISTORY_STATE_APP_TAG,
    kind: 'APP',
    screen,
    levelNumber:
      levelNumber !== undefined && levelNumber !== null ? Number(levelNumber) : null,
    isDailyChallenge: Boolean(isDailyChallenge),
  };
}

/**
 * Safely invokes `history.pushState` without throwing in restricted environments.
 */
export function pushHistoryState(historyApi, stateObj, url) {
  if (!historyApi || typeof historyApi.pushState !== 'function') return false;
  try {
    historyApi.pushState(stateObj, '', url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Safely invokes `history.replaceState` without throwing in restricted environments.
 */
export function replaceHistoryState(historyApi, stateObj, url) {
  if (!historyApi || typeof historyApi.replaceState !== 'function') return false;
  try {
    historyApi.replaceState(stateObj, '', url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Safely invokes `history.back`.
 */
export function goHistoryBack(historyApi) {
  if (!historyApi || typeof historyApi.back !== 'function') return false;
  try {
    historyApi.back();
    return true;
  } catch {
    return false;
  }
}

/**
 * Computes the safe state/history transition when `popstate` fires for an
 * authenticated session. Guarantees active gameplay sessions are drained/abandoned
 * before leaving `GAME` and avoids infinite pushState/popstate loops.
 */
export function computePopStateAction({
  eventState,
  locationLike,
  currentScreen,
  hasActiveGameSession = false,
  isDailySession = false,
  userRole = 'player',
  skipScreen = null,
}) {
  const routeTarget = parseRouteFromHistoryEvent(eventState, locationLike);

  if (currentScreen === AUTHENTICATED_SCREENS.GAME && hasActiveGameSession) {
    // Always leave active GAME via safe abandonment/drain flow; never stay on GAME
    // if the popped target happens to be another GAME/AUTH route.
    const safeDestination = resolveAuthenticatedScreen(routeTarget, {
      userRole,
      hasActiveGameSession: false,
    });
    const fallbackScreen = isDailySession
      ? AUTHENTICATED_SCREENS.DAILY
      : AUTHENTICATED_SCREENS.LEVELS;
    const destinationScreen =
      routeTarget.kind === 'AUTH' ? fallbackScreen : safeDestination.screen;

    return {
      type: 'DEFER_GAME_EXIT',
      destinationScreen,
    };
  }

  if (skipScreen && routeTarget.screen === skipScreen) {
    return {
      type: 'SKIP_POPSTATE',
      routeTarget,
    };
  }

  const resolved = resolveAuthenticatedScreen(routeTarget, {
    userRole,
    hasActiveGameSession,
  });

  return {
    type: 'SET_SCREEN',
    screen: resolved.screen,
    url: resolved.url,
    shouldReplaceHistory: resolved.redirected,
  };
}

/**
 * Computes the history update plan after GamePlayPage confirms terminal exit.
 */
export function computeGameExitPlan({
  destination = null,
  isDailyChallenge = false,
  wasPopstate = false,
  hasPushedGameEntry = false,
  enteredGameFrom = null,
  poppedFromScreen = null,
  userRole = 'player',
}) {
  const fallback = isDailyChallenge
    ? AUTHENTICATED_SCREENS.DAILY
    : AUTHENTICATED_SCREENS.LEVELS;
  const target = destination || fallback;
  const resolved = resolveAuthenticatedScreen(
    { kind: 'APP', screen: target },
    { userRole, hasActiveGameSession: false }
  );

  let historyAction = 'REPLACE';
  if (
    !wasPopstate &&
    hasPushedGameEntry &&
    (enteredGameFrom === resolved.screen || poppedFromScreen === resolved.screen)
  ) {
    historyAction = 'BACK';
  }

  return {
    screen: resolved.screen,
    url: resolved.url,
    historyAction,
  };
}

/**
 * Safely invokes `history.forward`.
 */
export function goHistoryForward(historyApi) {
  if (!historyApi || typeof historyApi.forward !== 'function') return false;
  try {
    historyApi.forward();
    return true;
  } catch {
    return false;
  }
}
