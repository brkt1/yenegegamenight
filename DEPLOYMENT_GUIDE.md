# 🚀 Event Night Feature Deployment Guide

## Overview
Your Event Night feature is now ready for deployment! This guide will help you deploy it to Render with automatic deployments and PR previews.

## ✅ What's Ready
- **Event Night Stations**: Truth or Dare, Ludo, Trivia, Emoji Guess
- **Station Wrapper**: Player management, game flow, winner logging
- **Database Schema**: `event_games` table for tracking results
- **Live Leaderboard**: Real-time updates from all stations
- **render.yaml**: Configuration for automatic deployments

## 🚀 Deploy to Render

### 1. Push Your Code
```bash
git add .
git commit -m "Add Event Night feature with station games"
git push origin main
```

### 2. Connect to Render
1. Go to [render.com](https://render.com)
2. Click "New +" → "Blueprint"
3. Connect your GitHub repository
4. Render will automatically detect the `render.yaml` file

### 3. Configure Environment Variables
In Render, set these environment variables for each service:

#### Frontend Service (`yenegegamenight-frontend`)
- `VITE_SUPABASE_URL`: Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY`: Your Supabase anonymous key

#### Backend Service (`yenegegamenight-backend`)
- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase service role key
- `JWT_SECRET`: A secure random string for JWT signing

### 4. Deploy
Render will automatically:
- Build your frontend and backend
- Deploy both services
- Enable automatic deployments on push
- Enable PR previews for pull requests

## 🎮 Testing Your Event Night Feature

### Local Testing
1. **Frontend**: `npm run dev:client`
2. **Backend**: `npm run dev:server`
3. **Visit**: `http://localhost:5174/event-night`

### Production Testing
1. **Event Night Landing**: `https://your-app.onrender.com/event-night`
2. **Truth or Dare Station**: `https://your-app.onrender.com/station/truth-or-dare`
3. **Ludo Station**: `https://your-app.onrender.com/station/ludo`
4. **Trivia Station**: `https://your-app.onrender.com/station/trivia`
5. **Emoji Guess Station**: `https://your-app.onrender.com/station/emoji-guess`
6. **Leaderboard**: `https://your-app.onrender.com/event-leaderboard`

## 🔧 Database Setup

### 1. Run the Schema
Execute this SQL in your Supabase SQL editor:
```sql
-- Run the contents of db/event_games_schema.sql
\i db/event_games_schema.sql
```

### 2. Verify Tables
```sql
-- Check if tables exist
SELECT * FROM information_schema.tables 
WHERE table_name = 'event_games';

-- Check leaderboard view
SELECT * FROM event_leaderboard LIMIT 5;
```

## 🎯 Features to Test

### Player Flow
1. **Join Game**: Enter player names (no cards needed)
2. **Auto-start**: 10-second countdown when all players join
3. **Game Play**: Each station runs its specific game
4. **Winner Display**: Confetti animation and winner logging
5. **Play Again**: Reset for next round

### Station Management
- **Tablet 1**: Truth or Dare (`/station/truth-or-dare`)
- **Tablet 2**: Ludo (`/station/ludo`)
- **Tablet 3**: Trivia (`/station/trivia`)
- **Tablet 4**: Emoji Guess (`/station/emoji-guess`)

## 📊 Monitoring

### Health Checks
- **Frontend**: `https://your-app.onrender.com/`
- **Backend**: `https://your-app.onrender.com/health`

### Logs
- Check Render dashboard for build and runtime logs
- Monitor Supabase logs for database operations

## 🚨 Troubleshooting

### Common Issues
1. **Build Failures**: Check Node.js version compatibility
2. **Environment Variables**: Ensure all required vars are set
3. **Database Connection**: Verify Supabase credentials
4. **CORS Issues**: Check origin settings in backend

### Debug Commands
```bash
# Check build locally
npm run build

# Test server locally
cd server && npm start

# Check environment variables
echo $VITE_SUPABASE_URL
```

## 🎉 Success!
Once deployed, you'll have:
- ✅ **Automatic deployments** on every push to main
- ✅ **PR previews** for testing changes
- ✅ **Event Night stations** running on tablets
- ✅ **Live leaderboard** tracking all winners
- ✅ **No card scanning** - players join by name

Your Event Night feature is now production-ready! 🎮✨
