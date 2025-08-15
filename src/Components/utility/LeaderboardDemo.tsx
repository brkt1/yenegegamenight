import { motion } from 'framer-motion';
import React, { useState } from 'react';
import { FaCrown, FaMedal, FaStar, FaTrophy } from 'react-icons/fa';
import GlobalLeaderboard from './GlobalLeaderboard';

const LeaderboardDemo: React.FC = () => {
  const [showStats, setShowStats] = useState(true);
  const [demoMode, setDemoMode] = useState<'full' | 'minimal'>('full');

  return (
    <div className="min-h-screen bg-black-primary text-cream p-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-8"
      >
        <div className="inline-flex items-center mb-4 px-4 py-2 rounded-full bg-black-secondary border border-gold-primary/30 shadow-sm">
          <FaCrown className="text-gold-primary mr-2" />
          <span className="font-medium text-gold-light text-sm">LEADERBOARD DEMO</span>
        </div>
        
        <h1 className="text-4xl md:text-6xl font-bold text-white mb-4">
          <span className="text-gold-primary">Enhanced</span> Global Leaderboard
        </h1>
        
        <p className="text-lg text-gray-light max-w-2xl mx-auto">
          Experience the new advanced leaderboard system with modern UI, real-time updates, and engaging animations
        </p>
      </motion.div>

      {/* Controls */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="flex flex-wrap justify-center gap-4 mb-8"
      >
        <button
          onClick={() => setDemoMode('full')}
          className={`px-6 py-3 rounded-lg border transition-all duration-300 ${
            demoMode === 'full'
              ? 'bg-gold-primary text-black-primary border-gold-primary'
              : 'bg-transparent text-gold-primary border-gold-primary/50 hover:bg-gold-primary/10'
          }`}
        >
          <FaTrophy className="inline mr-2" />
          Full Mode
        </button>
        
        <button
          onClick={() => setDemoMode('minimal')}
          className={`px-6 py-3 rounded-lg border transition-all duration-300 ${
            demoMode === 'minimal'
              ? 'bg-gold-primary text-black-primary border-gold-primary'
              : 'bg-transparent text-gold-primary border-gold-primary/50 hover:bg-gold-primary/10'
          }`}
        >
          <FaStar className="inline mr-2" />
          Minimal Mode
        </button>
        
        <button
          onClick={() => setShowStats(!showStats)}
          className={`px-6 py-3 rounded-lg border transition-all duration-300 ${
            showStats
              ? 'bg-gold-primary text-black-primary border-gold-primary'
              : 'bg-transparent text-gold-primary border-gold-primary/50 hover:bg-gold-primary/10'
          }`}
        >
          <FaMedal className="inline mr-2" />
          {showStats ? 'Hide' : 'Show'} Stats
        </button>
      </motion.div>

      {/* Feature Highlights */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12 max-w-6xl mx-auto"
      >
        <div className="bg-black-secondary/50 rounded-lg p-6 border border-gray-dark/50 text-center">
          <div className="w-16 h-16 bg-gold-primary/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <FaCrown className="text-gold-primary text-2xl" />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">Modern Design</h3>
          <p className="text-gray-light text-sm">
            Follows the landing page design template with gold accents and smooth animations
          </p>
        </div>
        
        <div className="bg-black-secondary/50 rounded-lg p-6 border border-gray-dark/50 text-center">
          <div className="w-16 h-16 bg-gold-primary/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <FaTrophy className="text-gold-primary text-2xl" />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">Real-time Updates</h3>
          <p className="text-gray-light text-sm">
            Automatically refreshes every 15 seconds with smooth rank-up animations
          </p>
        </div>
        
        <div className="bg-black-secondary/50 rounded-lg p-6 border border-gray-dark/50 text-center">
          <div className="w-16 h-16 bg-gold-primary/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <FaMedal className="text-gold-primary text-2xl" />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">Rich Features</h3>
          <p className="text-gray-light text-sm">
            Statistics dashboard, user status, and profile integration
          </p>
        </div>
      </motion.div>

      {/* Leaderboard Display */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="flex justify-center"
      >
        {demoMode === 'full' ? (
          <GlobalLeaderboard 
            minimal={false}
            showStats={showStats}
            onTopRank={(rank, score) => {
              console.log(`🎉 User achieved rank ${rank} with ${score} points!`);
            }}
          />
        ) : (
          <div className="max-w-md w-full">
            <GlobalLeaderboard minimal={true} />
          </div>
        )}
      </motion.div>

      {/* Footer */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="mt-16 text-center text-gray-light"
      >
        <div className="inline-flex flex-col items-center">
          <div className="flex items-center space-x-4 mb-4">
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 rounded-full bg-gold-primary"></div>
              <span>Responsive Design</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 rounded-full bg-gold-primary"></div>
              <span>TypeScript Support</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 rounded-full bg-gold-primary"></div>
              <span>Tailwind CSS</span>
            </div>
          </div>
          <p className="text-sm">
            Built with React, Framer Motion, and modern web technologies
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default LeaderboardDemo;
