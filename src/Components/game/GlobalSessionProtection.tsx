import { AnimatePresence, motion } from 'framer-motion';
import React, { useEffect, useMemo, useState } from 'react';
import { FaArrowLeft, FaClock, FaGamepad, FaTimes } from 'react-icons/fa';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSessionStore } from '../../stores/sessionStore';

const GlobalSessionProtection: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentSession, remainingTime, isTimerActive } = useSessionStore();
  const [showBanner, setShowBanner] = useState(false);

  // List of game routes that should NOT show the banner
  const gameRoutes = useMemo(() => [
    '/trivia-game',
    '/truth-or-dare', 
    '/rock-paper-scissors',
    '/emoji-game',
    '/lovers',
    '/friends',
    '/game-mode',
    '/friends-game-mode',
    '/game-screen'
  ], []);

  // Check if current location is a game route - memoized to prevent infinite re-renders
  const isOnGameRoute = useMemo(() => {
    return gameRoutes.some(route => location.pathname.startsWith(route));
  }, [gameRoutes, location.pathname]);

  useEffect(() => {
    // Show banner if:
    // 1. User has active session
    // 2. Timer is active
    // 3. User is NOT on a game route
    // 4. User is NOT on scanner or landing page
    const shouldShowBanner = isTimerActive && 
      currentSession && 
      !isOnGameRoute &&
      !location.pathname.includes('/game-select') &&
      !location.pathname.includes('/login') &&
      !location.pathname.includes('/thank-you') &&
      !location.pathname.includes('/access-denied') &&
      location.pathname !== '/';

    setShowBanner(shouldShowBanner);
  }, [isTimerActive, currentSession, isOnGameRoute, location.pathname]);

  // Handle returning to the correct game
  const handleReturnToGame = () => {
    if (currentSession?.gameTypeId) {
      // Map game type ID to route path
      const gameRoutes: Record<string, string> = {
        'trivia': '/trivia-game',
        'truth-dare': '/truth-or-dare',
        'rock-paper-scissors': '/rock-paper-scissors',
        'emoji': '/emoji-game',
        'lovers': '/lovers',
        'friends': '/friends',
      };
      
      const correctRoute = gameRoutes[currentSession.gameTypeId] || '/game-select';
      navigate(correctRoute);
    }
  };

  // Handle quitting the game
  const handleQuitGame = async () => {
    try {
      const { endSession } = useSessionStore.getState();
      await endSession();
      navigate('/game-select');
    } catch (error) {
      console.error('Failed to quit game:', error);
    }
  };

  // Don't show banner if no active session
  if (!showBanner) {
    return null;
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -100, opacity: 0 }}
        className="fixed top-0 left-0 right-0 z-50 bg-gradient-to-r from-orange-600 to-red-600 text-white p-3 shadow-lg border-b-2 border-orange-400"
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <FaGamepad className="text-xl text-orange-200" />
            <div>
              <h3 className="text-base font-bold">🎮 Active Game Session</h3>
              <p className="text-xs opacity-90">
                You have a game running! Return to continue playing.
              </p>
              <p className="text-xs text-orange-200 font-medium mt-1">
                ⚠️ Timer cannot be paused - game continues running
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            {/* Timer Display */}
            <div className="hidden sm:flex items-center space-x-2 bg-black/20 px-3 py-1 rounded-lg">
              <FaClock className="text-orange-200 text-sm" />
              <div className="text-center">
                <div className="text-xs opacity-75">Time Left</div>
                <div className="font-mono font-bold text-sm">
                  {Math.floor(remainingTime / 60)}:{(remainingTime % 60).toString().padStart(2, '0')}
                </div>
              </div>
            </div>
            
            {/* Action Buttons */}
            <button
              onClick={handleReturnToGame}
              className="bg-white text-orange-600 px-3 py-1.5 rounded-lg font-semibold hover:bg-gray-100 transition-colors flex items-center space-x-2 text-sm"
            >
              <FaArrowLeft className="text-xs" />
              <span className="hidden sm:inline">Return to Game</span>
              <span className="sm:hidden">Return</span>
            </button>
            
            <button
              onClick={handleQuitGame}
              className="bg-red-700 text-white px-3 py-1.5 rounded-lg font-semibold hover:bg-red-600 transition-colors flex items-center space-x-2 text-sm"
            >
              <FaTimes className="text-xs" />
              <span className="hidden sm:inline">Quit Game</span>
              <span className="sm:hidden">Quit</span>
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default GlobalSessionProtection;
