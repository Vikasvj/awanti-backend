import { supabase } from "../supabase.js";

 const authMiddleware = async (req, res, next) => {
  try {

    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Token missing" });
    }

    const token = authHeader.split(" ")[1];

    // verify token
    const { data: userData, error: authError } =
      await supabase.auth.getUser(token);

    if (authError || !userData?.user) {
      return res.status(401).json({ error: "Invalid token" });
    }

    const user = userData.user;

    // fetch profile
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("name, role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !profile) {
      console.error("Profile error:", profileError);

      return res.status(404).json({
        error: "User profile not found",
      });
    }

    // attach user
    req.user = {
      id: user.id,
      email: user.email,
      name: profile.name,
      role: profile.role,
    };

    next();

  } catch (err) {
    console.error("Auth middleware error:", err);

    res.status(500).json({
      error: "Authentication failed",
    });
  }
};

export default authMiddleware;