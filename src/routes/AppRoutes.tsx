import React, { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import RouteProtection from "../Components/game/RouteProtection";
import AccessDenied from "../Components/utility/AccessDenied";
import LoadingSpinner from "../Components/utility/LoadingSpinner";
import WrongGameType from "../Components/utility/WrongGameType";
import { useAuthStore } from "../stores/authStore";

// Lazy-loaded components
const Lovers = lazy(() => import("../TruthandDear-Component/Lovers"));
const ThankYou = lazy(() => import("../Components/utility/ThankYou"));
const RockPaperScissors = lazy(
  () => import("../Components/game/RockPaperScissors")
);
const Friends = lazy(() => import("../TruthandDear-Component/Friends"));
const LoveGameMode = lazy(
  () => import("../TruthandDear-Component/LoveGameMode")
);
const FriendsGameMode = lazy(
  () => import("../TruthandDear-Component/FriendsGameMode")
);
const GameScreen = lazy(() => import("../Components/game/GameScreen"));
const TruthOrDare = lazy(() => import("../TruthandDear-Component/TruthOrDare"));
const EmojiGame = lazy(() => import("../Emoji-Component/EmojiGame"));

const Landing = lazy(() => import("../MainLanding"));
const TriviaGame = lazy(() => import("../Triva-Component/Trivia"));
const CafeOwnerDashboard = lazy(
  () => import("../Components/admin/CafeOwnerDashboard")
);
const Admin = lazy(() => import("../Components/admin/AdminPanel"));
const SuperAdminPanel = lazy(
  () => import("../Components/admin/SuperAdminPanel")
);
const Login = lazy(() => import("../Components/auth/Login"));

// Event Night Station Components
const TruthOrDareStation = lazy(() => import("../components/station/TruthOrDareStation"));
const LudoStation = lazy(() => import("../components/station/LudoStation"));
const TriviaStation = lazy(() => import("../components/station/TriviaStation"));
const EmojiGuessStation = lazy(() => import("../components/station/EmojiGuessStation"));
const EventLeaderboard = lazy(() => import("../components/station/EventLeaderboard"));
const EventNightLanding = lazy(() => import("../components/station/EventNightLanding"));
const Ludo3DDemo = lazy(() => import("../components/station/Ludo3DDemo"));

// Enhanced Card System Components
const EnhancedCardGenerator = lazy(
  () => import("../Components/cards/EnhancedCardGenerator")
);
const EnhancedQRScanner = lazy(
  () => import("../Components/cards/EnhancedQRScanner")
);
const WinnerCardGenerator = lazy(
  () => import("../Components/cards/WinnerCardGenerator")
);
const WinnerCardScanner = lazy(
  () => import("../Components/cards/WinnerCardScanner")
);
const GameResult = lazy(() => import("../Components/game/GameResult"));

interface ProtectedRouteProps {
  children: React.ReactElement;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { session } = useAuthStore();
  const location = useLocation();

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
};

interface RoleProtectedRouteProps {
  children: React.ReactElement;
  allowedRoles: Array<"ADMIN" | "CAFE_OWNER" | "USER" | "SUPER_ADMIN">;
}

const RoleProtectedRoute: React.FC<RoleProtectedRouteProps> = ({
  children,
  allowedRoles,
}) => {
  const { session, permissions, loading } = useAuthStore();
  const location = useLocation();

  if (loading || !permissions) {
    return <LoadingSpinner />;
  }

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  const hasPermission = allowedRoles.some((role) => permissions.includes(role));

  if (!hasPermission) {
    return <Navigate to="/access-denied" replace />;
  }

  return children;
};

const AppRoutes: React.FC = () => (
  <Suspense fallback={<LoadingSpinner />}>
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Landing />} />
      <Route path="/event-night" element={<EventNightLanding />} />
      <Route path="/game-select" element={<EnhancedQRScanner />} />
      <Route path="/thank-you" element={<ThankYou />} />
      <Route path="/access-denied" element={<AccessDenied />} />
      <Route path="/wrong-game-type" element={<WrongGameType />} />
      <Route path="/game-result" element={<GameResult />} />

      {/* Games */}
      <Route
        path="/lovers"
        element={
          <ProtectedRoute>
            <RouteProtection requiredGameType="lovers">
              <Lovers />
            </RouteProtection>
          </ProtectedRoute>
        }
      />
      <Route
        path="/friends"
        element={
          <ProtectedRoute>
            <RouteProtection requiredGameType="friends">
              <Friends />
            </RouteProtection>
          </ProtectedRoute>
        }
      />
      <Route
        path="/game-mode"
        element={
          <ProtectedRoute>
            <RouteProtection requiredGameType="lovers">
              <LoveGameMode />
            </RouteProtection>
          </ProtectedRoute>
        }
      />
      <Route
        path="/friends-game-mode"
        element={
          <ProtectedRoute>
            <RouteProtection requiredGameType="friends">
              <FriendsGameMode />
            </RouteProtection>
          </ProtectedRoute>
        }
      />
      <Route
        path="/game-screen"
        element={
          <ProtectedRoute>
            <RouteProtection requiredGameType="truth-dare">
              <GameScreen />
            </RouteProtection>
          </ProtectedRoute>
        }
      />
      <Route
        path="/trivia-game"
        element={
          <ProtectedRoute>
            <RouteProtection requiredGameType="trivia">
              <TriviaGame />
            </RouteProtection>
          </ProtectedRoute>
        }
      />
      <Route
        path="/truth-or-dare"
        element={
          <ProtectedRoute>
            <RouteProtection requiredGameType="truth-dare">
              <TruthOrDare />
            </RouteProtection>
          </ProtectedRoute>
        }
      />
      <Route
        path="/rock-paper-scissors"
        element={
          <ProtectedRoute>
            <RouteProtection requiredGameType="rock-paper-scissors">
              <RockPaperScissors />
            </RouteProtection>
          </ProtectedRoute>
        }
      />
      <Route
        path="/emoji-game"
        element={
          <ProtectedRoute>
            <RouteProtection requiredGameType="emoji">
              <EmojiGame />
            </RouteProtection>
          </ProtectedRoute>
        }
      />

      {/* Event Night Station Routes */}
      <Route path="/station/truth-or-dare" element={
        <StationWrapper 
          gameType="truth_or_dare"
          tabletId="tablet_1"
          gameTitle="Truth or Dare"
          gameDescription="Answer truthfully or complete daring challenges with your friends!"
          isGameActive={false}
          onGameStart={() => {}}
          onGameEnd={() => {}}
        >
          <TruthOrDareStation tabletId="tablet_1" />
        </StationWrapper>
      } />
      <Route path="/station/trivia" element={
        <StationWrapper 
          gameType="trivia"
          tabletId="tablet_2"
          gameTitle="Trivia Challenge"
          gameDescription="Test your knowledge with exciting trivia questions!"
          isGameActive={false}
          onGameStart={() => {}}
          onGameEnd={() => {}}
        >
          <TriviaStation tabletId="tablet_2" />
        </StationWrapper>
      } />
      <Route path="/station/emoji-guess" element={
        <StationWrapper 
          gameType="emoji_guess"
          tabletId="tablet_3"
          gameTitle="Emoji Guess"
          gameDescription="Guess the emoji and win points!"
          isGameActive={false}
          onGameStart={() => {}}
          onGameEnd={() => {}}
        >
          <EmojiGuessStation tabletId="tablet_3" />
        </StationWrapper>
      } />
      <Route path="/event-leaderboard" element={<EventLeaderboard />} />
      
      {/* 3D Ludo Demo Route */}
      <Route path="/ludo-3d-demo" element={<Ludo3DDemo />} />

      {/* Admin Routes */}
      <Route
        path="/admin/*"
        element={
          <RoleProtectedRoute allowedRoles={["ADMIN", "SUPER_ADMIN"]}>
            <Admin />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/super-admin/*"
        element={
          <RoleProtectedRoute allowedRoles={["SUPER_ADMIN"]}>
            <SuperAdminPanel />
          </RoleProtectedRoute>
        }
      />
      <Route
        path="/cafe-owner/dashboard"
        element={
          <RoleProtectedRoute allowedRoles={["CAFE_OWNER"]}>
            <CafeOwnerDashboard />
          </RoleProtectedRoute>
        }
      />

      {/* Enhanced Card System Routes */}
      <Route path="/enhanced-scanner" element={<EnhancedQRScanner />} />
      <Route path="/qr-scan" element={<EnhancedQRScanner />} />
      <Route
        path="/enhanced-card-generator"
        element={<EnhancedCardGenerator />}
      />
      <Route path="/winner-card-scanner" element={<WinnerCardScanner />} />
      <Route 
        path="/winner-card-generator" 
        element={
          <WinnerCardGenerator 
            winnerData={{
              playerId: '',
              playerName: '',
              gameType: '',
              score: 0,
              prize: '',
              timestamp: new Date().toISOString(),
              sessionId: ''
            }}
          />
        } 
      />
    </Routes>
  </Suspense>
);

export default AppRoutes;
