# Event Night Feature - Tablet Station System

## Overview

The Event Night Feature transforms our game website into a multi-tablet event system where players can join games by entering their names instead of scanning cards. Each tablet is locked to a specific game type, creating an engaging event experience.

## Features

### 🎮 Three Game Stations
- **Truth or Dare Station** (`/station/truth-or-dare`) - Tablet 1
- **Trivia Challenge Station** (`/station/trivia`) - Tablet 2  
- **Emoji Guess Station** (`/station/emoji-guess`) - Tablet 3

### 👥 Player Management
- Players join by entering their name and optional group name
- Multiple players can join before starting a round
- Auto-start countdown when 2+ players join
- Manual start option for hosts

### 🏆 Winner System
- Automatic winner determination based on game logic
- Confetti animation celebration
- Winner logging to database
- "Play Again" functionality for continuous play

### 📊 Event Leaderboard
- Real-time tracking of all game results
- Player rankings by total wins
- Breakdown by game type
- Accessible at `/event-leaderboard`

## Architecture

### Components Structure
```
src/components/station/
├── StationWrapper.tsx          # Shared station functionality
├── TruthOrDareStation.tsx      # Truth or Dare game logic
├── TriviaStation.tsx           # Trivia game logic
├── EmojiGuessStation.tsx       # Emoji guessing game logic
├── EventLeaderboard.tsx        # Leaderboard display
└── EventNightLanding.tsx       # Main event landing page
```

### Database Schema
```sql
-- Event games tracking table
CREATE TABLE event_games (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id text NOT NULL DEFAULT 'event_night_2024',
  tablet_id text NOT NULL,
  game text NOT NULL,
  winner_name text NOT NULL,
  player_count integer DEFAULT 1,
  game_duration interval,
  played_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Leaderboard view
CREATE VIEW event_leaderboard AS
SELECT 
  winner_name,
  COUNT(*) as wins,
  COUNT(*) FILTER (WHERE game = 'truth_or_dare') as truth_dare_wins,
  COUNT(*) FILTER (WHERE game = 'trivia') as trivia_wins,
  COUNT(*) FILTER (WHERE game = 'emoji_guess') as emoji_wins,
  MAX(played_at) as last_win
FROM event_games
GROUP BY winner_name
ORDER BY wins DESC, last_win DESC;
```

## Routes

### Event Night Routes
- `/event-night` - Main event landing page
- `/station/truth-or-dare` - Truth or Dare tablet station
- `/station/trivia` - Trivia tablet station  
- `/station/emoji-guess` - Emoji Guess tablet station
- `/event-leaderboard` - Event leaderboard

## Game Logic

### Truth or Dare Station
- 3 rounds with random truth/dare questions
- Players take turns answering questions
- Simple scoring system (last player wins)
- Question pool with 10 truth and 10 dare options

### Trivia Station
- 10 questions with multiple choice answers
- 15-second timer per question
- Score tracking (10 points per correct answer)
- Winner determined by highest score

### Emoji Guess Station
- 5 rounds of emoji guessing
- 30-second timer per round
- Hint system for difficult emojis
- Score tracking (10 points per correct guess)

## Setup Instructions

### 1. Database Setup
Run the SQL commands in `db/event_games_schema.sql`:
```bash
# Execute in Supabase SQL editor
\i db/event_games_schema.sql
```

### 2. Dependencies
Install required packages:
```bash
npm install canvas-confetti
npm install --save-dev @types/canvas-confetti
```

### 3. Build and Deploy
```bash
npm run build
npm run preview
```

## Usage

### For Event Organizers
1. Set up 3 tablets at different locations
2. Navigate each tablet to its assigned station URL
3. Players can join by entering their names
4. Games auto-start when 2+ players join
5. Monitor leaderboard at `/event-leaderboard`

### For Players
1. Go to any tablet station
2. Enter your name and optional group name
3. Wait for other players to join
4. Game starts automatically or when host clicks "Start Game"
5. Play the game and compete for the win!

## Customization

### Adding New Game Types
1. Create new station component in `src/components/station/`
2. Extend `StationWrapper` functionality
3. Add route in `AppRoutes.tsx`
4. Update database schema if needed

### Modifying Game Logic
- Each station component is self-contained
- Game rules can be modified independently
- Timer durations and scoring systems are configurable

### Styling Changes
- All components use Tailwind CSS
- Consistent design language with amber/gold theme
- Responsive design for tablet and mobile use

## Technical Details

### State Management
- Local state for each station
- Player list management
- Game progression tracking
- Winner determination logic

### Real-time Features
- Supabase real-time subscriptions for leaderboard
- Automatic database updates on game completion
- Live score tracking

### Performance
- Lazy loading of station components
- Optimized animations with Framer Motion
- Efficient database queries with proper indexing

## Troubleshooting

### Common Issues
1. **Players can't join**: Check if station is in active game mode
2. **Game won't start**: Ensure at least 2 players have joined
3. **Leaderboard not updating**: Verify database connection and permissions
4. **Confetti not working**: Check canvas-confetti package installation

### Debug Mode
Enable console logging for development:
```typescript
// Add to station components
console.log('Game state:', { isGameActive, players, currentRound });
```

## Future Enhancements

### Planned Features
- [ ] Multi-tablet synchronization
- [ ] Tournament mode with brackets
- [ ] Custom question/emoji uploads
- [ ] Player statistics and achievements
- [ ] Event scheduling and management
- [ ] Social media integration

### Scalability Considerations
- Database connection pooling
- CDN for static assets
- Load balancing for multiple events
- Caching strategies for leaderboard data

## Support

For technical support or feature requests:
1. Check the database schema and permissions
2. Verify all dependencies are installed
3. Review console logs for error messages
4. Test individual station functionality

---

**Event Night Feature** - Making gaming events more engaging and accessible! 🎉
