/**
 * client/src/App.jsx
 * Screen routing and session orchestration root for Apple Worm Adventure.
 * 
 * - Bridges LevelSelectionPage to GamePlayPage upon level start.
 * - Sequential startup in handleNextLevel (validates level before starting session).
 * - Implements handleRestartSession returning authoritative fresh session to GamePlayPage.
 * - Intercepts Navbar navigation during active gameplay via pendingNavigation.
 * - Cleans up active session state on confirmed exit.
 * - Milestone 5: Mounts real authoritative VELoop Coin WalletPage when currentScreen === 'WALLET'.
 */

import { useState, useEffect, useRef } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { WalletProvider } from './context/WalletContext.jsx';
import Navbar from './components/common/Navbar.jsx';
import AuthPage from './pages/AuthPage.jsx';
import HomePage from './pages/HomePage.jsx';
import LevelSelectionPage from './pages/LevelSelectionPage.jsx';
import GamePlayPage from './pages/GamePlayPage.jsx';
import WalletPage from './pages/WalletPage.jsx';
import RewardCenterPage from './pages/RewardCenterPage.jsx';
import LeaderboardPage from './pages/LeaderboardPage.jsx';
import AchievementsPage from './pages/AchievementsPage.jsx';
import DailyChallengePage from './pages/DailyChallengePage.jsx';
import dailyChallengeService from './services/dailyChallengeService.js';
import levelService from './services/levelService.js';
import { GAME_NAME } from './config/gameConfig.js';
import {
  AUTHENTICATED_SCREENS,
  buildHistoryState,
  computeGameExitPlan,
  computePopStateAction,
  getUrlForAuthMode,
  getUrlForScreen,
  goHistoryBack,
  parseRouteFromHistoryEvent,
  parseRouteFromLocation,
  pushHistoryState,
  replaceHistoryState,
  resolveAuthenticatedScreen,
  resolveUnauthenticatedRoute,
} from './utils/navigationHistory.js';
import './App.css';

/**
 * Reusable placeholder view for milestones scheduled next in development.
 */
function PlaceholderScreen({ title, milestone, description, onBack }) {
  return (
    <div className="placeholder-wrapper">
      <div className="placeholder-card">
        <div className="placeholder-icon">🚧</div>
        <h2>{title}</h2>
        <span className="milestone-badge">{milestone}</span>
        <p>{description}</p>
        <button type="button" className="btn btn-primary" onClick={onBack}>
          ← Back to Dashboard
        </button>
      </div>
    </div>
  );
}

/**
 * Level Ready Screen - Confirms active backend game session creation.
 * Displays authoritative session ID and level specs.
 */
