import { supabase } from "@/supabaseClient";
import React, { useEffect, useState } from "react";
import { toast } from "react-hot-toast";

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
  player_name?: string;
  player_position?: string;
  player_team?: string;
  card_rarity?: string;
  game_type?: string;
}

export default function EnhancedCardsTable() {
  const [cards, setCards] = useState<EnhancedCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedCard, setExpandedCard] = useState<string | null>(null);

  useEffect(() => {
    fetchCards();
  }, []);

  const fetchCards = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("enhanced_cards")
        .select(`*`)
        .order("created_at", { ascending: false });
        
      if (error) throw error;
      setCards(data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Permanently delete this card?")) return;
    try {
      const { error } = await supabase
        .from("enhanced_cards")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
      setCards(cards.filter(card => card.id !== id));
      toast.success("Card deleted successfully");
    } catch (err: any) {
      toast.error("Failed to delete card: " + err.message);
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedCard(expandedCard === id ? null : id);
  };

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
        Error loading cards: {error}
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-xl overflow-hidden border border-gray-700 shadow-lg">
      {/* Header */}
      <div className="bg-gray-700 text-white p-4 border-b border-gray-600">
        <h2 className="text-xl font-bold">Enhanced Cards ({cards.length})</h2>
        <p className="text-gray-300 text-sm mt-1">Manage game cards and their configurations</p>
      </div>
      
      {/* Cards List */}
      <div className="divide-y divide-gray-700">
        {cards.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <p className="text-lg">No cards found</p>
            <p className="text-sm">Create some cards to get started</p>
          </div>
        ) : (
          cards.map((card) => (
            <React.Fragment key={card.id}>
              <div 
                className="p-4 hover:bg-gray-700/50 cursor-pointer transition-colors"
                onClick={() => toggleExpand(card.id)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="bg-gray-600 border border-gray-500 rounded-lg w-16 h-20 flex items-center justify-center">
                      <span className="font-mono text-yellow-400 font-bold text-sm">#{card.card_number}</span>
                    </div>
                    
                    <div>
                      <h3 className="font-semibold text-white">
                        {card.player_name || 'Unassigned Player'}
                      </h3>
                      <p className="text-sm text-gray-400">
                        {card.player_position || 'No position'} • {card.player_team || 'No team'}
                      </p>
                      <p className="text-sm text-gray-400">
                        Duration: {card.duration}min • Game: {card.game_type || 'Unknown'}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                      card.used 
                        ? 'bg-red-600/20 text-red-400' 
                        : 'bg-green-600/20 text-green-400'
                    }`}>
                      {card.used ? 'Used' : 'Available'}
                    </span>
                    
                    <button
                      className="text-gray-400 hover:text-red-400 transition-colors p-2"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(card.id);
                      }}
                      title="Delete card"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                    
                    <button 
                      className="text-gray-400 hover:text-white transition-colors p-2"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleExpand(card.id);
                      }}
                      title={expandedCard === card.id ? "Hide details" : "Show details"}
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
              
              {expandedCard === card.id && (
                <div className="p-4 bg-gray-700/30 border-t border-gray-600">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="text-sm font-semibold text-yellow-400 mb-2">Card Details</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-400">Card ID:</span>
                          <span className="text-white font-mono">{card.id}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Created:</span>
                          <span className="text-white">{new Date(card.created_at).toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Created by:</span>
                          <span className="text-white">{card.created_by || 'N/A'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Player ID:</span>
                          <span className="text-white">{card.player_id || 'Unassigned'}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      <h4 className="text-sm font-semibold text-yellow-400 mb-2">Route Access</h4>
                      <div className="flex flex-wrap gap-2">
                        {card.route_access && card.route_access.length > 0 ? (
                          card.route_access.map((route, index) => (
                            <span key={index} className="px-2 py-1 bg-yellow-600/20 text-yellow-300 text-xs rounded-full">
                              {route}
                            </span>
                          ))
                        ) : (
                          <span className="text-gray-500 text-sm">No routes configured</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </React.Fragment>
          ))
        )}
      </div>
    </div>
  );
}
