import React, { useEffect, useRef, useState } from 'react';
import { FaCamera, FaRedo, FaQrcode } from 'react-icons/fa';

interface ScannerContainerProps {
  isScanning: boolean;
  hasCameraAccess: boolean;
  onRetryCamera: () => void;
  children?: React.ReactNode;
}

const ScannerContainer: React.FC<ScannerContainerProps> = ({
  isScanning,
  hasCameraAccess,
  onRetryCamera,
  children
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerId, setContainerId] = useState<string>('');

  useEffect(() => {
    if (containerRef.current && !containerId) {
      const id = `scanner-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      containerRef.current.id = id;
      setContainerId(id);
    }
  }, [containerId]);

  useEffect(() => {
    return () => {
      // Cleanup function to prevent DOM manipulation errors
      if (containerRef.current) {
        try {
          // Remove any event listeners or child nodes safely
          const container = containerRef.current;
          while (container.firstChild) {
            container.removeChild(container.firstChild);
          }
        } catch (err) {
          console.warn('Cleanup warning:', err);
        }
      }
    };
  }, []);

  return (
    <div className="relative mb-6 border-2 border-gold-primary rounded-lg overflow-hidden bg-black-primary">
      <div
        ref={containerRef}
        className="h-80 w-full flex items-center justify-center relative min-h-[320px] bg-gradient-to-br from-black-primary to-black-secondary"
      >
        {!hasCameraAccess ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-4">
            <div className="w-20 h-20 rounded-full bg-gold-primary/20 flex items-center justify-center mb-4">
              <FaCamera className="text-3xl text-gold-primary" />
            </div>
            <h3 className="text-xl font-semibold text-gold-light mb-2">Camera Access Required</h3>
            <p className="text-center text-gray-light text-sm mb-4 max-w-xs">
              To scan QR codes, please allow camera access in your browser settings
            </p>
            <button
              onClick={onRetryCamera}
              className="bg-gold-primary text-black-primary py-3 px-6 rounded-lg hover:bg-gold-secondary transition-all duration-200 flex items-center gap-2 font-medium shadow-lg hover:shadow-xl"
            >
              <FaRedo /> Enable Camera
            </button>
          </div>
        ) : isScanning ? (
          <div className="absolute inset-0 flex items-center justify-center">
            {/* Scanning overlay */}
            <div className="absolute inset-0 bg-black-pure/80" />
            
            {/* QR Scanner frame */}
            <div className="relative z-10 w-[min(280px,75vw)] h-[min(280px,75vw)]">
              {/* Corner brackets */}
              <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-gold-primary rounded-tl-lg" />
              <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-gold-primary rounded-tr-lg" />
              <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-gold-primary rounded-bl-lg" />
              <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-gold-primary rounded-br-lg" />
              
              {/* Scanning line animation */}
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-gold-primary to-transparent animate-pulse" />
              
              {/* Center QR icon */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-16 h-16 rounded-full bg-gold-primary/20 flex items-center justify-center">
                  <FaQrcode className="text-2xl text-gold-primary" />
                </div>
              </div>
              
              {/* Scanning text */}
              <div className="absolute -bottom-12 left-1/2 transform -translate-x-1/2">
                <div className="text-center">
                  <div className="text-gold-primary font-semibold text-sm mb-1">SCANNING</div>
                  <div className="flex items-center justify-center gap-1">
                    <div className="w-1 h-1 bg-gold-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-1 h-1 bg-gold-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-1 h-1 bg-gold-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-4 text-gold-light">
            <div className="w-20 h-20 rounded-full bg-gold-primary/20 flex items-center justify-center mb-2">
              <FaCamera className="text-3xl opacity-70" />
            </div>
            <h3 className="text-lg font-medium text-gold-light">Camera Ready</h3>
            <p className="text-center text-sm opacity-70 max-w-xs">
              Position your Yenege card within the frame to scan
            </p>
          </div>
        )}
        
        {/* Render children (scanner content) if provided */}
        {children && (
          <div className="absolute inset-0 pointer-events-none">
            {children}
          </div>
        )}
      </div>
    </div>
  );
};

export default ScannerContainer;
