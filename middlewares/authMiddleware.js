// middleware/requireAuth.js
import {supabase} from "../supabase";

 const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const token = authHeader.split(" ")[1];

    // 🔹 VERIFY JWT
    const { data: userData, error: authError } =
      await supabase.auth.getUser(token);

    if (authError || !userData?.user) {
      return res.status(401).json({ error: "Invalid token" });
    }

    const user = userData.user;

    // 🔹 FETCH ROLE FROM DB (SOURCE OF TRUTH)
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("name, role")
      .eq("id", user.id)
      .single();

    if (profileError) {
      return res.status(403).json({ error: "Profile not found" });
    }

    // 🔹 ATTACH VERIFIED USER
    req.user = {
      id: user.id,
      email: user.email,
      name: profile.name,
      role: profile.role,
    };

    next();
  } catch (err) {
    console.error("Auth middleware error:", err);
    return res.status(500).json({ error: "Server error" });
  }
};

export default authMiddleware;