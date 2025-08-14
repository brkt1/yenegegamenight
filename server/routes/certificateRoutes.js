const express = require("express");
const supabase = require("../supabaseClient");
const {
  authenticateUser,
  requireAdmin,
} = require("../middleware/authMiddleware");
const {
  logAdminActivity,
  requestPermission,
} = require("../middleware/activityLogger");
const requirePermission = require("../middleware/permissionMiddleware");

const router = express.Router();

// Certificates
router.get("/", authenticateUser, requireAdmin, async (req, res) => {
  try {
    // Fetch certificates
    const { data: certData, error: certError } = await supabase
      .from("certificates")
      .select("*")
      .order("created_at", { ascending: false });
    if (certError) {
      return res.status(500).json({ error: "Failed to fetch certificates" });
    }
    // Fetch game type names for each certificate
    const gameTypeIds = certData.map((c) => c.game_type_id);
    const { data: gameTypes, error: gameTypeError } = await supabase
      .from("game_types")
      .select("id, name")
      .in("id", gameTypeIds);
    if (gameTypeError) {
      return res.status(500).json({ error: "Failed to fetch game types" });
    }
    // Attach game_type_name to each certificate
    const gameTypeMap = Object.fromEntries(
      gameTypes.map((gt) => [gt.id, gt.name])
    );
    const result = certData.map((c) => ({
      ...c,
      game_type_name: gameTypeMap[c.game_type_id] || null,
    }));
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch certificates" });
  }
});

// Create certificate for anonymous users (no authentication required)
router.post("/anonymous", async (req, res) => {
  try {
    const {
      playerName,
      playerId,
      score,
      gameTypeId,
      sessionId,
      rewardType = null,
    } = req.body;

    // Validate required fields
    if (!playerName || !playerId || score === undefined || !gameTypeId) {
      return res.status(400).json({ 
        error: "Missing required fields: playerName, playerId, score, gameTypeId" 
      });
    }

    // Handle gameTypeId - can be either a UUID or a game type name
    let actualGameTypeId = gameTypeId;
    
    // If it's not a UUID, try to look it up by name
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(gameTypeId)) {
      try {
        // Look up game type by name
        const { data: gameTypeData, error: gameTypeError } = await supabase
          .from("game_types")
          .select("id")
          .eq("name", gameTypeId)
          .single();
        
        if (gameTypeError || !gameTypeData) {
          // If game type doesn't exist, create it
          const { data: newGameType, error: createError } = await supabase
            .from("game_types")
            .insert({
              name: gameTypeId,
              description: `Game type for ${gameTypeId}`
            })
            .select("id")
            .single();
          
          if (createError || !newGameType) {
            return res.status(400).json({ 
              error: `Failed to create game type: ${gameTypeId}` 
            });
          }
          
          actualGameTypeId = newGameType.id;
        } else {
          actualGameTypeId = gameTypeData.id;
        }
      } catch (error) {
        return res.status(400).json({ 
          error: `Failed to process game type: ${gameTypeId}` 
        });
      }
    }

    const { data, error } = await supabase
      .from("certificates")
      .insert({
        player_name: playerName,
        player_id: playerId,
        score,
        game_type_id: actualGameTypeId,
        session_id: sessionId,
        has_won_coffee: rewardType === 'coffee',
        has_won_prize: rewardType === 'cash_prize',
        reward_type: rewardType,
        timestamp: new Date(),
      })
      .select();

    if (error || !data || data.length === 0) {
      console.error("Database error:", error);
      return res.status(500).json({ error: "Failed to create certificate" });
    }

    const newCertificate = data[0];
    
    // Fetch the game_type_name for the response
    const { data: gameTypeData, error: gameTypeError } = await supabase
      .from("game_types")
      .select("name")
      .eq("id", newCertificate.game_type_id);
    
    newCertificate.game_type_name =
      gameTypeData && gameTypeData[0] ? gameTypeData[0].name : null;
    
    res.status(201).json(newCertificate);
  } catch (error) {
    console.error("Error creating anonymous certificate:", error);
    res.status(500).json({ error: "Failed to create certificate" });
  }
});

