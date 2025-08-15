import React, { useState, useCallback } from 'react';
import StationWrapper from './StationWrapper';
import TruthOrDareStation from './TruthOrDareStation';
import TriviaStation from './TriviaStation';
import EmojiGuessStation from './EmojiGuessStation';
import LudoStation from './LudoStation';

interface Player {
  id: string;
  name: string;
  groupName?: string;
  joinedAt: Date;
}

interface EventNightStationProps {
  gameType: string;
  tabletId: string;
  gameTitle: string;
  gameDescription: string;
}

const EventNightStation: React.FC<EventNightStationProps> = ({
  gameType,
  tabletId,
  gameTitle,
  gameDescription
}) => {
  const [isGameActive, setIsGameActive] = useState(false);
  const [players, setPlayers] = useState<Player[]>([]);

  const handleGameStart = useCallback(() => {
    setIsGameActive(true);
  }, []);

  const handleGameEnd = useCallback((winner: Player) => {
    setIsGameActive(false);
    // The StationWrapper will handle logging to database and winner display
  }, []);

  const renderGameComponent = () => {
    switch (gameType) {
      case 'truth_or_dare':
        return <TruthOrDareStation tabletId={tabletId} />;
      case 'ludo':
        return <LudoStation tabletId={tabletId} />;
      case 'trivia':
        return <TriviaStation tabletId={tabletId} />;
      case 'emoji_guess':
        return <EmojiGuessStation tabletId={tabletId} />;
      default:
        return <div>Unknown game type</div>;
    }
  };

  return (
    <StationWrapper
      gameType={gameType}
      tabletId={tabletId}
      gameTitle={gameTitle}
      gameDescription={gameDescription}
      isGameActive={isGameActive}
      onGameStart={handleGameStart}
      onGameEnd={handleGameEnd}
    >
      {renderGameComponent()}
    </StationWrapper>
  );
};

export default EventNightStation;
