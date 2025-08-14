-- Game Session and User Tracking System
-- This file creates the necessary tables, views, and functions for comprehensive game analytics

-- 1. Game Sessions Table (for tracking active sessions)
CREATE TABLE IF NOT EXISTS public.game_sessions (
    id uuid NOT NULL DEFAULT extensions.uuid_generate_v4(),
    session_id text NOT NULL UNIQUE, -- Matches the session_id from scores table
    player_id text NOT NULL, -- Matches the player_id from scores table
    player_name text NOT NULL,
    game_type_id uuid NOT NULL,
    start_time timestamp with time zone NOT NULL DEFAULT now(),
    end_time timestamp with time zone NULL,
    duration_seconds integer NULL,
    is_active boolean NOT NULL DEFAULT true,
    final_score integer NULL,
    stage_reached integer NULL,
    max_streak integer NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT game_sessions_pkey PRIMARY KEY (id),
    CONSTRAINT game_sessions_game_type_id_fkey FOREIGN KEY (game_type_id) REFERENCES public.game_types(id) ON DELETE CASCADE
);

-- 2. Session Events Table (for detailed session tracking)
CREATE TABLE IF NOT EXISTS public.session_events (
    id uuid NOT NULL DEFAULT extensions.uuid_generate_v4(),
    session_id text NOT NULL,
    event_type text NOT NULL, -- 'start', 'pause', 'resume', 'end', 'score_update', 'stage_complete'
    event_data jsonb NULL, -- Flexible data storage for different event types
    timestamp timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT session_events_pkey PRIMARY KEY (id),
    CONSTRAINT session_events_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.game_sessions(session_id) ON DELETE CASCADE
);

-- 3. User Activity Tracking Table
CREATE TABLE IF NOT EXISTS public.user_activity (
    id uuid NOT NULL DEFAULT extensions.uuid_generate_v4(),
    user_id uuid NULL, -- Links to auth.users if authenticated
    player_id text NOT NULL, -- Anonymous player identifier
    player_name text NOT NULL,
    activity_type text NOT NULL, -- 'game_start', 'game_complete', 'score_achieved', 'reward_earned'
    game_type_id uuid NULL,
    session_id text NULL,
    score integer NULL,
    metadata jsonb NULL, -- Additional activity data
    timestamp timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT user_activity_pkey PRIMARY KEY (id),
    CONSTRAINT user_activity_game_type_id_fkey FOREIGN KEY (game_type_id) REFERENCES public.game_types(id) ON DELETE SET NULL
);

