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
        
        // Generate the full URL for the QR code
        const baseUrl = window.location.origin;
        const gameUrl = `${baseUrl}/${selectedGameType.route_access?.[0] || 'game'}`;
        
        // Create a proper URL that phone cameras will recognize as a web link
        const qrData = `https://localhost:5174/game-select?cardId=${cardNumber}&gameType=${encodeURIComponent(selectedGameType.name)}&duration=${config.duration}`;
        
        console.log('QR Code Data for card', i, ':', qrData);
        
        const qrCode = await QRCode.toDataURL(qrData, {
          width: 200, // Larger size for better scanning
          margin: 2,  // Better margins
          color: {
            dark: '#000000',
            light: '#FFFFFF'
          },
          errorCorrectionLevel: 'M' // Medium error correction for better reliability
        });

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
      console.log('Setting preview cards state...');
      setPreviewCards(cards);
      console.log('Preview cards state should be updated');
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
      try {
        const html = await generatePrintableHTML();
        console.log('HTML generated successfully, length:', html.length);
        
        // Write the HTML to the new window
        printWindow.document.write(html);
        printWindow.document.close();
        
        // Wait a bit for the content to load before printing
        setTimeout(() => {
          printWindow.print();
        }, 500);
      } catch (error) {
        console.error('Error generating PDF:', error);
        // Fallback to simple HTML
        const fallbackHtml = `
          <!DOCTYPE html>
          <html>
          <head>
            <title>Enhanced Cards - Fallback</title>
            <style>
              body { font-family: Arial, sans-serif; margin: 20px; }
              .card { border: 1px solid #ccc; padding: 20px; margin: 10px; }
            </style>
          </head>
          <body>
            <h1>Enhanced Cards</h1>
            <div class="card">
              <h2>Test Card</h2>
              <p>This is a test card to verify printing works.</p>
            </div>
          </body>
          </html>
        `;
        printWindow.document.write(fallbackHtml);
        printWindow.document.close();
        printWindow.print();
      }
    }
  };

  const generatePrintableHTML = async () => {
    const selectedGameType = gameTypes.find(gt => gt.id === config.gameTypeId);
    const cardsPerPage = 12;
    const totalPages = Math.ceil(calculateTotalCards() / cardsPerPage);

    // Get the current website URL
    const baseUrl = window.location.origin;
    
    // Generate QR codes for all cards first
    const qrCodes: string[] = [];
    for (let i = 0; i < calculateTotalCards(); i++) {
      const cardNumber = Date.now() + Math.random() + i;
      // Create a proper URL that phone cameras will recognize as a web link
      const qrData = `https://localhost:5174/game-select?cardId=${cardNumber}&gameType=${encodeURIComponent(selectedGameType?.name || 'Unknown')}&duration=${config.duration}`;
      
      try {
        const qrCode = await QRCode.toDataURL(qrData, {
          width: 200, // Larger size for better scanning
          margin: 2,  // Better margins
          color: {
            dark: '#000000',
            light: '#FFFFFF'
          },
          errorCorrectionLevel: 'M' // Medium error correction for better reliability
        });
        qrCodes.push(qrCode);
      } catch (error) {
        console.error('QR Code generation error:', error);
        // Create a fallback QR code
        qrCodes.push('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAiIGhlaWdodD0iODAiIHZpZXdCb3g9IjAgMCA4MCA4MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjgwIiBoZWlnaHQ9IjgwIiBmaWxsPSIjRkZGRkZGIi8+Cjx0ZXh0IHg9IjQwIiB5PSI0NSIgdGV4dC1hbmNob3I9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjgwIiBoZWlnaHQ9IjgwIiBmaWxsPSIjRkZGRkZGIi8+Cjx0ZXh0IHg9IjQwIiB5PSI0NSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjEyIiBmaWxsPSIjMzMzIj5RUiBDb2RlPC90ZXh0Pgo8L3N2Zz4K');
      }
    }
    
    let html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Enhanced Cards - ${selectedGameType?.name}</title>
        <style>
          @media print {
            @page {
              size: A4 landscape;
              margin: 0;
            }
            body { 
              margin: 0; 
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            .page { 
              page-break-after: always; 
              page-break-inside: avoid;
            }
            .page:last-child { page-break-after: avoid; }
          }
          
          body { 
            font-family: Arial, sans-serif; 
            margin: 0; 
            background: white; 
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          
          .page { 
            width: 297mm; 
            height: 210mm; 
            margin: 0; 
            padding: 5mm; 
            box-sizing: border-box;
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            grid-template-rows: repeat(3, 1fr);
            gap: 2mm;
            background: white;
            position: relative;
          }
          
          .card {
            width: 88.9mm; /* 3.5 inches = 88.9mm */
            height: 50.8mm; /* 2 inches = 50.8mm */
            border: 0.5px solid #d1d5db;
            border-radius: 2mm;
            display: flex;
            background: white;
            position: relative;
            overflow: hidden;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
            page-break-inside: avoid;
          }
          
          .gold-border {
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            height: 1.5mm;
            background: linear-gradient(90deg, #fcd34d, #f59e0b, #d97706);
            border-radius: 2mm 2mm 0 0;
          }
          
          .qr-section {
            width: 66.67%;
            background: linear-gradient(to bottom right, #fef3c7, #fefce8);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 3mm;
            position: relative;
            overflow: hidden;
          }
          
          .qr-code-container {
            background: white;
            padding: 3mm; /* Increased padding for larger QR codes */
            border-radius: 2mm;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
            margin-bottom: 3mm;
          }
          
          .qr-code {
            display: flex;
            align-items: center;
            justify-content: center;
          }
          
          .qr-code img {
            width: 25mm; /* Increased size for better scanning */
            height: 25mm;
            display: block;
          }
          

          
          .scan-text {
            font-size: 2.5mm;
            font-weight: 600;
            color: #92400e;
            margin-bottom: 1mm;
            letter-spacing: 0.05em;
            text-align: center;
          }
          
          .amharic-text {
            font-size: 2.5mm;
            font-weight: 600;
            color: #d97706;
            text-align: center;
          }
          
          .info-section {
            width: 33.33%;
            background: white;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding: 3mm;
            text-align: center;
            border-left: 0.5px solid #fbbf24;
          }
          
          .logo-header {
            text-align: center;
            margin-bottom: 3mm;
          }
          
          .zion-logo {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            height: 8mm;
            margin-bottom: 2mm;
          }
          
          .zion-logo img {
            height: 100%;
            width: auto;
            object-fit: contain;
          }
          
          .card-details {
            display: flex;
            flex-direction: column;
            gap: 2mm;
          }
          
          .card-number-box {
            background: #fef3c7;
            padding: 2mm;
            border: 0.5px solid #fbbf24;
            border-radius: 1mm;
          }
          
          .card-number {
            font-size: 3mm;
            font-weight: bold;
            color: #374151;
            text-align: center;
          }
          
          .game-info-box {
            background: #fef3c7;
            padding: 2mm;
            border: 0.5px solid #fbbf24;
            border-radius: 1mm;
          }
          
          .game-name {
            font-size: 2.5mm;
            font-weight: bold;
            color: #374151;
            text-align: center;
            margin-bottom: 1mm;
          }
          
          .duration {
            font-size: 2mm;
            color: #d97706;
            text-align: center;
          }
          
          .route-access {
            font-size: 2mm;
            color: #6b7280;
            text-align: center;
            margin-top: 1mm;
          }
          
          .card-type {
            font-size: 2.5mm;
            font-weight: bold;
            color: #d97706;
            text-align: center;
            margin-top: 2mm;
          }

          .page-number {
            position: absolute;
            bottom: 3mm;
            right: 5mm;
            font-size: 2.5mm;
            color: #666;
            background: white;
            padding: 1mm 2mm;
            border-radius: 1mm;
            border: 0.5px solid #d1d5db;
          }
          
          /* Print-specific adjustments */
          @media print {
            .card {
              box-shadow: none;
              border: 0.5px solid #000;
            }
            
            .qr-section {
              background: #fef3c7 !important;
            }
            
            .gold-border {
              background: #f59e0b !important;
            }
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
        
        const qrCodeIndex = page * cardsPerPage + i;
        const qrCode = qrCodes[qrCodeIndex] || qrCodes[0]; // Fallback to first QR code if index out of bounds
        
        html += `
          <div class="card">
            <div class="gold-border"></div>
            <div class="qr-section">
              <div class="qr-code-container">
                <div class="qr-code">
                  <img src="${qrCode}" alt="QR Code" style="width: 25mm; height: 25mm; display: block;" />
                </div>
              </div>
              <div class="scan-text">SCAN TO PLAY</div>
              <div class="amharic-text">የነገ</div>
            </div>
            <div class="info-section">
              <div class="logo-header w-12">
                <div class="zion-logo">
                  <img src="${baseUrl}/zionlogo.png" alt="Zion Logo" />
                </div>
              </div>
              <div class="card-details">
                <div class="card-number-box">
                  <div class="card-number">#${cardNumber.toString().slice(-6)}</div>
                </div>
                <div class="game-info-box">
                  <div class="game-name">${selectedGameType?.name}</div>
                  <div class="duration">${config.duration} min</div>
                  ${selectedGameType?.route_access && selectedGameType.route_access.length > 0 ? `<div class="route-access">${selectedGameType.route_access[0]}</div>` : ''}
                </div>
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

    console.log('Generated HTML length:', html.length);
    console.log('QR codes generated:', qrCodes.length);
    console.log('Total cards to generate:', calculateTotalCards());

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
                Cards per Page (Max 12) *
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
              <p className="text-xs text-gray-400 mt-1">
                A4 Landscape: 4 columns × 3 rows = 12 business cards per page
              </p>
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

        {/* A4 Printing Information */}
        <div className="bg-blue-900/20 rounded-xl border border-blue-500/30 p-6 mb-8">
          <h3 className="text-lg font-semibold text-blue-300 mb-3 flex items-center">
            <FaPrint className="mr-2" />
            A4 Printing Format
          </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-blue-200">
              <div>
                <p className="mb-2"><strong>Page Size:</strong> A4 Landscape (297mm × 210mm)</p>
                <p className="mb-2"><strong>Layout:</strong> 4 columns × 3 rows = 12 cards per page</p>
                <p className="mb-2"><strong>Card Size:</strong> 3.5" × 2" (88.9mm × 50.8mm)</p>
              </div>
              <div>
                <p className="mb-2"><strong>Margins:</strong> 5mm around the page</p>
                <p className="mb-2"><strong>Gap Between Cards:</strong> 2mm</p>
                <p className="mb-2"><strong>Print Quality:</strong> Optimized for standard printers</p>
              </div>
            </div>
                      <div className="mt-4 p-3 bg-blue-800/30 rounded-lg">
              <p className="text-xs text-blue-100">
                💡 <strong>Tip:</strong> Use standard A4 paper in landscape orientation and ensure your printer is set to "No Margins" or "Borderless" for best results. 
                The cards are designed to fit perfectly on A4 landscape sheets with standard 3.5" × 2" business card dimensions.
              </p>
              <p className="text-xs text-blue-100 mt-2">
                🔗 <strong>QR Codes:</strong> Each card contains a scannable QR code that links to <code className="bg-blue-900/50 px-1 rounded">https://localhost:5174/game-select</code> with card information for the active card system.
              </p>
              <p className="text-xs text-blue-100 mt-2">
                📱 <strong>Scanning Tips:</strong> QR codes are now larger (200x200px) with better contrast for easier phone camera scanning.
              </p>
              <p className="text-xs text-blue-100 mt-2">
                ⚠️ <strong>Note:</strong> If QR codes open in Notes app, ensure your phone camera recognizes them as URLs. Try scanning with a dedicated QR scanner app first.
              </p>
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
                onClick={async () => {
                  console.log('Test HTML generation');
                  try {
                    const html = await generatePrintableHTML();
                    console.log('HTML generated successfully:', html.substring(0, 200) + '...');
                    toast.success('HTML generation works! Check console for details.');
                  } catch (error: any) {
                    console.error('HTML generation failed:', error);
                    toast.error('HTML generation failed: ' + (error.message || 'Unknown error'));
                  }
                }}
                className="px-6 py-3 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg font-medium hover:text-red-300 transition-all duration-300 flex items-center border border-red-500/30 hover:border-red-500/50"
              >
                <FaEye className="mr-2" />
                Test HTML Generation
              </button>
              
              <button
                onClick={() => {
                  if (previewCards.length > 0) {
                    const firstCard = previewCards[0];
                    console.log('First card QR code data:', firstCard.qrCode);
                    console.log('First card details:', firstCard);
                    toast.success('Check console for QR code data');
                  } else {
                    toast.error('Generate preview cards first');
                  }
                }}
                className="px-6 py-3 bg-purple-500/20 hover:bg-purple-500/30 text-purple-400 rounded-lg font-medium hover:text-purple-300 transition-all duration-300 flex items-center border border-purple-500/30 hover:border-purple-500/50"
              >
                <FaEye className="mr-2" />
                Debug QR Code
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
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {previewCards.map((card) => (
                <div key={card.id} className="bg-white rounded-xl shadow-lg border border-gray-200 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden relative">
                  {/* Golden Top Border */}
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500"></div>
                  
                  {/* Business Card Layout */}
                  <div className="flex h-52">
                    {/* Left Side - QR Code */}
                    <div className="w-2/3 bg-gradient-to-br from-amber-50 to-yellow-50 flex items-center justify-center p-4 relative overflow-hidden">
                      {/* Golden Pattern Background */}
                      <div className="absolute inset-0 opacity-5">
                        <div className="absolute top-0 left-0 w-8 h-8 border-2 border-amber-400 rounded-full"></div>
                        <div className="absolute top-4 right-4 w-6 h-6 border-2 border-yellow-400 rounded-full"></div>
                        <div className="absolute bottom-4 left-4 w-4 h-4 border-2 border-amber-500 rounded-full"></div>
                      </div>
                      
                      <div className="text-center relative z-10">
                        <div className="bg-white p-1 rounded-lg inline-block shadow-lg">
                          <img 
                            src={card.qrCode} 
                            alt="QR Code" 
                            className="w-24 h-24 mx-auto rounded-xl"
                          />
                        </div>
                        <div className="text-xs font-semibold text-amber-700 mt-3 tracking-widest">SCAN TO PLAY</div>
                        <div className="text-xs text-amber-600 font-semibold mt-1">የነገ</div>
                      </div>
                    </div>
                    
                    {/* Right Side - Card Information */}
                    <div className="w-1/3 bg-white p-4 flex flex-col justify-between border-l border-amber-200">
                      {/* Header with Zion Logo */}
                      <div className="text-center">
                        <div className="inline-flex items-center justify-center h-10 mb-2">
                          <img 
                            src="/zionlogo.png" 
                            alt="Zion Logo" 
                            className="w-12 object-contain"
                          />
                        </div>
                      </div>
                      
                      {/* Main Card Info */}
                      <div className="space-y-3">
                        <div className="bg-amber-50 rounded-lg p-2">
                          <div className="text-sm font-bold text-gray-800 text-center">
                            #<span className="text-amber-600">{card.cardNumber.toString().slice(-6)}</span>
                          </div>
                        </div>
                        
                        <div className="bg-amber-50 rounded-lg p-2">
                          <div className="text-xs font-semibold text-gray-700 text-center">
                            {card.gameType}
                          </div>
                          <div className="text-xs text-amber-600 text-center">
                            {card.duration} min
                          </div>
                        </div>
                        
                       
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
                Print A4 Layout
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
