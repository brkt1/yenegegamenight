import { motion } from 'framer-motion';
import React, { useEffect, useState } from 'react';
import { FaCrown, FaDice, FaRedo } from 'react-icons/fa';

interface Player {
  id: string;
  name: string;
  groupName?: string;
  joinedAt: Date;
  position: number;
  color: string;
}

interface LudoStationProps {
  tabletId: string;
  players?: Player[];
  onGameEnd?: (winner: Player) => void;
}

const LudoStation: React.FC<LudoStationProps> = ({ tabletId, players: wrapperPlayers, onGameEnd }) => {
  const [isGameActive, setIsGameActive] = useState(false);
  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [diceValue, setDiceValue] = useState(1);
  const [gamePhase, setGamePhase] = useState<'waiting' | 'rolling' | 'moving' | 'finished'>('waiting');
  const [winner, setWinner] = useState<Player | null>(null);
  const [diceHistory, setDiceHistory] = useState<number[]>([]);

  // Player colors for the game
  const playerColors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F'];

  // Update players when they come from the wrapper
  useEffect(() => {
    if (wrapperPlayers && wrapperPlayers.length > 0) {
      const enhancedPlayers = wrapperPlayers.map((player, index) => ({
        ...player,
        position: 0,
        color: playerColors[index % playerColors.length]
      }));
      setPlayers(enhancedPlayers);
      setCurrentPlayer(enhancedPlayers[0]);
      setCurrentPlayerIndex(0);
    }
  }, [wrapperPlayers]);

  const handleGameStart = () => {
    setIsGameActive(true);
    setGamePhase('waiting');
    setCurrentPlayerIndex(0);
    setCurrentPlayer(players[0]);
    setDiceHistory([]);
  };

  const handleGameEnd = (winnerPlayer: Player) => {
    setIsGameActive(false);
    setWinner(winnerPlayer);
    setGamePhase('finished');
    // Call the wrapper's onGameEnd if available
    if (onGameEnd) {
      onGameEnd(winnerPlayer);
    }
  };

  const rollDice = () => {
    setGamePhase('rolling');
    const newDiceValue = Math.floor(Math.random() * 6) + 1;
    
    setTimeout(() => {
      setDiceValue(newDiceValue);
      setDiceHistory(prev => [newDiceValue, ...prev].slice(0, 5));
      setGamePhase('moving');
      
      // Move player
      const updatedPlayers = [...players];
      const currentPlayer = updatedPlayers[currentPlayerIndex];
      currentPlayer.position += newDiceValue;
      
      // Check if player won (reached position 100)
      if (currentPlayer.position >= 100) {
        handleGameEnd(currentPlayer);
        return;
      }
      
      setPlayers(updatedPlayers);
      
      // Move to next player after a delay
      setTimeout(() => {
        if (currentPlayerIndex < players.length - 1) {
          setCurrentPlayerIndex(currentPlayerIndex + 1);
          setCurrentPlayer(players[currentPlayerIndex + 1]);
        } else {
          setCurrentPlayerIndex(0);
          setCurrentPlayer(players[0]);
        }
        setGamePhase('waiting');
      }, 2000);
    }, 1000);
  };

  const resetGame = () => {
    setPlayers(players.map(player => ({ ...player, position: 0 })));
    setCurrentPlayerIndex(0);
    setCurrentPlayer(players[0]);
    setGamePhase('waiting');
    setWinner(null);
    setDiceValue(1);
    setDiceHistory([]);
  };

  // Modern Dice Component
  const Dice = ({ value, rolling }: { value: number; rolling: boolean }) => {
    // Dot positions for each dice face
    const dotPositions: Record<number, number[]> = {
      1: [4],
      2: [0, 8],
      3: [0, 4, 8],
      4: [0, 2, 6, 8],
      5: [0, 2, 4, 6, 8],
      6: [0, 2, 3, 5, 6, 8]
    };
    
    return (
      <motion.div 
        className="relative w-24 h-24 bg-black rounded-xl border-2 border-yellow-500 shadow-lg"
        animate={rolling ? {
          rotate: [0, 360, 0, 360, 0],
          scale: [1, 1.2, 0.8, 1.1, 1]
        } : {}}
        transition={{ duration: 1 }}
      >
        <div className="absolute inset-0 rounded-xl overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-black to-gray-900 opacity-90"></div>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-yellow-500/10 to-transparent"></div>
        </div>
        
        <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 p-2.5">
          {Array.from({ length: 9 }).map((_, index) => (
            <div key={index} className="flex items-center justify-center">
              {dotPositions[value]?.includes(index) && (
                <motion.div 
                  className="w-4 h-4 rounded-full bg-gradient-to-b from-yellow-300 to-yellow-600 shadow-sm"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: rolling ? 0.8 : 0 }}
                />
              )}
            </div>
          ))}
        </div>
        
        <div className="absolute -bottom-6 left-0 right-0 text-center">
          <motion.span 
            className="text-yellow-500 font-bold text-xl"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
          >
            {value}
          </motion.span>
        </div>
      </motion.div>
    );
  };

  if (winner) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black text-white p-6">
        <div className="flex-grow flex flex-col items-center justify-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center space-y-8 max-w-md w-full"
          >
            <motion.div
              initial={{ y: -50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="relative"
            >
              <div className="absolute -top-8 left-1/2 transform -translate-x-1/2">
                <FaCrown className="text-5xl text-yellow-500 mx-auto mb-4" />
              </div>
              <h1 className="text-4xl md:text-6xl font-bold text-yellow-500 mb-2 bg-clip-text text-transparent bg-gradient-to-r from-yellow-300 to-yellow-700">
                VICTORY!
              </h1>
            </motion.div>

            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="bg-gradient-to-br from-gray-800 to-black backdrop-blur-xl rounded-3xl p-8 border border-yellow-500/30 shadow-2xl shadow-yellow-500/10 relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-[url('/gold-texture.png')] opacity-10 mix-blend-overlay"></div>
              <div className="relative z-10">
                <h2 className="text-3xl md:text-5xl font-bold text-white mb-4">
                  {winner.name}
                </h2>
                {winner.groupName && (
                  <p className="text-xl text-yellow-500/80">
                    Group: {winner.groupName}
                  </p>
                )}
                <div className="mt-6 h-1 bg-gradient-to-r from-transparent via-yellow-500 to-transparent"></div>
              </div>
            </motion.div>

            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              onClick={resetGame}
              className="relative bg-gradient-to-r from-yellow-500 to-yellow-700 text-black font-bold py-4 px-8 rounded-2xl text-xl group overflow-hidden"
            >
              <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-20 transition-all duration-300"></div>
              <div className="relative z-10 flex items-center justify-center">
                <FaRedo className="mr-3 transition-transform group-hover:rotate-180" />
                Play Again
              </div>
            </motion.button>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black text-white p-4 sm:p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6 sm:mb-8">
        <div className="text-left">
          <h2 className="text-xl sm:text-2xl font-bold text-yellow-500">LUDO ROYALE</h2>
          <p className="text-sm sm:text-base text-gray-400">
            {currentPlayer ? `Playing: ${currentPlayer.name}` : 'Waiting for players...'}
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm sm:text-lg text-gray-300">
            Player <span className="text-yellow-500">{currentPlayerIndex + 1}</span> of {players.length}
          </p>
          <p className="text-xs text-gray-500">Current Turn</p>
        </div>
      </div>

      {/* Game Area */}
      <div className="flex flex-col items-center justify-center flex-grow space-y-8">
        {/* Dice Section */}
        <div className="w-full max-w-md">
          <div className="flex flex-col items-center justify-center space-y-6">
            <div className="mb-4">
              <h3 className="text-xl font-bold text-center text-yellow-500 mb-1">
                {gamePhase === 'rolling' ? 'ROLLING...' : 'YOUR TURN'}
              </h3>
              <div className="h-1 w-24 bg-gradient-to-r from-yellow-500/0 via-yellow-500 to-yellow-500/0 mx-auto rounded-full"></div>
            </div>
            
            <motion.div 
              className="relative"
              animate={gamePhase === 'rolling' ? { y: [0, -10, 0] } : { y: 0 }}
              transition={{ repeat: Infinity, duration: 0.3 }}
            >
              <Dice value={diceValue} rolling={gamePhase === 'rolling'} />
            </motion.div>
            
            <motion.button
              onClick={rollDice}
              disabled={gamePhase !== 'waiting'}
              className={`relative py-3 px-10 rounded-xl text-lg font-bold transition-all ${
                gamePhase === 'waiting'
                  ? 'bg-gradient-to-r from-yellow-500 to-yellow-700 text-black hover:shadow-lg hover:shadow-yellow-500/30'
                  : 'bg-gray-800 text-gray-500 cursor-not-allowed'
              }`}
              whileHover={gamePhase === 'waiting' ? { scale: 1.05 } : {}}
              whileTap={gamePhase === 'waiting' ? { scale: 0.95 } : {}}
            >
              <div className="absolute inset-0 rounded-xl bg-white opacity-0 hover:opacity-10 transition-opacity"></div>
              <div className="flex items-center justify-center">
                <FaDice className="mr-2" />
                {gamePhase === 'rolling' ? 'Rolling...' : 'Roll Dice'}
              </div>
            </motion.button>
            
            {/* Dice History */}
            {diceHistory.length > 0 && (
              <div className="mt-4 w-full max-w-xs">
                <h4 className="text-center text-gray-400 text-sm mb-2">RECENT ROLLS</h4>
                <div className="flex justify-center space-x-3">
                  {diceHistory.map((value, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.1 }}
                      className="w-8 h-8 rounded-md bg-gray-800 border border-yellow-500/30 flex items-center justify-center text-yellow-500 font-bold"
                    >
                      {value}
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Player Progress */}
        <div className="w-full max-w-2xl">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-yellow-500">
              PLAYER PROGRESS
            </h3>
            <div className="text-sm text-gray-500">{players.length} Players</div>
          </div>
          <div className="space-y-4">
            {players.map((player, index) => (
              <motion.div
                key={player.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`p-4 rounded-xl backdrop-blur-sm ${
                  index === currentPlayerIndex
                    ? 'bg-gradient-to-r from-yellow-500/10 to-yellow-700/10 border border-yellow-500/30'
                    : 'bg-gray-800/50 border border-gray-700'
                } shadow-lg`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-3">
                    <div
                      className="w-3 h-3 rounded-full shadow"
                      style={{ backgroundColor: player.color }}
                    ></div>
                    <span className="font-medium text-white">
                      {player.name}
                      {index === currentPlayerIndex && (
                        <span className="ml-2 text-yellow-500 text-xs">(Current)</span>
                      )}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="text-base font-bold text-white">
                      {Math.min(player.position, 100)}
                      <span className="text-xs text-gray-400">/100</span>
                    </div>
                  </div>
                </div>
                
                {/* Progress Bar */}
                <div className="mt-2 w-full bg-gray-700 rounded-full h-2.5 overflow-hidden">
                  <motion.div
                    className="h-full rounded-full relative"
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min((player.position / 100) * 100, 100)}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    style={{ backgroundColor: player.color }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent to-white/20"></div>
                  </motion.div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LudoStation;