import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FaTrophy, FaMedal, FaCrown, FaArrowLeft, FaRefresh } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../supabaseClient';

interface LeaderboardEntry {
  winner_name: string;
  wins: number;
  truth_dare_wins: number;
  ludo_wins: number;
  trivia_wins: number;
  emoji_wins: number;
  last_win: string;
}

const EventLeaderboard: React.FC = () => {
  const navigate = useNavigate();
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .rpc('get_event_leaderboard', { p_event_id: 'event_night_2024' });

      if (error) {
        console.error('Error fetching leaderboard:', error);
        return;
      }

      if (data) {
        setLeaderboard(data);
      }
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-900 text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-amber-400 mx-auto mb-4"></div>
          <p className="text-xl text-gray-300">Loading leaderboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-900 text-white">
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

      <div className="flex flex-col items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl md:text-6xl font-bold text-amber-400 mb-4">
            Event Night Leaderboard
          </h1>
          <p className="text-xl text-gray-300">
            Top performers from all game stations
          </p>
        </motion.div>

        <div className="w-full max-w-4xl space-y-4">
          {leaderboard.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12"
            >
              <FaTrophy className="text-6xl text-gray-600 mx-auto mb-4" />
              <p className="text-2xl text-gray-400">No games played yet</p>
            </motion.div>
          ) : (
            leaderboard.map((entry, index) => (
              <motion.div
                key={entry.winner_name}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-gradient-to-r from-amber-600 to-amber-800 p-6 rounded-2xl shadow-2xl border-2 border-amber-400/30"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center justify-center w-12 h-12">
                      {index === 0 ? (
                        <FaCrown className="text-yellow-400 text-2xl" />
                      ) : (
                        <span className="text-white font-bold text-lg">{index + 1}</span>
                      )}
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold text-white">
                        {entry.winner_name}
                      </h3>
                      <p className="text-gray-300">
                        Total Wins: {entry.wins}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div className="text-center">
                        <p className="text-blue-300">Truth or Dare</p>
                        <p className="text-white font-bold">{entry.truth_dare_wins}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-green-300">Trivia</p>
                        <p className="text-white font-bold">{entry.trivia_wins}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-yellow-300">Emoji Guess</p>
                        <p className="text-white font-bold">{entry.emoji_wins}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default EventLeaderboard;
