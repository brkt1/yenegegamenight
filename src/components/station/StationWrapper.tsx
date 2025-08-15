import confetti from 'canvas-confetti';
import { motion } from 'framer-motion';
import React, { useEffect, useState } from 'react';
import { FaArrowLeft, FaPlay, FaRedo, FaTrophy } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../supabaseClient';

interface Player {
  id: string;
  name: string;
  groupName?: string;
  joinedAt: Date;
}

interface StationWrapperProps {
  gameType: string;
  tabletId: string;
  gameTitle: string;
  gameDescription: string;
  children: React.ReactNode;
  onGameStart: () => void;
  onGameEnd: (winner: Player) => void;
  isGameActive: boolean;
}

const StationWrapper: React.FC<StationWrapperProps> = ({
  gameType,
  tabletId,
  gameTitle,
  gameDescription,
  children,
  onGameStart,
  onGameEnd,
  isGameActive
}) => {
  const navigate = useNavigate();
  const [players, setPlayers] = useState<Player[]>([]);
  const [showPlayerCountForm, setShowPlayerCountForm] = useState(true);
  const [showNameForm, setShowNameForm] = useState(false);
  const [playerCount, setPlayerCount] = useState(2);
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [playerName, setPlayerName] = useState('');
  const [groupName, setGroupName] = useState('');
  const [showWinner, setShowWinner] = useState(false);
  const [winner, setWinner] = useState<Player | null>(null);
  const [countdown, setCountdown] = useState(10);
  const [autoStartTimer, setAutoStartTimer] = useState<NodeJS.Timeout | null>(null);

  // Auto-start countdown when all players have joined
  useEffect(() => {
    if (players.length === playerCount && players.length >= 2 && !isGameActive && !autoStartTimer) {
      const timer = setTimeout(() => {
        if (players.length === playerCount) {
          handleStartGame();
        }
      }, 10000); // 10 seconds after all players join
      setAutoStartTimer(timer);
    }

    return () => {
      if (autoStartTimer) {
        clearTimeout(autoStartTimer);
      }
    };
  }, [players.length, playerCount, isGameActive]);

  // Countdown display
  useEffect(() => {
    if (autoStartTimer && players.length === playerCount && !isGameActive) {
      const interval = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            handleStartGame();
            return 10;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [autoStartTimer, players.length, playerCount, isGameActive]);

  const handlePlayerCountSubmit = () => {
    if (playerCount < 2 || playerCount > 8) return;
    setShowPlayerCountForm(false);
    setShowNameForm(true);
  };

  const handlePlayerNameSubmit = () => {
    if (!playerName.trim()) return;

    const newPlayer: Player = {
      id: Date.now().toString(),
      name: playerName.trim(),
      groupName: groupName.trim() || undefined,
      joinedAt: new Date()
    };

    setPlayers(prev => [...prev, newPlayer]);
    
    // Move to next player or finish
    if (currentPlayerIndex < playerCount - 1) {
      setCurrentPlayerIndex(currentPlayerIndex + 1);
      // Clear inputs for next player
      setPlayerName('');
      setGroupName('');
    } else {
      // All players have joined
      setShowNameForm(false);
      // Clear inputs
      setPlayerName('');
      setGroupName('');
    }
  };



  const handleStartGame = () => {
    if (players.length < 2) return;
    
    if (autoStartTimer) {
      clearTimeout(autoStartTimer);
      setAutoStartTimer(null);
    }
    
    setCountdown(10);
    onGameStart();
  };

  const handleGameEnd = (winnerPlayer: Player) => {
    setWinner(winnerPlayer);
    setShowWinner(true);
    
    // Trigger confetti
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    });

    // Log winner to database
    logWinnerToDatabase(winnerPlayer);
  };

  const logWinnerToDatabase = async (winnerPlayer: Player) => {
    try {
      const { error } = await supabase
        .from('event_games')
        .insert({
          event_id: 'event_night_2024',
          tablet_id: tabletId,
          game: gameType,
          winner_name: winnerPlayer.name,
          player_count: players.length
        });

      if (error) {
        console.error('Error logging winner:', error);
      }
    } catch (error) {
      console.error('Error logging winner:', error);
    }
  };

  const handlePlayAgain = () => {
    setShowWinner(false);
    setWinner(null);
    setPlayers([]);
    setShowPlayerCountForm(true);
    setShowNameForm(false);
    setCurrentPlayerIndex(0);
    setCountdown(10);
    setAutoStartTimer(null);
  };

  const removePlayer = (playerId: string) => {
    setPlayers(prev => prev.filter(p => p.id !== playerId));
  };

  if (showWinner && winner) {
    return (
      <div className="min-h-screen flex flex-col bg-neutral-900 text-white">
        <div className="flex-grow flex flex-col items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center space-y-8"
          >
            <motion.div
              initial={{ y: -50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <FaTrophy className="text-6xl text-yellow-400 mx-auto mb-4" />
              <h1 className="text-4xl md:text-6xl font-bold text-yellow-400 mb-2">
                WINNER!
              </h1>
            </motion.div>

            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="bg-black/40 backdrop-blur-2xl rounded-3xl p-8 border-2 border-yellow-400/30"
            >
              <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">
                {winner.name}
              </h2>
              {winner.groupName && (
                <p className="text-xl text-gray-300">
                  Group: {winner.groupName}
                </p>
              )}
            </motion.div>

            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              onClick={handlePlayAgain}
              className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-black font-bold py-4 px-8 rounded-2xl text-xl hover:scale-105 transition-transform"
            >
              <FaRedo className="inline mr-2" />
              Play Again
            </motion.button>
          </motion.div>
        </div>
      </div>
    );
  }

  if (isGameActive) {
    return (
      <div className="min-h-screen bg-neutral-900 text-white">
        {/* Player Names Header - Always visible during games */}
        <div className="bg-black/40 backdrop-blur-xl border-b border-amber-400/30 p-4">
          <div className="flex flex-wrap justify-center gap-3">
            {players.map((player, index) => (
              <motion.div
                key={player.id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.1 }}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-400/20 to-amber-600/20 rounded-full border border-amber-400/40"
              >
                <div className="w-3 h-3 rounded-full bg-amber-400"></div>
                <span className="font-bold text-amber-200 text-lg">{player.name}</span>
                {player.groupName && (
                  <span className="text-xs text-gray-300 bg-black/30 px-2 py-1 rounded-full">
                    {player.groupName}
                  </span>
                )}
              </motion.div>
            ))}
          </div>
        </div>
        
        {React.cloneElement(children as React.ReactElement, { 
          players,
          tabletId,
          onGameEnd: handleGameEnd 
        })}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-neutral-900 text-white">
      {/* Header */}
      <div className="p-6">
        <motion.button
          onClick={() => navigate('/')}
          className="p-3 rounded-2xl bg-amber-400/20 hover:bg-amber-400/30 backdrop-blur-sm"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          <FaArrowLeft className="text-amber-400 text-2xl" />
        </motion.button>
      </div>

      <div className="flex-grow flex flex-col items-center justify-center p-4">
        {/* Game Title */}
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl md:text-6xl font-bold text-amber-400 mb-4">
            {gameTitle}
          </h1>
          <p className="text-xl text-gray-300 max-w-md">
            {gameDescription}
          </p>
        </motion.div>

        {/* Player Count Form */}
        {showPlayerCountForm && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md p-8 space-y-6 bg-black/40 backdrop-blur-2xl rounded-3xl shadow-2xl border-2 border-amber-400/30 mb-8"
          >
            <h2 className="text-2xl font-bold text-center text-amber-200">
              How Many Players?
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Number of Players *
                </label>
                <select
                  value={playerCount}
                  onChange={(e) => setPlayerCount(Number(e.target.value))}
                  className="w-full px-4 py-3 bg-white/10 border border-gray-600 rounded-xl text-white focus:outline-none focus:border-amber-400"
                >
                  {[2, 3, 4, 5, 6, 7, 8].map(num => (
                    <option key={num} value={num} className="bg-black text-white">
                      {num} Players
                    </option>
                  ))}
                </select>
              </div>

              <motion.button
                onClick={handlePlayerCountSubmit}
                className="w-full bg-gradient-to-r from-amber-400 to-amber-600 text-black font-bold py-3 rounded-xl hover:scale-105 transition-transform"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                Continue
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* Player Name Form */}
        {showNameForm && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md p-8 space-y-6 bg-black/40 backdrop-blur-2xl rounded-3xl shadow-2xl border-2 border-amber-400/30 mb-8"
          >
            <h2 className="text-2xl font-bold text-center text-amber-200">
              Player {currentPlayerIndex + 1} of {playerCount}
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Player Name *
                </label>
                <input
                  key={`player-name-${currentPlayerIndex}`}
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  className="w-full px-4 py-3 bg-white/10 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-amber-400"
                  placeholder={`Enter Player ${currentPlayerIndex + 1}'s name`}
                  maxLength={30}
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Group Name (Optional)
                </label>
                <input
                  key={`group-name-${currentPlayerIndex}`}
                  type="text"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className="w-full px-4 py-3 bg-white/10 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-amber-400"
                  placeholder="Enter group name"
                  maxLength={30}
                />
              </div>

              <motion.button
                onClick={handlePlayerNameSubmit}
                disabled={!playerName.trim()}
                className="w-full bg-gradient-to-r from-amber-400 to-amber-600 text-black font-bold py-3 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105 transition-transform"
                whileHover={{ scale: playerName.trim() ? 1.05 : 1 }}
                whileTap={{ scale: 0.95 }}
              >
                {currentPlayerIndex < playerCount - 1 ? 'Next Player' : 'Start Game'}
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* Players List */}
        {players.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-md space-y-4"
          >
            <div className="text-center">
              <h3 className="text-xl font-semibold text-amber-200 mb-2">
                Players ({players.length})
              </h3>
              {autoStartTimer && players.length === playerCount && (
                <p className="text-lg text-yellow-400">
                  Game starts in {countdown} seconds
                </p>
              )}
            </div>

            <div className="space-y-2">
              {players.map((player) => (
                <motion.div
                  key={player.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center justify-between p-4 bg-black/40 backdrop-blur-xl rounded-2xl border border-amber-400/20"
                >
                  <div>
                    <p className="font-semibold text-white">{player.name}</p>
                    {player.groupName && (
                      <p className="text-sm text-gray-400">{player.groupName}</p>
                    )}
                  </div>
                  <button
                    onClick={() => removePlayer(player.id)}
                    className="text-red-400 hover:text-red-300 text-sm"
                  >
                    Remove
                  </button>
                </motion.div>
              ))}
            </div>

            {players.length === playerCount && (
              <motion.button
                onClick={handleStartGame}
                className="w-full bg-gradient-to-r from-green-400 to-green-600 text-black font-bold py-4 rounded-2xl text-xl hover:scale-105 transition-transform"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <FaPlay className="inline mr-2" />
                Start Game
              </motion.button>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default StationWrapper;
