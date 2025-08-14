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

// Game Types
router.get("/", authenticateUser, requireAdmin, async (req, res) => {
  try {
    const { data, error } = await supabase.from("game_types").select("*").order("created_at", { ascending: false });
    if (error) {
      return res.status(500).json({ error: "Failed to fetch game types" });
    }
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch game types" });
  }
});

router.get("/:id", authenticateUser, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase.from("game_types").select("*").eq("id", id).single();
    if (error) {
      return res.status(500).json({ error: "Failed to fetch game type" });
    }
    if (!data) {
      return res.status(404).json({ error: "Game type not found" });
    }
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch game type" });
  }
});

router.post(
  "/",
  authenticateUser,
  requireAdmin,
  logAdminActivity("CREATED_GAME_TYPE", null, (req) => ({
    name: req.body.name,
  })),
  async (req, res) => {
    try {
      const { name, description, route_access, is_default } = req.body;
      
      // If setting as default, first unset any other defaults
      if (is_default) {
        try {
          // Use a more targeted approach to avoid conflicts
          const { error: unsetError } = await supabase
            .from("game_types")
            .update({ is_default: false })
            .eq("is_default", true);
            
          if (unsetError) {
            console.error("Error unsetting existing defaults:", unsetError);
            // Continue anyway, as this might not be critical
          }
        } catch (unsetError) {
          console.error("Error in unset operation:", unsetError);
          // Continue anyway
        }
      }
      
      const { data, error } = await supabase
        .from("game_types")
        .insert({ 
          name, 
          description: description || null,
          route_access: route_access || [],
          is_default: is_default || false
        })
        .select();
      if (error) {
        console.error("Database insert error:", error);
        if (error.code === '23505') { // Unique constraint violation
          return res.status(409).json({ error: "Game type with this name already exists" });
        }
        return res.status(500).json({ error: "Failed to create game type: " + error.message });
      }
      if (!data || data.length === 0) {
        return res.status(500).json({ error: "Failed to create game type: No data returned" });
      }
      res.status(201).json(data[0]);
    } catch (error) {
      console.error("Create game type error:", error);
      res.status(500).json({ error: "Failed to create game type" });
    }
  }
);

router.put(
  "/:id",
  authenticateUser,
  requireAdmin,
  logAdminActivity("UPDATED_GAME_TYPE", null, (req) => ({
    gameTypeId: req.params.id,
    name: req.body.name,
  })),
  async (req, res) => {
    try {
      const { id } = req.params;
      const { name, description, route_access, is_default } = req.body;
      
      // If setting as default, first unset any other defaults
      if (is_default) {
        try {
          // Use a more targeted approach to avoid conflicts
          const { error: unsetError } = await supabase
            .from("game_types")
            .update({ is_default: false })
            .eq("is_default", true)
            .neq("id", id); // Don't update the current record
            
          if (unsetError) {
            console.error("Error unsetting existing defaults:", unsetError);
            // Continue anyway, as this might not be critical
          }
        } catch (unsetError) {
          console.error("Error in unset operation:", unsetError);
          // Continue anyway
        }
      }
      
      const { data, error } = await supabase
        .from("game_types")
        .update({ 
          name, 
          description: description || null,
          route_access: route_access || [],
          is_default: is_default || false
        })
        .eq("id", id)
        .select();
        
      if (error) {
        console.error("Database update error:", error);
        if (error.code === '23505') { // Unique constraint violation
          return res.status(409).json({ error: "Game type with this name already exists" });
        }
        return res.status(500).json({ error: "Failed to update game type: " + error.message });
      }
      if (!data || data.length === 0) {
        return res.status(404).json({ error: "Game type not found" });
      }
      res.json(data[0]);
    } catch (error) {
      console.error("Update game type error:", error);
      res.status(500).json({ error: "Failed to update game type" });
    }
  }
);

router.delete(
  "/:id",
  authenticateUser,
  requirePermission("can_manage_game_types"),
  requestPermission(
    "DELETE_GAME_TYPE",
    "game_types",
    (req) => req.params.id,
    (req) => ({ gameTypeId: req.params.id })
  ),
  async (req, res) => {
    try {
      const { id } = req.params;
      
      // First check if there are associated cards
      const { data: associatedCards, error: cardsError } = await supabase
        .from("enhanced_cards")
        .select("id, card_number")
        .eq("game_type_id", id)
        .limit(1);

      if (cardsError) {
        console.error("Error checking associated cards:", cardsError);
        return res.status(500).json({ error: "Failed to check associated data" });
      }

      if (associatedCards && associatedCards.length > 0) {
        return res.status(409).json({ 
          error: "Cannot delete game type: It has associated cards",
          details: "This game type has associated enhanced cards that prevent deletion. Please remove all associated cards first.",
          associatedData: "enhanced_cards"
        });
      }

      // Check for other potential foreign key relationships
      // You can add more checks here for other tables if needed
      
      // Attempt to delete the game type
      const { error } = await supabase.from("game_types").delete().eq("id", id);
      if (error) {
        console.error("Delete game type error:", error);
        
        if (error.code === '23503') { // Foreign key constraint violation
          return res.status(409).json({ 
            error: "Cannot delete game type: Foreign key constraint violation",
            details: "This game type has associated data in other tables that prevents deletion."
          });
        }
        
        return res.status(500).json({ error: "Failed to delete game type: " + error.message });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Delete game type error:", error);
      res.status(500).json({ error: "Failed to delete game type" });
    }
  }
);

module.exports = router;
