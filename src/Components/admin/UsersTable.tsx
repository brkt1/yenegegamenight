import { useEffect, useState } from "react";
import { FaEye, FaTrash, FaUsers } from "react-icons/fa";
import { Link } from "react-router-dom";
import { supabase } from "../../supabaseClient";
import LoadingSpinner from "../utility/LoadingSpinner";

interface User {
  id: string;
  email: string;
  role: string;
  created_at: string;
  updated_at: string;
}

export default function UsersTable() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const { data, error: fetchError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError) {
        console.error('Error fetching users:', fetchError);
        setError('Failed to fetch users from database');
        return;
      }

      setUsers(data || []);
    } catch (err) {
      console.error('Error fetching users:', err);
      setError('An unexpected error occurred while fetching users');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm("Are you sure you want to delete this user?")) {
      return;
    }

    try {
      const { error: deleteError } = await supabase
        .from('profiles')
        .delete()
        .eq('id', userId);

      if (deleteError) {
        console.error('Error deleting user:', deleteError);
        alert('Failed to delete user. Please try again.');
        return;
      }

      // Remove user from local state
      setUsers(users.filter(user => user.id !== userId));
      alert('User deleted successfully');
    } catch (err) {
      console.error('Error deleting user:', err);
      alert('An error occurred while deleting the user');
    }
  };

  const handleUpdateUserRole = async (userId: string, newRole: string) => {
    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', userId);

      if (updateError) {
        console.error('Error updating user role:', updateError);
        alert('Failed to update user role. Please try again.');
        return;
      }

      // Update user in local state
      setUsers(users.map(user => 
        user.id === userId ? { ...user, role: newRole } : user
      ));
      alert('User role updated successfully');
    } catch (err) {
      console.error('Error updating user role:', err);
      alert('An error occurred while updating the user role');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black-primary text-cream p-6 flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p className="text-gray-light mt-4">Loading users...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-black-primary text-cream p-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center py-12">
            <div className="p-4 rounded-full bg-red-500/20 mx-auto mb-4 w-16 h-16 flex items-center justify-center">
              <FaUsers className="text-2xl text-red-400" />
            </div>
            <h2 className="text-2xl font-bold text-red-400 mb-2">Error Loading Users</h2>
            <p className="text-gray-light mb-4">{error}</p>
            <button
              onClick={fetchUsers}
              className="px-4 py-2 bg-gold-primary hover:bg-gold-secondary rounded-lg transition-all duration-300 text-black-primary font-medium"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!users.length) {
    return (
      <div className="min-h-screen bg-black-primary text-cream p-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center py-12">
            <div className="p-4 rounded-full bg-gray-dark/50 mx-auto mb-4 w-16 h-16 flex items-center justify-center">
              <FaUsers className="text-2xl text-gray-light" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">No Users Found</h2>
            <p className="text-gray-light mb-4">There are currently no users in the system.</p>
            <button
              onClick={fetchUsers}
              className="px-4 py-2 bg-gold-primary hover:bg-gold-secondary rounded-lg transition-all duration-300 text-black-primary font-medium"
            >
              Refresh
            </button>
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
              <div className="p-3 rounded-xl bg-purple-500/20 mr-4">
                <FaUsers className="text-2xl text-purple-400" />
              </div>
              <div>
                <h1 className="text-4xl font-bold text-white mb-2">User Management</h1>
                <p className="text-lg text-gray-light">Manage user accounts and permissions</p>
              </div>
            </div>
            <button
              onClick={fetchUsers}
              className="px-4 py-2 bg-gold-primary hover:bg-gold-secondary rounded-lg transition-all duration-300 text-black-primary font-medium hover:scale-105"
            >
              Refresh Users
            </button>
          </div>
        </div>

        {/* Stats Card */}
        <div className="bg-black-secondary rounded-xl border border-gray-dark p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-400 mb-2">{users.length}</div>
              <div className="text-sm text-gray-light">Total Users</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-400 mb-2">
                {users.filter(u => u.role === 'ADMIN').length}
              </div>
              <div className="text-sm text-gray-light">Administrators</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-green-400 mb-2">
                {users.filter(u => u.role === 'CAFE_OWNER').length}
              </div>
              <div className="text-sm text-gray-light">Cafe Owners</div>
            </div>
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-black-secondary rounded-xl border border-gray-dark overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-dark">
              <thead className="bg-gray-dark/30">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-light uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-light uppercase tracking-wider">
                    Role
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-light uppercase tracking-wider">
                    Joined
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-light uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-black-secondary divide-y divide-gray-dark">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-dark/20 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center mr-3">
                          <FaUsers className="text-purple-400" />
                        </div>
                        <div>
                          <div className="font-medium text-white">{user.email}</div>
                          <div className="text-sm text-gray-light">ID: {user.id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <select
                        value={user.role}
                        onChange={(e) => handleUpdateUserRole(user.id, e.target.value)}
                        className="bg-black-secondary border border-gray-dark rounded-lg px-3 py-2 text-white focus:border-gold-primary focus:ring-1 focus:ring-gold-primary/50 transition-colors"
                        title="Change user role"
                      >
                        <option value="PLAYER" className="bg-black-secondary text-white">Player</option>
                        <option value="CAFE_OWNER" className="bg-black-secondary text-white">Cafe Owner</option>
                        <option value="ADMIN" className="bg-black-secondary text-white">Admin</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-light">
                      {new Date(user.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center space-x-3">
                        <Link
                          to={`/admin/users/${user.id}`}
                          className="inline-flex items-center text-blue-400 hover:text-blue-300 transition-colors hover:scale-105"
                        >
                          <FaEye className="mr-1" />
                          View
                        </Link>
                        <button
                          onClick={() => handleDeleteUser(user.id)}
                          className="inline-flex items-center text-red-400 hover:text-red-300 transition-colors hover:scale-105"
                        >
                          <FaTrash className="mr-1" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
