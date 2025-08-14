import { createBrowserHistory } from "history";
import React, { createContext, useEffect, useMemo } from "react";
import { unstable_HistoryRouter as HistoryRouter } from "react-router-dom";
import "./App.css";
import GameTimer from "./Components/game/GameTimer";
import GlobalSessionProtection from "./Components/game/GlobalSessionProtection";
import SessionExpiryHandler from "./Components/game/SessionExpiryHandler";
import SessionStatus from "./Components/game/SessionStatus";
import ErrorBoundary from "./Components/utility/ErrorBoundary";
import LoadingSpinner from "./Components/utility/LoadingSpinner";
import UserNav from "./Components/utility/UserNav";
import AppRoutes from "./routes/AppRoutes";
import { TimeService } from "./services/timeService";
import { useAuthStore } from "./stores/authStore";
import { useSessionStore } from "./stores/sessionStore";

interface TimeContextType {
  remainingTime: number;
  startTimer: (duration: number) => void;
  resetTimer: (options?: { time?: number; expire?: boolean }) => void;
  isExpired: boolean;
  formatTime: (seconds: number) => string;
  updateTimer: (remainingTime: number, isExpired: boolean) => void;
}

export const TimeContext = createContext<TimeContextType | null>(null);

const history = createBrowserHistory();

const App: React.FC = () => {
  const {
    remainingTime,
    isTimerActive,
    isExpired,
  } = useSessionStore();
  const { initialize, loading: authLoading } = useAuthStore();

  // Initialize auth on app start
  useEffect(() => {
    initialize();
  }, [initialize]);

  const contextValue = useMemo(
    () => ({
      remainingTime,
      startTimer: (duration: number) => TimeService.initializeTimer(duration),
      resetTimer: (options?: { time?: number; expire?: boolean }) => {
        // TimeService doesn't have reset with options, so we'll clear and reinitialize
        TimeService.clearTimer();
        if (options?.time) {
          TimeService.initializeTimer(options.time / 60);
        }
      },
      isExpired,
      formatTime: (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
      },
      updateTimer: (remainingTime: number, isExpired: boolean) => {
        // This function can be used to manually update timer state if needed
        TimeService.clearTimer();
        if (remainingTime > 0) {
          TimeService.initializeTimer(remainingTime / 60);
        }
      },
    }),
    [
      remainingTime,
      isExpired,
    ]
  );

  return (
    <ErrorBoundary>
      <TimeContext.Provider value={contextValue}>
        <HistoryRouter
          history={history as any}
          future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
        >
          {authLoading ? (
            <div className="flex items-center justify-center min-h-screen">
              <LoadingSpinner />
            </div>
          ) : (
            <>
              <UserNav />
              {isTimerActive && <GameTimer />}
              <GlobalSessionProtection />
              <SessionExpiryHandler />
              <SessionStatus />
              <AppRoutes />
            </>
          )}
        </HistoryRouter>
      </TimeContext.Provider>
    </ErrorBoundary>
  );
};

export default App;
