const pool = require("../db");
const supabase = require("../supabaseClient");

const authenticateUser = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace("Bearer ", "");
    if (!token) {
      return res.status(401).json({ error: "No token provided" });
    }

    // Use Supabase client to verify the token
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      console.error("Token verification error:", error);
      return res.status(401).json({ error: "Invalid token" });
    }

    req.user = { id: user.id };
    next();
  } catch (authError) {
    console.error("Authentication error:", authError);
    res.status(401).json({ error: "Authentication failed" });
  }
};

const requireAdmin = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const { rows } = await pool.query(
      "SELECT role FROM public.profiles WHERE id = $1",
      [req.user.id]
    );

    const profile = rows[0];

    if (!profile) {
      return res.status(500).json({ error: "Error fetching user profile" });
    }

    if (profile.role !== "ADMIN" && profile.role !== "SUPER_ADMIN") {
      return res
        .status(403)
        .json({ error: "Admin or Super Admin access required" });
    }

    next();
  } catch (adminError) {
    console.error("Authorization check failed:", adminError);
    res.status(500).json({ error: "Authorization check failed" });
  }
};

const requireSuperAdmin = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const { rows } = await pool.query(
      "SELECT role FROM public.profiles WHERE id = $1",
      [req.user.id]
    );
    const profile = rows[0];

    if (!profile || profile.role !== "SUPER_ADMIN") {
      return res.status(403).json({ error: "Super Admin access required" });
    }

    next();
  } catch (superAdminError) {
    console.error("Super Admin authorization check failed:", superAdminError);
    res.status(500).json({ error: "Super Admin authorization check failed" });
  }
};

module.exports = { authenticateUser, requireAdmin, requireSuperAdmin };
