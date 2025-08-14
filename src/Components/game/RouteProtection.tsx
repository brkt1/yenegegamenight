import { motion } from 'framer-motion';
import React, { useEffect } from 'react';
import { FaArrowLeft, FaTimes } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { useSessionStore } from '../../stores/sessionStore';

interface RouteProtectionProps {
  children: React.ReactNode;
  requiredGameType: string; // The game type this route requires
  fallbackRoute?: string; // Where to redirect if wrong game type
}

const RouteProtection: React.FC<RouteProtectionProps> = ({ 
  children, 
  requiredGameType, 
  fallbackRoute = '/wrong-game-type' 
}) => {
  const navigate = useNavigate();
  const { currentSession, isTimerActive } = useSessionStore();

  // Debug logging
  console.log('RouteProtection:', {
    requiredGameType,
    currentSession,
    isTimerActive,
    hasActiveSession: isTimerActive && currentSession,
    isCorrectGame: currentSession?.gameTypeId === requiredGameType
  });

  // Check if user has an active session
  const hasActiveSession = isTimerActive && currentSession;

  // Check if user is trying to access the correct game
  // The session now stores game IDs like 'trivia', 'truth-dare', etc.
  const isCorrectGame = currentSession?.gameTypeId === requiredGameType;

  // Handle navigation in useEffect to avoid React Router warnings
  useEffect(() => {
    // If no active session, redirect to game selection
    if (!hasActiveSession) {
      console.log('RouteProtection: No active session, redirecting to /game-select');
      navigate('/game-select');
      return;
    }
  }, [hasActiveSession, navigate]);

  // If no active session, don't render anything (navigation will happen in useEffect)
  if (!hasActiveSession) {
    return null;
  }

  // If user is trying to access wrong game type, show warning
  if (!isCorrectGame) {
    console.log('RouteProtection: Wrong game type, showing warning');
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-900 to-red-800 flex items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full text-center"
        >
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h1 className="text-2xl font-bold text-gray-800 mb-4">
            Wrong Game Type
          </h1>
          <p className="text-gray-600 mb-6">
            You're trying to access a different game than the one you have an active session for.
          </p>
          
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 text-left">
            <div className="text-sm text-red-700">
              <strong>Your Active Session:</strong><br />
              Game: {currentSession?.gameTypeId || 'Unknown'}<br />
              Player: {currentSession?.playerName || 'Unknown'}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => {
                // Navigate to the correct game based on session
                const gameRoutes: Record<string, string> = {
                  'trivia': '/trivia-game',
                  'truth-dare': '/truth-or-dare',
                  'rock-paper-scissors': '/rock-paper-scissors',
                  'emoji': '/emoji-game',
                  'lovers': '/lovers',
                  'friends': '/friends',
                };
                
                const correctRoute = gameRoutes[currentSession?.gameTypeId || ''] || '/game-select';
                console.log('RouteProtection: Navigating to correct game:', correctRoute);
                navigate(correctRoute);
              }}
              className="flex-1 bg-red-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-red-700 transition-colors flex items-center justify-center gap-2"
            >
              <FaArrowLeft />
              Go to Active Game
            </button>
            
            <button
              onClick={() => navigate('/game-select')}
              className="flex-1 bg-gray-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-gray-700 transition-colors flex items-center justify-center gap-2"
            >
              <FaTimes />
              Scan New Card
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  console.log('RouteProtection: Rendering protected content');
  // If everything is correct, render the protected content
  return <>{children}</>;
};

export default RouteProtection;
