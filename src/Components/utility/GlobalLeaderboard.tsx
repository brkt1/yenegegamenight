import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import {
  FaCalendarAlt,
  FaChartLine,
  FaClock,
  FaCrown,
  FaFire,
  FaMedal,
  FaStar,
  FaTrophy,
  FaUser
} from 'react-icons/fa';
import { useAuthStore } from '../../stores/authStore';

interface LeaderboardEntry {
  id: string;
  user_id: string;
  total_score: number;
  last_played: string;
  created_at: string;
  updated_at: string;
  playerName?: string;
  rank?: number;
  avatar?: string;
}

interface GlobalLeaderboardProps {
  onTopRank?: (rank: number, score: number) => void;
  minimal?: boolean;
  showStats?: boolean;
}

const GlobalLeaderboard: React.FC<GlobalLeaderboardProps> = ({ 
  onTopRank, 
  minimal = false, 
  showStats = true 
}) => {
  const { user, session } = useAuthStore();
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [userRank, setUserRank] = useState<number | null>(null);
  const [userScore, setUserScore] = useState<number | null>(null);
  const [showRankUp, setShowRankUp] = useState(false);
  const [stats, setStats] = useState({
    totalPlayers: 0,
    averageScore: 0,
    topScore: 0,
    activeToday: 0
  });
  const prevRankRef = useRef<number | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch leaderboard from backend
  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      const token = session?.access_token;
      const response = await fetch('/api/enhanced-leaderboard/global', {
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
        },
      });
      if (!response.ok) throw new Error('Failed to fetch leaderboard');
      const data: LeaderboardEntry[] = await response.json();
      
      // Add rank information
      const rankedData = data.map((entry, index) => ({
        ...entry,
        rank: index + 1,
        playerName: entry.playerName || `Player ${entry.user_id.substring(0, 6)}`
      }));
      
      setLeaderboard(rankedData);
      
      // Calculate stats
      if (data.length > 0) {
        const totalScore = data.reduce((sum, entry) => sum + entry.total_score, 0);
        const topScore = Math.max(...data.map(entry => entry.total_score));
        const today = new Date().toISOString().split('T')[0];
        const activeToday = data.filter(entry => 
          entry.last_played.startsWith(today)
        ).length;
        
        setStats({
          totalPlayers: data.length,
          averageScore: Math.round(totalScore / data.length),
          topScore,
          activeToday
        });
      }
      
      if (user?.id) {
        const idx = rankedData.findIndex(entry => entry.user_id === user.id);
        if (idx !== -1) {
          // Rank-up animation logic
          if (prevRankRef.current && idx + 1 < prevRankRef.current) {
            setShowRankUp(true);
            setTimeout(() => setShowRankUp(false), 3000);
          }
          prevRankRef.current = idx + 1;
          setUserRank(idx + 1);
          setUserScore(rankedData[idx].total_score);
          // Notify parent if in top 3
          if (onTopRank && idx + 1 <= 3) {
            onTopRank(idx + 1, rankedData[idx].total_score);
          }
        } else {
          setUserRank(null);
          setUserScore(null);
          if (onTopRank) onTopRank(-1, 0);
        }
      }
    } catch (e) {
      console.error('Failed to fetch leaderboard:', e);
      setLeaderboard([]);
      setUserRank(null);
      setUserScore(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchLeaderboard();
    // Poll every 15 seconds
    intervalRef.current = setInterval(fetchLeaderboard, 15000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [user, session]);

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <FaCrown className="text-yellow-400 text-xl" />;
    if (rank === 2) return <FaTrophy className="text-gray-300 text-lg" />;
    if (rank === 3) return <FaMedal className="text-amber-600 text-lg" />;
    return <FaStar className="text-blue-400 text-sm" />;
  };

  const getRankColor = (rank: number) => {
    if (rank === 1) return 'bg-gradient-to-r from-yellow-400 to-yellow-600 text-black';
    if (rank === 2) return 'bg-gradient-to-r from-gray-300 to-gray-500 text-black';
    if (rank === 3) return 'bg-gradient-to-r from-amber-600 to-amber-800 text-white';
    return 'bg-black-secondary border border-gray-dark';
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return 'Today';
    if (diffDays === 2) return 'Yesterday';
    if (diffDays <= 7) return `${diffDays - 1} days ago`;
    return date.toLocaleDateString();
  };

  if (minimal) {
    return (
      <div className="bg-black-secondary/50 rounded-lg border border-gray-dark/50 p-4 backdrop-blur-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-gold-primary flex items-center">
            <FaChartLine className="mr-2" />
            Top Players
          </h3>
          <div className="text-xs text-gray-light">
            {leaderboard.length} players
          </div>
        </div>
        
        {loading ? (
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="h-4 bg-gray-dark/30 rounded"></div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {leaderboard.slice(0, 5).map((entry) => (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className={`flex items-center justify-between text-xs ${
                  user?.id === entry.user_id ? 'text-gold-primary font-semibold' : 'text-gray-light'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <span className="text-gold-secondary">{entry.rank}</span>
                  <span className="truncate max-w-20">{entry.playerName}</span>
                </div>
                <span className="text-gold-primary font-bold">{entry.total_score}</span>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-black-secondary/80 backdrop-blur-sm rounded-xl border border-gray-dark/50 p-6 max-w-4xl mx-auto relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden opacity-5">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full bg-gold-primary filter blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 rounded-full bg-gold-secondary filter blur-3xl"></div>
      </div>

      {/* Rank-up animation */}
      <AnimatePresence>
        {showRankUp && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.8 }}
            className="absolute top-4 left-1/2 -translate-x-1/2 z-50"
          >
            <div className="bg-gradient-to-r from-green-500 to-emerald-600 text-white px-6 py-3 rounded-full shadow-lg text-lg font-bold border-2 border-green-300 flex items-center space-x-2">
              <FaFire className="text-yellow-300" />
              <span>🎉 Rank Up! You moved up the leaderboard!</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-8 relative z-10"
      >
        <div className="inline-flex items-center mb-4 px-4 py-2 rounded-full bg-black-primary/50 border border-gold-primary/30 shadow-sm">
          <FaCrown className="text-gold-primary mr-2" />
          <span className="font-medium text-gold-light text-sm">GLOBAL CHAMPIONS</span>
        </div>
        
        <h2 className="text-3xl md:text-4xl font-bold text-white mb-2">
          <span className="text-gold-primary">🏆</span> Leaderboard
        </h2>
        
        <p className="text-gray-light max-w-md mx-auto">
          Compete with players worldwide and climb to the top
        </p>
      </motion.div>

      {/* Stats Section */}
      {showStats && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8 relative z-10"
        >
          <div className="bg-black-primary/50 rounded-lg p-4 border border-gray-dark/50 text-center">
            <div className="text-2xl font-bold text-gold-primary">{stats.totalPlayers}</div>
            <div className="text-xs text-gray-light">Total Players</div>
          </div>
          <div className="bg-black-primary/50 rounded-lg p-4 border border-gray-dark/50 text-center">
            <div className="text-2xl font-bold text-gold-primary">{stats.averageScore}</div>
            <div className="text-xs text-gray-light">Avg Score</div>
          </div>
          <div className="bg-black-primary/50 rounded-lg p-4 border border-gray-dark/50 text-center">
            <div className="text-2xl font-bold text-gold-primary">{stats.topScore}</div>
            <div className="text-xs text-gray-light">Top Score</div>
          </div>
          <div className="bg-black-primary/50 rounded-lg p-4 border border-gray-dark/50 text-center">
            <div className="text-2xl font-bold text-gold-primary">{stats.activeToday}</div>
            <div className="text-xs text-gray-light">Active Today</div>
          </div>
        </motion.div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="space-y-4">
          {[...Array(10)].map((_, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              className="animate-pulse"
            >
              <div className="h-16 bg-gray-dark/30 rounded-lg"></div>
            </motion.div>
          ))}
        </div>
      ) : (
        /* Leaderboard List */
        <div className="space-y-3 relative z-10">
          {leaderboard.map((entry, idx) => (
            <motion.div
              key={entry.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
              whileHover={{ scale: 1.02 }}
              className={`relative overflow-hidden rounded-lg transition-all duration-300 ${
                getRankColor(entry.rank!)
              } ${user?.id === entry.user_id ? 'ring-2 ring-gold-primary ring-opacity-50' : ''}`}
            >
              <div className="flex items-center justify-between p-4">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center justify-center w-12 h-12 rounded-full bg-black-primary/30 border border-white/20">
                    {getRankIcon(entry.rank!)}
                  </div>
                  
                  <div className="flex flex-col">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-lg">
                        #{entry.rank}
                      </span>
                      <span className="font-semibold text-lg truncate max-w-32">
                        {entry.playerName}
                      </span>
                      {user?.id === entry.user_id && (
                        <span className="text-xs bg-gold-primary text-black px-2 py-1 rounded-full">
                          YOU
                        </span>
                      )}
                    </div>
                    
                    <div className="flex items-center space-x-4 text-xs text-gray-light mt-1">
                      <div className="flex items-center space-x-1">
                        <FaClock className="text-gold-primary" />
                        <span>{formatDate(entry.last_played)}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <FaCalendarAlt className="text-gold-primary" />
                        <span>Joined {formatDate(entry.created_at)}</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="text-right">
                  <div className="text-2xl font-bold">
                    {entry.total_score.toLocaleString()}
                  </div>
                  <div className="text-xs text-gray-light">points</div>
                </div>
              </div>
              
              {/* Progress bar for top 3 */}
              {entry.rank! <= 3 && (
                <div className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-gold-primary to-gold-secondary opacity-50"></div>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {/* User's Current Status */}
      {user && (userRank || userScore !== null) && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-8 p-4 bg-gradient-to-r from-gold-primary/20 to-gold-secondary/20 rounded-lg border border-gold-primary/30 relative z-10"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-gold-primary flex items-center justify-center">
                <FaUser className="text-black text-lg" />
              </div>
              <div>
                <div className="font-semibold text-white">Your Status</div>
                <div className="text-sm text-gray-light">
                  Rank #{userRank} • {userScore?.toLocaleString()} points
                </div>
              </div>
            </div>
            
            <div className="text-right">
              <div className="text-lg font-bold text-gold-primary">
                {userRank && userRank <= 10 ? 'Top 10!' : userRank && userRank <= 50 ? 'Top 50!' : 'Keep Playing!'}
              </div>
              <div className="text-xs text-gray-light">
                {userRank && userRank <= 10 ? '🏆 Champion Zone' : '💪 Climbing the ranks'}
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Footer */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="mt-6 text-center text-xs text-gray-light relative z-10"
      >
        <div className="flex items-center justify-center space-x-4">
          <div className="flex items-center space-x-1">
            <div className="w-2 h-2 rounded-full bg-gold-primary"></div>
            <span>Real-time updates</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-2 h-2 rounded-full bg-gold-primary"></div>
            <span>Global competition</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-2 h-2 rounded-full bg-gold-primary"></div>
            <span>Fair scoring</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default GlobalLeaderboard;
