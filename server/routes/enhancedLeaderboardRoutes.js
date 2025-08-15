const express = require("express");
const supabase = require("../supabaseClient");
const { authenticateUser } = require("../middleware/authMiddleware");

const router = express.Router();

// GET /api/enhanced-leaderboard/global
// Fetches data from the global_leaderboard table with user profile information
router.get("/global", authenticateUser, async (req, res) => {
  try {
    // Fetch global leaderboard data with user profiles
    const { data: leaderboardData, error: leaderboardError } = await supabase
      .from("global_leaderboard")
      .select(`
        *,
        profiles:user_id (
          id,
          full_name,
          username,
          avatar_url
        )
      `)
      .order("total_score", { ascending: false })
      .limit(100); // Get top 100 players

    if (leaderboardError) {
      console.error("Error fetching global leaderboard:", leaderboardError.message);
      return res.status(500).json({ error: "Failed to fetch leaderboard data" });
    }

    // Transform the data to include player names and clean up the structure
    const transformedLeaderboard = leaderboardData.map((entry, index) => ({
      id: entry.id,
      user_id: entry.user_id,
      total_score: entry.total_score,
      last_played: entry.last_played,
      created_at: entry.created_at,
      updated_at: entry.updated_at,
      playerName: entry.profiles?.full_name || 
                  entry.profiles?.username || 
                  `Player ${entry.user_id.substring(0, 6)}`,
      avatar: entry.profiles?.avatar_url,
      rank: index + 1
    }));

    res.json(transformedLeaderboard);
  } catch (error) {
    console.error("Failed to fetch enhanced global leaderboard:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/enhanced-leaderboard/update-score
// Updates or creates a user's score in the global leaderboard
router.post("/update-score", authenticateUser, async (req, res) => {
  try {
    const { userId, score, gameType } = req.body;
    
    if (!userId || score === undefined) {
      return res.status(400).json({ error: "userId and score are required" });
    }

    // Check if user already exists in global leaderboard
    const { data: existingEntry, error: checkError } = await supabase
      .from("global_leaderboard")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (checkError && checkError.code !== 'PGRST116') { // PGRST116 = no rows returned
      console.error("Error checking existing entry:", checkError.message);
      return res.status(500).json({ error: "Failed to check existing entry" });
    }

    if (existingEntry) {
      // Update existing entry
      const { data: updatedEntry, error: updateError } = await supabase
        .from("global_leaderboard")
        .update({
          total_score: existingEntry.total_score + score,
          last_played: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq("user_id", userId)
        .select()
        .single();

      if (updateError) {
        console.error("Error updating global leaderboard:", updateError.message);
        return res.status(500).json({ error: "Failed to update score" });
      }

      res.json({
        message: "Score updated successfully",
        newTotal: updatedEntry.total_score,
        previousTotal: existingEntry.total_score,
        addedScore: score
      });
    } else {
      // Create new entry
      const { data: newEntry, error: insertError } = await supabase
        .from("global_leaderboard")
        .insert({
          user_id: userId,
          total_score: score,
          last_played: new Date().toISOString(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();

      if (insertError) {
        console.error("Error creating global leaderboard entry:", insertError.message);
        return res.status(500).json({ error: "Failed to create score entry" });
      }

      res.json({
        message: "Score entry created successfully",
        newTotal: newEntry.total_score,
        addedScore: score
      });
    }
  } catch (error) {
    console.error("Failed to update enhanced leaderboard score:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/enhanced-leaderboard/user/:userId
// Get a specific user's leaderboard information
router.get("/user/:userId", authenticateUser, async (req, res) => {
  try {
    const { userId } = req.params;

    const { data: userEntry, error: userError } = await supabase
      .from("global_leaderboard")
      .select(`
        *,
        profiles:user_id (
          id,
          full_name,
          username,
          avatar_url
        )
      `)
      .eq("user_id", userId)
      .single();

    if (userError) {
      if (userError.code === 'PGRST116') {
        return res.status(404).json({ error: "User not found in leaderboard" });
      }
      console.error("Error fetching user leaderboard data:", userError.message);
      return res.status(500).json({ error: "Failed to fetch user data" });
    }

    // Get user's rank
    const { data: allEntries, error: rankError } = await supabase
      .from("global_leaderboard")
      .select("user_id, total_score")
      .order("total_score", { ascending: false });

    if (rankError) {
      console.error("Error calculating rank:", rankError.message);
      return res.status(500).json({ error: "Failed to calculate rank" });
    }

    const userRank = allEntries.findIndex(entry => entry.user_id === userId) + 1;

    const response = {
      ...userEntry,
      playerName: userEntry.profiles?.full_name || 
                  userEntry.profiles?.username || 
                  `Player ${userEntry.user_id.substring(0, 6)}`,
      avatar: userEntry.profiles?.avatar_url,
      rank: userRank
    };

    res.json(response);
  } catch (error) {
    console.error("Failed to fetch user leaderboard data:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /api/enhanced-leaderboard/stats
// Get leaderboard statistics
router.get("/stats", authenticateUser, async (req, res) => {
  try {
    const { data: leaderboardData, error: leaderboardError } = await supabase
      .from("global_leaderboard")
      .select("*");

    if (leaderboardError) {
      console.error("Error fetching leaderboard stats:", leaderboardError.message);
      return res.status(500).json({ error: "Failed to fetch stats" });
    }

    if (!leaderboardData || leaderboardData.length === 0) {
      return res.json({
        totalPlayers: 0,
        averageScore: 0,
        topScore: 0,
        activeToday: 0,
        totalScore: 0
      });
    }

    const totalScore = leaderboardData.reduce((sum, entry) => sum + entry.total_score, 0);
    const topScore = Math.max(...leaderboardData.map(entry => entry.total_score));
    const today = new Date().toISOString().split('T')[0];
    const activeToday = leaderboardData.filter(entry => 
      entry.last_played.startsWith(today)
    ).length;

    const stats = {
      totalPlayers: leaderboardData.length,
      averageScore: Math.round(totalScore / leaderboardData.length),
      topScore,
      activeToday,
      totalScore
    };

    res.json(stats);
  } catch (error) {
    console.error("Failed to fetch leaderboard stats:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
