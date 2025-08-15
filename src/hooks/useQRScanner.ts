import { Html5Qrcode, Html5QrcodeScanner } from 'html5-qrcode';
import { useCallback, useEffect, useRef, useState } from 'react';

interface UseQRScannerProps {
  onScan: (data: string) => void;
  onError?: (error: string) => void;
}

export const useQRScanner = ({ onScan, onError }: UseQRScannerProps) => {
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  
  const html5QrCode = useRef<Html5Qrcode | null>(null);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isStoppingRef = useRef(false);

  // Get available cameras
  const getCameras = useCallback(async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter(device => device.kind === 'videoinput');
      setCameras(videoDevices);
      
      if (videoDevices.length > 0) {
        return videoDevices[0].deviceId;
      }
      return null;
    } catch (err) {
      console.error('Failed to get cameras:', err);
      return null;
    }
  }, []);

  // Stop scanner and cleanup
  const stopScanner = useCallback(async () => {
    if (isStoppingRef.current) {
      return;
    }

    isStoppingRef.current = true;

    try {
      // Stop the HTML5 QR scanner
      if (scannerRef.current) {
        try {
          await scannerRef.current.clear();
        } catch (err) {
          console.warn('Error clearing scanner:', err);
        }
        scannerRef.current = null;
      }

      // Stop the HTML5 QR code instance
      if (html5QrCode.current) {
        try {
          if (html5QrCode.current.isScanning) {
            await html5QrCode.current.stop();
          }
        } catch (err) {
          console.warn('Error stopping HTML5 QR scanner:', err);
        }
        html5QrCode.current = null;
      }

      // Clear container
      if (containerRef.current) {
        try {
          containerRef.current.innerHTML = '';
        } catch (err) {
          console.warn('Error clearing container:', err);
        }
        containerRef.current = null;
      }
      
      setIsScanning(false);
      setError(null);
    } catch (err) {
      console.warn('Stop scanner warning:', err);
    } finally {
      isStoppingRef.current = false;
    }
  }, []);

  // Start scanner
  const startScanner = useCallback(async (cameraId: string, container: HTMLDivElement) => {
    if (isStoppingRef.current || isScanning) {
      return;
    }

    try {
      // Ensure clean state before starting
      if (html5QrCode.current || scannerRef.current) {
        await stopScanner();
      }

      if (isStoppingRef.current) {
        return;
      }

      // Store container reference
      containerRef.current = container;

      // Try method 1: Direct HTML5 QR code initialization
      try {
        const containerId = container.id || 'qr-reader';
        console.log('Creating HTML5 QR scanner with container ID:', containerId);
        
        html5QrCode.current = new Html5Qrcode(containerId);

        setIsScanning(true);
        setError(null);

        // Start scanning with the specified camera
        console.log('Starting scanner with camera ID:', cameraId);
        
        await html5QrCode.current.start(
          { deviceId: cameraId },
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            aspectRatio: 1.0,
          },
          (decodedText: string) => {
            // Success callback
            console.log('QR code detected:', decodedText);
            onScan(decodedText);
          },
          (errorMessage: string) => {
            // Error callback - only log non-common errors
            if (!errorMessage.includes('NotFound') && !errorMessage.includes('No QR code')) {
              console.warn('Scanner error:', errorMessage);
              onError?.(errorMessage);
            }
          }
        );
        
        console.log('Scanner started successfully with method 1');
        return;
              } catch (method1Error: unknown) {
          const method1ErrorMessage = method1Error instanceof Error ? method1Error.message : String(method1Error);
          console.warn('Method 1 failed, trying method 2:', method1ErrorMessage);
          
          // Clean up method 1 attempt
          if (html5QrCode.current) {
            try {
              if (html5QrCode.current.isScanning) {
                await html5QrCode.current.stop();
              }
            } catch (err) {
              console.warn('Error stopping method 1 scanner:', err);
            }
            html5QrCode.current = null;
          }
          
          // Method 2: Use Html5QrcodeScanner (more compatible)
          try {
            const containerId = container.id || 'qr-reader';
            console.log('Trying method 2 with Html5QrcodeScanner, container ID:', containerId);
            
            scannerRef.current = new Html5QrcodeScanner(
              containerId,
              {
                fps: 10,
                qrbox: { width: 250, height: 250 },
                aspectRatio: 1.0,
              },
              false
            );
            
            setIsScanning(true);
            setError(null);
            
            scannerRef.current.render(
              (decodedText: string) => {
                console.log('QR code detected (method 2):', decodedText);
                onScan(decodedText);
              },
              (errorMessage: string) => {
                if (!errorMessage.includes('NotFound') && !errorMessage.includes('No QR code')) {
                  console.warn('Scanner error (method 2):', errorMessage);
                  onError?.(errorMessage);
                }
              }
            );
            
            console.log('Scanner started successfully with method 2');
            return;
          } catch (method2Error: unknown) {
            const method2ErrorMessage = method2Error instanceof Error ? method2Error.message : String(method2Error);
            console.error('Both methods failed:', method2ErrorMessage);
            throw new Error(`Scanner initialization failed: ${method1ErrorMessage}, ${method2ErrorMessage}`);
          }
        }

    } catch (err) {
      console.error('Scanner failed to start:', err);
      
      let errorMessage = 'Failed to start scanner';
      
      if (err instanceof Error) {
        if (err.message.includes('Permission denied') || err.message.includes('NotAllowedError')) {
          errorMessage = 'Camera access denied. Please allow camera access and try again.';
        } else if (err.message.includes('NotFoundError') || err.message.includes('DevicesNotFoundError')) {
          errorMessage = 'Camera not found. Please check your camera connection.';
        } else if (err.message.includes('NotReadableError')) {
          errorMessage = 'Camera is busy. Please close other apps using the camera.';
        } else if (err.message.includes('NotSupportedError')) {
          errorMessage = 'Camera not supported. Please try a different browser.';
        } else {
          errorMessage = err.message;
        }
      }
      
      setError(errorMessage);
      setIsScanning(false);
      throw new Error(errorMessage);
    }
  }, [onScan, onError, isScanning, stopScanner]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, [stopScanner]);

  return {
    isScanning,
    error,
    cameras,
    startScanner,
    stopScanner,
    getCameras,
  };
};
