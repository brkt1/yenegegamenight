import { motion } from 'framer-motion';
import React, { useEffect, useState } from 'react';

interface Player {
  id: string;
  name: string;
  groupName?: string;
  joinedAt: Date;
}

interface TruthOrDareStationProps {
  tabletId: string;
  players?: Player[];
  onGameEnd?: (winner: Player) => void;
}

const TruthOrDareStation: React.FC<TruthOrDareStationProps> = ({ tabletId, players, onGameEnd }) => {
  const [isGameActive, setIsGameActive] = useState(false);
  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<string>('');
  const [questionType, setQuestionType] = useState<'truth' | 'dare'>('truth');
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [roundNumber, setRoundNumber] = useState(1);
  const [maxRounds, setMaxRounds] = useState(3);

  // Initialize current player when players are available
  useEffect(() => {
    if (players && players.length > 0) {
      setCurrentPlayer(players[0]);
      setCurrentPlayerIndex(0);
    }
  }, [players]);

  // Truth questions
  const truthQuestions = [
    "What's the most embarrassing thing that happened to you in school?",
    "What's your biggest fear?",
    "What's the worst lie you've ever told?",
    "What's your most embarrassing childhood memory?",
    "What's the most trouble you've ever been in?",
    "What's your biggest regret?",
    "What's the most embarrassing thing in your search history?",
    "What's your biggest insecurity?",
    "What's the most embarrassing thing you've done while drunk?",
    "What's your biggest pet peeve?"
  ];

  // Dare questions
  const dareQuestions = [
    "Let someone in the group style your hair however they want",
    "Do your best impression of someone in the group",
    "Sing a song of the group's choice for 30 seconds",
    "Let someone in the group post something on your social media",
    "Do 10 push-ups right now",
    "Let someone in the group tickle you for 30 seconds",
    "Dance to a song of the group's choice for 1 minute",
    "Let someone in the group blindfold you and feed you something",
    "Do your best animal impression",
    "Let someone in the group give you a makeover"
  ];

  const handleGameStart = () => {
    setIsGameActive(true);
    setRoundNumber(1);
    setCurrentPlayerIndex(0);
    // The StationWrapper will pass the actual players through the onGameStart callback
    // We'll get them from the wrapper's state
    generateNewQuestion();
  };

  const handleGameEnd = (winner: Player) => {
    setIsGameActive(false);
    // Call the wrapper's onGameEnd if available
    if (onGameEnd) {
      onGameEnd(winner);
    }
  };

  const generateNewQuestion = () => {
    const type = Math.random() > 0.5 ? 'truth' : 'dare';
    setQuestionType(type);
    
    if (type === 'truth') {
      const randomIndex = Math.floor(Math.random() * truthQuestions.length);
      setCurrentQuestion(truthQuestions[randomIndex]);
    } else {
      const randomIndex = Math.floor(Math.random() * dareQuestions.length);
      setCurrentQuestion(dareQuestions[randomIndex]);
    }
  };

  const nextPlayer = () => {
    if (currentPlayerIndex < players.length - 1) {
      setCurrentPlayerIndex(currentPlayerIndex + 1);
      setCurrentPlayer(players[currentPlayerIndex + 1]);
    } else {
      // End of round
      if (roundNumber < maxRounds) {
        setRoundNumber(roundNumber + 1);
        setCurrentPlayerIndex(0);
        setCurrentPlayer(players[0]);
      } else {
        // Game over - determine winner (for simplicity, last player wins)
        handleGameEnd(players[players.length - 1]);
        return;
      }
    }
    generateNewQuestion();
  };

  const skipQuestion = () => {
    generateNewQuestion();
  };

  return (
    <div className="min-h-screen bg-neutral-900 text-white p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div className="text-left">
          <h2 className="text-2xl font-bold text-amber-400">Round {roundNumber}</h2>
          <p className="text-gray-400">Player {currentPlayerIndex + 1} of {players.length}</p>
        </div>
        <div className="text-right">
          <motion.div
            key={currentPlayer?.id}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-center"
          >
            <p className="text-2xl font-bold text-amber-400">{currentPlayer?.name}</p>
            <p className="text-sm text-gray-500">Current Player</p>
          </motion.div>
        </div>
      </div>

      {/* Game Content */}
      <div className="flex flex-col items-center justify-center flex-grow space-y-8">
        {/* Question Type Badge */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className={`px-6 py-3 rounded-full text-lg font-bold ${
            questionType === 'truth' 
              ? 'bg-blue-500 text-white' 
              : 'bg-red-500 text-white'
          }`}
        >
          {questionType === 'truth' ? 'TRUTH' : 'DARE'}
        </motion.div>

        {/* Question */}
        <motion.div
          key={currentQuestion}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center max-w-2xl"
        >
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-6 leading-relaxed">
            {currentQuestion}
          </h1>
        </motion.div>

        {/* Action Buttons */}
        <div className="flex gap-4">
          <motion.button
            onClick={nextPlayer}
            className="px-8 py-4 bg-green-500 hover:bg-green-600 text-white font-bold rounded-xl text-lg transition-colors"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            Completed
          </motion.button>

          <motion.button
            onClick={skipQuestion}
            className="px-8 py-4 bg-gray-500 hover:bg-gray-600 text-white font-bold rounded-xl text-lg transition-colors"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            Skip
          </motion.button>
        </div>

        {/* Player List */}
        <div className="w-full max-w-md">
          <h3 className="text-xl font-semibold text-center text-amber-200 mb-4">
            Players
          </h3>
          <div className="space-y-2">
            {players.map((player, index) => (
              <motion.div
                key={player.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`p-3 rounded-xl transition-all duration-300 ${
                  index === currentPlayerIndex
                    ? 'bg-amber-400/20 border-2 border-amber-400 scale-105'
                    : 'bg-black/40 border border-gray-600'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-white">{player.name}</span>
                  {index === currentPlayerIndex && (
                    <span className="text-amber-400 text-sm font-bold">Current</span>
                  )}
                </div>
                {player.groupName && (
                  <p className="text-xs text-gray-400 mt-1">{player.groupName}</p>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TruthOrDareStation;
