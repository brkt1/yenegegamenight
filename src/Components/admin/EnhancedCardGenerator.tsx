import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import {
  FaCalculator,
  FaCog,
  FaDownload,
  FaEye,
  FaIdCard,
  FaPrint
} from "react-icons/fa";
import { supabase } from "../../supabaseClient";
import LoadingSpinner from "../utility/LoadingSpinner";

interface GameType {
  id: string;
  name: string;
  description: string | null;
  route_access: string[];
  is_default: boolean;
}

interface CardGenerationConfig {
  gameTypeId: string;
  duration: number;
  quantity: number;
  pages: number;
  includeLogos: boolean;
  cardStyle: 'modern' | 'classic' | 'premium';
}

interface GeneratedCard {
  id: string;
  cardNumber: number;
  gameType: string;
  duration: number;
  qrCode: string;
  routeAccess: string[];
}

export default function EnhancedCardGenerator() {
  const [gameTypes, setGameTypes] = useState<GameType[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [previewCards, setPreviewCards] = useState<GeneratedCard[]>([]);
  const [config, setConfig] = useState<CardGenerationConfig>({
    gameTypeId: "",
    duration: 30,
    quantity: 12,
    pages: 1,
    includeLogos: true,
    cardStyle: 'modern'
  });

  useEffect(() => {
    fetchGameTypes();
  }, []);

  const fetchGameTypes = async () => {
    try {
      const { data, error } = await supabase
        .from('game_types')
        .select('id, name, description, route_access, is_default')
        .order('name');

      if (error) throw error;
      setGameTypes(data || []);

      // Set default game type
      if (data && data.length > 0) {
        const defaultGameType = data.find(gt => gt.is_default);
        if (defaultGameType) {
          setConfig(prev => ({ ...prev, gameTypeId: defaultGameType.id }));
        }
      }
    } catch (err: any) {
      console.error('Error fetching game types:', err);
      toast.error('Failed to load game types');
    }
  };

  const calculateTotalCards = () => {
    return config.quantity * config.pages;
  };

  const calculateCost = () => {
    const totalCards = calculateTotalCards();
    const costPerCard = 40; // 40 Birr per card
    return totalCards * costPerCard;
  };

  const generatePreviewCards = async () => {
    console.log('generatePreviewCards called', { config, gameTypes });
    
    if (!config.gameTypeId) {
      toast.error('Please select a game type');
      return;
    }

    setGenerating(true);
    try {
      const selectedGameType = gameTypes.find(gt => gt.id === config.gameTypeId);
      console.log('Selected game type:', selectedGameType);
      
      if (!selectedGameType) {
        toast.error('Game type not found');
        return;
      }

      const cards: GeneratedCard[] = [];
      
      for (let i = 0; i < Math.min(config.quantity, 12); i++) {
        const cardNumber = Date.now() + Math.random() + i;
        console.log('Generating QR code for card:', i, cardNumber);
        
        const qrCode = await QRCode.toDataURL(JSON.stringify({
          cardId: cardNumber.toString(),
          gameTypeId: config.gameTypeId,
          duration: config.duration,
          routeAccess: selectedGameType.route_access
        }));

        cards.push({
          id: `preview-${i}`,
          cardNumber,
          gameType: selectedGameType.name,
          duration: config.duration,
          qrCode,
          routeAccess: selectedGameType.route_access
        });
      }

      console.log('Generated cards:', cards);
      setPreviewCards(cards);
      toast.success(`Generated ${cards.length} preview cards`);
    } catch (err: any) {
      console.error('Error generating preview cards:', err);
      toast.error('Failed to generate preview cards: ' + err.message);
    } finally {
      setGenerating(false);
    }
  };

  const generateAndDownloadCards = async () => {
    if (!config.gameTypeId) {
      toast.error('Please select a game type');
      return;
    }

    setLoading(true);
    try {
      const selectedGameType = gameTypes.find(gt => gt.id === config.gameTypeId);
      if (!selectedGameType) return;

      // Generate cards in database
      const cardsToCreate = [];
      const currentUserId = (await supabase.auth.getUser()).data.user?.id;

      for (let i = 0; i < calculateTotalCards(); i++) {
        cardsToCreate.push({
          card_number: Date.now() + Math.random() + i,
          duration: config.duration,
          game_type_id: config.gameTypeId,
          route_access: selectedGameType.route_access,
          created_by: currentUserId
        });
      }

      const { error } = await supabase
        .from('enhanced_cards')
        .insert(cardsToCreate);

      if (error) throw error;

      // Generate PDF for printing
      await generatePDF();

      toast.success(`Successfully generated ${calculateTotalCards()} cards and downloaded PDF!`);
    } catch (err: any) {
      console.error('Error generating cards:', err);
      toast.error('Failed to generate cards: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const generatePDF = async () => {
    // This would integrate with a PDF generation library like jsPDF
    // For now, we'll create a printable HTML version
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(generatePrintableHTML());
      printWindow.document.close();
      printWindow.print();
    }
  };

  const generatePrintableHTML = () => {
    const selectedGameType = gameTypes.find(gt => gt.id === config.gameTypeId);
    const cardsPerPage = 12;
    const totalPages = Math.ceil(calculateTotalCards() / cardsPerPage);

    let html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Enhanced Cards - ${selectedGameType?.name}</title>
        <style>
          @media print {
            body { margin: 0; }
            .page { page-break-after: always; }
            .page:last-child { page-break-after: avoid; }
          }
          body { 
            font-family: Arial, sans-serif; 
            margin: 20px; 
            background: white; 
          }
          .page { 
            width: 210mm; 
            height: 297mm; 
            margin: 0 auto; 
            padding: 10mm; 
            box-sizing: border-box;
            display: grid;
            grid-template-columns: repeat(6, 1fr);
            grid-template-rows: repeat(2, 1fr);
            gap: 5mm;
            background: white;
          }
          .card {
            border: 1px solid #ddd;
            border-radius: 8px;
            display: flex;
            height: 60mm;
            background: white;
            position: relative;
            overflow: hidden;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          }
          .qr-section {
            width: 66.67%;
            background: #f8f9fa;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 8px;
          }
          .info-section {
            width: 33.33%;
            background: white;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding: 6px;
            text-align: center;
            border-left: 1px solid #fbbf24;
          }
          .game-logo {
            width: 16px;
            height: 16px;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 2px;
          }
          .game-logo img {
            width: 100%;
            height: 100%;
            object-fit: contain;
          }
          .cafe-logo {
            width: 16px;
            height: 16px;
            background: white;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 2px;
            box-shadow: 0 1px 2px rgba(0,0,0,0.1);
            border: 1px solid #fbbf24;
            padding: 2px;
          }
          .cafe-logo img {
            width: 100%;
            height: 100%;
            object-fit: contain;
          }
          .card-number {
            font-size: 12px;
            font-weight: bold;
            color: #374151;
            margin: 2px 0;
            background: #fef3c7;
            padding: 2px 4px;
            border-radius: 4px;
            box-shadow: 0 1px 2px rgba(0,0,0,0.1);
            border: 1px solid #fbbf24;
          }
          .game-name {
            font-size: 8px;
            font-weight: bold;
            color: #374151;
            margin: 2px 0;
            background: #fef3c7;
            padding: 2px 4px;
            border-radius: 4px;
            box-shadow: 0 1px 2px rgba(0,0,0,0.1);
            border: 1px solid #fbbf24;
          }
          .duration {
            font-size: 7px;
            color: #d97706;
            margin: 1px 0;
          }
          .route-access {
            font-size: 6px;
            color: #92400e;
            background: #fef3c7;
            padding: 1px 4px;
            border-radius: 8px;
            margin: 2px 0;
            font-weight: 500;
            border: 1px solid #fbbf24;
          }
          .qr-code {
            width: 32px;
            height: 32px;
            margin: 4px 0;
          }
          .scan-text {
            font-size: 6px;
            color: #92400e;
            font-weight: bold;
            margin-top: 2px;
          }
          .card-type {
            font-size: 5px;
            color: #d97706;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          .page-number {
            position: absolute;
            bottom: 5mm;
            right: 5mm;
            font-size: 12px;
            color: #666;
          }
        </style>
      </head>
      <body>
    `;

    for (let page = 0; page < totalPages; page++) {
      html += `<div class="page">`;
      
      for (let i = 0; i < cardsPerPage; i++) {
        const cardIndex = page * cardsPerPage + i;
        if (cardIndex >= calculateTotalCards()) break;

        const cardNumber = Date.now() + Math.random() + cardIndex;
        
        html += `
          <div class="card">
            <div class="qr-section">
              <div class="qr-code">
                <svg width="32" height="32" viewBox="0 0 32 32">
                  <rect width="32" height="32" fill="white"/>
                  <text x="16" y="20" text-anchor="middle" font-size="6" fill="#333">QR</text>
                </svg>
              </div>
              <div class="scan-text">SCAN TO PLAY</div>
            </div>
            <div class="info-section">
              <div>
                <div class="game-logo">
                  <img src="/zionlogo.png" alt="Zion Logo" />
                </div>
              </div>
              <div>
                <div class="card-number">#${cardNumber.toString().slice(-6)}</div>
                <div class="game-name">${selectedGameType?.name}</div>
                <div class="duration">${config.duration} min</div>
                ${selectedGameType?.route_access && selectedGameType.route_access.length > 0 ? `<div class="route-access">${selectedGameType.route_access[0]}</div>` : ''}
              </div>
              <div>
                <div class="card-type">Zion</div>
              </div>
            </div>
          </div>
        `;
      }
      
      html += `<div class="page-number">Page ${page + 1} of ${totalPages}</div>`;
      html += `</div>`;
    }

    html += `
      </body>
      </html>
    `;

    return html;
  };

  return (
    <div className="min-h-screen bg-black-primary text-cream p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-r from-gold-primary to-gold-secondary rounded-full mb-6">
            <FaIdCard className="text-3xl text-black-primary" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-4">Enhanced Card Generator</h1>
          <p className="text-lg text-gray-light">Create beautiful, printable game cards with QR codes</p>
        </div>

        {/* Configuration Panel */}
        <div className="bg-black-secondary rounded-xl border border-gray-dark p-8 mb-8">
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
            <FaCog className="mr-3 text-gold-primary" />
            Card Configuration
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Game Type Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-light mb-2">
                Game Type *
              </label>
              <select
                value={config.gameTypeId}
                onChange={(e) => setConfig(prev => ({ ...prev, gameTypeId: e.target.value }))}
                className="w-full px-4 py-3 bg-black-primary border border-gray-dark rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-gold-primary focus:border-transparent transition-all duration-300"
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

            {/* Duration */}
            <div>
              <label className="block text-sm font-medium text-gray-light mb-2">
                Duration (minutes) *
              </label>
              <input
                type="number"
                value={config.duration}
                onChange={(e) => setConfig(prev => ({ ...prev, duration: parseInt(e.target.value) }))}
                className="w-full px-4 py-3 bg-black-primary border border-gray-dark rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-gold-primary focus:border-transparent transition-all duration-300"
                min="1"
                required
              />
            </div>

            {/* Quantity */}
            <div>
              <label className="block text-sm font-medium text-gray-light mb-2">
                Cards per Page *
              </label>
              <input
                type="number"
                value={config.quantity}
                onChange={(e) => setConfig(prev => ({ ...prev, quantity: Math.min(12, parseInt(e.target.value)) }))}
                className="w-full px-4 py-3 bg-black-primary border border-gray-dark rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-gold-primary focus:border-transparent transition-all duration-300"
                min="1"
                max="12"
                required
              />
            </div>

            {/* Number of Pages */}
            <div>
              <label className="block text-sm font-medium text-gray-light mb-2">
                Number of Pages *
              </label>
              <input
                type="number"
                value={config.pages}
                onChange={(e) => setConfig(prev => ({ ...prev, pages: parseInt(e.target.value) }))}
                className="w-full px-4 py-3 bg-black-primary border border-gray-dark rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-gold-primary focus:border-transparent transition-all duration-300"
                min="1"
                max="10"
                required
              />
            </div>

            {/* Card Style */}
            <div>
              <label className="block text-sm font-medium text-gray-light mb-2">
                Card Style
              </label>
              <select
                value={config.cardStyle}
                onChange={(e) => setConfig(prev => ({ ...prev, cardStyle: e.target.value as any }))}
                className="w-full px-4 py-3 bg-black-primary border border-gray-dark rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-gold-primary focus:border-transparent transition-all duration-300"
              >
                <option value="modern">Modern</option>
                <option value="classic">Classic</option>
                <option value="premium">Premium</option>
              </select>
            </div>

            {/* Include Logos */}
            <div className="flex items-center">
              <input
                type="checkbox"
                id="includeLogos"
                checked={config.includeLogos}
                onChange={(e) => setConfig(prev => ({ ...prev, includeLogos: e.target.checked }))}
                className="w-5 h-5 text-gold-primary border-gray-dark rounded focus:ring-gold-primary bg-black-primary"
              />
              <label htmlFor="includeLogos" className="ml-2 text-sm font-medium text-gray-light">
                Include Logos
              </label>
            </div>
          </div>
        </div>

        {/* Summary and Cost */}
        <div className="bg-black-secondary rounded-xl border border-gray-dark p-8 mb-8">
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
            <FaCalculator className="mr-3 text-gold-primary" />
            Generation Summary
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="text-4xl font-bold text-gold-primary mb-2">{calculateTotalCards()}</div>
              <div className="text-gray-light">Total Cards</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-blue-400 mb-2">{config.pages}</div>
              <div className="text-gray-light">Pages</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-green-400 mb-2">${calculateCost()}</div>
              <div className="text-gray-light">Total Cost (Birr)</div>
            </div>
          </div>

          <div className="mt-6 text-center">
            <p className="text-gray-light mb-4">
              Each card costs 40 Birr (30 Birr for you, 10 Birr for VAT/Cafe/Water/Payment/Rewards)
            </p>
            <div className="flex justify-center space-x-4">
              <button
                onClick={() => {
                  console.log('Test button clicked');
                  toast.success('Test button works!');
                  console.log('Current config:', config);
                  console.log('Game types:', gameTypes);
                }}
                className="px-6 py-3 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg font-medium hover:text-red-300 transition-all duration-300 flex items-center border border-red-500/30 hover:border-red-500/50"
              >
                <FaEye className="mr-2" />
                Test Button
              </button>
              
              <button
                onClick={generatePreviewCards}
                disabled={generating || !config.gameTypeId}
                className="px-6 py-3 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-lg font-medium hover:text-blue-300 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center border border-blue-500/30 hover:border-blue-500/50"
              >
                <FaEye className="mr-2" />
                {generating ? 'Generating...' : 'Preview Cards'}
              </button>
              <button
                onClick={generateAndDownloadCards}
                disabled={loading || !config.gameTypeId}
                className="px-6 py-3 bg-gold-primary hover:bg-gold-secondary text-black-primary rounded-lg font-medium hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
              >
                <FaDownload className="mr-2" />
                {loading ? 'Generating...' : 'Generate & Download'}
              </button>
            </div>
          </div>
        </div>

        {/* Preview Cards */}
        {previewCards.length > 0 && (
          <div className="bg-black-secondary rounded-xl border border-gray-dark p-8">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
              <FaEye className="mr-3 text-green-400" />
              Preview Cards
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
  {previewCards.map((card) => (
    <div key={card.id} className="bg-white rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 overflow-hidden group">
      {/* Business Card Layout */}
      <div className="flex h-56 relative">
        {/* Golden decorative elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-10 -left-10 w-40 h-40 bg-gradient-to-br from-yellow-100 to-amber-200 rounded-full opacity-20 group-hover:opacity-30 transition-opacity"></div>
          <div className="absolute -bottom-8 -right-8 w-32 h-32 bg-gradient-to-br from-amber-200 to-yellow-300 rounded-full opacity-15 group-hover:opacity-25 transition-opacity"></div>
        </div>
        
        {/* Left Side - QR Code */}
        <div className="w-2/3 flex items-center justify-center p-6 relative">
          {/* Modern golden frame */}
          <div className="absolute inset-4 border-2 border-amber-200 rounded-xl opacity-30 group-hover:opacity-50 transition-opacity"></div>
          
          <div className="text-center relative z-10">
            <div className="p-2 bg-gradient-to-br from-amber-50 to-yellow-50 rounded-xl inline-block mb-3 shadow-inner">
              <img 
                src={card.qrCode} 
                alt="QR Code" 
                className="w-28 h-28 mx-auto border border-amber-200 rounded-lg bg-white p-1"
              />
            </div>
            <div className="text-xs text-amber-700 font-medium tracking-wider">SCAN TO PLAY</div>
            <div className="text-xs text-amber-600 font-semibold mt-1 tracking-wider">እንደ ኢትዮጵያ ሰው</div>
          </div>
        </div>
        
        {/* Right Side - Card Information */}
        <div className="w-1/3 bg-white p-4 flex flex-col justify-between border-l border-amber-100 relative z-10">
          {/* Header with Zion Logo */}
          <div className="text-center">
            <div className="inline-flex items-center justify-center h-12 mb-2">
              <img 
                src="/zionlogo.png" 
                alt="Zion Logo" 
                className="h-full object-contain filter drop-shadow-sm"
              />
            </div>
          </div>
          
          {/* Main Card Info */}
          <div className="text-center space-y-3">
            <div className="bg-gradient-to-b from-amber-50 to-yellow-50 rounded-xl p-2 border border-amber-100 shadow-inner">
              <div className="text-sm font-bold text-gray-800 tracking-tight">
                #{card.cardNumber.toString().slice(-6)}
              </div>
            </div>
            
            <div className="bg-gradient-to-b from-amber-50 to-yellow-50 rounded-xl p-2 border border-amber-100 shadow-inner">
              <div className="text-xs font-semibold text-gray-700 mb-1 uppercase tracking-wider">
                {card.gameType}
              </div>
              <div className="text-xs text-amber-600 font-medium">
                {card.duration} min
              </div>
            </div>
            
            {/* Route Access Badge */}
            {card.routeAccess.length > 0 && (
              <div className="bg-gradient-to-r from-amber-100 to-yellow-100 rounded-full px-3 py-1 shadow-sm">
                <div className="text-xs text-amber-800 font-medium tracking-wider">
                  {card.routeAccess[0]}
                </div>
              </div>
            )}
          </div>
          
          {/* Footer with Zion Text */}
          <div className="text-center">
            <div className="text-xs font-semibold text-amber-700 uppercase tracking-widest">Zion</div>
          </div>
        </div>
      </div>
    </div>
  ))}
</div>
            
            <div className="mt-6 text-center">
              <button
                onClick={generatePDF}
                className="px-6 py-3 bg-green-500/20 hover:bg-green-500/30 text-green-400 rounded-lg font-medium hover:text-green-300 transition-all duration-300 flex items-center mx-auto border border-green-500/30 hover:border-green-500/50"
              >
                <FaPrint className="mr-2" />
                Print Preview
              </button>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-black-secondary rounded-xl border border-gray-dark p-8 text-center">
              <LoadingSpinner />
              <p className="text-gray-light mt-4">Generating cards and creating PDF...</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
