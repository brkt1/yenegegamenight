import { supabase } from "@/supabaseClient";
import {
  ArrowPathIcon,
  CheckIcon,
  CogIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
  XMarkIcon
} from "@heroicons/react/24/outline";
import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";

interface GameType {
  id: string;
  name: string;
  description: string | null;
  route_access: string[];
  is_default: boolean;
  created_at: string;
  card_count?: number;
  active_card_count?: number;
}

interface GameTypeFormData {
  name: string;
  description: string;
  route_access: string[];
  is_default: boolean;
}

const AVAILABLE_ROUTES = [
  'trivia',
  'truth-dare',
  'emoji-game',
  'rock-paper-scissors',
  'lovers-game',
  'friends-game'
];

export default function GameTypesTable() {
  const [gameTypes, setGameTypes] = useState<GameType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [editingGameType, setEditingGameType] = useState<GameType | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<GameTypeFormData>({
    name: '',
    description: '',
    route_access: [],
    is_default: false
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDefault, setFilterDefault] = useState<'all' | 'default' | 'non-default'>('all');

  useEffect(() => {
    fetchGameTypes();
  }, []);

  const fetchGameTypes = async () => {
    try {
      setLoading(true);
      
      // Fetch game types
      const { data: gameTypesData, error: gameTypesError } = await supabase
        .from('game_types')
        .select('*')
        .order('created_at', { ascending: false });

      if (gameTypesError) throw gameTypesError;

      // Fetch card counts for each game type
      const gameTypesWithCounts = await Promise.all(
        gameTypesData?.map(async (gt) => {
          try {
            // Get total card count
            const { count: totalCount, error: totalError } = await supabase
              .from('enhanced_cards')
              .select('*', { count: 'exact', head: true })
              .eq('game_type_id', gt.id);

            if (totalError) {
              console.error(`Error counting cards for game type ${gt.id}:`, totalError);
            }

            // Get active (unused) card count
            const { count: activeCount, error: activeError } = await supabase
              .from('enhanced_cards')
              .select('*', { count: 'exact', head: true })
              .eq('game_type_id', gt.id)
              .eq('used', false);

            if (activeError) {
              console.error(`Error counting active cards for game type ${gt.id}:`, activeError);
            }

            return {
              ...gt,
              card_count: totalCount || 0,
              active_card_count: activeCount || 0
            };
          } catch (countError) {
            console.error(`Error processing game type ${gt.id}:`, countError);
            return {
              ...gt,
              card_count: 0,
              active_card_count: 0
            };
          }
        }) || []
      );

      setGameTypes(gameTypesWithCounts);
    } catch (err: any) {
      setError(err.message);
      toast.error("Failed to load game types");
    } finally {
      setLoading(false);
    }
  };

    const handleCreateGameType = async () => {
    try {
      if (!formData.name.trim()) {
        toast.error("Game type name is required");
        return;
      }

      // Check if name already exists
      const { data: existingGameType, error: checkError } = await supabase
        .from('game_types')
        .select('id')
        .eq('name', formData.name.trim())
        .single();

      if (existingGameType) {
        toast.error("A game type with this name already exists");
        return;
      }

      console.log("Creating game type:", formData);

      const { data, error } = await supabase
        .from('game_types')
        .insert([{
          name: formData.name.trim(),
          description: formData.description.trim() || null,
          route_access: formData.route_access,
          is_default: formData.is_default
        }])
        .select()
        .single();

      if (error) {
        console.error("Create error:", error);
        throw error;
      }

      setGameTypes([data, ...gameTypes]);
      setShowForm(false);
      resetForm();
      toast.success("Game type created successfully");
    } catch (err: any) {
      console.error("Create game type error:", err);
      toast.error("Failed to create game type: " + err.message);
    }
  };

  const handleUpdateGameType = async () => {
    if (!editingGameType) return;

    try {
      console.log("Updating game type:", editingGameType.id, formData);
      
      // Check if name is being changed and if it conflicts with existing names
      if (formData.name.trim() !== editingGameType.name) {
        const { data: existingGameType, error: checkError } = await supabase
          .from('game_types')
          .select('id')
          .eq('name', formData.name.trim())
          .neq('id', editingGameType.id)
          .single();

        if (existingGameType) {
          toast.error("A game type with this name already exists");
          return;
        }
      }

      const { error } = await supabase
        .from('game_types')
        .update({
          name: formData.name.trim(),
          description: formData.description.trim() || null,
          route_access: formData.route_access,
          is_default: formData.is_default
        })
        .eq('id', editingGameType.id);

      if (error) {
        console.error("Update error:", error);
        throw error;
      }

      setGameTypes(gameTypes.map(gt => 
        gt.id === editingGameType.id 
          ? { ...gt, ...formData }
          : gt
      ));

      setEditingGameType(null);
      setShowForm(false);
      resetForm();
      toast.success("Game type updated successfully");
    } catch (err: any) {
      console.error("Update game type error:", err);
      toast.error("Failed to update game type: " + err.message);
    }
  };

  const handleDeleteGameType = async (id: string) => {
    if (!confirm("Are you sure you want to delete this game type? This will also delete all associated cards.")) {
      return;
    }

    try {
      const { error } = await supabase
        .from('game_types')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setGameTypes(gameTypes.filter(gt => gt.id !== id));
      toast.success("Game type deleted successfully");
    } catch (err: any) {
      toast.error("Failed to delete game type: " + err.message);
    }
  };

  const handleToggleDefault = async (id: string, currentStatus: boolean) => {
    try {
      console.log(`Toggling default for game type ${id}, current status: ${currentStatus}`);
      
      // Use a transaction-like approach with proper error handling
      if (!currentStatus) {
        // First, unset any existing defaults
        console.log("Unsetting existing defaults...");
        const { error: unsetError } = await supabase
          .from('game_types')
          .update({ is_default: false })
          .eq('is_default', true)
          .neq('id', id); // Don't update the current record

        if (unsetError) {
          console.error("Error unsetting existing defaults:", unsetError);
          // Continue anyway, as this might not be critical
        } else {
          console.log("Successfully unset existing defaults");
        }
      }

      // Then set the new default status
      console.log(`Setting game type ${id} as default: ${!currentStatus}`);
      const { error: updateError } = await supabase
        .from('game_types')
        .update({ 
          is_default: !currentStatus
        })
        .eq('id', id);

      if (updateError) {
        console.error("Error updating game type:", updateError);
        throw updateError;
      }

      console.log("Successfully updated game type default status");

      // Update local state
      setGameTypes(gameTypes.map(gt => 
        gt.id === id 
          ? { ...gt, is_default: !currentStatus }
          : { ...gt, is_default: false } // Unset other defaults
      ));

      toast.success(`Game type ${!currentStatus ? 'set as default' : 'unset as default'} successfully`);
    } catch (err: any) {
      console.error("Toggle default error:", err);
      toast.error("Failed to update game type default status: " + err.message);
      
      // Refresh the data to ensure UI is in sync
      await fetchGameTypes();
    }
  };

  const refreshCardCounts = async () => {
    try {
      setLoading(true);
      
      // Update card counts for all game types
      const updatedGameTypes = await Promise.all(
        gameTypes.map(async (gt) => {
          try {
            // Get total card count
            const { count: totalCount, error: totalError } = await supabase
              .from('enhanced_cards')
              .select('*', { count: 'exact', head: true })
              .eq('game_type_id', gt.id);

            if (totalError) {
              console.error(`Error counting cards for game type ${gt.id}:`, totalError);
            }

            // Get active (unused) card count
            const { count: activeCount, error: activeError } = await supabase
              .from('enhanced_cards')
              .select('*', { count: 'exact', head: true })
              .eq('game_type_id', gt.id)
              .eq('used', false);

            if (activeError) {
              console.error(`Error counting active cards for game type ${gt.id}:`, activeError);
            }

            return {
              ...gt,
              card_count: totalCount || 0,
              active_card_count: activeCount || 0
            };
          } catch (countError) {
            console.error(`Error processing game type ${gt.id}:`, countError);
            return gt; // Keep existing counts on error
          }
        })
      );

      setGameTypes(updatedGameTypes);
      toast.success("Card counts refreshed successfully");
    } catch (err: any) {
      toast.error("Failed to refresh card counts: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      route_access: [],
      is_default: false
    });
  };

  const openEditForm = (gameType: GameType) => {
    setEditingGameType(gameType);
    setFormData({
      name: gameType.name,
      description: gameType.description || '',
      route_access: gameType.route_access || [],
      is_default: gameType.is_default
    });
    setShowForm(true);
  };

  const openCreateForm = () => {
    setEditingGameType(null);
    resetForm();
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingGameType(null);
    resetForm();
  };

  const toggleRouteAccess = (route: string) => {
    setFormData(prev => ({
      ...prev,
      route_access: prev.route_access.includes(route)
        ? prev.route_access.filter(r => r !== route)
        : [...prev.route_access, route]
    }));
  };

  const filteredGameTypes = gameTypes.filter(gt => {
    const matchesSearch = gt.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (gt.description && gt.description.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesFilter = filterDefault === 'all' || 
                         (filterDefault === 'default' && gt.is_default) ||
                         (filterDefault === 'non-default' && !gt.is_default);
    
    return matchesSearch && matchesFilter;
  });

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-yellow-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-900/30 border border-red-500 text-red-300 p-4 rounded-lg max-w-2xl mx-auto text-center">
        Error loading game types: {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Game Types Management</h2>
          <p className="text-gray-400 mt-1">Manage game categories and their configurations</p>
        </div>
        
        <div className="flex items-center space-x-3">
          <button
            onClick={refreshCardCounts}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            title="Refresh card counts only"
          >
            <ArrowPathIcon className="w-5 h-5" />
            <span>Refresh Counts</span>
          </button>
          <button
            onClick={fetchGameTypes}
            className="flex items-center space-x-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
            title="Refresh all game types"
          >
            <ArrowPathIcon className="w-5 h-5" />
            <span>Refresh All</span>
          </button>
          <button
            onClick={openCreateForm}
            className="flex items-center space-x-2 px-4 py-2 bg-yellow-600 hover:bg-yellow-700 rounded-lg transition-colors"
          >
            <PlusIcon className="w-5 h-5" />
            <span>New Game Type</span>
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <input
                type="text"
                placeholder="Search game types..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-4 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500"
              />
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <select
              value={filterDefault}
              onChange={(e) => setFilterDefault(e.target.value as 'all' | 'default' | 'non-default')}
              className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-yellow-500"
            >
              <option value="all">All Types</option>
              <option value="default">Default Only</option>
              <option value="non-default">Non-Default Only</option>
            </select>
          </div>
        </div>
      </div>

      {/* Game Types Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredGameTypes.map((gameType) => (
          <div key={gameType.id} className="bg-gray-800 rounded-xl p-6 border border-gray-700 hover:border-yellow-500/50 transition-all">
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h3 className="text-xl font-bold text-white mb-2">{gameType.name}</h3>
                <p className="text-gray-400 text-sm">
                  {gameType.description || 'No description provided'}
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleToggleDefault(gameType.id, gameType.is_default)}
                  className={`p-2 rounded-lg transition-colors ${
                    gameType.is_default 
                      ? 'bg-yellow-600 hover:bg-yellow-700' 
                      : 'bg-gray-600 hover:bg-gray-700'
                  }`}
                  title={gameType.is_default ? 'Unset as Default' : 'Set as Default'}
                >
                  {gameType.is_default ? (
                    <CheckIcon className="w-4 h-4 text-white" />
                  ) : (
                    <XMarkIcon className="w-4 h-4 text-white" />
                  )}
                </button>
                <button
                  onClick={() => openEditForm(gameType)}
                  className="p-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                  title="Edit"
                >
                  <PencilIcon className="w-4 h-4 text-white" />
                </button>
                <button
                  onClick={() => handleDeleteGameType(gameType.id)}
                  className="p-2 bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
                  title="Delete"
                >
                  <TrashIcon className="w-4 h-4 text-white" />
                </button>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="bg-gray-700/50 rounded-lg p-3 text-center relative group">
                <div className="text-2xl font-bold text-yellow-400">
                  {gameType.card_count !== undefined ? gameType.card_count : '~'}
                </div>
                <div className="text-xs text-gray-400">Total Cards</div>
                <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-black text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                  All cards created for this game type
                </div>
              </div>
              <div className="bg-gray-700/50 rounded-lg p-3 text-center relative group">
                <div className="text-2xl font-bold text-green-400">
                  {gameType.active_card_count !== undefined ? gameType.active_card_count : '~'}
                </div>
                <div className="text-xs text-gray-400">Available Cards</div>
                <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-black text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                  Cards that haven't been used yet
                </div>
              </div>
            </div>
            
            {/* Additional Card Info */}
            {gameType.card_count !== undefined && gameType.card_count > 0 && (
              <div className="mb-4">
                <div className="flex justify-between text-xs text-gray-400 mb-2">
                  <span>Used Cards:</span>
                  <span>{gameType.card_count - (gameType.active_card_count || 0)}</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div 
                    className="bg-yellow-500 h-2 rounded-full transition-all duration-300"
                    style={{ 
                      width: `${gameType.card_count > 0 ? ((gameType.card_count - (gameType.active_card_count || 0)) / gameType.card_count) * 100 : 0}%` 
                    }}
                  ></div>
                </div>
              </div>
            )}

            {/* Route Access */}
            <div className="mb-4">
              <h4 className="text-sm font-semibold text-gray-300 mb-2">Route Access</h4>
              <div className="flex flex-wrap gap-2">
                {gameType.route_access?.map(route => (
                  <span key={route} className="px-2 py-1 bg-yellow-600/20 text-yellow-300 text-xs rounded-full">
                    {route}
                  </span>
                ))}
                {(!gameType.route_access || gameType.route_access.length === 0) && (
                  <span className="text-gray-500 text-xs">No routes configured</span>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>Created: {new Date(gameType.created_at).toLocaleDateString()}</span>
              <span className={`px-2 py-1 rounded-full ${
                gameType.is_default 
                  ? 'bg-yellow-600/20 text-yellow-400' 
                  : 'bg-gray-600/20 text-gray-400'
              }`}>
                {gameType.is_default ? 'Default' : 'Standard'}
              </span>
            </div>
          </div>
        ))}
      </div>

      {filteredGameTypes.length === 0 && (
        <div className="text-center py-12">
          <CogIcon className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400 text-lg">No game types found</p>
          <p className="text-gray-500">Create your first game type to get started</p>
        </div>
      )}

      {/* Create/Edit Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-white mb-6">
              {editingGameType ? 'Edit Game Type' : 'Create New Game Type'}
            </h3>
            
            <form onSubmit={(e) => {
              e.preventDefault();
              if (editingGameType) {
                handleUpdateGameType();
              } else {
                handleCreateGameType();
              }
            }} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Game Type Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-yellow-500"
                  placeholder="e.g., Trivia, Truth or Dare"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-yellow-500"
                  placeholder="Describe this game type..."
                  rows={3}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Route Access
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {AVAILABLE_ROUTES.map(route => (
                    <label key={route} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={formData.route_access.includes(route)}
                        onChange={() => toggleRouteAccess(route)}
                        className="rounded border-gray-600 text-yellow-500 focus:ring-yellow-500"
                      />
                      <span className="text-sm text-gray-300 capitalize">{route.replace('-', ' ')}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={formData.is_default}
                    onChange={(e) => setFormData(prev => ({ ...prev, is_default: e.target.checked }))}
                    className="rounded border-gray-600 text-yellow-500 focus:ring-yellow-500"
                  />
                  <span className="text-sm text-gray-300">Set as default game type</span>
                </label>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={closeForm}
                  className="px-4 py-2 bg-gray-600 hover:bg-gray-700 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 rounded-lg transition-colors"
                >
                  {editingGameType ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}