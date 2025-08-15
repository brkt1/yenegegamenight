import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import EnhancedQRScanner from './EnhancedQRScanner';

// Mock the ZXing library
jest.mock('@zxing/library', () => ({
  BrowserMultiFormatReader: jest.fn().mockImplementation(() => ({
    decodeFromVideoDevice: jest.fn().mockResolvedValue(undefined),
    reset: jest.fn(),
  })),
}));

// Mock the qr-scanner library
jest.mock('qr-scanner', () => ({
  default: jest.fn().mockImplementation(() => ({
    start: jest.fn().mockResolvedValue(undefined),
    destroy: jest.fn().mockResolvedValue(undefined),
  })),
}));

// Mock Supabase
jest.mock('../../supabaseClient', () => ({
  supabase: {
    auth: {
      getUser: jest.fn().mockResolvedValue({
        data: { user: { id: 'test-user-id' } },
        error: null,
      }),
    },
    rpc: jest.fn().mockResolvedValue({
      data: [{
        id: 'test-card-id',
        card_number: '1234567890123',
        duration: 30,
        game_type_id: 'test-game-type',
        game_name: 'Test Game',
        game_description: 'Test game description',
        card_routes: ['trivia'],
        game_routes: ['trivia'],
        effective_routes: ['trivia'],
        activated: true,
        activated_at: new Date().toISOString(),
        used: false,
      }],
      error: null,
    }),
  },
}));

// Mock stores
jest.mock('../../stores/authStore', () => ({
  useAuthStore: jest.fn(() => ({
    initialize: jest.fn(),
  })),
}));

jest.mock('../../stores/sessionStore', () => ({
  useSessionStore: jest.fn(() => ({
    startSession: jest.fn().mockResolvedValue(undefined),
  })),
}));

// Mock useNavigate
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
  useLocation: () => ({ state: {} }),
}));

// Mock camera API
Object.defineProperty(navigator, 'mediaDevices', {
  value: {
    getUserMedia: jest.fn().mockResolvedValue({
      getTracks: () => [{ stop: jest.fn() }],
    }),
    enumerateDevices: jest.fn().mockResolvedValue([
      {
        deviceId: 'camera-1',
        kind: 'videoinput',
        label: 'Test Camera',
      },
    ]),
  },
  writable: true,
});

describe('EnhancedQRScanner', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders scanner interface', async () => {
    render(
      <BrowserRouter>
        <EnhancedQRScanner />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Yenege Card Scanner')).toBeInTheDocument();
    });
  });

  it('shows camera access required when no camera access', async () => {
    // Mock no camera access
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: jest.fn().mockRejectedValue(new Error('Permission denied')),
        enumerateDevices: jest.fn().mockResolvedValue([]),
      },
      writable: true,
    });

    render(
      <BrowserRouter>
        <EnhancedQRScanner />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Camera Access Required')).toBeInTheDocument();
    });
  });

  it('shows manual entry button', async () => {
    render(
      <BrowserRouter>
        <EnhancedQRScanner />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Manual Entry')).toBeInTheDocument();
    });
  });

  it('handles manual entry validation', async () => {
    const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {});
    
    render(
      <BrowserRouter>
        <EnhancedQRScanner />
      </BrowserRouter>
    );

    await waitFor(() => {
      const manualEntryButton = screen.getByText('Manual Entry');
      fireEvent.click(manualEntryButton);
    });

    // Mock prompt to return invalid input
    const promptSpy = jest.spyOn(window, 'prompt').mockReturnValue('invalid-input');
    
    expect(alertSpy).toHaveBeenCalledWith('Please enter a valid 13-digit card number (numbers only)');
    
    alertSpy.mockRestore();
    promptSpy.mockRestore();
  });
});
