import { AnimatePresence, motion } from 'framer-motion';
import React, { useEffect, useState } from 'react';
import { FaClock, FaHome, FaRedo, FaTrophy } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { useSessionStore } from '../../stores/sessionStore';

const SessionExpiryHandler: React.FC = () => {
  const navigate = useNavigate();
  const { isExpired, currentSession, remainingTime } = useSessionStore();
  const [showExpiryModal, setShowExpiryModal] = useState(false);

  useEffect(() => {
    if (isExpired && currentSession) {
      setShowExpiryModal(true);
    }
  }, [isExpired, currentSession]);

  const handleViewResults = () => {
    navigate('/game-result', {
      state: {
        sessionData: currentSession,
        fromExpiry: true,
      },
    });
  };

  const handlePlayAgain = () => {
    navigate('/game-select');
  };

  const handleGoHome = () => {
    navigate('/');
  };

  if (!showExpiryModal) {
    return null;
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black bg-opacity-75 flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ scale: 0.9, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.9, y: 20 }}
          className="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full text-center"
        >
          {/* Header */}
          <div className="mb-6">
            <div className="text-6xl mb-4">⏰</div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">
              Time's Up!
            </h1>
            <p className="text-gray-600">
              Your game session has ended. The timer cannot be paused and runs continuously.
            </p>
          </div>

          {/* Session Info */}
          {currentSession && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 text-left">
              <div className="text-sm text-blue-800">
                <div className="flex items-center gap-2 mb-2">
                  <FaTrophy className="text-blue-600" />
                  <strong>Session Summary</strong>
                </div>
                <div>Player: {currentSession.playerName}</div>
                <div>Game Type: {currentSession.gameTypeId}</div>
                <div>Score: {currentSession.score}</div>
                <div>Duration: {Math.floor(currentSession.duration / 60)} minutes</div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-3">
            <button
              onClick={handleViewResults}
              className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-4 px-6 rounded-xl font-bold text-lg hover:from-blue-700 hover:to-blue-800 transition-all transform hover:scale-105 flex items-center justify-center gap-3"
            >
              <FaTrophy />
              View Results & Leaderboard
            </button>

            <button
              onClick={handlePlayAgain}
              className="w-full bg-gradient-to-r from-green-600 to-green-700 text-white py-3 px-6 rounded-xl font-semibold hover:from-green-700 hover:to-green-800 transition-all transform hover:scale-105 flex items-center justify-center gap-3"
            >
              <FaRedo />
              Play Another Game
            </button>

            <button
              onClick={handleGoHome}
              className="w-full bg-gray-600 text-white py-3 px-6 rounded-xl font-semibold hover:bg-gray-700 transition-all transform hover:scale-105 flex items-center justify-center gap-3"
            >
              <FaHome />
              Go to Home
            </button>
          </div>

          {/* Timer Display */}
          <div className="mt-6 pt-4 border-t border-gray-200">
            <div className="text-center text-gray-500">
              <div className="flex items-center justify-center gap-2 mb-1">
                <FaClock className="text-sm" />
                <span className="text-sm">Session Ended</span>
              </div>
              <div className="font-mono text-lg font-bold text-gray-700">
                00:00
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default SessionExpiryHandler;
