# Game Session Tracking System Integration Guide

## Overview

This system provides comprehensive tracking of game sessions, user activity, and performance metrics. It integrates seamlessly with your existing game infrastructure and provides real-time analytics.

## Database Schema

### New Tables Created

1. **`game_sessions`** - Tracks active and completed game sessions
2. **`session_events`** - Detailed event logging for each session
3. **`user_activity`** - User engagement and activity tracking
4. **`game_performance`** - Daily aggregated performance metrics

### Key Features

- ✅ **Real-time Session Tracking**: Monitor active games as they happen
- ✅ **User Activity Analytics**: Track player engagement and performance
- ✅ **Performance Metrics**: Daily aggregated statistics for each game type
- ✅ **Event Logging**: Detailed session events for debugging and analytics
- ✅ **Automatic Aggregation**: Daily performance metrics are calculated automatically

## Integration Steps

### 1. Database Setup

Run the SQL file in your Supabase SQL editor:
```sql
-- Execute the contents of db/game_session_tracking.sql
```

### 2. Frontend Integration

#### Update Game Components

Add session tracking to your game components (e.g., Trivia.tsx):

```typescript
import { supabase } from '../supabaseClient';

// When starting a game
const startGameSession = async () => {
  try {
    const { data, error } = await supabase
      .rpc('start_game_session', {
        p_session_id: sessionId,
        p_player_id: playerId,
        p_player_name: playerName,
        p_game_type_id: gameTypeId // UUID from game_types table
      });
    
    if (error) throw error;
    console.log('Game session started:', data);
  } catch (error) {
    console.error('Failed to start session:', error);
  }
};

// When ending a game
const endGameSession = async () => {
  try {
    const { error } = await supabase
      .rpc('end_game_session', {
        p_session_id: sessionId,
        p_final_score: score,
        p_stage_reached: currentStage,
        p_max_streak: maxStreak
      });
    
    if (error) throw error;
    console.log('Game session ended');
  } catch (error) {
    console.error('Failed to end session:', error);
  }
};
```

#### Add to useEffect

```typescript
useEffect(() => {
  if (gameStarted && sessionId && playerId && playerName) {
    startGameSession();
  }
}, [gameStarted, sessionId, playerId, playerName]);

useEffect(() => {
  if (isGameOver && sessionId) {
    endGameSession();
  }
}, [isGameOver, sessionId]);
```

### 3. Analytics Dashboard

The `GameAnalyticsDashboard` component provides:
- Real-time active session count
- Game type performance breakdown
- User activity summaries
- Daily performance metrics
- Recent activity feed

## API Functions

### Database Functions

1. **`start_game_session(session_id, player_id, player_name, game_type_id)`**
   - Creates new game session
   - Records start event
   - Logs user activity

2. **`end_game_session(session_id, final_score, stage_reached, max_streak)`**
   - Ends active session
   - Calculates duration
   - Updates performance metrics
   - Records completion event

3. **`get_realtime_analytics()`**
   - Returns JSON with current analytics
   - Active sessions, recent activity, game breakdown

### Views

1. **`active_sessions_view`** - Currently active game sessions
2. **`daily_performance_summary`** - Aggregated daily metrics
3. **`user_activity_summary`** - User engagement statistics

## Usage Examples

### Track Session Start

```typescript
// In your game component
const handleGameStart = async () => {
  const { data, error } = await supabase
    .rpc('start_game_session', {
      p_session_id: generateSessionId(),
      p_player_id: playerId,
      p_player_name: playerName,
      p_game_type_id: 'your-game-type-uuid'
    });
  
  if (error) {
    console.error('Session start failed:', error);
  } else {
    console.log('Session started:', data);
  }
};
```

### Track Session End

```typescript
const handleGameEnd = async () => {
  const { error } = await supabase
    .rpc('end_game_session', {
      p_session_id: sessionId,
      p_final_score: finalScore,
      p_stage_reached: stageReached,
      p_max_streak: maxStreak
    });
  
  if (error) {
    console.error('Session end failed:', error);
  } else {
    console.log('Session ended successfully');
  }
};
```

### Get Real-time Analytics

```typescript
const getAnalytics = async () => {
  const { data, error } = await supabase
    .rpc('get_realtime_analytics');
  
  if (error) {
    console.error('Analytics fetch failed:', error);
  } else {
    console.log('Analytics:', data);
    // data.active_sessions
    // data.sessions_last_hour
    // data.total_players_today
    // data.game_type_breakdown
    // data.recent_activity
  }
};
```

## Data Flow

1. **Game Start** → `start_game_session()` → Creates session record
2. **Game Play** → Events logged to `session_events`
3. **Game End** → `end_game_session()` → Updates session, calculates metrics
4. **Daily Aggregation** → Automatic performance metric updates
5. **Analytics** → Real-time data from views and functions

## Performance Considerations

- Indexes are created on all frequently queried columns
- Views provide pre-aggregated data for better performance
- RLS policies ensure data security
- Functions use efficient SQL operations

## Monitoring and Debugging

### Check Active Sessions
```sql
SELECT * FROM active_sessions_view;
```

### View Recent Events
```sql
SELECT * FROM session_events 
WHERE timestamp > NOW() - INTERVAL '1 hour' 
ORDER BY timestamp DESC;
```

### Monitor Performance Metrics
```sql
SELECT * FROM daily_performance_summary 
WHERE date >= CURRENT_DATE - INTERVAL '7 days';
```

## Troubleshooting

### Common Issues

1. **Session not starting**: Check if `game_type_id` exists in `game_types` table
2. **Session not ending**: Verify session is active and `session_id` is correct
3. **Analytics not updating**: Ensure functions are properly executed
4. **Permission errors**: Check RLS policies and user authentication

### Debug Queries

```sql
-- Check if session exists
SELECT * FROM game_sessions WHERE session_id = 'your-session-id';

-- Verify game type
SELECT * FROM game_types WHERE id = 'your-game-type-uuid';

-- Check recent activity
SELECT * FROM user_activity ORDER BY timestamp DESC LIMIT 10;
```

## Benefits

- **Real-time Insights**: Monitor game activity as it happens
- **User Engagement**: Track player behavior and preferences
- **Performance Optimization**: Identify bottlenecks and popular features
- **Data-Driven Decisions**: Make informed decisions based on analytics
- **Scalability**: Efficient database design for high-traffic games

## Next Steps

1. Execute the database schema
2. Integrate session tracking into your game components
3. Add the analytics dashboard to your admin panel
4. Customize metrics and views based on your specific needs
5. Set up automated monitoring and alerts

For questions or customization requests, refer to the database functions and views documentation.
