-- Event Games Schema for Tablet Stations
-- This table tracks game results from event night tablet stations

CREATE TABLE IF NOT EXISTS public.event_games (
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

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_event_games_event_id ON public.event_games(event_id);
CREATE INDEX IF NOT EXISTS idx_event_games_tablet_id ON public.event_games(tablet_id);
CREATE INDEX IF NOT EXISTS idx_event_games_game ON public.event_games(game);
CREATE INDEX IF NOT EXISTS idx_event_games_played_at ON public.event_games(played_at);

-- Create a view for event leaderboard
CREATE OR REPLACE VIEW public.event_leaderboard AS
SELECT 
  winner_name,
  COUNT(*) as wins,
  COUNT(*) FILTER (WHERE game = 'truth_or_dare') as truth_dare_wins,
  COUNT(*) FILTER (WHERE game = 'ludo') as ludo_wins,
  COUNT(*) FILTER (WHERE game = 'trivia') as trivia_wins,
  COUNT(*) FILTER (WHERE game = 'emoji_guess') as emoji_wins,
  MAX(played_at) as last_win
FROM public.event_games
GROUP BY winner_name
ORDER BY wins DESC, last_win DESC;

-- Enable RLS
ALTER TABLE public.event_games ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Allow public read access to event games" ON public.event_games
  FOR SELECT USING (true);

CREATE POLICY "Allow public insert access to event games" ON public.event_games
  FOR INSERT WITH CHECK (true);

-- Function to get event leaderboard
CREATE OR REPLACE FUNCTION public.get_event_leaderboard(
  p_event_id text DEFAULT 'event_night_2024'
)
RETURNS TABLE (
  winner_name text,
  wins bigint,
  truth_dare_wins bigint,
  ludo_wins bigint,
  trivia_wins bigint,
  emoji_wins bigint,
  last_win timestamptz
)
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT 
    winner_name,
    COUNT(*) as wins,
    COUNT(*) FILTER (WHERE game = 'truth_or_dare') as truth_dare_wins,
    COUNT(*) FILTER (WHERE game = 'ludo') as ludo_wins,
    COUNT(*) FILTER (WHERE game = 'trivia') as trivia_wins,
    COUNT(*) FILTER (WHERE game = 'emoji_guess') as emoji_wins,
    MAX(played_at) as last_win
  FROM public.event_games
  WHERE event_id = p_event_id
  GROUP BY winner_name
  ORDER BY wins DESC, last_win DESC;
$$;