-- 4. Game Performance Metrics Table
CREATE TABLE IF NOT EXISTS public.game_performance (
    id uuid NOT NULL DEFAULT extensions.uuid_generate_v4(),
    game_type_id uuid NOT NULL,
    date date NOT NULL,
    total_sessions integer NOT NULL DEFAULT 0,
    total_players integer NOT NULL DEFAULT 0,
    total_score integer NOT NULL DEFAULT 0,
    avg_score numeric(10,2) NOT NULL DEFAULT 0,
    avg_duration_seconds integer NOT NULL DEFAULT 0,
    max_score integer NOT NULL DEFAULT 0,
    min_score integer NOT NULL DEFAULT 0,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT game_performance_pkey PRIMARY KEY (id),
    CONSTRAINT game_performance_game_type_id_fkey FOREIGN KEY (game_type_id) REFERENCES public.game_types(id) ON DELETE CASCADE,
    CONSTRAINT game_performance_unique_date_game UNIQUE (game_type_id, date)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_game_sessions_session_id ON public.game_sessions(session_id);
CREATE INDEX IF NOT EXISTS idx_game_sessions_player_id ON public.game_sessions(player_id);
CREATE INDEX IF NOT EXISTS idx_game_sessions_game_type_id ON public.game_sessions(game_type_id);
CREATE INDEX IF NOT EXISTS idx_game_sessions_is_active ON public.game_sessions(is_active);
CREATE INDEX IF NOT EXISTS idx_game_sessions_start_time ON public.game_sessions(start_time);

CREATE INDEX IF NOT EXISTS idx_session_events_session_id ON public.session_events(session_id);
CREATE INDEX IF NOT EXISTS idx_session_events_timestamp ON public.session_events(timestamp);
CREATE INDEX IF NOT EXISTS idx_session_events_event_type ON public.session_events(event_type);

CREATE INDEX IF NOT EXISTS idx_user_activity_player_id ON public.user_activity(player_id);
CREATE INDEX IF NOT EXISTS idx_user_activity_user_id ON public.user_activity(user_id);
CREATE INDEX IF NOT EXISTS idx_user_activity_timestamp ON public.user_activity(timestamp);
CREATE INDEX IF NOT EXISTS idx_user_activity_game_type_id ON public.user_activity(game_type_id);

CREATE INDEX IF NOT EXISTS idx_game_performance_game_type_date ON public.game_performance(game_type_id, date);
CREATE INDEX IF NOT EXISTS idx_game_performance_date ON public.game_performance(date);

-- Enable Row Level Security
ALTER TABLE public.game_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_performance ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Public can view game sessions" ON public.game_sessions FOR SELECT USING (true);
CREATE POLICY "Users can insert their own sessions" ON public.game_sessions FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can update their own sessions" ON public.game_sessions FOR UPDATE USING (true);

CREATE POLICY "Public can view session events" ON public.session_events FOR SELECT USING (true);
CREATE POLICY "Users can insert session events" ON public.session_events FOR INSERT WITH CHECK (true);

CREATE POLICY "Public can view user activity" ON public.user_activity FOR SELECT USING (true);
CREATE POLICY "Users can insert their own activity" ON public.user_activity FOR INSERT WITH CHECK (true);

CREATE POLICY "Public can view game performance" ON public.game_performance FOR SELECT USING (true);
CREATE POLICY "Admins can manage game performance" ON public.game_performance FOR ALL USING (true);

-- Functions for session management
CREATE OR REPLACE FUNCTION public.start_game_session(
    p_session_id text,
    p_player_id text,
    p_player_name text,
    p_game_type_id uuid
) RETURNS uuid AS $$
DECLARE
    v_session_uuid uuid;
BEGIN
    -- Insert new game session
    INSERT INTO public.game_sessions (session_id, player_id, player_name, game_type_id, start_time)
    VALUES (p_session_id, p_player_id, p_player_name, p_game_type_id, now())
    RETURNING id INTO v_session_uuid;
    
    -- Record session start event
    INSERT INTO public.session_events (session_id, event_type, event_data)
    VALUES (p_session_id, 'start', jsonb_build_object('player_id', p_player_id, 'game_type_id', p_game_type_id));
    
    -- Record user activity
    INSERT INTO public.user_activity (player_id, player_name, activity_type, game_type_id, session_id)
    VALUES (p_player_id, p_player_name, 'game_start', p_game_type_id, p_session_id);
    
    RETURN v_session_uuid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.end_game_session(
    p_session_id text,
    p_final_score integer,
    p_stage_reached integer DEFAULT NULL,
    p_max_streak integer DEFAULT NULL
) RETURNS void AS $$
DECLARE
    v_start_time timestamp with time zone;
    v_duration_seconds integer;
BEGIN
    -- Get session start time and calculate duration
    SELECT start_time INTO v_start_time
    FROM public.game_sessions
    WHERE session_id = p_session_id AND is_active = true;
    
    IF v_start_time IS NULL THEN
        RAISE EXCEPTION 'Active session not found: %', p_session_id;
    END IF;
    
    v_duration_seconds := EXTRACT(EPOCH FROM (now() - v_start_time));
    
    -- Update session with end data
    UPDATE public.game_sessions
    SET 
        end_time = now(),
        duration_seconds = v_duration_seconds,
        is_active = false,
        final_score = p_final_score,
        stage_reached = p_stage_reached,
        max_streak = p_max_streak,
        updated_at = now()
    WHERE session_id = p_session_id;
    
    -- Record session end event
    INSERT INTO public.session_events (session_id, event_type, event_data)
    VALUES (p_session_id, 'end', jsonb_build_object(
        'final_score', p_final_score,
        'stage_reached', p_stage_reached,
        'max_streak', p_max_streak,
        'duration_seconds', v_duration_seconds
    ));
    
    -- Record user activity
    INSERT INTO public.user_activity (player_id, player_name, activity_type, session_id, score, metadata)
    SELECT 
        player_id, 
        player_name, 
        'game_complete', 
        session_id, 
        p_final_score,
        jsonb_build_object(
            'stage_reached', p_stage_reached,
            'max_streak', p_max_streak,
            'duration_seconds', v_duration_seconds
        )
    FROM public.game_sessions
    WHERE session_id = p_session_id;
    
    -- Update daily performance metrics
    PERFORM update_daily_performance(p_session_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.update_daily_performance(p_session_id text) RETURNS void AS $$
DECLARE
    v_game_type_id uuid;
    v_date date;
    v_session_data record;
BEGIN
    -- Get session data
    SELECT game_type_id, DATE(start_time) as session_date
    INTO v_session_data
    FROM public.game_sessions
    WHERE session_id = p_session_id;
    
    v_game_type_id := v_session_data.game_type_id;
    v_date := v_session_data.session_date;
    
    -- Insert or update daily performance
    INSERT INTO public.game_performance (
        game_type_id, date, total_sessions, total_players, total_score, 
        avg_score, avg_duration_seconds, max_score, min_score
    )
    VALUES (
        v_game_type_id, v_date, 1, 1, 
        COALESCE((SELECT final_score FROM public.game_sessions WHERE session_id = p_session_id), 0),
        COALESCE((SELECT final_score FROM public.game_sessions WHERE session_id = p_session_id), 0),
        COALESCE((SELECT duration_seconds FROM public.game_sessions WHERE session_id = p_session_id), 0),
        COALESCE((SELECT final_score FROM public.game_sessions WHERE session_id = p_session_id), 0),
        COALESCE((SELECT final_score FROM public.game_sessions WHERE session_id = p_session_id), 0)
    )
    ON CONFLICT (game_type_id, date) DO UPDATE SET
        total_sessions = game_performance.total_sessions + 1,
        total_players = (
            SELECT COUNT(DISTINCT player_id) 
            FROM public.game_sessions 
            WHERE game_type_id = v_game_type_id 
            AND DATE(start_time) = v_date
        ),
        total_score = game_performance.total_score + EXCLUDED.total_score,
        avg_score = (
            SELECT AVG(final_score)::numeric(10,2)
            FROM public.game_sessions
            WHERE game_type_id = v_game_type_id 
            AND DATE(start_time) = v_date
            AND final_score IS NOT NULL
        ),
        avg_duration_seconds = (
            SELECT AVG(duration_seconds)::integer
            FROM public.game_sessions
            WHERE game_type_id = v_game_type_id 
            AND DATE(start_time) = v_date
            AND duration_seconds IS NOT NULL
        ),
        max_score = GREATEST(game_performance.max_score, EXCLUDED.max_score),
        min_score = LEAST(game_performance.min_score, EXCLUDED.min_score),
        updated_at = now();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Views for analytics
CREATE OR REPLACE VIEW public.active_sessions_view AS
SELECT 
    gs.session_id,
    gs.player_id,
    gs.player_name,
    gt.name as game_type_name,
    gs.start_time,
    EXTRACT(EPOCH FROM (now() - gs.start_time))::integer as session_duration_seconds,
    gs.stage_reached,
    gs.max_streak
FROM public.game_sessions gs
JOIN public.game_types gt ON gs.game_type_id = gt.id
WHERE gs.is_active = true
ORDER BY gs.start_time DESC;

CREATE OR REPLACE VIEW public.daily_performance_summary AS
SELECT 
    gp.date,
    gt.name as game_type_name,
    gp.total_sessions,
    gp.total_players,
    gp.total_score,
    gp.avg_score,
    gp.avg_duration_seconds,
    gp.max_score,
    gp.min_score,
    ROUND((gp.total_score::numeric / NULLIF(gp.total_sessions, 0)), 2) as score_per_session
FROM public.game_performance gp
JOIN public.game_types gt ON gp.game_type_id = gt.id
ORDER BY gp.date DESC, gt.name;

CREATE OR REPLACE VIEW public.user_activity_summary AS
SELECT 
    ua.player_id,
    ua.player_name,
    COUNT(*) as total_activities,
    COUNT(DISTINCT ua.session_id) as total_sessions,
    COUNT(DISTINCT ua.game_type_id) as games_played,
    MAX(ua.timestamp) as last_activity,
    SUM(COALESCE(ua.score, 0)) as total_score,
    AVG(COALESCE(ua.score, 0)) as avg_score
FROM public.user_activity ua
GROUP BY ua.player_id, ua.player_name
ORDER BY total_activities DESC;

-- Function to get real-time analytics
CREATE OR REPLACE FUNCTION public.get_realtime_analytics() RETURNS json AS $$
DECLARE
    v_result json;
BEGIN
    SELECT json_build_object(
        'active_sessions', (
            SELECT COUNT(*) 
            FROM public.game_sessions 
            WHERE is_active = true
        ),
        'sessions_last_hour', (
            SELECT COUNT(*) 
            FROM public.game_sessions 
            WHERE start_time > now() - INTERVAL '1 hour'
        ),
        'total_players_today', (
            SELECT COUNT(DISTINCT player_id) 
            FROM public.game_sessions 
            WHERE DATE(start_time) = CURRENT_DATE
        ),
        'game_type_breakdown', (
            SELECT json_agg(
                json_build_object(
                    'game_type', gt.name,
                    'active_sessions', COUNT(gs.id),
                    'total_sessions_today', (
                        SELECT COUNT(*) 
                        FROM public.game_sessions gs2 
                        WHERE gs2.game_type_id = gt.id 
                        AND DATE(gs2.start_time) = CURRENT_DATE
                    )
                )
            )
            FROM public.game_types gt
            LEFT JOIN public.game_sessions gs ON gt.id = gs.game_type_id AND gs.is_active = true
            GROUP BY gt.id, gt.name
        ),
        'recent_activity', (
            SELECT json_agg(
                json_build_object(
                    'player_name', ua.player_name,
                    'activity_type', ua.activity_type,
                    'game_type', gt.name,
                    'timestamp', ua.timestamp
                )
            )
            FROM public.user_activity ua
            LEFT JOIN public.game_types gt ON ua.game_type_id = gt.id
            WHERE ua.timestamp > now() - INTERVAL '1 hour'
            ORDER BY ua.timestamp DESC
            LIMIT 10
        )
    ) INTO v_result;
    
    RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant permissions
GRANT SELECT ON public.active_sessions_view TO authenticated;
GRANT SELECT ON public.daily_performance_summary TO authenticated;
GRANT SELECT ON public.user_activity_summary TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_realtime_analytics() TO authenticated;
GRANT EXECUTE ON FUNCTION public.start_game_session(text, text, text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.end_game_session(text, integer, integer, integer) TO authenticated;

-- Insert sample data for testing (optional)
-- INSERT INTO public.game_types (name, description, route_access, is_default) 
-- VALUES ('trivia', 'Trivia Game', ARRAY['trivia'], true) 
-- ON CONFLICT (name) DO NOTHING;
