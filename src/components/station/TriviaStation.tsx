import { motion } from 'framer-motion';
import React, { useEffect, useState } from 'react';
import { FaClock } from 'react-icons/fa';
import StationWrapper from './StationWrapper';

interface Player {
  id: string;
  name: string;
  groupName?: string;
  joinedAt: Date;
  score?: number;
}

interface Question {
  id: string;
  question: string;
  options: string[];
  correct_answer: number;
  difficulty: number;
}

interface TriviaStationProps {
  tabletId: string;
  players?: Player[];
  onGameEnd?: (winner: Player) => void;
}

const TriviaStation: React.FC<TriviaStationProps> = ({ tabletId }) => {
  const [isGameActive, setIsGameActive] = useState(false);
  const [players, setPlayers] = useState<Player[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timer, setTimer] = useState(15);
  const [gamePhase, setGamePhase] = useState<'waiting' | 'question' | 'answer' | 'results'>('waiting');
  const [selectedAnswers, setSelectedAnswers] = useState<{[key: string]: number}>({});
  const [questionResults, setQuestionResults] = useState<{[key: string]: boolean}>({});
  const [totalQuestions] = useState(10);

  // Sample trivia questions
  const sampleQuestions: Question[] = [
    {
      id: '1',
      question: 'What is the capital of France?',
      options: ['London', 'Berlin', 'Paris', 'Madrid'],
      correct_answer: 2,
      difficulty: 1
    },
    {
      id: '2',
      question: 'Which planet is known as the Red Planet?',
      options: ['Venus', 'Mars', 'Jupiter', 'Saturn'],
      correct_answer: 1,
      difficulty: 1
    },
    {
      id: '3',
      question: 'What is the largest mammal in the world?',
      options: ['African Elephant', 'Blue Whale', 'Giraffe', 'Hippopotamus'],
      correct_answer: 1,
      difficulty: 1
    },
    {
      id: '4',
      question: 'Who painted the Mona Lisa?',
      options: ['Vincent van Gogh', 'Pablo Picasso', 'Leonardo da Vinci', 'Michelangelo'],
      correct_answer: 2,
      difficulty: 2
    },
    {
      id: '5',
      question: 'What is the chemical symbol for gold?',
      options: ['Ag', 'Au', 'Fe', 'Cu'],
      correct_answer: 1,
      difficulty: 2
    },
    {
      id: '6',
      question: 'In which year did World War II end?',
      options: ['1943', '1944', '1945', '1946'],
      correct_answer: 2,
      difficulty: 2
    },
    {
      id: '7',
      question: 'What is the largest ocean on Earth?',
      options: ['Atlantic Ocean', 'Indian Ocean', 'Arctic Ocean', 'Pacific Ocean'],
      correct_answer: 3,
      difficulty: 1
    },
    {
      id: '8',
      question: 'Who wrote "Romeo and Juliet"?',
      options: ['Charles Dickens', 'William Shakespeare', 'Jane Austen', 'Mark Twain'],
      correct_answer: 1,
      difficulty: 2
    },
    {
      id: '9',
      question: 'What is the square root of 144?',
      options: ['10', '11', '12', '13'],
      correct_answer: 2,
      difficulty: 1
    },
    {
      id: '10',
      question: 'Which country is home to the kangaroo?',
      options: ['New Zealand', 'South Africa', 'Australia', 'India'],
      correct_answer: 2,
      difficulty: 1
    }
  ];

  const handleGameStart = () => {
    setIsGameActive(true);
    setCurrentQuestionIndex(0);
    setTimer(15);
    setGamePhase('question');
    setSelectedAnswers({});
    setQuestionResults({});
    
    // Initialize players with scores
    const mockPlayers: Player[] = [
      { id: '1', name: 'Player 1', joinedAt: new Date(), score: 0 },
      { id: '2', name: 'Player 2', joinedAt: new Date(), score: 0 }
    ];
    setPlayers(mockPlayers);
    
    showQuestion(0);
  };

  const handleGameEnd = (winner: Player) => {
    setIsGameActive(false);
    // The wrapper will handle the winner display
  };

  const showQuestion = (index: number) => {
    if (index >= sampleQuestions.length) {
      endGame();
      return;
    }

    setCurrentQuestionIndex(index);
    setCurrentQuestion(sampleQuestions[index]);
    setTimer(15);
    setGamePhase('question');
    setSelectedAnswers({});
  };

  const handleAnswerSelect = (playerId: string, answerIndex: number) => {
    setSelectedAnswers(prev => ({
      ...prev,
      [playerId]: answerIndex
    }));
  };

  const submitAnswers = () => {
    setGamePhase('answer');
    
    // Check answers and update scores
    const newResults: {[key: string]: boolean} = {};
    const updatedPlayers = players.map(player => {
      const selectedAnswer = selectedAnswers[player.id];
      const isCorrect = selectedAnswer === currentQuestion?.correct_answer;
      newResults[player.id] = isCorrect;
      
      return {
        ...player,
        score: (player.score || 0) + (isCorrect ? 10 : 0)
      };
    });
    
    setQuestionResults(newResults);
    setPlayers(updatedPlayers);
    
    // Show results for 3 seconds
    setTimeout(() => {
      if (currentQuestionIndex < totalQuestions - 1) {
        showQuestion(currentQuestionIndex + 1);
      } else {
        endGame();
      }
    }, 3000);
  };

  const endGame = () => {
    // Find winner
    const winner = players.reduce((prev, current) => 
              ((prev.score || 0) > (current.score || 0)) ? prev : current
    );
    
    handleGameEnd(winner);
  };

  // Timer effect
  useEffect(() => {
    if (gamePhase === 'question' && timer > 0) {
      const interval = setInterval(() => {
        setTimer(prev => {
          if (prev <= 1) {
            submitAnswers();
            return 15;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [gamePhase, timer]);

  return (
    <StationWrapper
      gameType="trivia"
      tabletId={tabletId}
      gameTitle="Trivia Challenge"
      gameDescription="Test your knowledge with exciting trivia questions!"
      onGameStart={handleGameStart}
      onGameEnd={handleGameEnd}
      isGameActive={isGameActive}
    >
      <div className="min-h-screen bg-neutral-900 text-white p-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div className="text-left">
            <h2 className="text-2xl font-bold text-amber-400">
              Question {currentQuestionIndex + 1} of {totalQuestions}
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
          {gamePhase === 'question' && currentQuestion && (
            <>
              {/* Question */}
              <motion.div
                key={currentQuestion.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center max-w-3xl"
              >
                <h1 className="text-2xl md:text-3xl font-bold text-white mb-8 leading-relaxed">
                  {currentQuestion.question}
                </h1>
              </motion.div>

              {/* Answer Options */}
              <div className="w-full max-w-2xl space-y-4">
                {currentQuestion.options.map((option, index) => (
                  <motion.button
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    onClick={() => handleAnswerSelect('1', index)} // Simplified for demo
                    className={`w-full p-4 text-left rounded-xl border-2 transition-all ${
                      selectedAnswers['1'] === index
                        ? 'border-amber-400 bg-amber-400/20'
                        : 'border-gray-600 hover:border-amber-400/50'
                    }`}
                  >
                    <span className="text-lg text-white">{option}</span>
                  </motion.button>
                ))}
              </div>

              {/* Submit Button */}
              <motion.button
                onClick={submitAnswers}
                className="px-8 py-4 bg-green-500 hover:bg-green-600 text-white font-bold rounded-xl text-lg transition-colors"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                Submit Answers
              </motion.button>
            </>
          )}

          {gamePhase === 'answer' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center space-y-6"
            >
              <h2 className="text-3xl font-bold text-amber-400">Results!</h2>
              
              <div className="space-y-4">
                {players.map(player => (
                  <div
                    key={player.id}
                    className={`p-4 rounded-xl ${
                      questionResults[player.id]
                        ? 'bg-green-500/20 border-2 border-green-400'
                        : 'bg-red-500/20 border-2 border-red-400'
                    }`}
                  >
                    <p className="text-xl font-bold text-white">{player.name}</p>
                    <p className={`text-lg ${
                      questionResults[player.id] ? 'text-green-400' : 'text-red-400'
                    }`}>
                      {questionResults[player.id] ? 'Correct! +10 points' : 'Incorrect'}
                    </p>
                    <p className="text-gray-300">Total Score: {player.score || 0}</p>
                  </div>
                ))}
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
                  <span className="text-amber-400 font-bold">{player.score || 0}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </StationWrapper>
  );
};

export default TriviaStation;
