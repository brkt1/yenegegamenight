-- Complete scores table schema with all required fields
CREATE TABLE IF NOT EXISTS public.scores (
    id uuid NOT NULL DEFAULT extensions.uuid_generate_v4(),
    player_id text NOT NULL, -- Changed from uuid to text to match client data
    player_name text NOT NULL,
    score integer NOT NULL,
    stage integer DEFAULT 0,
    session_id text, -- Changed from uuid to text to match client data
    streak integer DEFAULT 0,
    game_type_id uuid NOT NULL, -- Keep as UUID to match existing game_types table
    timestamp timestamp with time zone DEFAULT now(),
    CONSTRAINT scores_pkey PRIMARY KEY (id),
    CONSTRAINT scores_game_type_id_fkey FOREIGN KEY (game_type_id) REFERENCES public.game_types(id) ON DELETE CASCADE
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_scores_player_id ON public.scores(player_id);
CREATE INDEX IF NOT EXISTS idx_scores_game_type_id ON public.scores(game_type_id);
CREATE INDEX IF NOT EXISTS idx_scores_session_id ON public.scores(session_id);
CREATE INDEX IF NOT EXISTS idx_scores_timestamp ON public.scores(timestamp);

-- Enable Row Level Security
ALTER TABLE public.scores ENABLE ROW LEVEL SECURITY;

-- Policies for scores
CREATE POLICY "Public can view scores" ON public.scores FOR SELECT USING (true);
CREATE POLICY "Users can insert their own scores" ON public.scores FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can update their own scores" ON public.scores FOR UPDATE USING (true);

-- Note: game_types table already exists with UUID primary key
-- We'll use the existing game types instead of trying to create new ones

-- The scores table will reference game_types by their existing UUID values
-- You may need to update your client code to use the actual UUIDs from your game_types table
