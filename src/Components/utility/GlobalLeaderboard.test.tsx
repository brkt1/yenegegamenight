import { render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import GlobalLeaderboard from './GlobalLeaderboard';

// Mock the auth store
vi.mock('../../stores/authStore', () => ({
  useAuthStore: () => ({
    user: { id: 'test-user-id', email: 'test@example.com' },
    session: { access_token: 'test-token' }
  })
}));

// Mock fetch
global.fetch = vi.fn();

// Mock framer-motion
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
    span: ({ children, ...props }: any) => <span {...props}>{children}</span>,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

describe('GlobalLeaderboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state initially', () => {
    render(<GlobalLeaderboard />);
    expect(screen.getByText(/Loading/i)).toBeInTheDocument();
  });

  it('renders leaderboard title', async () => {
    const mockData = [
      {
        id: '1',
        user_id: 'user1',
        total_score: 1000,
        last_played: '2024-01-01T12:00:00Z',
        created_at: '2024-01-01T10:00:00Z',
        updated_at: '2024-01-01T12:00:00Z',
        playerName: 'Player 1',
        rank: 1
      }
    ];

    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => mockData
    });

    render(<GlobalLeaderboard />);
    
    await waitFor(() => {
      expect(screen.getByText(/Leaderboard/i)).toBeInTheDocument();
    });
  });

  it('renders minimal mode correctly', () => {
    render(<GlobalLeaderboard minimal={true} />);
    expect(screen.getByText(/Top Players/i)).toBeInTheDocument();
  });

  it('shows stats when showStats is true', async () => {
    const mockData = [
      {
        id: '1',
        user_id: 'user1',
        total_score: 1000,
        last_played: '2024-01-01T12:00:00Z',
        created_at: '2024-01-01T10:00:00Z',
        updated_at: '2024-01-01T12:00:00Z',
        playerName: 'Player 1',
        rank: 1
      }
    ];

    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => mockData
    });

    render(<GlobalLeaderboard showStats={true} />);
    
    await waitFor(() => {
      expect(screen.getByText(/Total Players/i)).toBeInTheDocument();
      expect(screen.getByText(/Avg Score/i)).toBeInTheDocument();
      expect(screen.getByText(/Top Score/i)).toBeInTheDocument();
      expect(screen.getByText(/Active Today/i)).toBeInTheDocument();
    });
  });

  it('hides stats when showStats is false', async () => {
    const mockData = [
      {
        id: '1',
        user_id: 'user1',
        total_score: 1000,
        last_played: '2024-01-01T12:00:00Z',
        created_at: '2024-01-01T10:00:00Z',
        updated_at: '2024-01-01T12:00:00Z',
        playerName: 'Player 1',
        rank: 1
      }
    ];

    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => mockData
    });

    render(<GlobalLeaderboard showStats={false} />);
    
    await waitFor(() => {
      expect(screen.queryByText(/Total Players/i)).not.toBeInTheDocument();
    });
  });

  it('handles API errors gracefully', async () => {
    (global.fetch as any).mockRejectedValueOnce(new Error('API Error'));

    render(<GlobalLeaderboard />);
    
    await waitFor(() => {
      expect(screen.getByText(/Top Players/i)).toBeInTheDocument();
    });
  });

  it('calls onTopRank callback when user is in top 3', async () => {
    const mockOnTopRank = vi.fn();
    const mockData = [
      {
        id: '1',
        user_id: 'test-user-id',
        total_score: 1000,
        last_played: '2024-01-01T12:00:00Z',
        created_at: '2024-01-01T10:00:00Z',
        updated_at: '2024-01-01T12:00:00Z',
        playerName: 'Test User',
        rank: 1
      }
    ];

    (global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => mockData
    });

    render(<GlobalLeaderboard onTopRank={mockOnTopRank} />);
    
    await waitFor(() => {
      expect(mockOnTopRank).toHaveBeenCalledWith(1, 1000);
    });
  });
});
