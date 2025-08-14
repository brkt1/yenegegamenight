import { supabase } from "@/supabaseClient";
import {
  CheckIcon,
  CogIcon,
  PencilIcon,
  TrashIcon,
  XMarkIcon
} from "@heroicons/react/24/outline";
import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { FaFilter, FaGamepad, FaPlus, FaSearch, FaSync } from "react-icons/fa";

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
    const gameType = gameTypes.find(gt => gt.id === id);
    if (!gameType) return;

    const baseMessage = `Are you sure you want to delete "${gameType.name}"?`;
    
    if (gameType.card_count && gameType.card_count > 0) {
      const cardMessage = `\n\n⚠️  WARNING: This game type has ${gameType.card_count} associated cards.`;
      const deleteMessage = `\n\nDeleting this game type will permanently remove ALL associated cards and data.`;
      const confirmMessage = `\n\nThis action cannot be undone. Are you absolutely sure?`;
      
      if (!confirm(baseMessage + cardMessage + deleteMessage + confirmMessage)) {
        return;
      }
    } else {
      if (!confirm(baseMessage + "\n\nThis action cannot be undone.")) {
        return;
      }
    }

    try {
      console.log(`Attempting to delete game type: ${id}`);
      
      // First, check if there are associated cards
      const { data: associatedCards, error: cardsError } = await supabase
        .from('enhanced_cards')
        .select('id, card_number')
        .eq('game_type_id', id)
        .limit(5); // Just get a few to check

      if (cardsError) {
        console.error("Error checking associated cards:", cardsError);
      }

      if (associatedCards && associatedCards.length > 0) {
        console.log(`Found ${associatedCards.length} associated cards`);
        
        // Show warning about associated cards
        const cardCount = associatedCards.length;
        const hasMore = cardCount === 5; // If we got exactly 5, there might be more
        
        const warningMessage = hasMore 
          ? `This game type has ${cardCount}+ associated cards. Deleting it will remove all associated cards. Are you absolutely sure?`
          : `This game type has ${cardCount} associated cards. Deleting it will remove all associated cards. Are you absolutely sure?`;
        
        if (!confirm(warningMessage)) {
          return;
        }
      }

      // Attempt to delete the game type
      const { error } = await supabase
        .from('game_types')
        .delete()
        .eq('id', id);

      if (error) {
        console.error("Delete error:", error);
        
        // Handle specific error cases
        if (error.code === '23503') { // Foreign key constraint violation
          toast.error("Cannot delete game type: It has associated cards or other related data. Please remove all associated cards first.");
          return;
        } else if (error.code === '23505') { // Unique constraint violation
          toast.error("Cannot delete game type: Constraint violation detected.");
          return;
        } else {
          throw error;
        }
      }

      // Success - remove from local state
      setGameTypes(gameTypes.filter(gt => gt.id !== id));
      toast.success("Game type deleted successfully");
      
    } catch (err: any) {
      console.error("Delete game type error:", err);
      
      if (err.message?.includes('409')) {
        toast.error("Cannot delete game type: It has associated data that prevents deletion. Please remove all associated cards first.");
      } else {
        toast.error("Failed to delete game type: " + err.message);
      }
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

  const viewAssociatedCards = async (gameTypeId: string, gameTypeName: string) => {
    try {
      setLoading(true);
      
      // Fetch associated cards
      const { data: cards, error } = await supabase
        .from('enhanced_cards')
        .select('id, card_number, used, created_at, player_id')
        .eq('game_type_id', gameTypeId)
        .order('created_at', { ascending: false })
        .limit(50); // Limit to prevent overwhelming the UI

      if (error) {
        console.error("Error fetching associated cards:", error);
        toast.error("Failed to fetch associated cards");
        return;
      }

      if (!cards || cards.length === 0) {
        toast.success(`${gameTypeName} has no associated cards`);
        return;
      }

      // Show card information
      const cardInfo = cards.map(card => 
        `Card #${card.card_number} - ${card.used ? 'Used' : 'Available'} - Created: ${new Date(card.created_at).toLocaleDateString()}`
      ).join('\n');

      const message = `${gameTypeName} has ${cards.length} associated cards:\n\n${cardInfo}`;
      
      if (cards.length > 50) {
        alert(message + '\n\n(Showing first 50 cards)');
      } else {
        alert(message);
      }

    } catch (err: any) {
      console.error("Error viewing associated cards:", err);
      toast.error("Failed to view associated cards");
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
      <div className="min-h-screen bg-black-primary text-cream p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-gold-primary mx-auto mb-4"></div>
          <p className="text-gray-light">Loading game types...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-black-primary text-cream p-6 flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="p-4 rounded-full bg-red-500/20 mx-auto mb-4 w-16 h-16 flex items-center justify-center">
            <FaGamepad className="text-2xl text-red-400" />
          </div>
          <h2 className="text-2xl font-bold text-red-400 mb-2">Error Loading Game Types</h2>
          <p className="text-gray-light">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black-primary text-cream p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center mb-6">
            <div className="p-3 rounded-xl bg-green-500/20 mr-4">
              <FaGamepad className="text-2xl text-green-400" />
            </div>
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">Game Types Management</h1>
              <p className="text-lg text-gray-light">Manage game categories and their configurations</p>
            </div>
          </div>
        </div>

        {/* Stats Card */}
        <div className="bg-black-secondary rounded-xl border border-gray-dark p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-green-400 mb-2">{gameTypes.length}</div>
              <div className="text-sm text-gray-light">Total Game Types</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-yellow-400 mb-2">
                {gameTypes.filter(gt => gt.is_default).length}
              </div>
              <div className="text-sm text-gray-light">Default Types</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-400 mb-2">
                {gameTypes.reduce((sum, gt) => sum + (gt.card_count || 0), 0)}
              </div>
              <div className="text-sm text-gray-light">Total Cards</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-400 mb-2">
                {gameTypes.reduce((sum, gt) => sum + (gt.active_card_count || 0), 0)}
              </div>
              <div className="text-sm text-gray-light">Available Cards</div>
            </div>
          </div>
        </div>

        {/* Header and Controls */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div className="flex items-center space-x-3">
            <button
              onClick={refreshCardCounts}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 rounded-lg transition-all duration-300 border border-blue-500/30 hover:border-blue-500/50 text-blue-400 hover:text-blue-300"
              title="Refresh card counts only"
            >
              <FaSync className="w-4 h-4" />
              <span>Refresh Counts</span>
            </button>
            <button
              onClick={fetchGameTypes}
              className="flex items-center space-x-2 px-4 py-2 bg-gray-dark/50 hover:bg-gray-dark/70 rounded-lg transition-all duration-300 border border-gray-dark hover:border-gray-medium text-gray-light hover:text-white"
              title="Refresh all game types"
            >
              <FaSync className="w-4 h-4" />
              <span>Refresh All</span>
            </button>
          </div>
          
          <button
            onClick={openCreateForm}
            className="flex items-center space-x-2 px-6 py-3 bg-gold-primary hover:bg-gold-secondary rounded-lg transition-all duration-300 text-black-primary font-medium hover:scale-105 shadow-lg hover:shadow-xl"
          >
            <FaPlus className="w-4 h-4" />
            <span>New Game Type</span>
          </button>
        </div>

        {/* Search and Filters */}
        <div className="bg-black-secondary rounded-xl p-6 border border-gray-dark mb-8">
          <div className="flex flex-col lg:flex-row gap-6">
            <div className="flex-1">
              <div className="relative">
                <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-light w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search game types..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-black-primary border border-gray-dark rounded-lg text-white placeholder-gray-light focus:outline-none focus:border-gold-primary focus:ring-1 focus:ring-gold-primary/50 transition-all duration-300"
                />
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <FaFilter className="text-gray-light w-4 h-4" />
              <select
                value={filterDefault}
                onChange={(e) => setFilterDefault(e.target.value as 'all' | 'default' | 'non-default')}
                className="px-4 py-3 bg-black-primary border border-gray-dark rounded-lg text-white focus:outline-none focus:border-gold-primary focus:ring-1 focus:ring-gold-primary/50 transition-all duration-300"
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
            <div key={gameType.id} className="bg-black-secondary rounded-xl p-6 border border-gray-dark hover:border-gold-primary/50 transition-all duration-300 group">
              {/* Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-white mb-2">{gameType.name}</h3>
                  <p className="text-gray-light text-sm">
                    {gameType.description || 'No description provided'}
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleToggleDefault(gameType.id, gameType.is_default)}
                    className={`p-2 rounded-lg transition-all duration-300 ${
                      gameType.is_default 
                        ? 'bg-yellow-500/20 hover:bg-yellow-500/30 border border-yellow-500/30' 
                        : 'bg-gray-dark/50 hover:bg-gray-dark/70 border border-gray-dark'
                    }`}
                    title={gameType.is_default ? 'Unset as Default' : 'Set as Default'}
                  >
                    {gameType.is_default ? (
                      <CheckIcon className="w-4 h-4 text-yellow-400" />
                    ) : (
                      <XMarkIcon className="w-4 h-4 text-gray-light" />
                    )}
                  </button>
                  <button
                    onClick={() => openEditForm(gameType)}
                    className="p-2 bg-blue-500/20 hover:bg-blue-500/30 rounded-lg transition-all duration-300 border border-blue-500/30 hover:border-blue-500/50 text-blue-400 hover:text-blue-300"
                    title="Edit"
                  >
                    <PencilIcon className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => viewAssociatedCards(gameType.id, gameType.name)}
                    className="p-2 bg-purple-500/20 hover:bg-purple-500/30 rounded-lg transition-all duration-300 border border-purple-500/30 hover:border-purple-500/50 text-purple-400 hover:text-purple-300"
                    title="View Associated Cards"
                  >
                    <CogIcon className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteGameType(gameType.id)}
                    className="p-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg transition-all duration-300 border border-red-500/30 hover:border-red-500/50 text-red-400 hover:text-red-300"
                    title="Delete"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="bg-yellow-500/10 rounded-lg p-3 text-center relative group border border-yellow-500/20">
                  <div className="text-2xl font-bold text-yellow-400">
                    {gameType.card_count !== undefined ? gameType.card_count : '~'}
                  </div>
                  <div className="text-xs text-gray-light">Total Cards</div>
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-black-secondary text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10 border border-gray-dark">
                    All cards created for this game type
                  </div>
                </div>
                <div className="bg-green-500/10 rounded-lg p-3 text-center relative group border border-green-500/20">
                  <div className="text-2xl font-bold text-green-400">
                    {gameType.active_card_count !== undefined ? gameType.active_card_count : '~'}
                  </div>
                  <div className="text-xs text-gray-light">Available Cards</div>
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-black-secondary text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10 border border-gray-dark">
                    Cards that haven't been used yet
                  </div>
                </div>
              </div>
              
              {/* Additional Card Info */}
              {gameType.card_count !== undefined && gameType.card_count > 0 && (
                <div className="mb-4">
                  <div className="flex justify-between text-xs text-gray-light mb-2">
                    <span>Used Cards:</span>
                    <span>{gameType.card_count - (gameType.active_card_count || 0)}</span>
                  </div>
                  <div className="w-full bg-gray-dark rounded-full h-2">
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
                <h4 className="text-sm font-semibold text-gray-light mb-2">Route Access</h4>
                <div className="flex flex-wrap gap-2">
                  {gameType.route_access?.map(route => (
                    <span key={route} className="px-2 py-1 bg-gold-primary/20 text-gold-light text-xs rounded-full border border-gold-primary/30">
                      {route}
                    </span>
                  ))}
                  {(!gameType.route_access || gameType.route_access.length === 0) && (
                    <span className="text-gray-light text-xs">No routes configured</span>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between text-xs text-gray-light">
                <span>Created: {new Date(gameType.created_at).toLocaleDateString()}</span>
                <span className={`px-2 py-1 rounded-full ${
                  gameType.is_default 
                    ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' 
                    : 'bg-gray-dark/50 text-gray-light border border-gray-dark'
                }`}>
                  {gameType.is_default ? 'Default' : 'Standard'}
                </span>
              </div>
            </div>
          ))}
        </div>

        {filteredGameTypes.length === 0 && (
          <div className="text-center py-12">
            <div className="p-4 rounded-full bg-gray-dark/50 mx-auto mb-4 w-16 h-16 flex items-center justify-center">
              <FaGamepad className="text-2xl text-gray-light" />
            </div>
            <p className="text-gray-light text-lg">No game types found</p>
            <p className="text-gray-medium">Create your first game type to get started</p>
          </div>
        )}

        {/* Create/Edit Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
            <div className="bg-black-secondary rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-gray-dark">
              <h3 className="text-xl font-bold text-white mb-6 flex items-center">
                <FaGamepad className="mr-3 text-gold-primary" />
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
                  <label className="block text-sm font-medium text-gray-light mb-2">
                    Game Type Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-3 py-2 bg-black-primary border border-gray-dark rounded-lg text-white focus:outline-none focus:border-gold-primary focus:ring-1 focus:ring-gold-primary/50 transition-all duration-300"
                    placeholder="e.g., Trivia, Truth or Dare"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-light mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full px-3 py-2 bg-black-primary border border-gray-dark rounded-lg text-white focus:outline-none focus:border-gold-primary focus:ring-1 focus:ring-gold-primary/50 transition-all duration-300"
                    placeholder="Describe this game type..."
                    rows={3}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-light mb-2">
                    Route Access
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {AVAILABLE_ROUTES.map(route => (
                      <label key={route} className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={formData.route_access.includes(route)}
                          onChange={() => toggleRouteAccess(route)}
                          className="rounded border-gray-dark text-gold-primary focus:ring-gold-primary/50 bg-black-primary"
                        />
                        <span className="text-sm text-gray-light capitalize">{route.replace('-', ' ')}</span>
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
                      className="rounded border-gray-dark text-gold-primary focus:ring-gold-primary/50 bg-black-primary"
                    />
                    <span className="text-sm text-gray-light">Set as default game type</span>
                  </label>
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={closeForm}
                    className="px-4 py-2 bg-gray-dark hover:bg-gray-medium rounded-lg transition-all duration-300 text-gray-light hover:text-white border border-gray-dark hover:border-gray-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-gold-primary hover:bg-gold-secondary rounded-lg transition-all duration-300 text-black-primary font-medium hover:scale-105"
                  >
                    {editingGameType ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}