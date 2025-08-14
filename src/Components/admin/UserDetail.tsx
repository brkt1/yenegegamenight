import { useEffect, useState } from "react";
import { FaArrowLeft, FaCalendarAlt, FaEdit, FaEnvelope, FaHistory, FaRoute, FaShieldAlt, FaTrash, FaTrophy, FaUsers, FaUserTag } from "react-icons/fa";
import { Link, useNavigate, useParams } from "react-router-dom";
import { supabase } from "../../supabaseClient";
import LoadingSpinner from "../utility/LoadingSpinner";

interface UserProfile {
  id: string;
  email: string;
  role: string;
  created_at: string;
  updated_at: string;
}

interface UserPermission {
  id: string;
  permission_name: string;
  granted_at: string;
}

interface UserRoute {
  id: string;
  route_path: string;
  created_at: string;
}

interface UserContentHistory {
  id: string;
  game_type_id: string;
  content_id: string;
  content_type: string;
  first_seen_at: string;
  last_seen_at: string;
  times_seen: number;
}

interface WinnerCard {
  id: string;
  winner_card_id: string;
  player_name: string;
  game_type: string;
  score: number;
  prize: string;
  timestamp: string;
  status: string;
}

export default function UserDetail() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [permissions, setPermissions] = useState<UserPermission[]>([]);
  const [routes, setRoutes] = useState<UserRoute[]>([]);
  const [contentHistory, setContentHistory] = useState<UserContentHistory[]>([]);
  const [winnerCards, setWinnerCards] = useState<WinnerCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingRole, setEditingRole] = useState(false);
  const [newRole, setNewRole] = useState<string>("");

  useEffect(() => {
    if (userId) {
      fetchUserData();
    }
  }, [userId]);

  const fetchUserData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch user profile
      const { data: userData, error: userError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (userError) {
        console.error('Error fetching user:', userError);
        setError('Failed to fetch user profile');
        return;
      }

      setUser(userData);
      setNewRole(userData.role);

      // Fetch user permissions
      const { data: permissionsData, error: permissionsError } = await supabase
        .from('user_permissions')
        .select('*')
        .eq('user_id', userId);

      if (permissionsError) {
        console.error('Error fetching permissions:', permissionsError);
      } else {
        setPermissions(permissionsData || []);
      }

      // Fetch user routes
      const { data: routesData, error: routesError } = await supabase
        .from('user_routes')
        .select('*')
        .eq('user_id', userId);

      if (routesError) {
        console.error('Error fetching routes:', routesError);
      } else {
        setRoutes(routesData || []);
      }

      // Fetch user content history
      const { data: historyData, error: historyError } = await supabase
        .from('user_content_history')
        .select('*')
        .eq('player_id', userId)
        .order('last_seen_at', { ascending: false })
        .limit(20);

      if (historyError) {
        console.error('Error fetching content history:', historyError);
      } else {
        setContentHistory(historyData || []);
      }

      // Fetch winner cards
      const { data: cardsData, error: cardsError } = await supabase
        .from('winner_cards')
        .select('*')
        .eq('claimed_by', userId)
        .order('timestamp', { ascending: false })
        .limit(20);

      if (cardsError) {
        console.error('Error fetching winner cards:', cardsError);
      } else {
        setWinnerCards(cardsData || []);
      }

    } catch (err) {
      console.error('Error fetching user data:', err);
      setError('An unexpected error occurred while fetching user data');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateRole = async () => {
    if (!user || !newRole) return;

    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', user.id);

      if (updateError) {
        console.error('Error updating user role:', updateError);
        alert('Failed to update user role. Please try again.');
        return;
      }

      setUser({ ...user, role: newRole });
      setEditingRole(false);
      alert('User role updated successfully');
    } catch (err) {
      console.error('Error updating user role:', err);
      alert('An error occurred while updating the user role');
    }
  };

  const handleDeleteUser = async () => {
    if (!user) return;

    if (!confirm(`Are you sure you want to delete user ${user.email}? This action cannot be undone.`)) {
      return;
    }

    try {
      const { error: deleteError } = await supabase
        .from('profiles')
        .delete()
        .eq('id', user.id);

      if (deleteError) {
        console.error('Error deleting user:', deleteError);
        alert('Failed to delete user. Please try again.');
        return;
      }

      alert('User deleted successfully');
      navigate('/admin/users');
    } catch (err) {
      console.error('Error deleting user:', err);
      alert('An error occurred while deleting the user');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black-primary text-cream p-6 flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p className="text-gray-light mt-4">Loading user details...</p>
        </div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="min-h-screen bg-black-primary text-cream p-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center py-12">
            <div className="p-4 rounded-full bg-red-500/20 mx-auto mb-4 w-16 h-16 flex items-center justify-center">
              <FaUsers className="text-2xl text-red-400" />
            </div>
            <h2 className="text-2xl font-bold text-red-400 mb-2">Error Loading User</h2>
            <p className="text-gray-light mb-4">{error || 'User not found'}</p>
            <div className="flex justify-center space-x-3">
              <button
                onClick={() => navigate('/admin/users')}
                className="px-4 py-2 bg-gray-dark hover:bg-gray-medium rounded-lg transition-all duration-300 text-gray-light hover:text-white"
              >
                Back to Users
              </button>
              <button
                onClick={fetchUserData}
                className="px-4 py-2 bg-gold-primary hover:bg-gold-secondary rounded-lg transition-all duration-300 text-black-primary font-medium"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black-primary text-cream p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center">
              <Link
                to="/admin/users"
                className="p-2 rounded-lg bg-gray-dark hover:bg-gray-medium mr-4 transition-all duration-300 text-gray-light hover:text-white"
              >
                <FaArrowLeft className="w-5 h-5" />
              </Link>
              <div className="p-3 rounded-xl bg-purple-500/20 mr-4">
                <FaUsers className="text-2xl text-purple-400" />
              </div>
              <div>
                <h1 className="text-4xl font-bold text-white mb-2">User Details</h1>
                <p className="text-lg text-gray-light">Manage user account and view activity</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setEditingRole(true)}
                className="px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 rounded-lg transition-all duration-300 border border-blue-500/30 hover:border-blue-500/50 text-blue-400 hover:text-blue-300"
              >
                <FaEdit className="mr-2 inline" />
                Edit Role
              </button>
              <button
                onClick={handleDeleteUser}
                className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg transition-all duration-300 border border-red-500/30 hover:border-red-500/50 text-red-400 hover:text-red-300"
              >
                <FaTrash className="mr-2 inline" />
                Delete User
              </button>
            </div>
          </div>
        </div>

        {/* User Profile Card */}
        <div className="bg-black-secondary rounded-xl border border-gray-dark p-6 mb-8">
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
            <FaUserTag className="mr-3 text-purple-400" />
            Profile Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-light mb-2">Email Address</label>
              <div className="flex items-center p-3 bg-black-primary rounded-lg border border-gray-dark">
                <FaEnvelope className="text-gray-light mr-3" />
                <span className="text-white">{user.email}</span>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-light mb-2">User Role</label>
              {editingRole ? (
                <div className="flex items-center space-x-3">
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                    className="flex-1 bg-black-primary border border-gray-dark rounded-lg px-3 py-3 text-white focus:border-gold-primary focus:ring-1 focus:ring-gold-primary/50 transition-all duration-300"
                  >
                    <option value="PLAYER">Player</option>
                    <option value="CAFE_OWNER">Cafe Owner</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                  <button
                    onClick={handleUpdateRole}
                    className="px-4 py-3 bg-gold-primary hover:bg-gold-secondary rounded-lg transition-all duration-300 text-black-primary font-medium"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => {
                      setEditingRole(false);
                      setNewRole(user.role);
                    }}
                    className="px-4 py-3 bg-gray-dark hover:bg-gray-medium rounded-lg transition-all duration-300 text-gray-light hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex items-center p-3 bg-black-primary rounded-lg border border-gray-dark">
                  <FaShieldAlt className="text-gray-light mr-3" />
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    user.role === 'ADMIN' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                    user.role === 'CAFE_OWNER' ? 'bg-green-500/20 text-green-400 border border-green-500/30' :
                    'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                  }`}>
                    {user.role}
                  </span>
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-light mb-2">Account Created</label>
              <div className="flex items-center p-3 bg-black-primary rounded-lg border border-gray-dark">
                <FaCalendarAlt className="text-gray-light mr-3" />
                <span className="text-white">{new Date(user.created_at).toLocaleString()}</span>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-light mb-2">Last Updated</label>
              <div className="flex items-center p-3 bg-black-primary rounded-lg border border-gray-dark">
                <FaCalendarAlt className="text-gray-light mr-3" />
                <span className="text-white">{new Date(user.updated_at).toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>

        {/* User Permissions */}
        <div className="bg-black-secondary rounded-xl border border-gray-dark p-6 mb-8">
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
            <FaShieldAlt className="mr-3 text-blue-400" />
            User Permissions
          </h2>
          {permissions.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {permissions.map((permission) => (
                <div key={permission.id} className="p-4 bg-black-primary/50 rounded-lg border border-gray-dark">
                  <div className="text-white font-medium mb-2">{permission.permission_name}</div>
                  <div className="text-sm text-gray-light">
                    Granted: {new Date(permission.granted_at).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-light text-center py-8">No special permissions assigned</p>
          )}
        </div>

        {/* User Routes */}
        <div className="bg-black-secondary rounded-xl border border-gray-dark p-6 mb-8">
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
            <FaRoute className="mr-3 text-green-400" />
            Accessible Routes
          </h2>
          {routes.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {routes.map((route) => (
                <div key={route.id} className="p-4 bg-black-primary/50 rounded-lg border border-gray-dark">
                  <div className="text-white font-medium mb-2">{route.route_path}</div>
                  <div className="text-sm text-gray-light">
                    Added: {new Date(route.created_at).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-light text-center py-8">No custom routes assigned</p>
          )}
        </div>

        {/* Content History */}
        <div className="bg-black-secondary rounded-xl border border-gray-dark p-6 mb-8">
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
            <FaHistory className="mr-3 text-yellow-400" />
            Content History (Last 20)
          </h2>
          {contentHistory.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-light border-b border-gray-dark">
                    <th className="pb-3">Game Type</th>
                    <th className="pb-3">Content ID</th>
                    <th className="pb-3">Type</th>
                    <th className="pb-3">Times Seen</th>
                    <th className="pb-3">Last Seen</th>
                  </tr>
                </thead>
                <tbody>
                  {contentHistory.map((item) => (
                    <tr key={item.id} className="border-b border-gray-dark/50 hover:bg-gray-dark/20 transition-colors">
                      <td className="py-3 text-white capitalize">{item.game_type_id}</td>
                      <td className="py-3 text-gray-light">{item.content_id}</td>
                      <td className="py-3 text-gray-light">{item.content_type}</td>
                      <td className="py-3 text-gray-light">{item.times_seen}</td>
                      <td className="py-3 text-gray-light">
                        {new Date(item.last_seen_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-light text-center py-8">No content history available</p>
          )}
        </div>

        {/* Winner Cards */}
        <div className="bg-black-secondary rounded-xl border border-gray-dark p-6 mb-8">
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
            <FaTrophy className="mr-3 text-gold-primary" />
            Winner Cards (Last 20)
          </h2>
          {winnerCards.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-light border-b border-gray-dark">
                    <th className="pb-3">Card ID</th>
                    <th className="pb-3">Game Type</th>
                    <th className="pb-3">Score</th>
                    <th className="pb-3">Prize</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {winnerCards.map((card) => (
                    <tr key={card.id} className="border-b border-gray-dark/50 hover:bg-gray-dark/20 transition-colors">
                      <td className="py-3 text-white">{card.winner_card_id}</td>
                      <td className="py-3 text-gray-light capitalize">{card.game_type}</td>
                      <td className="py-3 text-gray-light">{card.score}</td>
                      <td className="py-3 text-gray-light">{card.prize}</td>
                      <td className="py-3 text-gray-light">
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          card.status === 'claimed' ? 'bg-green-500/20 text-green-400 border border-green-500/30' :
                          card.status === 'unclaimed' ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' :
                          'bg-gray-500/20 text-gray-400 border border-gray-500/30'
                        }`}>
                          {card.status}
                        </span>
                      </td>
                      <td className="py-3 text-gray-light">
                        {new Date(card.timestamp).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-light text-center py-8">No winner cards found</p>
          )}
        </div>

        {/* Back Button */}
        <div className="text-center">
          <Link
            to="/admin/users"
            className="inline-flex items-center px-6 py-3 bg-gray-dark hover:bg-gray-medium rounded-lg transition-all duration-300 text-gray-light hover:text-white"
          >
            <FaArrowLeft className="mr-2" />
            Back to Users List
          </Link>
        </div>
      </div>
    </div>
  );
}
