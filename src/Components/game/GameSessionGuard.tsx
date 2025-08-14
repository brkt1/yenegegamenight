import { AnimatePresence, motion } from 'framer-motion';
import { ReactNode, useEffect, useState } from 'react';
import { FaArrowLeft, FaGamepad, FaTimes } from 'react-icons/fa';
import { useLocation, useNavigate } from 'react-router-dom';
import { TimeService } from '../../services/timeService';
import { useSessionStore } from '../../stores/sessionStore';

interface GameSessionGuardProps {
  children: ReactNode;
  requiredGameType?: string; // Specific game type required for this route
}

export const GameSessionGuard = ({ children, requiredGameType }: GameSessionGuardProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isExpired, currentSession, remainingTime } = useSessionStore();
  const [showReturnBanner, setShowReturnBanner] = useState(false);

  // Check if user is trying to access a different game during active session
  const isWrongGameType = requiredGameType && 
    currentSession?.gameTypeId && 
    currentSession.gameTypeId !== requiredGameType;

  // Check if session is active and valid
  const isSessionValid = TimeService.isGameActive() && !isExpired && currentSession;

  useEffect(() => {
    // If session expired, redirect to thank you
    if (isExpired) {
      console.log("GameSessionGuard: Session expired, redirecting to /thank-you");
      navigate('/thank-you');
      return;
    }

    // If no active session, redirect to game selection
    if (!isSessionValid) {
      console.log("GameSessionGuard: No active session, redirecting to /game-select");
      navigate('/game-select');
      return;
    }

    // If user is trying to access wrong game type, show return banner
    if (isWrongGameType) {
      console.log("GameSessionGuard: Wrong game type, showing return banner");
      setShowReturnBanner(true);
      return;
    }

    // Hide return banner if everything is correct
    setShowReturnBanner(false);
  }, [isExpired, isSessionValid, isWrongGameType, navigate, currentSession]);

  // Handle returning to the correct game
  const handleReturnToGame = () => {
    if (currentSession?.gameTypeId) {
      // Map game type ID to route path
      const gameRoutes: Record<string, string> = {
        'trivia': '/trivia-game',
        'truth-dare': '/truth-or-dare',
        'rock-paper-scissors': '/rock-paper-scissors',
        'emoji': '/emoji-game',
      };
      
      const correctRoute = gameRoutes[currentSession.gameTypeId] || '/game-select';
      navigate(correctRoute);
    }
  };

  // Handle quitting the game
  const handleQuitGame = async () => {
    try {
      // End the current session
      const { endSession } = useSessionStore.getState();
      await endSession();
      
      // Redirect to game selection
      navigate('/game-select');
    } catch (error) {
      console.error('Failed to quit game:', error);
    }
  };

  // Don't render children if session is invalid
  if (!isSessionValid) {
    return null;
  }

  return (
    <>
      {/* Return to Game Banner - Shows when user is on wrong route */}
      <AnimatePresence>
        {showReturnBanner && (
          <motion.div
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -100, opacity: 0 }}
            className="fixed top-0 left-0 right-0 z-50 bg-gradient-to-r from-red-600 to-red-800 text-white p-4 shadow-lg"
          >
            <div className="max-w-4xl mx-auto flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <FaGamepad className="text-xl" />
                <div>
                  <h3 className="font-bold text-lg">Active Game Session</h3>
                  <p className="text-sm opacity-90">
                    You have an active game running. Return to continue playing!
                  </p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3">
                <div className="text-center">
                  <div className="text-xs opacity-75">Time Remaining</div>
                  <div className="font-mono font-bold">
                    {Math.floor(remainingTime / 60)}:{(remainingTime % 60).toString().padStart(2, '0')}
                  </div>
                </div>
                
                <button
                  onClick={handleReturnToGame}
                  className="bg-white text-red-600 px-4 py-2 rounded-lg font-semibold hover:bg-gray-100 transition-colors flex items-center space-x-2"
                >
                  <FaArrowLeft />
                  <span>Return to Game</span>
                </button>
                
                <button
                  onClick={handleQuitGame}
                  className="bg-red-700 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-600 transition-colors flex items-center space-x-2"
                >
                  <FaTimes />
                  <span>Quit Game</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Render the protected content */}
      {children}
    </>
  );
};
