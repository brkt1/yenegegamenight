import { useEffect, useState } from 'react';
import { FaArrowRight, FaChartBar, FaSync } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import { supabase } from '../../supabaseClient';

interface QuickStats {
  totalGameTypes: number;
  totalUsers: number;
  recentActivity: number;
}

export default function AnalyticsPreview() {
  const [stats, setStats] = useState<QuickStats>({
    totalGameTypes: 0,
    totalUsers: 0,
    recentActivity: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchQuickStats();
  }, []);

  const fetchQuickStats = async () => {
    try {
      setLoading(true);
      
      // Fetch basic stats
      const [gameTypesResult, usersResult, activityResult] = await Promise.all([
        supabase.from('game_types').select('id', { count: 'exact' }),
        supabase.from('profiles').select('id', { count: 'exact' }),
        supabase.from('user_activity').select('id', { count: 'exact' })
      ]);

      setStats({
        totalGameTypes: gameTypesResult.count || 0,
        totalUsers: usersResult.count || 0,
        recentActivity: activityResult.count || 0
      });
    } catch (error) {
      console.error('Error fetching quick stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-black-secondary rounded-xl border border-gray-dark p-6">
        <h2 className="text-xl font-semibold text-white mb-4 flex items-center">
          <FaChartBar className="mr-3 text-gold-primary" />
          Quick Stats
        </h2>
        <div className="animate-pulse space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="h-20 bg-gray-dark/50 rounded-lg"></div>
            <div className="h-20 bg-gray-dark/50 rounded-lg"></div>
            <div className="h-20 bg-gray-dark/50 rounded-lg"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-black-secondary rounded-xl border border-gray-dark p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-white flex items-center">
          <FaChartBar className="mr-3 text-gold-primary" />
          Quick Stats
        </h2>
        <Link 
          to="/admin/analytics" 
          className="inline-flex items-center text-gold-primary hover:text-gold-secondary text-sm font-medium hover:translate-x-1 transition-transform"
        >
          View Full Analytics
          <FaArrowRight className="ml-2" />
        </Link>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="text-center p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
          <div className="text-3xl font-bold text-blue-400 mb-2">{stats.totalGameTypes}</div>
          <div className="text-sm text-gray-light">Game Types</div>
        </div>
        
        <div className="text-center p-4 bg-green-500/10 rounded-lg border border-green-500/20">
          <div className="text-3xl font-bold text-green-400 mb-2">{stats.totalUsers}</div>
          <div className="text-sm text-gray-light">Total Users</div>
        </div>
        
        <div className="text-center p-4 bg-purple-500/10 rounded-lg border border-purple-500/20">
          <div className="text-3xl font-bold text-purple-400 mb-2">{stats.recentActivity}</div>
          <div className="text-sm text-gray-light">Activities</div>
        </div>
      </div>
      
      <div className="mt-6 pt-4 border-t border-gray-dark">
        <div className="flex items-center justify-between text-sm text-gray-light">
          <span>Last updated: {new Date().toLocaleTimeString()}</span>
          <button 
            onClick={fetchQuickStats}
            className="inline-flex items-center text-gold-primary hover:text-gold-secondary font-medium hover:scale-105 transition-transform"
          >
            <FaSync className="mr-2" />
            Refresh
          </button>
        </div>
      </div>
    </div>
  );
}
