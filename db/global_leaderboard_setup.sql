-- Global Leaderboard Table Setup
-- This file creates the global_leaderboard table and related database objects

-- Create the global_leaderboard table
CREATE TABLE IF NOT EXISTS public.global_leaderboard (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4(),
  user_id uuid NOT NULL,
  total_score integer NOT NULL DEFAULT 0,
  last_played timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT global_leaderboard_pkey PRIMARY KEY (id),
  CONSTRAINT global_leaderboard_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users (id) ON DELETE CASCADE
) TABLESPACE pg_default;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_global_leaderboard_user_id ON public.global_leaderboard(user_id);
CREATE INDEX IF NOT EXISTS idx_global_leaderboard_total_score ON public.global_leaderboard(total_score DESC);
CREATE INDEX IF NOT EXISTS idx_global_leaderboard_last_played ON public.global_leaderboard(last_played DESC);

-- Create a unique constraint on user_id to ensure one entry per user
ALTER TABLE public.global_leaderboard ADD CONSTRAINT global_leaderboard_user_id_unique UNIQUE (user_id);

-- Enable Row Level Security (RLS)
ALTER TABLE public.global_leaderboard ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
-- Users can view all leaderboard entries
CREATE POLICY "Users can view global leaderboard" ON public.global_leaderboard
  FOR SELECT USING (true);

-- Users can update their own entries
CREATE POLICY "Users can update own leaderboard entry" ON public.global_leaderboard
  FOR UPDATE USING (auth.uid() = user_id);

-- Users can insert their own entries
CREATE POLICY "Users can insert own leaderboard entry" ON public.global_leaderboard
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create a function to automatically update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_global_leaderboard_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create a trigger to automatically update the updated_at timestamp
CREATE TRIGGER trigger_update_global_leaderboard_updated_at
  BEFORE UPDATE ON public.global_leaderboard
  FOR EACH ROW
  EXECUTE FUNCTION update_global_leaderboard_updated_at();

-- Create a function to get user rank
CREATE OR REPLACE FUNCTION get_user_rank(user_uuid uuid)
RETURNS integer AS $$
DECLARE
  user_rank integer;
BEGIN
  SELECT rank INTO user_rank
  FROM (
    SELECT user_id, ROW_NUMBER() OVER (ORDER BY total_score DESC) as rank
    FROM public.global_leaderboard
  ) ranked
  WHERE user_id = user_uuid;
  
  RETURN COALESCE(user_rank, 0);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a function to get top players with pagination
CREATE OR REPLACE FUNCTION get_top_players(limit_count integer DEFAULT 10, offset_count integer DEFAULT 0)
RETURNS TABLE (
  user_id uuid,
  total_score integer,
  last_played timestamp with time zone,
  created_at timestamp with time zone,
  rank bigint
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    gl.user_id,
    gl.total_score,
    gl.last_played,
    gl.created_at,
    ROW_NUMBER() OVER (ORDER BY gl.total_score DESC) as rank
  FROM public.global_leaderboard gl
  ORDER BY gl.total_score DESC
  LIMIT limit_count
  OFFSET offset_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a function to get leaderboard statistics
CREATE OR REPLACE FUNCTION get_leaderboard_stats()
RETURNS TABLE (
  total_players bigint,
  average_score numeric,
  top_score integer,
  active_today bigint,
  total_score bigint
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*) as total_players,
    ROUND(AVG(total_score), 2) as average_score,
    MAX(total_score) as top_score,
    COUNT(CASE WHEN DATE(last_played) = CURRENT_DATE THEN 1 END) as active_today,
    SUM(total_score) as total_score
  FROM public.global_leaderboard;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant necessary permissions
GRANT SELECT ON public.global_leaderboard TO authenticated;
GRANT INSERT, UPDATE ON public.global_leaderboard TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_rank(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION get_top_players(integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION get_leaderboard_stats() TO authenticated;

-- Insert some sample data for testing (optional)
-- INSERT INTO public.global_leaderboard (user_id, total_score, last_played)
-- VALUES 
--   ('00000000-0000-0000-0000-000000000001', 1500, now()),
--   ('00000000-0000-0000-0000-000000000002', 1200, now()),
--   ('00000000-0000-0000-0000-000000000003', 900, now());

-- Create a view for easier querying with user profile information
CREATE OR REPLACE VIEW global_leaderboard_with_profiles AS
SELECT 
  gl.id,
  gl.user_id,
  gl.total_score,
  gl.last_played,
  gl.created_at,
  gl.updated_at,
  p.full_name,
  p.username,
  p.avatar_url,
  ROW_NUMBER() OVER (ORDER BY gl.total_score DESC) as rank
FROM public.global_leaderboard gl
LEFT JOIN public.profiles p ON gl.user_id = p.id
ORDER BY gl.total_score DESC;

-- Grant access to the view
GRANT SELECT ON global_leaderboard_with_profiles TO authenticated;

-- Add comments for documentation
COMMENT ON TABLE public.global_leaderboard IS 'Global leaderboard table storing user scores and rankings';
COMMENT ON COLUMN public.global_leaderboard.user_id IS 'Reference to the user in auth.users';
COMMENT ON COLUMN public.global_leaderboard.total_score IS 'Total accumulated score across all games';
COMMENT ON COLUMN public.global_leaderboard.last_played IS 'Timestamp of the last game played';
COMMENT ON COLUMN public.global_leaderboard.created_at IS 'Timestamp when the entry was created';
COMMENT ON COLUMN public.global_leaderboard.updated_at IS 'Timestamp when the entry was last updated';
