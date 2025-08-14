import {
  ArrowPathIcon,
  ClockIcon,
  PlayIcon,
  TrophyIcon,
  UsersIcon
} from '@heroicons/react/24/outline';
import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { supabase } from '../../supabaseClient';

interface AnalyticsData {
  active_sessions: number;
  sessions_last_hour: number;
  total_players_today: number;
  game_type_breakdown: Array<{
    game_type: string;
    active_sessions: number;
    total_sessions_today: number;
  }>;
  recent_activity: Array<{
    player_name: string;
    activity_type: string;
    game_type: string;
    timestamp: string;
  }>;
}

interface DailyPerformance {
  date: string;
  game_type_name: string;
  total_sessions: number;
  total_players: number;
  total_score: number;
  avg_score: number;
  avg_duration_seconds: number;
  max_score: number;
  min_score: number;
  score_per_session: number;
}

interface UserActivity {
  player_id: string;
  player_name: string;
  total_activities: number;
  total_sessions: number;
  games_played: number;
  last_activity: string;
  total_score: number;
  avg_score: number;
}

export default function GameAnalyticsDashboard() {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [dailyPerformance, setDailyPerformance] = useState<DailyPerformance[]>([]);
  const [userActivity, setUserActivity] = useState<UserActivity[]>([]);
  const [activeSessions, setActiveSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    fetchAnalyticsData();
  }, [refreshKey]);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      
      // Fetch real-time analytics
      const { data: analytics, error: analyticsError } = await supabase
        .rpc('get_realtime_analytics');
      
      if (analyticsError) throw analyticsError;
      setAnalyticsData(analytics);

      // Fetch daily performance data
      const { data: performance, error: performanceError } = await supabase
        .from('daily_performance_summary')
        .select('*')
        .order('date', { ascending: false })
        .limit(30); // Last 30 days
      
      if (performanceError) throw performanceError;
      setDailyPerformance(performance || []);

      // Fetch user activity summary
      const { data: activity, error: activityError } = await supabase
        .from('user_activity_summary')
        .select('*')
        .limit(50); // Top 50 users
      
      if (activityError) throw activityError;
      setUserActivity(activity || []);

      // Fetch active sessions
      const { data: sessions, error: sessionsError } = await supabase
        .from('active_sessions_view')
        .select('*');
      
      if (sessionsError) throw sessionsError;
      setActiveSessions(sessions || []);

    } catch (error: any) {
      console.error('Error fetching analytics:', error);
      toast.error('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  const refreshData = () => {
    setRefreshKey(prev => prev + 1);
    toast.success('Analytics data refreshed');
  };

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black-primary text-cream p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-gold-primary mx-auto mb-4"></div>
          <p className="text-gray-light">Loading analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black-primary text-cream p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center mb-6">
            <div className="p-3 rounded-xl bg-blue-500/20 mr-4">
              <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">Game Analytics Dashboard</h1>
              <p className="text-lg text-gray-light">Real-time insights into game performance and user engagement</p>
            </div>
          </div>
          
          <button
            onClick={refreshData}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 rounded-lg transition-all duration-300 border border-blue-500/30 hover:border-blue-500/50 text-blue-400 hover:text-blue-300"
          >
            <ArrowPathIcon className="w-5 h-5" />
            <span>Refresh</span>
          </button>
        </div>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-black-secondary rounded-xl p-6 border border-gray-dark hover:border-gold-primary/50 transition-all duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-light text-sm">Active Sessions</p>
              <p className="text-3xl font-bold text-green-400">
                {analyticsData?.active_sessions || 0}
              </p>
            </div>
            <PlayIcon className="w-8 h-8 text-green-400" />
          </div>
        </div>

        <div className="bg-black-secondary rounded-xl p-6 border border-gray-dark hover:border-gold-primary/50 transition-all duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-light text-sm">Sessions (Last Hour)</p>
              <p className="text-3xl font-bold text-blue-400">
                {analyticsData?.sessions_last_hour || 0}
              </p>
            </div>
            <ClockIcon className="w-8 h-8 text-blue-400" />
          </div>
        </div>

        <div className="bg-black-secondary rounded-xl p-6 border border-gray-dark hover:border-gold-primary/50 transition-all duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-light text-sm">Players Today</p>
              <p className="text-3xl font-bold text-yellow-400">
                {analyticsData?.total_players_today || 0}
              </p>
            </div>
            <UsersIcon className="w-8 h-8 text-yellow-400" />
          </div>
        </div>

        <div className="bg-black-secondary rounded-xl p-6 border border-gray-dark hover:border-gold-primary/50 transition-all duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-light text-sm">Total Games</p>
              <p className="text-3xl font-bold text-purple-400">
                {analyticsData?.game_type_breakdown?.reduce((sum, gt) => sum + gt.total_sessions_today, 0) || 0}
              </p>
            </div>
            <TrophyIcon className="w-8 h-8 text-purple-400" />
          </div>
        </div>
      </div>

      {/* Game Type Breakdown */}
      <div className="bg-black-secondary rounded-xl p-6 border border-gray-dark">
        <h3 className="text-xl font-bold text-white mb-4">Game Type Performance</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {analyticsData?.game_type_breakdown?.map((gameType, index) => (
            <div key={index} className="bg-black-primary/50 rounded-lg p-4 border border-gray-dark hover:border-gold-primary/30 transition-all duration-300">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-lg font-semibold text-white capitalize">
                  {gameType.game_type.replace('-', ' ')}
                </h4>
                <span className="text-sm text-gray-light">
                  {gameType.active_sessions} active
                </span>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-light">Sessions Today:</span>
                  <span className="text-white">{gameType.total_sessions_today}</span>
                </div>
                <div className="w-full bg-gray-dark rounded-full h-2">
                  <div 
                    className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                    style={{ 
                      width: `${gameType.total_sessions_today > 0 ? Math.min((gameType.total_sessions_today / Math.max(...analyticsData.game_type_breakdown.map(gt => gt.total_sessions_today))) * 100, 100) : 0}%` 
                    }}
                  ></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Active Sessions */}
      <div className="bg-black-secondary rounded-xl p-6 border border-gray-dark">
        <h3 className="text-xl font-bold text-white mb-4">Active Sessions</h3>
        {activeSessions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-light border-b border-gray-dark">
                  <th className="pb-3">Player</th>
                  <th className="pb-3">Game Type</th>
                  <th className="pb-3">Started</th>
                  <th className="pb-3">Duration</th>
                  <th className="pb-3">Stage</th>
                  <th className="pb-3">Streak</th>
                </tr>
              </thead>
              <tbody>
                {activeSessions.map((session, index) => (
                  <tr key={index} className="border-b border-gray-dark/50 hover:bg-gray-dark/20 transition-colors">
                    <td className="py-3 text-white">{session.player_name}</td>
                    <td className="py-3 text-gray-light capitalize">
                      {session.game_type_name.replace('-', ' ')}
                    </td>
                    <td className="py-3 text-gray-light">
                      {formatTimestamp(session.start_time)}
                    </td>
                    <td className="py-3 text-gray-light">
                      {formatDuration(session.session_duration_seconds)}
                    </td>
                    <td className="py-3 text-gray-light">
                      {session.stage_reached || 'N/A'}
                    </td>
                    <td className="py-3 text-gray-light">
                      {session.max_streak || 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-light text-center py-8">No active sessions</p>
        )}
      </div>

      {/* Daily Performance */}
      <div className="bg-black-secondary rounded-xl p-6 border border-gray-dark">
        <h3 className="text-xl font-bold text-white mb-4">Daily Performance (Last 7 Days)</h3>
        {dailyPerformance.slice(0, 7).length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-light border-b border-gray-dark">
                  <th className="pb-3">Date</th>
                  <th className="pb-3">Game Type</th>
                  <th className="pb-3">Sessions</th>
                  <th className="pb-3">Players</th>
                  <th className="pb-3">Avg Score</th>
                  <th className="pb-3">Avg Duration</th>
                </tr>
              </thead>
              <tbody>
                {dailyPerformance.slice(0, 7).map((day, index) => (
                  <tr key={index} className="border-b border-gray-dark/50 hover:bg-gray-dark/20 transition-colors">
                    <td className="py-3 text-white">
                      {new Date(day.date).toLocaleDateString()}
                    </td>
                    <td className="py-3 text-gray-light capitalize">
                      {day.game_type_name.replace('-', ' ')}
                    </td>
                    <td className="py-3 text-gray-light">{day.total_sessions}</td>
                    <td className="py-3 text-gray-light">{day.total_players}</td>
                    <td className="py-3 text-gray-light">{day.avg_score.toFixed(1)}</td>
                    <td className="py-3 text-gray-light">
                      {formatDuration(day.avg_duration_seconds)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-light text-center py-8">No performance data available</p>
        )}
      </div>

      {/* Recent Activity */}
      <div className="bg-black-secondary rounded-xl p-6 border border-gray-dark">
        <h3 className="text-xl font-bold text-white mb-4">Recent Activity (Last Hour)</h3>
        {analyticsData?.recent_activity && analyticsData.recent_activity.length > 0 ? (
          <div className="space-y-3">
            {analyticsData.recent_activity.map((activity, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-black-primary/50 rounded-lg border border-gray-dark hover:border-gold-primary/30 transition-all duration-300">
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                  <span className="text-white font-medium">{activity.player_name}</span>
                  <span className="text-gray-light capitalize">
                    {activity.activity_type.replace('_', ' ')}
                  </span>
                  <span className="text-gray-light capitalize">
                    {activity.game_type.replace('-', ' ')}
                  </span>
                </div>
                <span className="text-gray-light text-sm">
                  {formatTimestamp(activity.timestamp)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-light text-center py-8">No recent activity</p>
        )}
      </div>

      {/* Top Users */}
      <div className="bg-black-secondary rounded-xl p-6 border border-gray-dark">
        <h3 className="text-xl font-bold text-white mb-4">Top Users (By Activity)</h3>
        {userActivity.slice(0, 10).length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-light border-b border-gray-dark">
                  <th className="pb-3">Player</th>
                  <th className="pb-3">Activities</th>
                  <th className="pb-3">Sessions</th>
                  <th className="pb-3">Games</th>
                  <th className="pb-3">Total Score</th>
                  <th className="pb-3">Avg Score</th>
                  <th className="pb-3">Last Activity</th>
                </tr>
              </thead>
              <tbody>
                {userActivity.slice(0, 10).map((user, index) => (
                  <tr key={index} className="border-b border-gray-dark/50 hover:bg-gray-dark/20 transition-colors">
                    <td className="py-3 text-white">{user.player_name}</td>
                    <td className="py-3 text-gray-light">{user.total_activities}</td>
                    <td className="py-3 text-gray-light">{user.total_sessions}</td>
                    <td className="py-3 text-gray-light">{user.games_played}</td>
                    <td className="py-3 text-gray-light">{user.total_score}</td>
                    <td className="py-3 text-gray-light">{user.avg_score.toFixed(1)}</td>
                    <td className="py-3 text-gray-light">
                      {formatTimestamp(user.last_activity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-light text-center py-8">No user activity data available</p>
        )}
      </div>
      </div>
    </div>
  );
}
