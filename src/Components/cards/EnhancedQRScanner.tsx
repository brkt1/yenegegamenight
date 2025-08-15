import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FaCamera,
  FaCrown,
  FaGamepad,
  FaHandRock,
  FaKeyboard,
  FaQrcode,
  FaQuestionCircle,
  FaRedo,
  FaSmile
} from "react-icons/fa";
import { useLocation, useNavigate } from "react-router-dom";
import { useQRScanner } from "../../hooks/useQRScanner";
import { useAuthStore } from "../../stores/authStore";
import { useSessionStore } from "../../stores/sessionStore";
import { supabase } from "../../supabaseClient";
import ScannerContainer from "./ScannerContainer";

interface ScannedCardData {
  id: string;
  card_number: string;
  duration: number;
  game_type_id: string;
  game_name: string;
  game_description: string;
  card_routes: string[];
  game_routes: string[];
  effective_routes: string[];
  activated: boolean;
  activated_at: string;
  used: boolean;
  allowedGames: {
    id: string;
    name: string;
    path: string;
    description?: string;
  }[];
}

interface GameRoute {
  id: string;
  name: string;
  path: string;
  description?: string;
}

const EnhancedQRScanner: React.FC = () => {
  const { startSession } = useSessionStore();
  const { initialize } = useAuthStore();

  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedCamera, setSelectedCamera] = useState<string | null>(null);
  const [hasCameraAccess, setHasCameraAccess] = useState(false);
  const [scannedCard, setScannedCard] = useState<ScannedCardData | null>(null);
  const [availableRoutes, setAvailableRoutes] = useState<GameRoute[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<string>("");
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);

  const scannerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const gameRoutes: GameRoute[] = useMemo(
    () => [
      {
        id: "trivia",
        name: "Trivia Game",
        path: "/trivia-game",
        description: "Answer trivia questions to win!",
        icon: FaQuestionCircle,
        accentColor: "bg-gold-primary"
      },
      {
        id: "truth-dare",
        name: "Truth or Dare",
        path: "/truth-or-dare",
        description: "Play truth or dare challenges.",
        icon: FaGamepad,
        accentColor: "bg-gold-secondary"
      },
      {
        id: "rock-paper-scissors",
        name: "Rock Paper Scissors",
        path: "/rock-paper-scissors",
        description: "Classic rock paper scissors game.",
        icon: FaHandRock,
        accentColor: "bg-gold-primary"
      },
      {
        id: "emoji",
        name: "Emoji Game",
        path: "/emoji-game",
        description: "Guess the emoji meanings!",
        icon: FaSmile,
        accentColor: "bg-gold-secondary"
      },
    ],
    []
  );

  // Use the new QR scanner hook
  const { startScanner, stopScanner, isScanning, cameras, getCameras } = useQRScanner({
    onScan: handleScan,
    onError: setError,
  });

  // Request camera access
  const requestCameraAccess = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach(track => track.stop()); // Stop the stream immediately
      return true;
    } catch (err) {
      console.error('Camera access denied:', err);
      return false;
    }
  }, []);

  const initScanner = useCallback(async () => {
    if (!hasCameraAccess) {
      setShowLoginModal(true);
      return;
    }

    try {
      if (!scannerRef.current) {
        throw new Error('Scanner container not ready');
      }

      if (!selectedCamera) {
        throw new Error('No camera selected');
      }

      // Clear any previous error
      setError(null);
      
      // Ensure container has proper ID for HTML5 QR scanner
      if (!scannerRef.current.id) {
        scannerRef.current.id = 'qr-reader';
      }
      
      // Pass the container element directly
      await startScanner(selectedCamera, scannerRef.current);
    } catch (err: any) {
      console.error('Scanner initialization error:', err);
      
      let errorMessage = "Failed to initialize scanner";
      
      if (err.message?.includes("permission") || err.name === 'NotAllowedError') {
        errorMessage = "Camera access denied - please check browser settings and refresh";
      } else if (err.message?.includes("NotFoundError")) {
        errorMessage = "Selected camera not found - please try a different camera";
      } else if (err.message?.includes("NotReadableError")) {
        errorMessage = "Camera is busy - please close other apps using the camera";
      } else if (err.message?.includes("NotSupportedError")) {
        errorMessage = "Camera not supported - please try a different browser";
      } else if (err.message?.includes("Container element not found")) {
        errorMessage = "Scanner container not ready - please wait and try again";
      } else if (err.message?.includes("Scanner container not ready")) {
        errorMessage = "Scanner container not ready - please wait and try again";
      }
      
      setError(errorMessage);
    }
  }, [selectedCamera, hasCameraAccess, startScanner]);

  const activateCard = async (cardNumber: string, userId: string) => {
    try {
      if (!cardNumber?.trim()) {
        throw new Error("Card number is required");
      }
      if (!userId) {
        throw new Error("Authentication required");
      }

      const { data, error } = await supabase.rpc("activate_card_v2", {
        p_card_number: cardNumber.trim(),
        p_player_id: userId,
      });

      if (error) throw error;
      if (!data || data.length === 0)
        throw new Error("No activation data returned");

      return {
        success: true,
        card: data[0],
      };
    } catch (error: any) {
      console.error("Card activation failed:", {
        code: error.code,
        message: error.message,
        details: error.details,
      });
      const errorMap: Record<string, string> = {
        YNFC1: "Invalid card number",
        YNGT1: "This card has no game association",
        YNGT2: "Game type not configured",
        YNAU1: "Card registered to another player",
        YNAL1: "Card already activated",
        PGRST301: "System error - please contact support",
        default: "Activation failed. Please try again.",
      };
      return {
        success: false,
        error: errorMap[error.code] || errorMap.default,
      };
    }
  };

  async function handleScan(scannedData: string) {
    if (isLoading) return;
    setIsLoading(true);
    setError(null);

    try {
      const cardNumber = scannedData.replace(/\D/g, "");
      if (!/^\d{13}$/.test(cardNumber)) {
        setError("Invalid card format. Please scan a valid Yenege card.");
        setIsLoading(false);
        return;
      }

      let user = null;
      try {
        const { data, error } = await supabase.auth.getUser();
        if (error) {
          setError("Failed to get user session. Please try logging in again.");
          setIsLoading(false);
          return;
        }
        user = data.user;
      } catch (err) {
        setError("An unexpected error occurred while getting user session.");
        setIsLoading(false);
        return;
      }

      if (!user) {
        setShowLoginModal(true);
        setIsLoading(false);
        return;
      }

      const result = await activateCard(cardNumber, user.id);
      if (!result.success) {
        setError(result.error ?? "Activation failed");
        setIsLoading(false);
        return;
      }
      const activation = result.card;

      // Determine the game to play automatically based on card
      const allowedGames = gameRoutes.filter((game) => {
        return activation.effective_routes.some((route: string) => {
          const routeNorm = route.trim().toLowerCase();
          return (
            routeNorm === game.id.toLowerCase() ||
            routeNorm === game.name.trim().toLowerCase() ||
            routeNorm ===
              game.path.replace(/^\//, "").replace(/-/g, " ").toLowerCase() ||
            routeNorm === game.path.toLowerCase()
          );
        });
      });

      if (allowedGames.length === 0) {
        setError("No games available for this card. Please contact support.");
        setIsLoading(false);
        return;
      }

      // MVP: Automatically select the first available game based on route_access
      const selectedGame = allowedGames[0];
      
      const cardData: ScannedCardData = {
        id: activation.id,
        card_number: activation.card_number.toString(),
        duration: activation.duration,
        game_type_id: activation.game_type_id,
        game_name: activation.game_name,
        game_description: activation.game_description,
        card_routes: activation.card_routes || [],
        game_routes: activation.game_routes || [],
        effective_routes: activation.effective_routes || [],
        activated: activation.activated,
        activated_at: activation.activated_at,
        used: activation.used,
        allowedGames,
      };

      if (activation.used) {
        setError("This card has already been used. Please scan a new card.");
        setIsLoading(false);
        return;
      }

      // Show success message briefly, then auto-launch
      setScannedCard(cardData);
      
      // Auto-launch game after 1.5 seconds (user sees success message)
      setTimeout(async () => {
        try {
          await startSession(
            selectedGame.id,
            `Player_${Date.now()}`,
            cardData.duration * 60,
            cardData.game_type_id
          );
          
          // Navigate directly to the selected game based on card's route_access
          navigate(selectedGame.path, {
            state: {
              cardDetails: cardData,
              playerId: cardData.id,
              fromScanner: true,
              autoLaunched: true,
              selectedGameId: selectedGame.id,
            },
          });

          await stopScanner();
        } catch (err) {
          setError("Failed to start game. Please try again.");
          setIsLoading(false);
        }
      }, 1500);
    } catch (err) {
      console.error("Unexpected error in handleScan:", err);
      setError(
        "Failed to process card. Please try again or contact support."
      );
      setIsLoading(false);
    }
  }

  const resetScanner = () => {
    setScannedCard(null);
    setAvailableRoutes([]);
    setSelectedRoute("");
    setError(null);
    initScanner();
  };

  const handleManualEntry = () => {
    const manualInput = prompt("Enter 13-digit card number:");
    if (manualInput) {
      // Validate the input
      const cardNumber = manualInput.replace(/\D/g, "");
      if (!/^\d{13}$/.test(cardNumber)) {
        alert("Please enter a valid 13-digit card number (numbers only)");
        return;
      }
      handleScan(cardNumber);
    }
  };

  // Effect to handle session expiration messages
  useEffect(() => {
    if (location.state?.sessionExpired) {
      setError(
        "Your game session has expired. Please scan a new card to continue playing."
      );
    }
  }, [location.state]);

  // Initialize cameras on mount
  useEffect(() => {
    const initializeCameras = async () => {
      try {
        // Request camera access first
        const hasAccess = await requestCameraAccess();
        if (hasAccess) {
          setHasCameraAccess(true);
          const defaultCamera = await getCameras();
          if (defaultCamera) {
            setSelectedCamera(defaultCamera);
          }
        } else {
          setHasCameraAccess(false);
          setError("Camera access denied. Please allow camera access and refresh the page.");
        }
      } catch (err) {
        console.error('Failed to initialize cameras:', err);
        setError("Failed to initialize cameras. Please refresh and try again.");
      } finally {
        setIsInitializing(false);
      }
    };
    
    initializeCameras();
  }, [getCameras, requestCameraAccess]);

  // Initialize scanner when camera is selected
  useEffect(() => {
    if (selectedCamera && hasCameraAccess && !scannedCard && !isInitializing) {
      initScanner();
    }
  }, [selectedCamera, hasCameraAccess, initScanner, scannedCard, isInitializing]);

  // Handle visibility changes
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopScanner();
      } else if (hasCameraAccess && !scannedCard && !isInitializing) {
        initScanner();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [stopScanner, initScanner, hasCameraAccess, scannedCard, isInitializing]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, [stopScanner]);

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-black-primary to-black-secondary text-cream flex items-center justify-center p-4">
        <div className="w-full max-w-2xl">
          <div className="bg-black-secondary rounded-2xl shadow-2xl overflow-hidden border border-gold-primary/20">
            <div className="bg-gradient-to-r from-gold-primary to-gold-secondary p-6 text-center">
              <h1 className="text-2xl font-bold text-black-primary flex items-center justify-center gap-3">
                <FaQrcode className="text-xl" /> CARD SCANNER
              </h1>
            </div>
            <div className="p-6 text-center">
              <div className="inline-flex items-center gap-2 animate-pulse">
                <svg className="animate-spin h-8 w-8 text-gold-primary" viewBox="0 0 24 24">
                  <circle
                    cx="12"
                    cy="12"
                    r="10"
                    fill="none"
                    strokeWidth="4"
                    className="opacity-25 stroke-current"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                <span className="text-gold-light">Initializing scanner...</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black-primary text-cream">
      {/* Decorative background elements */}
      <div className="fixed inset-0 overflow-hidden opacity-10">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full bg-gold-primary filter blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 rounded-full bg-gold-secondary filter blur-3xl"></div>
      </div>

      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70">
          <div className="bg-black-secondary rounded-2xl shadow-2xl border border-gold-primary/30 p-8 max-w-md w-full text-center">
            <h2 className="text-2xl font-bold text-gold-primary mb-4">
              Login Required
            </h2>
            <p className="text-cream mb-6">
              You must be logged in to scan and activate a card.
            </p>
            <div className="mb-4">
              <button
                className="bg-gold-primary hover:bg-gold-secondary text-black-primary font-bold py-3 px-6 rounded-lg transition-colors mb-2"
                onClick={async () => {
                  setIsLoading(true);
                  const { error } = await supabase.auth.signInWithOAuth({
                    provider: "google",
                    options: {
                      redirectTo:
                        window.location.origin + window.location.pathname,
                    },
                  });
                  setIsLoading(false);
                  if (error) {
                    setError(error.message || "Google login failed");
                  }
                }}
              >
                {isLoading ? "Redirecting..." : "Login with Google"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="relative min-h-screen flex flex-col items-center justify-center p-6 max-w-7xl mx-auto">
        <div className="w-full max-w-4xl">
          {/* Header Section */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center mb-6 px-6 py-2 rounded-full bg-black-secondary border border-gray-dark shadow-sm">
              <FaCrown className="text-gold-primary mr-2" />
              <span className="font-medium text-gold-light">PREMIUM SCANNER</span>
            </div>
            
            <h1 className="text-4xl md:text-6xl font-bold text-white mb-4">
              <span className="text-gold-primary">Yenege</span> Card Scanner
            </h1>
            
            <div className="max-w-2xl mx-auto">
              <p className="text-lg text-gray-light mb-6">
                Scan your premium Yenege game card to unlock exclusive gaming experiences
              </p>
              
              <div className="h-px bg-gradient-to-r from-transparent via-gray-medium to-transparent my-6"></div>
              
              <div className="flex flex-wrap justify-center gap-4">
                <div className="flex items-center text-sm">
                  <div className="w-2 h-2 rounded-full bg-gold-primary mr-2"></div>
                  <span className="text-gray-light">Instant activation</span>
                </div>
                <div className="flex items-center text-sm">
                  <div className="w-2 h-2 rounded-full bg-gold-primary mr-2"></div>
                  <span className="text-gray-light">Premium games</span>
                </div>
                <div className="flex items-center text-sm">
                  <div className="w-2 h-2 rounded-full bg-gold-primary mr-2"></div>
                  <span className="text-gray-light">Secure scanning</span>
                </div>
              </div>
            </div>
          </div>

          {/* Scanner Card */}
          <div className="bg-black-secondary rounded-2xl shadow-2xl overflow-hidden border border-gold-primary/20">
            {!scannedCard ? (
              <>
                {hasCameraAccess && cameras.length > 1 && (
                  <div className="mb-4">
                    <label htmlFor="camera-select" className="block text-sm font-medium text-gold-light mb-2">
                      Select Camera:
                    </label>
                    <select
                      id="camera-select"
                      value={selectedCamera || ''}
                      onChange={(e) => setSelectedCamera(e.target.value)}
                      className="w-full bg-black-secondary border border-gold-primary/30 rounded-lg px-3 py-2 text-gold-light focus:outline-none focus:ring-2 focus:ring-gold-primary/50"
                    >
                      {cameras.map((camera) => (
                        <option key={camera.deviceId} value={camera.deviceId}>
                          {camera.label || `Camera ${camera.deviceId}`}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="p-6">
                  <ScannerContainer
                    isScanning={isScanning}
                    hasCameraAccess={hasCameraAccess}
                    onRetryCamera={getCameras}
                  >
                    <div
                      ref={scannerRef}
                      id="qr-reader"
                      className="absolute inset-0 w-full h-full min-h-[300px]"
                      style={{ minHeight: '300px' }}
                    />
                  </ScannerContainer>

                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <button
                      onClick={handleManualEntry}
                      className="flex items-center justify-center gap-2 bg-gray-dark hover:bg-gray-medium text-gold-light py-3 px-4 rounded-lg border border-gold-primary/30 transition-colors"
                    >
                      <FaKeyboard /> Manual Entry
                    </button>

                    <button
                      onClick={initScanner}
                      disabled={!hasCameraAccess}
                      className="flex items-center justify-center gap-2 bg-gold-primary hover:bg-gold-secondary text-black-primary py-3 px-4 rounded-lg font-medium transition-colors disabled:opacity-50"
                    >
                      <FaCamera /> {isScanning ? "Scanning..." : "Start Scan"}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="p-6 space-y-6">
                <div className="bg-green-900/20 border border-green-500/30 rounded-lg p-4">
                  <h3 className="text-green-400 font-bold text-lg mb-3">
                    ✅ Card Scanned Successfully!
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div>
                      <p>
                        <span className="text-gold-light font-semibold">
                          Card Number:
                        </span>{" "}
                        {scannedCard.card_number}
                      </p>
                      <p>
                        <span className="text-gold-light font-semibold">
                          Duration:
                        </span>{" "}
                        {scannedCard.duration} minutes
                      </p>
                      <p>
                        <span className="text-gold-light font-semibold">
                          Activated At:
                        </span>{" "}
                        {new Date(scannedCard.activated_at).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p>
                        <span className="text-gold-light font-semibold">
                          Game Type:
                        </span>{" "}
                        {scannedCard.game_name}
                      </p>
                      <p>
                        <span className="text-gold-light font-semibold">
                          Description:
                        </span>{" "}
                        {scannedCard.game_description}
                      </p>
                      <p>
                        <span className="text-gold-light font-semibold">
                          Available Games:
                        </span>{" "}
                        {scannedCard.allowedGames.length}
                      </p>
                      <p>
                        <span className="text-gold-light font-semibold">
                          Used:
                        </span>{" "}
                        {scannedCard.used ? "Yes" : "No"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Auto-launch countdown */}
                <div className="mt-4 text-center">
                  <div className="text-green-400 text-lg font-bold">
                    🎮 Launching {scannedCard.allowedGames[0]?.name}...
                  </div>
                  <div className="text-gold-light text-sm mt-2">
                    Game will start automatically in a few seconds
                  </div>
                </div>

                <div className="flex gap-4">
                  <button
                    onClick={resetScanner}
                    className="flex-1 py-3 px-4 bg-gray-medium hover:bg-gray-dark text-cream rounded-lg transition-colors"
                  >
                    Scan Another Card
                  </button>
                  <button
                    onClick={() => {
                      const selectedGame = scannedCard.allowedGames[0];
                      if (selectedGame) {
                        startSession(
                          selectedGame.id,
                          `Player_${Date.now()}`,
                          scannedCard.duration * 60,
                          scannedCard.game_type_id
                        ).then(() => {
                          navigate(selectedGame.path, {
                            state: {
                              cardDetails: scannedCard,
                              playerId: scannedCard.id,
                              fromScanner: true,
                              autoLaunched: true,
                              selectedGameId: selectedGame.id,
                            },
                          });
                        });
                      }
                    }}
                    className="flex-1 py-3 px-4 bg-gold-primary hover:bg-gold-secondary text-black-primary rounded-lg font-bold transition-colors"
                  >
                    Start Game Now
                  </button>
                </div>
              </div>
            )}

            {error && (
              <div className="p-4 mb-4 bg-red-900/20 rounded-lg border-l-4 border-red-500">
                <div className="text-red-300">
                  <p className="font-medium whitespace-pre-line">{error}</p>
                  
                  <div className="mt-4 space-y-2">
                    {/* Retry buttons based on error type */}
                    {error?.includes("Camera access") && (
                      <button
                        onClick={async () => {
                          setError(null);
                          const hasAccess = await requestCameraAccess();
                          if (hasAccess) {
                            setHasCameraAccess(true);
                            const defaultCamera = await getCameras();
                            if (defaultCamera) {
                              setSelectedCamera(defaultCamera);
                            }
                          }
                        }}
                        className="w-full bg-gold-primary text-black-primary py-2 rounded-lg hover:bg-gold-secondary transition-colors flex items-center justify-center gap-2"
                      >
                        <FaRedo /> Retry Camera Access
                      </button>
                    )}
                    
                    {error?.includes("Failed to initialize") && (
                      <button
                        onClick={() => {
                          setError(null);
                          initScanner();
                        }}
                        className="w-full bg-gold-primary text-black-primary py-2 rounded-lg hover:bg-gold-secondary transition-colors flex items-center justify-center gap-2"
                      >
                        <FaRedo /> Retry Scanner
                      </button>
                    )}
                    
                    {/* Manual entry option */}
                    <button
                      onClick={handleManualEntry}
                      className="w-full bg-gray-dark text-gold-light py-2 rounded-lg hover:bg-gray-medium transition-colors flex items-center justify-center gap-2"
                    >
                      <FaKeyboard /> Enter Card Number Manually
                    </button>
                    
                    {/* Contact support */}
                    <button
                      className="w-full bg-gold-primary text-black-primary py-2 rounded-lg hover:bg-gold-secondary transition-colors flex items-center justify-center gap-2"
                      onClick={() => {
                        window.open(
                          "mailto:support@yenege.com?subject=Card%20Scan%20Issue&body=Describe%20your%20issue%20here.",
                          "_blank"
                        );
                      }}
                    >
                      Contact Support
                    </button>
                  </div>
                </div>
              </div>
            )}

            {isLoading && (
              <div className="p-4 text-center text-gold-light">
                <div className="inline-flex items-center gap-2 animate-pulse">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle
                      cx="12"
                      cy="12"
                      r="10"
                      fill="none"
                      strokeWidth="4"
                      className="opacity-25 stroke-current"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  {scannedCard ? "Starting game..." : "Processing card..."}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EnhancedQRScanner;
