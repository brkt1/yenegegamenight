import { motion } from 'framer-motion';
import React, { useEffect, useState } from 'react';
import { FaClock, FaLightbulb } from 'react-icons/fa';
import StationWrapper from './StationWrapper';

interface Player {
  id: string;
  name: string;
  groupName?: string;
  joinedAt: Date;
  score: number;
}

interface Emoji {
  id: string;
  emoji: string;
  title: string;
  difficulty: number;
  hint: string;
}

interface EmojiGuessStationProps {
  tabletId: string;
  players?: Player[];
  onGameEnd?: (winner: Player) => void;
}

const EmojiGuessStation: React.FC<EmojiGuessStationProps> = ({ tabletId }) => {
  const [isGameActive, setIsGameActive] = useState(false);
  const [players, setPlayers] = useState<Player[]>([]);
  const [currentEmoji, setCurrentEmoji] = useState<Emoji | null>(null);
  const [currentRound, setCurrentRound] = useState(1);
  const [totalRounds] = useState(5);
  const [timer, setTimer] = useState(30);
  const [gamePhase, setGamePhase] = useState<'waiting' | 'guessing' | 'results'>('waiting');
  const [guesses, setGuesses] = useState<{[key: string]: string}>({});
  const [roundResults, setRoundResults] = useState<{[key: string]: boolean}>({});
  const [showHint, setShowHint] = useState(false);

  // Sample emojis with hints
  const sampleEmojis: Emoji[] = [
    { id: '1', emoji: '🐶', title: 'dog', difficulty: 1, hint: 'Man\'s best friend' },
    { id: '2', emoji: '🍕', title: 'pizza', difficulty: 1, hint: 'Italian food favorite' },
    { id: '3', emoji: '🚗', title: 'car', difficulty: 1, hint: 'Four-wheeled vehicle' },
    { id: '4', emoji: '🌙', title: 'moon', difficulty: 1, hint: 'Shines at night' },
    { id: '5', emoji: '🎵', title: 'music', difficulty: 1, hint: 'Rhythmic sounds' },
    { id: '6', emoji: '🏆', title: 'trophy', difficulty: 2, hint: 'Prize for winning' },
    { id: '7', emoji: '🎭', title: 'theater', difficulty: 2, hint: 'Live performance art' },
    { id: '8', emoji: '🔬', title: 'microscope', difficulty: 2, hint: 'Scientific instrument' },
    { id: '9', emoji: '🎨', title: 'art', difficulty: 2, hint: 'Creative expression' },
    { id: '10', emoji: '🚀', title: 'rocket', difficulty: 2, hint: 'Space vehicle' }
  ];

  const handleGameStart = () => {
    setIsGameActive(true);
    setCurrentRound(1);
    setTimer(30);
    setGamePhase('guessing');
    setGuesses({});
    setRoundResults({});
    setShowHint(false);
    
    // Initialize players with scores
    const mockPlayers: Player[] = [
      { id: '1', name: 'Player 1', joinedAt: new Date(), score: 0 },
      { id: '2', name: 'Player 2', joinedAt: new Date(), score: 0 }
    ];
    setPlayers(mockPlayers);
    
    showNewEmoji();
  };

  const handleGameEnd = (winner: Player) => {
    setIsGameActive(false);
    // The wrapper will handle the winner display
  };

  const showNewEmoji = () => {
    const randomIndex = Math.floor(Math.random() * sampleEmojis.length);
    setCurrentEmoji(sampleEmojis[randomIndex]);
    setTimer(30);
    setGamePhase('guessing');
    setGuesses({});
    setRoundResults({});
    setShowHint(false);
  };

  const handleGuess = (playerId: string, guess: string) => {
    setGuesses(prev => ({
      ...prev,
      [playerId]: guess.toLowerCase().trim()
    }));
  };

  const submitGuesses = () => {
    setGamePhase('results');
    
    // Check guesses and update scores
    const newResults: {[key: string]: boolean} = {};
    const updatedPlayers = players.map(player => {
      const guess = guesses[player.id] || '';
      const isCorrect = guess === currentEmoji?.title;
      newResults[player.id] = isCorrect;
      
      return {
        ...player,
        score: player.score + (isCorrect ? 10 : 0)
      };
    });
    
    setRoundResults(newResults);
    setPlayers(updatedPlayers);
    
    // Show results for 3 seconds
    setTimeout(() => {
      if (currentRound < totalRounds) {
        setCurrentRound(currentRound + 1);
        showNewEmoji();
      } else {
        endGame();
      }
    }, 3000);
  };

  const endGame = () => {
    // Find winner
    const winner = players.reduce((prev, current) => 
      (prev.score > current.score) ? prev : current
    );
    
    handleGameEnd(winner);
  };

  // Timer effect
  useEffect(() => {
    if (gamePhase === 'guessing' && timer > 0) {
      const interval = setInterval(() => {
        setTimer(prev => {
          if (prev <= 1) {
            submitGuesses();
            return 30;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [gamePhase, timer]);

  if (!isGameActive) {
    return (
      <StationWrapper
        gameType="emoji_guess"
        tabletId={tabletId}
        gameTitle="Emoji Guess"
        gameDescription="Guess what the emoji represents!"
        onGameStart={handleGameStart}
        onGameEnd={handleGameEnd}
        isGameActive={isGameActive}
      >
        <div>Game content will appear here</div>
      </StationWrapper>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-900 text-white p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div className="text-left">
          <h2 className="text-2xl font-bold text-amber-400">
            Round {currentRound} of {totalRounds}
          </h2>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-2 text-yellow-400">
            <FaClock />
            <span className="text-xl font-bold">{timer}s</span>
          </div>
        </div>
      </div>

      {/* Game Content */}
      <div className="flex flex-col items-center justify-center flex-grow space-y-8">
        {gamePhase === 'guessing' && currentEmoji && (
          <>
            {/* Emoji Display */}
            <motion.div
              key={currentEmoji.id}
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center"
            >
              <div className="text-8xl md:text-9xl mb-6">
                {currentEmoji.emoji}
              </div>
              
              {/* Hint Button */}
              <motion.button
                onClick={() => setShowHint(!showHint)}
                className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-xl transition-colors mb-4"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <FaLightbulb className="inline mr-2" />
                {showHint ? 'Hide Hint' : 'Show Hint'}
              </motion.button>
              
              {showHint && (
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-xl text-blue-300 max-w-md"
                >
                  {currentEmoji.hint}
                </motion.p>
              )}
            </motion.div>

            {/* Guess Input */}
            <div className="w-full max-w-md space-y-4">
              {players.map(player => (
                <div key={player.id} className="space-y-2">
                  <label className="block text-sm font-medium text-gray-300">
                    {player.name}'s Guess
                  </label>
                  <input
                    type="text"
                    value={guesses[player.id] || ''}
                    onChange={(e) => handleGuess(player.id, e.target.value)}
                    placeholder="Type your guess..."
                    className="w-full px-4 py-3 bg-white/10 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-amber-400"
                    maxLength={30}
                  />
                </div>
              ))}
            </div>

            {/* Submit Button */}
            <motion.button
              onClick={submitGuesses}
              className="px-8 py-4 bg-green-500 hover:bg-green-600 text-white font-bold rounded-xl text-lg transition-colors"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              Submit Guesses
            </motion.button>
          </>
        )}

        {gamePhase === 'results' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center space-y-6"
          >
            <h2 className="text-3xl font-bold text-amber-400">Round Results!</h2>
            
            <div className="space-y-4">
              {players.map(player => (
                <div
                  key={player.id}
                  className={`p-4 rounded-xl ${
                    roundResults[player.id]
                      ? 'bg-green-500/20 border-2 border-green-400'
                      : 'bg-red-500/20 border-2 border-red-400'
                  }`}
                >
                  <p className="text-xl font-bold text-white">{player.name}</p>
                  <p className={`text-lg ${
                    roundResults[player.id] ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {roundResults[player.id] ? 'Correct! +10 points' : 'Incorrect'}
                  </p>
                  <p className="text-gray-300">Total Score: {player.score}</p>
                </div>
              ))}
            </div>
            
            <div className="text-center">
              <p className="text-lg text-gray-300">The emoji was:</p>
              <p className="text-2xl font-bold text-white">{currentEmoji?.title}</p>
            </div>
          </motion.div>
        )}

        {/* Player Scores */}
        <div className="w-full max-w-md">
          <h3 className="text-xl font-semibold text-center text-amber-200 mb-4">
            Player Scores
          </h3>
          <div className="space-y-2">
            {players.map((player) => (
              <div
                key={player.id}
                className="flex items-center justify-between p-3 bg-black/40 rounded-xl border border-gray-600"
              >
                <span className="font-medium text-white">{player.name}</span>
                <span className="text-amber-400 font-bold">{player.score}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmojiGuessStation;
