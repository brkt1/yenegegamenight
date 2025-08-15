import { motion } from 'framer-motion';
import React from 'react';
import { FaArrowLeft, FaDice, FaGamepad, FaQuestionCircle, FaSmile, FaTrophy, FaUsers } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';

const EventNightLanding: React.FC = () => {
  const navigate = useNavigate();

  const stations = [
    {
      id: 'truth-or-dare',
      title: 'Truth or Dare',
      description: 'Answer truthfully or complete daring challenges with your friends!',
      icon: FaUsers,
      color: 'from-pink-500 to-rose-600',
      path: '/station/truth-or-dare'
    },
    {
      id: 'ludo',
      title: 'Ludo Board Game',
      description: 'Classic board game with dice rolling and strategic moves!',
      icon: FaDice,
      color: 'from-green-500 to-emerald-600',
      path: '/station/ludo'
    },
    {
      id: 'trivia',
      title: 'Trivia Challenge',
      description: 'Test your knowledge with exciting trivia questions!',
      icon: FaQuestionCircle,
      color: 'from-blue-500 to-indigo-600',
      path: '/station/trivia'
    },
    {
      id: 'emoji-guess',
      title: 'Emoji Guess',
      description: 'Guess what the emoji represents!',
      icon: FaSmile,
      color: 'from-yellow-500 to-amber-600',
      path: '/station/emoji-guess'
    }
  ];

  return (
    <div className="min-h-screen bg-black-primary text-cream">
      {/* Decorative background elements */}
      <div className="fixed inset-0 overflow-hidden opacity-10">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full bg-gold-primary filter blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 rounded-full bg-gold-secondary filter blur-3xl"></div>
      </div>
      
      {/* Header */}
      <div className="relative p-6">
        <motion.button
          onClick={() => navigate('/')}
          className="p-3 rounded-2xl bg-black-secondary border border-gray-dark hover:border-gold-primary transition-all duration-300"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          <FaArrowLeft className="text-gold-primary text-2xl" />
        </motion.button>
      </div>

      <div className="flex flex-col items-center justify-center p-4">
        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <motion.div 
            className="inline-flex items-center mb-6 px-6 py-2 rounded-full bg-black-secondary border border-gray-dark shadow-sm"
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring' }}
          >
            <FaGamepad className="text-gold-primary mr-2" />
            <span className="font-medium text-gold-light">TABLET STATIONS</span>
          </motion.div>
          
          <h1 className="text-4xl md:text-6xl font-bold text-white mb-4">
            <span className="text-gold-primary">Event</span> Night
          </h1>
          
          <div className="max-w-2xl mx-auto">
            <p className="text-lg text-gray-light mb-6">
              Choose your tablet station and join the fun! Each station runs a different game.
            </p>
            
            <div className="h-px bg-gradient-to-r from-transparent via-gray-medium to-transparent my-6"></div>
            
            <div className="flex flex-wrap justify-center gap-4">
              <div className="flex items-center text-sm">
                <div className="w-2 h-2 rounded-full bg-gold-primary mr-2"></div>
                <span className="text-gray-light">No cards needed</span>
              </div>
              <div className="flex items-center text-sm">
                <div className="w-2 h-2 rounded-full bg-gold-primary mr-2"></div>
                <span className="text-gray-light">Group play</span>
              </div>
              <div className="flex items-center text-sm">
                <div className="w-2 h-2 rounded-full bg-gold-primary mr-2"></div>
                <span className="text-gray-light">Instant fun</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Station Cards */}
        <div className="w-full max-w-6xl grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {stations.map((station, index) => (
            <motion.div
              key={station.id}
              whileHover={{ y: -5 }}
              whileTap={{ scale: 0.98 }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ 
                delay: index * 0.1,
                type: "spring",
                stiffness: 300,
                damping: 15
              }}
              className="group cursor-pointer"
              onClick={() => navigate(station.path)}
            >
              <div className="h-full flex flex-col p-6 rounded-xl
                bg-black-secondary
                relative overflow-hidden
                border border-gray-dark hover:border-gold-primary
                transition-all duration-300
                group-hover:shadow-lg group-hover:shadow-gold-primary/10">
                
                {/* Icon in top right */}
                <div className="absolute top-4 right-4 p-3 rounded-lg bg-gold-primary bg-opacity-20 text-gold-primary">
                  <station.icon className="text-xl" />
                </div>
                
                <div className="flex-grow flex flex-col justify-between">
                  <div>
                    <h3 className="text-xl font-bold text-white mb-2">
                      {station.title}
                    </h3>
                    <p className="text-gray-light text-sm mb-4">
                      {station.description}
                    </p>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="h-1 w-8 rounded-full bg-gold-primary transition-all duration-300 group-hover:w-12"></div>
                    <FaGamepad className="text-gold-light opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  </div>
                </div>
                
                {/* Decorative elements */}
                <div className="absolute -bottom-4 -right-4 w-20 h-20 rounded-full bg-gold-primary opacity-5 group-hover:opacity-10 transition-opacity duration-300"></div>
                <div className="absolute -top-4 -left-4 w-16 h-16 rounded-full bg-gold-secondary opacity-5 group-hover:opacity-10 transition-opacity duration-300"></div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Leaderboard Button */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="text-center"
        >
                  <motion.button
          onClick={() => navigate('/event-leaderboard')}
          className="px-8 py-4 rounded-lg bg-gradient-to-r from-gold-primary to-gold-secondary text-black-primary font-medium flex items-center shadow-lg hover:shadow-xl transition-all group"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.98 }}
        >
          <FaTrophy className="mr-3" />
          <span>View Event Leaderboard</span>
        </motion.button>
        </motion.div>

        {/* Instructions */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.0 }}
          className="mt-16 w-full max-w-4xl text-center"
        >
          <div className="bg-black-secondary border border-gray-dark rounded-xl p-8">
            <h3 className="text-2xl font-bold text-white mb-6">
              How Event Night Works
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
              <div className="text-center">
                <div className="w-16 h-16 bg-gold-primary bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl text-gold-primary font-bold">1</span>
                </div>
                <h4 className="text-lg font-semibold text-white mb-2">Choose Players</h4>
                <p className="text-gray-light text-sm">
                  Select how many players will participate in the game
                </p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-gold-primary bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl text-gold-primary font-bold">2</span>
                </div>
                <h4 className="text-lg font-semibold text-white mb-2">Enter Names</h4>
                <p className="text-gray-light text-sm">
                  Each player enters their name and optional group name
                </p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-gold-primary bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl text-gold-primary font-bold">3</span>
                </div>
                <h4 className="text-lg font-semibold text-white mb-2">Play & Win</h4>
                <p className="text-gray-light text-sm">
                  Game starts automatically and winner gets recorded
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default EventNightLanding;
