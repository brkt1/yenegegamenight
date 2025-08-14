import { motion } from 'framer-motion';
import React from 'react';
import { FaClock, FaGamepad, FaShieldAlt, FaTimes, FaUser } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { useSessionStore } from '../../stores/sessionStore';

const SessionStatus: React.FC = () => {
  const { currentSession, remainingTime, isTimerActive } = useSessionStore();
  const navigate = useNavigate();

  if (!isTimerActive || !currentSession) {
    return null;
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleQuitGame = async () => {
    try {
      const { endSession } = useSessionStore.getState();
      await endSession();
      navigate('/game-select');
    } catch (error) {
      console.error('Failed to quit game:', error);
    }
  };

  const getGameTypeDisplayName = (gameTypeId: string) => {
    const gameNames: Record<string, string> = {
      'trivia': 'Trivia Game',
      'truth-dare': 'Truth or Dare',
      'rock-paper-scissors': 'Rock Paper Scissors',
      'emoji': 'Emoji Game',
      'lovers': 'Lovers Mode',
      'friends': 'Friends Mode',
    };
    return gameNames[gameTypeId] || gameTypeId;
  };

  return (
    <motion.div
      initial={{ x: -300, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      className="fixed left-4 top-20 z-40 bg-white rounded-2xl shadow-2xl border-2 border-blue-200 p-4 min-w-[280px]"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <FaShieldAlt className="text-blue-600 text-lg" />
          <h3 className="font-bold text-gray-800 text-sm">Active Session</h3>
        </div>
        <button
          onClick={handleQuitGame}
          className="text-red-500 hover:text-red-700 transition-colors p-1"
          title="Quit Game"
        >
          <FaTimes />
        </button>
      </div>

      {/* Session Info */}
      <div className="space-y-3">
        {/* Player Info */}
        <div className="flex items-center gap-2 text-sm">
          <FaUser className="text-gray-500" />
          <span className="text-gray-700 font-medium">
            {currentSession.playerName}
          </span>
        </div>

        {/* Game Type */}
        <div className="flex items-center gap-2 text-sm">
          <FaGamepad className="text-green-500" />
          <span className="text-gray-700">
            {getGameTypeDisplayName(currentSession.gameTypeId)}
          </span>
        </div>

        {/* Timer */}
        <div className="flex items-center gap-2 text-sm">
          <FaClock className="text-orange-500" />
          <div className="text-center">
            <div className="text-xs text-gray-500">Time Remaining</div>
            <div className="font-mono font-bold text-lg text-orange-600">
              {formatTime(remainingTime)}
            </div>
            <div className="text-xs text-orange-600 font-medium">
              ⚠️ Cannot be paused
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-gray-200 rounded-full h-2">
          <motion.div
            className="bg-gradient-to-r from-green-500 to-orange-500 h-2 rounded-full"
            style={{
              width: `${(remainingTime / (currentSession.duration * 60)) * 100}%`
            }}
            transition={{ duration: 1 }}
          />
        </div>

        {/* Score */}
        <div className="text-center bg-blue-50 rounded-lg p-2">
          <div className="text-xs text-blue-600 mb-1">Current Score</div>
          <div className="text-2xl font-bold text-blue-700">
            {currentSession.score || 0}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-4 pt-3 border-t border-gray-200">
        <div className="text-xs text-gray-500 mb-2 text-center">Quick Actions</div>
        <div className="flex gap-2">
          <button
            onClick={() => navigate('/game-result')}
            className="flex-1 bg-blue-600 text-white text-xs py-2 px-3 rounded-lg hover:bg-blue-700 transition-colors"
          >
            View Results
          </button>
          <button
            onClick={handleQuitGame}
            className="flex-1 bg-red-600 text-white text-xs py-2 px-3 rounded-lg hover:bg-red-700 transition-colors"
          >
            Quit Game
          </button>
        </div>
      </div>

      {/* Security Notice */}
      <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded-lg">
        <div className="text-xs text-yellow-700 text-center">
          <FaShieldAlt className="inline mr-1" />
          Session Protected - You can only access this game
        </div>
      </div>
    </motion.div>
  );
};

export default SessionStatus;