function LevelReadyScreen({ sessionData, onStartGame, onBack }) {
  if (!sessionData) {
    return (
      <div className="placeholder-wrapper">
        <div className="placeholder-card">
          <h2>No Active Session</h2>
          <p>Please select a level to initiate a game session.</p>
          <button type="button" className="btn btn-primary" onClick={onBack}>
            ← Back to Levels
          </button>
        </div>
      </div>
    );
  }

  const { session, level } = sessionData;
  const levelNumber = session.levelNumber || level?.levelNumber || 1;
  const levelTitle = level?.title || `Level ${levelNumber}`;

  const gridCols = session.initialState?.grid?.cols ?? level?.grid?.cols;
  const gridRows = session.initialState?.grid?.rows ?? level?.grid?.rows;
  const gridText =
    gridCols !== undefined && gridRows !== undefined ? `${gridCols} × ${gridRows}` : 'Not configured';

  const moveLimitText =
    level?.moveLimit !== undefined && level?.moveLimit !== null
      ? `${level.moveLimit} moves`
      : 'Not configured';

  const applesCount =
    session.initialState?.apples !== undefined
      ? session.initialState.apples.length
      : Array.isArray(level?.apples)
      ? level.apples.length
      : 'Not configured';

  return (
    <div className="level-ready-wrapper">
      <div className="level-ready-card">
        <span className="ready-badge">Session Active</span>
        <h2>{levelTitle}</h2>

        <div className="milestone-notice">
          <span className="notice-icon">🎮</span>
          <div>
            <strong>Interactive Gameplay Ready:</strong>
            <p>
              Session initialized on server. Canvas simulation, physics engine, and controls are connected.
            </p>
          </div>
        </div>

        <div className="session-spec-box">
          <h3>Authoritative Session Details</h3>
          <div className="session-details-list">
            <div>
              <span>Game Session ID:</span>
              <code>{session._id || session.id || 'N/A'}</code>
            </div>
            <div>
              <span>Status:</span>
              <strong className="status-active">{session.status || 'ACTIVE'}</strong>
            </div>
            <div>
              <span>Difficulty:</span>
              <strong>{level?.difficulty?.toUpperCase() || 'Not configured'}</strong>
            </div>
            <div>
              <span>Grid Dimensions:</span>
              <strong>{gridText}</strong>
            </div>
            <div>
              <span>Move Limit:</span>
              <strong>{moveLimitText}</strong>
            </div>
            <div>
              <span>Apples on Board:</span>
              <strong>{applesCount}</strong>
            </div>
          </div>
        </div>

        <div className="level-ready-actions">
          <button type="button" className="btn btn-primary" onClick={onStartGame}>
            Play Level ▶
          </button>
          <button type="button" className="btn btn-secondary" onClick={onBack}>
            ← Back to Level Map
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Unauthenticated Auth Shell - Synchronizes login/register mode with Browser History API
 * while guaranteeing protected application routes are never exposed while logged out.
 */
function UnauthenticatedShell() {
  const [authMode, setAuthMode] = useState(
    () => resolveUnauthenticatedRoute(parseRouteFromLocation(window.location)).authMode
  );
  const authModeRef = useRef(authMode);

  useEffect(() => {
    authModeRef.current = authMode;
  }, [authMode]);

  useEffect(() => {
    const initialUrl = getUrlForAuthMode(authModeRef.current);
    replaceHistoryState(
      window.history,
      buildHistoryState({ kind: 'AUTH', authMode: authModeRef.current }),
      initialUrl
    );

    const handlePopState = (event) => {
      const parsed = parseRouteFromHistoryEvent(event?.state, window.location);
      const next = resolveUnauthenticatedRoute(parsed);

      if (next.redirected) {
        replaceHistoryState(
          window.history,
          buildHistoryState({ kind: 'AUTH', authMode: authModeRef.current }),
          getUrlForAuthMode(authModeRef.current)
        );
        return;
      }

      setAuthMode(next.authMode);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const handleAuthModeChange = (nextMode) => {
    const normalized = nextMode === 'register' ? 'register' : 'login';
    if (normalized === authMode) return;
    setAuthMode(normalized);
    pushHistoryState(
      window.history,
      buildHistoryState({ kind: 'AUTH', authMode: normalized }),
      getUrlForAuthMode(normalized)
    );
  };

  return <AuthPage mode={authMode} onModeChange={handleAuthModeChange} />;
}

/**
 * Authenticated Shell - Manages active game sessions and History API URL routing.
 */
function AuthenticatedShell({ user }) {
  const userRole = user?.role || 'player';
  const [currentScreen, setCurrentScreen] = useState(
    () =>
      resolveAuthenticatedScreen(parseRouteFromLocation(window.location), {
        userRole,
        hasActiveGameSession: false,
      }).screen
  );
  const [activeGameSession, setActiveGameSession] = useState(null);
  const [pendingNavigation, setPendingNavigation] = useState(null);
  const [exitConfirmation, setExitConfirmation] = useState(null);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean' ? navigator.onLine : true
  );

  const stateRef = useRef({
    currentScreen,
    activeGameSession,
    userRole,
  });
  const hasPushedGameEntryRef = useRef(false);
  const enteredGameFromRef = useRef(null);
  const poppedFromScreenRef = useRef(null);
  const exitConfirmationRef = useRef(null);
  const skipNextPopstateScreenRef = useRef(null);
  const popStateHandlerRef = useRef(null);

  useEffect(() => {
    stateRef.current = {
      currentScreen,
      activeGameSession,
      userRole,
    };
  }, [currentScreen, activeGameSession, userRole]);

  useEffect(() => {
    exitConfirmationRef.current = exitConfirmation;
  }, [exitConfirmation]);

  useEffect(() => {
    popStateHandlerRef.current = (event) => {
      const snapshot = stateRef.current;
      const isDailySession = Boolean(
        snapshot.activeGameSession?.isDailyChallenge ||
          snapshot.activeGameSession?.session?.isDailyChallenge
      );

      const action = computePopStateAction({
        eventState: event?.state,
        locationLike: window.location,
        currentScreen: snapshot.currentScreen,
        hasActiveGameSession: Boolean(snapshot.activeGameSession),
        isDailySession,
        userRole: snapshot.userRole,
        skipScreen: skipNextPopstateScreenRef.current,
      });

      skipNextPopstateScreenRef.current = null;

      if (action.type === 'SKIP_POPSTATE') {
        return;
      }

      if (action.type === 'DEFER_GAME_EXIT') {
        const levelNumber =
          snapshot.activeGameSession?.session?.levelNumber ||
          snapshot.activeGameSession?.level?.levelNumber ||
          null;
        const gameUrl = getUrlForScreen(AUTHENTICATED_SCREENS.GAME, {
          levelNumber,
          isDailyChallenge: isDailySession,
        });

        // Synchronously hold the active game URL on browser history while asking confirmation
        pushHistoryState(
          window.history,
          buildHistoryState({
            kind: 'APP',
            screen: AUTHENTICATED_SCREENS.GAME,
            levelNumber,
            isDailyChallenge: isDailySession,
          }),
          gameUrl
        );

        if (!exitConfirmationRef.current) {
          poppedFromScreenRef.current = action.destinationScreen;
          const confirmPayload = { destination: action.destinationScreen };
          exitConfirmationRef.current = confirmPayload;
          setExitConfirmation(confirmPayload);
        }
        return;
      }

      if (action.shouldReplaceHistory) {
        replaceHistoryState(
          window.history,
          buildHistoryState({ kind: 'APP', screen: action.screen }),
          action.url
        );
      }

      stateRef.current = {
        ...snapshot,
        currentScreen: action.screen,
      };
      setCurrentScreen(action.screen);
    };
  });

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Stamp initial browser history state and listen for Back/Forward navigation
  useEffect(() => {
    const initialSnapshot = stateRef.current;
    const initialResolved = resolveAuthenticatedScreen(
      { kind: 'APP', screen: initialSnapshot.currentScreen },
      {
        userRole: initialSnapshot.userRole,
        hasActiveGameSession: Boolean(initialSnapshot.activeGameSession),
      }
    );

    replaceHistoryState(
      window.history,
      buildHistoryState({ kind: 'APP', screen: initialResolved.screen }),
      initialResolved.url
    );

    const onPopState = (event) => {
      if (typeof popStateHandlerRef.current === 'function') {
        popStateHandlerRef.current(event);
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  // Intercept navigation while in GAME to trigger safe abandonment / terminal verification
  const handleNavigate = (targetScreen) => {
    if (currentScreen === AUTHENTICATED_SCREENS.GAME && activeGameSession) {
      exitConfirmationRef.current = null;
      poppedFromScreenRef.current = null;
      setExitConfirmation(null);
      setPendingNavigation(targetScreen);
      return;
    }

    const resolved = resolveAuthenticatedScreen(
      { kind: 'APP', screen: targetScreen },
      { userRole, hasActiveGameSession: Boolean(activeGameSession) }
    );

    if (resolved.screen === currentScreen) {
      return;
    }

    stateRef.current = {
      ...stateRef.current,
      currentScreen: resolved.screen,
    };
    setCurrentScreen(resolved.screen);
    pushHistoryState(
      window.history,
      buildHistoryState({ kind: 'APP', screen: resolved.screen }),
      resolved.url
    );
  };

  // Called when GamePlayPage confirms terminal exit has been recorded
  const handleConfirmExit = (destination = null) => {
    const isDaily = Boolean(
      activeGameSession?.isDailyChallenge || activeGameSession?.session?.isDailyChallenge
    );
    const plan = computeGameExitPlan({
      destination,
      isDailyChallenge: isDaily,
      wasPopstate: false,
      hasPushedGameEntry: hasPushedGameEntryRef.current,
      enteredGameFrom: enteredGameFromRef.current,
      poppedFromScreen: poppedFromScreenRef.current,
      userRole,
    });

    hasPushedGameEntryRef.current = false;
    enteredGameFromRef.current = null;
    poppedFromScreenRef.current = null;
    exitConfirmationRef.current = null;

    stateRef.current = {
      ...stateRef.current,
      currentScreen: plan.screen,
      activeGameSession: null,
    };
    setActiveGameSession(null);
    setPendingNavigation(null);
    setExitConfirmation(null);
    setCurrentScreen(plan.screen);

    if (plan.historyAction === 'BACK') {
      skipNextPopstateScreenRef.current = plan.screen;
      goHistoryBack(window.history);
    } else {
      replaceHistoryState(
        window.history,
        buildHistoryState({ kind: 'APP', screen: plan.screen }),
        plan.url
      );
    }
  };

  // Called when the player chooses "Stay in Game" on exit confirmation or exit notice
  const handleCancelExit = () => {
    exitConfirmationRef.current = null;
    poppedFromScreenRef.current = null;
    setExitConfirmation(null);
    setPendingNavigation(null);
  };

  // Called from LevelSelectionPage modal
  const handleStartGame = (sessionData, levelData) => {
    const levelNumber = sessionData?.levelNumber || levelData?.levelNumber || null;
    enteredGameFromRef.current = currentScreen;
    hasPushedGameEntryRef.current = true;
    poppedFromScreenRef.current = null;
    exitConfirmationRef.current = null;
    skipNextPopstateScreenRef.current = null;

    const nextSession = { session: sessionData, level: levelData };
    stateRef.current = {
      ...stateRef.current,
      currentScreen: AUTHENTICATED_SCREENS.GAME,
      activeGameSession: nextSession,
    };
    setActiveGameSession(nextSession);
    setPendingNavigation(null);
    setExitConfirmation(null);
    setCurrentScreen(AUTHENTICATED_SCREENS.GAME);

    pushHistoryState(
      window.history,
      buildHistoryState({
        kind: 'APP',
        screen: AUTHENTICATED_SCREENS.GAME,
        levelNumber,
        isDailyChallenge: false,
      }),
      getUrlForScreen(AUTHENTICATED_SCREENS.GAME, { levelNumber, isDailyChallenge: false })
    );
  };

  // Initiates fresh session for same level on restart and updates parent state
  const handleRestartSession = async (levelNumber) => {
    const res = await levelService.startLevelSession(levelNumber);
    if (res && res.success && res.data) {
      setActiveGameSession((prev) => ({
        ...prev,
        session: res.data,
      }));
      return res.data;
    }
    throw new Error(res?.message || 'Failed to start a new game session.');
  };

  // Sequential Next-Level Transition (validates level configuration before starting session)
  const handleNextLevel = async (nextLevelNumber) => {
    if (activeGameSession?.isDailyChallenge) {
      handleConfirmExit(AUTHENTICATED_SCREENS.DAILY);
      return;
    }

    try {
      const levelRes = await levelService.getLevelByNumber(nextLevelNumber);
      if (!levelRes || !levelRes.success || !levelRes.data) {
        throw new Error('Failed to load level configuration.');
      }

      const sessionRes = await levelService.startLevelSession(nextLevelNumber);
      if (!sessionRes || !sessionRes.success || !sessionRes.data?._id) {
        throw new Error('Failed to initiate session for next level.');
      }

      poppedFromScreenRef.current = null;
      exitConfirmationRef.current = null;
      skipNextPopstateScreenRef.current = null;
      const nextSession = { session: sessionRes.data, level: levelRes.data };
      stateRef.current = {
        ...stateRef.current,
        currentScreen: AUTHENTICATED_SCREENS.GAME,
        activeGameSession: nextSession,
      };
      setActiveGameSession(nextSession);
      setPendingNavigation(null);
      setExitConfirmation(null);
      setCurrentScreen(AUTHENTICATED_SCREENS.GAME);

      replaceHistoryState(
        window.history,
        buildHistoryState({
          kind: 'APP',
          screen: AUTHENTICATED_SCREENS.GAME,
          levelNumber: nextLevelNumber,
          isDailyChallenge: false,
        }),
        getUrlForScreen(AUTHENTICATED_SCREENS.GAME, {
          levelNumber: nextLevelNumber,
          isDailyChallenge: false,
        })
      );
    } catch (err) {
      console.error('Failed to transition to next level:', err);
      hasPushedGameEntryRef.current = false;
      enteredGameFromRef.current = null;
      poppedFromScreenRef.current = null;
      exitConfirmationRef.current = null;
      stateRef.current = {
        ...stateRef.current,
        currentScreen: AUTHENTICATED_SCREENS.LEVELS,
        activeGameSession: null,
      };
      setActiveGameSession(null);
      setPendingNavigation(null);
      setExitConfirmation(null);
      setCurrentScreen(AUTHENTICATED_SCREENS.LEVELS);
      replaceHistoryState(
        window.history,
        buildHistoryState({ kind: 'APP', screen: AUTHENTICATED_SCREENS.LEVELS }),
        getUrlForScreen(AUTHENTICATED_SCREENS.LEVELS)
      );
    }
  };

  // Dedicated Daily Challenge Launcher
  const handleStartDailyChallenge = async (date) => {
    try {
      const res = await dailyChallengeService.startDailyChallenge(date);
      if (res && res.success && res.session) {
        const levelRes = await levelService.getLevelByNumber(res.levelNumber);
        enteredGameFromRef.current = currentScreen;
        hasPushedGameEntryRef.current = true;
        poppedFromScreenRef.current = null;
        exitConfirmationRef.current = null;
        skipNextPopstateScreenRef.current = null;

        const nextSession = {
          session: res.session,
          level: levelRes?.data || {
            levelNumber: res.levelNumber,
            title: `Daily Challenge - Level ${res.levelNumber}`,
          },
          isDailyChallenge: true,
          challengeDate: res.date,
        };
        stateRef.current = {
          ...stateRef.current,
          currentScreen: AUTHENTICATED_SCREENS.GAME,
          activeGameSession: nextSession,
        };
        setActiveGameSession(nextSession);
        setPendingNavigation(null);
        setExitConfirmation(null);
        setCurrentScreen(AUTHENTICATED_SCREENS.GAME);

        pushHistoryState(
          window.history,
          buildHistoryState({
            kind: 'APP',
            screen: AUTHENTICATED_SCREENS.GAME,
            levelNumber: res.levelNumber,
            isDailyChallenge: true,
          }),
          getUrlForScreen(AUTHENTICATED_SCREENS.GAME, {
            levelNumber: res.levelNumber,
            isDailyChallenge: true,
          })
        );
      }
    } catch (err) {
      console.error('Failed to start daily challenge:', err);
      alert(err.message || "Unable to start today's daily challenge.");
    }
  };

  return (
    <div className="app-shell">
      <Navbar currentScreen={currentScreen} onNavigate={handleNavigate} isOnline={isOnline} />
      {!isOnline && (
        <div className="offline-banner" role="alert">
          <span className="offline-icon">📡</span>
          <div className="offline-content">
            <strong>Offline Mode:</strong> Internet connection unavailable. Static shell and local puzzle gameplay are active, but syncing rewards, streaks, and wallet balance requires an active network.
          </div>
        </div>
      )}
      <main className="main-viewport">
        {currentScreen === 'HOME' && <HomePage onNavigate={handleNavigate} />}

        {currentScreen === 'LEVELS' && (
          <LevelSelectionPage
            onNavigate={handleNavigate}
            onStartGame={handleStartGame}
          />
        )}

        {currentScreen === 'GAME_READY' && (
          <LevelReadyScreen
            sessionData={activeGameSession}
            onStartGame={() => handleNavigate('GAME')}
            onBack={() => handleNavigate('LEVELS')}
          />
        )}

        {currentScreen === 'GAME' && activeGameSession && (
          <GamePlayPage
            sessionData={activeGameSession.session}
            levelData={activeGameSession.level}
            isDailyChallenge={Boolean(activeGameSession.isDailyChallenge || activeGameSession.session?.isDailyChallenge)}
            challengeDate={activeGameSession.challengeDate || activeGameSession.session?.challengeDate}
            pendingNavigation={pendingNavigation}
            exitConfirmation={exitConfirmation}
            onConfirmExit={handleConfirmExit}
            onCancelExit={handleCancelExit}
            onNextLevel={handleNextLevel}
            onRestartSession={handleRestartSession}
          />
        )}

        {currentScreen === 'WALLET' && (
          <WalletPage onNavigate={handleNavigate} />
        )}

        {currentScreen === 'REWARDS' && (
          <RewardCenterPage onNavigate={handleNavigate} />
        )}

        {currentScreen === 'LEADERBOARD' && (
          <LeaderboardPage onNavigate={handleNavigate} />
        )}

        {currentScreen === 'ACHIEVEMENTS' && (
          <AchievementsPage onNavigate={handleNavigate} />
        )}

        {currentScreen === 'DAILY' && (
          <DailyChallengePage
            onNavigate={handleNavigate}
            onStartDailyChallenge={handleStartDailyChallenge}
          />
        )}

        {currentScreen === 'ADMIN' && userRole === 'admin' && (
          <PlaceholderScreen
            title="Administrator Level Editor"
            milestone="Frontend Milestone 6"
            description="Level draft authoring, obstacle layout validation, and publishing dashboard."
            onBack={() => handleNavigate('HOME')}
          />
        )}
      </main>
    </div>
  );
}

/**
 * Screen manager controlling auth gate and History API shells.
 */
function GameApp() {
  const { user, isAuthenticated, isLoading } = useAuth();

  // Loading Splash Screen while checking JWT session
  if (isLoading) {
    return (
      <div className="splash-screen" role="status" aria-live="polite">
        <div className="splash-card">
          <div className="splash-worm-animation">🐛</div>
          <h1 className="splash-title">{GAME_NAME}</h1>
          <p className="splash-subtitle">Connecting to VELoop Rewards...</p>
          <div className="loading-bar">
            <div className="loading-fill"></div>
          </div>
        </div>
      </div>
    );
  }

  // Unauthenticated players see the Auth Portal
  if (!isAuthenticated) {
    return <UnauthenticatedShell />;
  }

  const userKey = user?._id || user?.id || user?.email || 'auth';
  return <AuthenticatedShell key={userKey} user={user} />;
}

export function App() {
  return (
    <AuthProvider>
      <WalletProvider>
        <GameApp />
      </WalletProvider>
    </AuthProvider>
  );
}

export default App;