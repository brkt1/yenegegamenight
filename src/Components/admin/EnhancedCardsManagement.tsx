import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { FaChartBar, FaDownload, FaFilter, FaHistory, FaIdCard, FaMoneyBillWave, FaPlus, FaQrcode, FaSearch, FaSync, FaTrash } from "react-icons/fa";
import { Link } from "react-router-dom";
import { supabase } from "../../supabaseClient";
import LoadingSpinner from "../utility/LoadingSpinner";

interface EnhancedCard {
  id: string;
  card_number: number;
  duration: number;
  game_type_id: string;
  route_access: string[];
  used: boolean;
  created_at: string;
  player_id: string | null;
  created_by: string | null;
  activated: boolean;
  activated_at: string | null;
  game_type_name?: string;
  player_email?: string;
}

interface GameType {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  route_access: string[];
  is_default: boolean;
}

interface CardActivationLog {
  id: string;
  card_id: string;
  player_id: string;
  activated_at: string;
  game_type_id: string;
  player_email?: string;
  game_type_name?: string;
}

interface FinancialSummary {
  totalCards: number;
  totalRevenue: number;
  vatCafeWaterPayment: number;
  yourRevenue: number;
  activatedCards: number;
  unusedCards: number;
}

export default function EnhancedCardsManagement() {
  const [cards, setCards] = useState<EnhancedCard[]>([]);
  const [gameTypes, setGameTypes] = useState<GameType[]>([]);
  const [activationLogs, setActivationLogs] = useState<CardActivationLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterGameType, setFilterGameType] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [financialSummary, setFinancialSummary] = useState<FinancialSummary | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showBulkCreateForm, setShowBulkCreateForm] = useState(false);
  const [createFormData, setCreateFormData] = useState({
    gameTypeId: "",
    duration: 30,
    quantity: 1
  });

  useEffect(() => {
    fetchData();
  }, []);

  // Set default game type when game types are loaded
  useEffect(() => {
    if (gameTypes.length > 0 && !createFormData.gameTypeId) {
      const defaultGameType = gameTypes.find(gt => gt.is_default);
      if (defaultGameType) {
        setCreateFormData(prev => ({ ...prev, gameTypeId: defaultGameType.id }));
      }
    }
  }, [gameTypes, createFormData.gameTypeId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch cards with related data
      const { data: cardsData, error: cardsError } = await supabase
        .from('enhanced_cards')
        .select(`
          *,
          game_types!inner(name)
        `)
        .order('created_at', { ascending: false });

      if (cardsError) throw cardsError;

      // Transform data
      const transformedCards = cardsData?.map(card => ({
        ...card,
        game_type_name: card.game_types?.name,
        player_email: card.player_id ? `User ${card.player_id.slice(0, 8)}...` : 'None'
      })) || [];

      setCards(transformedCards);

      // Fetch game types
      const { data: gameTypesData, error: gameTypesError } = await supabase
        .from('game_types')
        .select('id, name, description, created_at, route_access, is_default')
        .order('name');

      if (gameTypesError) throw gameTypesError;
      setGameTypes(gameTypesData || []);

      // Fetch activation logs
      const { data: logsData, error: logsError } = await supabase
        .from('card_activation_logs')
        .select(`
          *,
          game_types!inner(name)
        `)
        .order('activated_at', { ascending: false })
        .limit(50);

      if (logsError) throw logsError;

      const transformedLogs = logsData?.map(log => ({
        ...log,
        player_email: log.player_id ? `User ${log.player_id.slice(0, 8)}...` : 'Unknown',
        game_type_name: log.game_types?.name
      })) || [];

      setActivationLogs(transformedLogs);

      // Calculate financial summary
      calculateFinancialSummary(transformedCards);

    } catch (err: any) {
      console.error('Error fetching data:', err);
      setError(err.message);
      toast.error('Failed to load card data');
    } finally {
      setLoading(false);
    }
  };

  const calculateFinancialSummary = (cardsData: EnhancedCard[]) => {
    const totalCards = cardsData.length;
    const activatedCards = cardsData.filter(card => card.activated).length;
    const unusedCards = totalCards - activatedCards;

    // Financial calculations (40 birr per card)
    const totalRevenue = totalCards * 40;
    const vatCafeWaterPayment = totalCards * 10; // 10 birr for VAT/cafe/water/payment/rewards
    const yourRevenue = totalCards * 30; // 30 birr for you

    setFinancialSummary({
      totalCards,
      totalRevenue,
      vatCafeWaterPayment,
      yourRevenue,
      activatedCards,
      unusedCards
    });
  };

  const handleCreateCard = async () => {
    try {
      if (!createFormData.gameTypeId) {
        toast.error('Please select a game type');
        return;
      }

      // Get the selected game type to use its route_access
      const selectedGameType = gameTypes.find(gt => gt.id === createFormData.gameTypeId);
      
      const { data, error } = await supabase
        .from('enhanced_cards')
        .insert([{
          card_number: Date.now() + Math.random(), // Generate unique card number
          duration: createFormData.duration,
          game_type_id: createFormData.gameTypeId,
          route_access: selectedGameType?.route_access || [],
          created_by: (await supabase.auth.getUser()).data.user?.id
        }])
        .select()
        .single();

      if (error) throw error;

      toast.success('Card created successfully');
      setShowCreateForm(false);
      setCreateFormData({ gameTypeId: "", duration: 30, quantity: 1 });
      fetchData();
    } catch (err: any) {
      console.error('Error creating card:', err);
      toast.error('Failed to create card: ' + err.message);
    }
  };

  const handleBulkCreate = async () => {
    try {
      if (!createFormData.gameTypeId) {
        toast.error('Please select a game type');
        return;
      }

      // Get the selected game type to use its route_access
      const selectedGameType = gameTypes.find(gt => gt.id === createFormData.gameTypeId);
      const cardsToCreate = [];
      const currentUserId = (await supabase.auth.getUser()).data.user?.id;

      for (let i = 0; i < createFormData.quantity; i++) {
        cardsToCreate.push({
          card_number: Date.now() + Math.random() + i, // Generate unique card numbers
          duration: createFormData.duration,
          game_type_id: createFormData.gameTypeId,
          route_access: selectedGameType?.route_access || [],
          created_by: currentUserId
        });
      }

      const { error } = await supabase
        .from('enhanced_cards')
        .insert(cardsToCreate);

      if (error) throw error;

      toast.success(`${createFormData.quantity} cards created successfully`);
      setShowBulkCreateForm(false);
      setCreateFormData({ gameTypeId: "", duration: 30, quantity: 1 });
      fetchData();
    } catch (err: any) {
      console.error('Error bulk creating cards:', err);
      toast.error('Failed to create cards: ' + err.message);
    }
  };

  const exportCardsData = () => {
    const csvData = cards.map(card => ({
      'Card Number': card.card_number,
      'Game Type': card.game_type_name || 'Unknown',
      'Duration': card.duration,
      'Status': card.used ? 'Used' : card.activated ? 'Activated' : 'Unused',
      'Player': card.player_email || 'None',
      'Created': new Date(card.created_at).toLocaleDateString(),
      'Activated': card.activated_at ? new Date(card.activated_at).toLocaleDateString() : 'Never'
    }));

    const csv = [
      Object.keys(csvData[0]).join(','),
      ...csvData.map(row => Object.values(row).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `enhanced_cards_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleDeleteCard = async (cardId: string) => {
    if (!confirm('Are you sure you want to delete this card? This action cannot be undone.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('enhanced_cards')
        .delete()
        .eq('id', cardId);

      if (error) throw error;

      toast.success('Card deleted successfully');
      fetchData();
    } catch (err: any) {
      console.error('Error deleting card:', err);
      toast.error('Failed to delete card: ' + err.message);
    }
  };

  const filteredCards = cards.filter(card => {
    const matchesSearch = card.card_number.toString().includes(searchTerm) ||
                         (card.player_email && card.player_email.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesGameType = filterGameType === 'all' || card.game_type_id === filterGameType;
    
    const matchesStatus = filterStatus === 'all' || 
                         (filterStatus === 'unused' && !card.used && !card.activated) ||
                         (filterStatus === 'activated' && card.activated && !card.used) ||
                         (filterStatus === 'used' && card.used);
    
    return matchesSearch && matchesGameType && matchesStatus;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-black-primary text-cream p-6 flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p className="text-gray-light mt-4">Loading card management...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-black-primary text-cream p-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <div className="p-4 rounded-full bg-red-500/20 mx-auto mb-4 w-16 h-16 flex items-center justify-center">
              <FaIdCard className="text-2xl text-red-400" />
            </div>
            <h2 className="text-2xl font-bold text-red-400 mb-2">Error Loading Cards</h2>
            <p className="text-gray-light mb-4">{error}</p>
            <button
              onClick={fetchData}
              className="px-4 py-2 bg-gold-primary hover:bg-gold-secondary rounded-lg transition-all duration-300 text-black-primary font-medium"
            >
              Try Again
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
              <div className="p-3 rounded-xl bg-yellow-500/20 mr-4">
                <FaIdCard className="text-2xl text-yellow-400" />
              </div>
              <div>
                <h1 className="text-4xl font-bold text-white mb-2">Enhanced Cards Management</h1>
                <p className="text-lg text-gray-light">Manage game cards, track revenue, and monitor usage</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={fetchData}
                className="px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 rounded-lg transition-all duration-300 border border-blue-500/30 hover:border-blue-500/50 text-blue-400 hover:text-blue-300"
              >
                <FaSync className="mr-2 inline" />
                Refresh
              </button>
              <button
                onClick={() => setShowBulkCreateForm(true)}
                className="px-4 py-2 bg-green-500/20 hover:bg-green-500/30 rounded-lg transition-all duration-300 border border-green-500/30 hover:border-green-500/50 text-green-400 hover:text-green-300"
              >
                <FaPlus className="mr-2 inline" />
                Bulk Create
              </button>
              <button
                onClick={() => setShowCreateForm(true)}
                className="px-4 py-2 bg-gold-primary hover:bg-gold-secondary rounded-lg transition-all duration-300 text-black-primary font-medium hover:scale-105"
              >
                <FaPlus className="mr-2 inline" />
                Create Card
              </button>
              <Link
                to="/admin/enhanced-card-generator"
                className="px-4 py-2 bg-purple-500/20 hover:bg-purple-500/30 rounded-lg transition-all duration-300 border border-purple-500/30 hover:border-purple-500/50 text-purple-400 hover:text-purple-300"
              >
                <FaQrcode className="mr-2 inline" />
                Generate Cards
              </Link>
            </div>
          </div>
        </div>

        {/* Financial Summary */}
        {financialSummary && (
          <div className="bg-black-secondary rounded-xl border border-gray-dark p-6 mb-8">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
              <FaMoneyBillWave className="mr-3 text-gold-primary" />
              Financial Summary
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="text-center p-4 bg-green-500/10 rounded-lg border border-green-500/20">
                <div className="text-3xl font-bold text-green-400 mb-2">${financialSummary.totalRevenue}</div>
                <div className="text-sm text-gray-light">Total Revenue (Birr)</div>
              </div>
              <div className="text-center p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
                <div className="text-3xl font-bold text-blue-400 mb-2">${financialSummary.yourRevenue}</div>
                <div className="text-sm text-gray-light">Your Revenue (Birr)</div>
              </div>
              <div className="text-center p-4 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
                <div className="text-3xl font-bold text-yellow-400 mb-2">${financialSummary.vatCafeWaterPayment}</div>
                <div className="text-sm text-gray-light">VAT/Cafe/Water/Payment/Rewards</div>
              </div>
              <div className="text-center p-4 bg-purple-500/10 rounded-lg border border-purple-500/20">
                <div className="text-3xl font-bold text-purple-400 mb-2">{financialSummary.totalCards}</div>
                <div className="text-sm text-gray-light">Total Cards</div>
              </div>
            </div>
          </div>
        )}

        {/* Card Statistics */}
        <div className="bg-black-secondary rounded-xl border border-gray-dark p-6 mb-8">
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
            <FaChartBar className="mr-3 text-blue-400" />
            Card Statistics
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-400 mb-2">{financialSummary?.totalCards || 0}</div>
              <div className="text-sm text-gray-light">Total Cards</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-green-400 mb-2">{financialSummary?.activatedCards || 0}</div>
              <div className="text-sm text-gray-light">Activated</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-yellow-400 mb-2">{financialSummary?.unusedCards || 0}</div>
              <div className="text-sm text-gray-light">Unused</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-400 mb-2">
                {cards.filter(card => card.used).length}
              </div>
              <div className="text-sm text-gray-light">Used</div>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-black-secondary rounded-xl p-6 border border-gray-dark mb-8">
          <div className="flex flex-col lg:flex-row gap-6">
            <div className="flex-1">
              <div className="relative">
                <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-light w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search by card number or player email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-black-primary border border-gray-dark rounded-lg text-white placeholder-gray-light focus:outline-none focus:border-gold-primary focus:ring-1 focus:ring-gold-primary/50 transition-all duration-300"
                />
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <FaFilter className="text-gray-light w-4 h-4" />
              <select
                value={filterGameType}
                onChange={(e) => setFilterGameType(e.target.value)}
                className="px-4 py-3 bg-black-primary border border-gray-dark rounded-lg text-white focus:outline-none focus:border-gold-primary focus:ring-1 focus:ring-gold-primary/50 transition-all duration-300"
              >
                <option value="all">All Game Types</option>
                {gameTypes.map(gt => (
                  <option key={gt.id} value={gt.id}>
                    {gt.name} {gt.is_default && '(Default)'}
                  </option>
                ))}
              </select>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-4 py-3 bg-black-primary border border-gray-dark rounded-lg text-white focus:outline-none focus:border-gold-primary focus:ring-1 focus:ring-gold-primary/50 transition-all duration-300"
              >
                <option value="all">All Status</option>
                <option value="unused">Unused</option>
                <option value="activated">Activated</option>
                <option value="used">Used</option>
              </select>
            </div>
          </div>
        </div>

        {/* Cards Table */}
        <div className="bg-black-secondary rounded-xl border border-gray-dark overflow-hidden">
          <div className="p-4 border-b border-gray-dark flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white">Cards ({filteredCards.length})</h3>
            <button
              onClick={exportCardsData}
              className="px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 rounded-lg transition-all duration-300 border border-blue-500/30 hover:border-blue-500/50 text-blue-400 hover:text-blue-300"
            >
              <FaDownload className="mr-2 inline" />
              Export CSV
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-light border-b border-gray-dark bg-gray-dark/30">
                  <th className="px-6 py-4">Card Number</th>
                  <th className="px-6 py-4">Game Type</th>
                  <th className="px-6 py-4">Duration</th>
                  <th className="px-6 py-4">Route Access</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Player</th>
                  <th className="px-6 py-4">Created</th>
                  <th className="px-6 py-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCards.map((card) => (
                  <tr key={card.id} className="border-b border-gray-dark/50 hover:bg-gray-dark/20 transition-colors">
                    <td className="px-6 py-4 text-white font-mono">{card.card_number}</td>
                    <td className="px-6 py-4 text-gray-light">{card.game_type_name || 'Unknown'}</td>
                    <td className="px-6 py-4 text-gray-light">{card.duration} min</td>
                    <td className="px-6 py-4 text-gray-light">
                      {card.route_access && card.route_access.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {card.route_access.slice(0, 2).map((route, index) => (
                            <span key={index} className="px-2 py-1 bg-blue-500/20 text-blue-400 text-xs rounded border border-blue-500/30">
                              {route}
                            </span>
                          ))}
                          {card.route_access.length > 2 && (
                            <span className="px-2 py-1 bg-gray-500/20 text-gray-400 text-xs rounded border border-gray-500/30">
                              +{card.route_access.length - 2}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-500 text-xs">No routes</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        card.used ? 'bg-green-500/20 text-green-400 border border-green-500/30' :
                        card.activated ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' :
                        'bg-gray-500/20 text-gray-400 border border-gray-500/30'
                      }`}>
                        {card.used ? 'Used' : card.activated ? 'Activated' : 'Unused'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-light">
                      {card.player_email || 'None'}
                    </td>
                    <td className="px-6 py-4 text-gray-light">
                      {new Date(card.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => handleDeleteCard(card.id)}
                        className="p-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg transition-all duration-300 border border-red-500/30 hover:border-red-500/50 text-red-400 hover:text-red-300"
                        title="Delete Card"
                      >
                        <FaTrash className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Create Card Modal */}
        {showCreateForm && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
            <div className="bg-black-secondary rounded-xl p-6 w-full max-w-md border border-gray-dark">
              <h3 className="text-xl font-bold text-white mb-6 flex items-center">
                <FaPlus className="mr-3 text-gold-primary" />
                Create New Card
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-light mb-2">
                    Game Type *
                  </label>
                  <select
                    value={createFormData.gameTypeId}
                    onChange={(e) => setCreateFormData(prev => ({ ...prev, gameTypeId: e.target.value }))}
                    className="w-full px-3 py-2 bg-black-primary border border-gray-dark rounded-lg text-white focus:outline-none focus:border-gold-primary focus:ring-1 focus:ring-gold-primary/50 transition-all duration-300"
                    required
                  >
                    <option value="">Select Game Type</option>
                    {gameTypes.map(gt => (
                      <option key={gt.id} value={gt.id}>
                        {gt.name} {gt.is_default && '(Default)'} {gt.description && `- ${gt.description}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-light mb-2">
                    Duration (minutes) *
                  </label>
                  <input
                    type="number"
                    value={createFormData.duration}
                    onChange={(e) => setCreateFormData(prev => ({ ...prev, duration: parseInt(e.target.value) }))}
                    className="w-full px-3 py-2 bg-black-primary border border-gray-dark rounded-lg text-white focus:outline-none focus:border-gold-primary focus:ring-1 focus:ring-gold-primary/50 transition-all duration-300"
                    min="1"
                    required
                  />
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    onClick={() => setShowCreateForm(false)}
                    className="px-4 py-2 bg-gray-dark hover:bg-gray-medium rounded-lg transition-all duration-300 text-gray-light hover:text-white border border-gray-dark hover:border-gray-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreateCard}
                    className="px-4 py-2 bg-gold-primary hover:bg-gold-secondary rounded-lg transition-all duration-300 text-black-primary font-medium hover:scale-105"
                  >
                    Create Card
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bulk Create Modal */}
        {showBulkCreateForm && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
            <div className="bg-black-secondary rounded-xl p-6 w-full max-w-md border border-gray-dark">
              <h3 className="text-xl font-bold text-white mb-6 flex items-center">
                <FaPlus className="mr-3 text-gold-primary" />
                Bulk Create Cards
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-light mb-2">
                    Game Type *
                  </label>
                  <select
                    value={createFormData.gameTypeId}
                    onChange={(e) => setCreateFormData(prev => ({ ...prev, gameTypeId: e.target.value }))}
                    className="w-full px-3 py-2 bg-black-primary border border-gray-dark rounded-lg text-white focus:outline-none focus:border-gold-primary focus:ring-1 focus:ring-gold-primary/50 transition-all duration-300"
                    required
                  >
                    <option value="">Select Game Type</option>
                    {gameTypes.map(gt => (
                      <option key={gt.id} value={gt.id}>
                        {gt.name} {gt.is_default && '(Default)'} {gt.description && `- ${gt.description}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-light mb-2">
                    Duration (minutes) *
                  </label>
                  <input
                    type="number"
                    value={createFormData.duration}
                    onChange={(e) => setCreateFormData(prev => ({ ...prev, duration: parseInt(e.target.value) }))}
                    className="w-full px-3 py-2 bg-black-primary border border-gray-dark rounded-lg text-white focus:outline-none focus:border-gold-primary focus:ring-1 focus:ring-gold-primary/50 transition-all duration-300"
                    min="1"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-light mb-2">
                    Quantity *
                  </label>
                  <input
                    type="number"
                    value={createFormData.quantity}
                    onChange={(e) => setCreateFormData(prev => ({ ...prev, quantity: parseInt(e.target.value) }))}
                    className="w-full px-3 py-2 bg-black-primary border border-gray-dark rounded-lg text-white focus:outline-none focus:border-gold-primary focus:ring-1 focus:ring-gold-primary/50 transition-all duration-300"
                    min="1"
                    max="100"
                    required
                  />
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    onClick={() => setShowBulkCreateForm(false)}
                    className="px-4 py-2 bg-gray-dark hover:bg-gray-medium rounded-lg transition-all duration-300 text-gray-light hover:text-white border border-gray-dark hover:border-gray-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleBulkCreate}
                    className="px-4 py-2 bg-gold-primary hover:bg-gold-secondary rounded-lg transition-all duration-300 text-black-primary font-medium hover:scale-105"
                  >
                    Create {createFormData.quantity} Cards
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Activation Logs */}
        <div className="bg-black-secondary rounded-xl border border-gray-dark p-6">
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
            <FaHistory className="mr-3 text-green-400" />
            Recent Card Activations
          </h2>
          {activationLogs.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-light border-b border-gray-dark">
                    <th className="pb-3">Player</th>
                    <th className="pb-3">Game Type</th>
                    <th className="pb-3">Card ID</th>
                    <th className="pb-3">Activated At</th>
                  </tr>
                </thead>
                <tbody>
                  {activationLogs.map((log) => (
                    <tr key={log.id} className="border-b border-gray-dark/50 hover:bg-gray-dark/20 transition-colors">
                      <td className="py-3 text-white">{log.player_email || 'Unknown'}</td>
                      <td className="py-3 text-gray-light">{log.game_type_name || 'Unknown'}</td>
                      <td className="py-3 text-gray-light font-mono">{log.card_id || 'N/A'}</td>
                      <td className="py-3 text-gray-light">
                        {new Date(log.activated_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-light text-center py-8">No activation logs available</p>
          )}
        </div>
      </div>
    </div>
  );
}
