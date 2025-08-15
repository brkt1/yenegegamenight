# Enhanced Global Leaderboard System

This document describes the new advanced global leaderboard system that follows the landing page design template and provides a modern, feature-rich user experience.

## 🏆 Features

### Visual Design
- **Modern UI**: Follows the landing page design template with gold accents and dark theme
- **Responsive Layout**: Adapts to different screen sizes
- **Smooth Animations**: Uses Framer Motion for engaging user interactions
- **Rank-based Styling**: Different colors and icons for top 3 positions
- **Background Effects**: Subtle blur effects and decorative elements

### Functionality
- **Real-time Updates**: Polls every 15 seconds for fresh data
- **User Status Display**: Shows current user's rank and score
- **Statistics Dashboard**: Total players, average score, top score, active today
- **Rank-up Animations**: Celebratory notifications when users improve their position
- **Minimal Mode**: Compact version for embedding in other components
- **Profile Integration**: Links to user profiles with avatars and names

### Data Management
- **Dedicated Database Table**: Uses `global_leaderboard` table for optimal performance
- **Row Level Security**: Secure access control with RLS policies
- **Automatic Timestamps**: Tracks creation, updates, and last played times
- **Score Aggregation**: Accumulates scores across all games

## 🗄️ Database Schema

### Table: `global_leaderboard`
```sql
CREATE TABLE public.global_leaderboard (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  total_score integer NOT NULL DEFAULT 0,
  last_played timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT global_leaderboard_pkey PRIMARY KEY (id),
  CONSTRAINT global_leaderboard_user_id_unique UNIQUE (user_id)
);
```

### Indexes
- `idx_global_leaderboard_user_id` - Fast user lookups
- `idx_global_leaderboard_total_score` - Optimized ranking queries
- `idx_global_leaderboard_last_played` - Recent activity queries

### RLS Policies
- Users can view all leaderboard entries
- Users can only update their own entries
- Users can only insert their own entries

## 🚀 API Endpoints

### Base URL: `/api/enhanced-leaderboard`

#### GET `/global`
Fetches the global leaderboard with user profile information.

**Response:**
```json
[
  {
    "id": "uuid",
    "user_id": "uuid",
    "total_score": 1500,
    "last_played": "2024-01-01T12:00:00Z",
    "created_at": "2024-01-01T10:00:00Z",
    "updated_at": "2024-01-01T12:00:00Z",
    "playerName": "John Doe",
    "avatar": "https://example.com/avatar.jpg",
    "rank": 1
  }
]
```

#### POST `/update-score`
Updates or creates a user's score in the global leaderboard.

**Request Body:**
```json
{
  "userId": "uuid",
  "score": 100,
  "gameType": "emoji"
}
```

**Response:**
```json
{
  "message": "Score updated successfully",
  "newTotal": 1600,
  "previousTotal": 1500,
  "addedScore": 100
}
```

#### GET `/user/:userId`
Gets a specific user's leaderboard information.

#### GET `/stats`
Gets leaderboard statistics.

**Response:**
```json
{
  "totalPlayers": 150,
  "averageScore": 750,
  "topScore": 2500,
  "activeToday": 45,
  "totalScore": 112500
}
```

## 🎮 Usage Examples

### Basic Implementation
```tsx
import GlobalLeaderboard from './Components/utility/GlobalLeaderboard';

function App() {
  return (
    <div>
      <GlobalLeaderboard />
    </div>
  );
}
```

### With Custom Props
```tsx
<GlobalLeaderboard 
  minimal={false}
  showStats={true}
  onTopRank={(rank, score) => {
    console.log(`User achieved rank ${rank} with ${score} points!`);
  }}
/>
```

### Minimal Mode (for embedding)
```tsx
<GlobalLeaderboard minimal={true} />
```

### Updating Scores
```tsx
import { updateGlobalLeaderboardScore } from './utils/leaderboardUtils';

// After a game ends
const updateScore = async () => {
  try {
    const result = await updateGlobalLeaderboardScore({
      userId: 'user-uuid',
      score: 150,
      gameType: 'emoji'
    });
    console.log(`Score updated: ${result.message}`);
  } catch (error) {
    console.error('Failed to update score:', error);
  }
};
```

## 🛠️ Setup Instructions

### 1. Database Setup
Run the SQL script to create the table and related objects:
```bash
psql -d your_database -f db/global_leaderboard_setup.sql
```

### 2. Server Routes
The enhanced leaderboard routes are automatically registered in `server/index.js`.

### 3. Component Import
Import the component in your React components:
```tsx
import GlobalLeaderboard from './Components/utility/GlobalLeaderboard';
```

### 4. Environment Variables
Ensure your Supabase configuration is properly set up in your environment.

## 🎨 Customization

### Styling
The component uses Tailwind CSS classes that can be customized:
- Colors: `gold-primary`, `gold-secondary`, `black-primary`, etc.
- Spacing: Adjust padding, margins, and gaps
- Animations: Modify Framer Motion transitions

### Props
- `minimal`: Boolean for compact display
- `showStats`: Boolean to show/hide statistics
- `onTopRank`: Callback for top 3 achievements

### Data Format
The component expects data in the format returned by the API. You can transform your data to match this structure.

## 🔧 Performance Considerations

- **Pagination**: API supports limiting results (default: top 100)
- **Caching**: Consider implementing client-side caching for better performance
- **Real-time**: 15-second polling interval balances freshness with performance
- **Indexes**: Database indexes optimize ranking and user queries

## 🧪 Testing

### Component Testing
```tsx
import { render, screen } from '@testing-library/react';
import GlobalLeaderboard from './GlobalLeaderboard';

test('renders leaderboard title', () => {
  render(<GlobalLeaderboard />);
  expect(screen.getByText(/Leaderboard/i)).toBeInTheDocument();
});
```

### API Testing
Test the endpoints using tools like Postman or curl:
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" \
     http://localhost:3001/api/enhanced-leaderboard/global
```

## 🚨 Troubleshooting

### Common Issues

1. **Authentication Errors**
   - Ensure user is logged in
   - Check token validity
   - Verify RLS policies

2. **Data Not Loading**
   - Check API endpoint availability
   - Verify database connection
   - Check browser console for errors

3. **Styling Issues**
   - Ensure Tailwind CSS is properly configured
   - Check for CSS conflicts
   - Verify color variables are defined

### Debug Mode
Enable debug logging by checking the browser console and server logs for detailed error information.

## 🔮 Future Enhancements

- **Real-time WebSocket Updates**: Replace polling with WebSocket connections
- **Advanced Filtering**: Filter by game type, date range, or score range
- **Social Features**: Friend comparisons, achievements, and sharing
- **Mobile Optimization**: Touch-friendly interactions and mobile-specific layouts
- **Analytics Dashboard**: Detailed player statistics and trends
- **Seasonal Rankings**: Time-based competitions and seasonal resets

## 📝 Contributing

When contributing to the leaderboard system:
1. Follow the existing code style and patterns
2. Add appropriate TypeScript types
3. Include error handling and loading states
4. Test with different data scenarios
5. Update documentation for new features

## 📄 License

This project follows the same license as the main application.