// Create certificate for authenticated user (no admin required)
router.post("/user", authenticateUser, async (req, res) => {
  try {
    const {
      playerName,
      playerId,
      score,
      gameTypeId,
      sessionId,
      rewardType = null,
    } = req.body;

    // Validate required fields
    if (!playerName || !playerId || score === undefined || !gameTypeId) {
      return res.status(400).json({ 
        error: "Missing required fields: playerName, playerId, score, gameTypeId" 
      });
    }

    // Handle gameTypeId - can be either a UUID or a game type name
    let actualGameTypeId = gameTypeId;
    
    // If it's not a UUID, try to look it up by name
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(gameTypeId)) {
      try {
        // Look up game type by name
        const { data: gameTypeData, error: gameTypeError } = await supabase
          .from("game_types")
          .select("id")
          .eq("name", gameTypeId)
          .single();
        
        if (gameTypeError || !gameTypeData) {
          // If game type doesn't exist, create it
          const { data: newGameType, error: createError } = await supabase
            .from("game_types")
            .insert({
              name: gameTypeId,
              description: `Game type for ${gameTypeId}`
            })
            .select("id")
            .single();
          
          if (createError || !newGameType) {
            return res.status(400).json({ 
              error: `Failed to create game type: ${gameTypeId}` 
            });
          }
          
          actualGameTypeId = newGameType.id;
        } else {
          actualGameTypeId = gameTypeData.id;
        }
      } catch (error) {
        return res.status(400).json({ 
          error: `Failed to process game type: ${gameTypeId}` 
        });
      }
    }

    const { data, error } = await supabase
      .from("certificates")
      .insert({
        player_name: playerName,
        player_id: playerId,
        score,
        game_type_id: actualGameTypeId,
        session_id: sessionId,
        has_won_coffee: rewardType === 'coffee',
        has_won_prize: rewardType === 'cash_prize',
        reward_type: rewardType,
        timestamp: new Date(),
      })
      .select();

    if (error || !data || data.length === 0) {
      console.error("Database error:", error);
      return res.status(500).json({ error: "Failed to create certificate" });
    }

    const newCertificate = data[0];
    
    // Fetch the game_type_name for the response
    const { data: gameTypeData, error: gameTypeError } = await supabase
      .from("game_types")
      .select("name")
      .eq("id", newCertificate.game_type_id);
    
    newCertificate.game_type_name =
      gameTypeData && gameTypeData[0] ? gameTypeData[0].name : null;
    
    res.status(201).json(newCertificate);
  } catch (error) {
    console.error("Error creating user certificate:", error);
    res.status(500).json({ error: "Failed to create certificate" });
  }
});

router.post(
  "/",
  authenticateUser,
  requireAdmin,
  logAdminActivity("CREATED_CERTIFICATE", null, (req) => ({
    playerId: req.body.playerId,
    gameTypeId: req.body.gameTypeId,
  })),
  async (req, res) => {
    try {
      const {
        playerName,
        playerId,
        score,
        gameTypeId,
        sessionId,
        hasWonCoffee = false,
        hasWonPrize = false,
        rewardType = null,
      } = req.body;

      const { data, error } = await supabase
        .from("certificates")
        .insert({
          player_name: playerName,
          player_id: playerId,
          score,
          game_type_id: gameTypeId,
          session_id: sessionId,
          has_won_coffee: hasWonCoffee,
          has_won_prize: hasWonPrize,
          reward_type: rewardType,
          timestamp: new Date(),
        })
        .select();
      if (error || !data || data.length === 0) {
        return res.status(500).json({ error: "Failed to create certificate" });
      }
      const newCertificate = data[0];
      // Fetch the game_type_name for the response
      const { data: gameTypeData, error: gameTypeError } = await supabase
        .from("game_types")
        .select("name")
        .eq("id", newCertificate.game_type_id);
      newCertificate.game_type_name =
        gameTypeData && gameTypeData[0] ? gameTypeData[0].name : null;
      res.status(201).json(newCertificate);
    } catch (error) {
      res.status(500).json({ error: "Failed to create certificate" });
    }
  }
);

router.delete(
  "/:id",
  authenticateUser,
  requirePermission("can_manage_certificates"),
  requestPermission(
    "DELETE_CERTIFICATE",
    "certificates",
    (req) => req.params.id,
    (req) => ({ certificateId: req.params.id })
  ),
  async (req, res) => {
    try {
      const { id } = req.params;
      const { error } = await supabase
        .from("certificates")
        .delete()
        .eq("id", id);
      if (error) {
        return res.status(500).json({ error: "Failed to delete certificate" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete certificate" });
    }
  }
);

module.exports = router;
