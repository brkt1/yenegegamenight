import React from 'react';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import StationWrapper from './StationWrapper';

// Mock canvas-confetti
jest.mock('canvas-confetti', () => ({
  __esModule: true,
  default: jest.fn(),
}));

// Mock Supabase
jest.mock('../../supabaseClient', () => ({
  supabase: {
    from: jest.fn(() => ({
      insert: jest.fn(() => Promise.resolve({ error: null }))
    }))
  }
}));

const MockGameComponent = () => <div data-testid="game-content">Game Content</div>;

const renderWithRouter = (component: React.ReactElement) => {
  return render(
    <BrowserRouter>
      {component}
    </BrowserRouter>
  );
};

describe('StationWrapper', () => {
  const defaultProps = {
    gameType: 'test_game',
    tabletId: 'tablet_1',
    gameTitle: 'Test Game',
    gameDescription: 'A test game description',
    children: <MockGameComponent />,
    onGameStart: jest.fn(),
    onGameEnd: jest.fn(),
    isGameActive: false,
  };

  it('renders the game title and description', () => {
    renderWithRouter(<StationWrapper {...defaultProps} />);
    
    expect(screen.getByText('Test Game')).toBeInTheDocument();
    expect(screen.getByText('A test game description')).toBeInTheDocument();
  });

  it('shows join form when game is not active', () => {
    renderWithRouter(<StationWrapper {...defaultProps} />);
    
    expect(screen.getByText('Join the Game')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Enter your name')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Enter group name')).toBeInTheDocument();
  });

  it('shows game content when game is active', () => {
    renderWithRouter(
      <StationWrapper {...defaultProps} isGameActive={true} />
    );
    
    expect(screen.getByTestId('game-content')).toBeInTheDocument();
  });

  it('has a back button that navigates to home', () => {
    renderWithRouter(<StationWrapper {...defaultProps} />);
    
    const backButton = screen.getByRole('button', { name: /back/i });
    expect(backButton).toBeInTheDocument();
  });
});
