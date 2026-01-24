import express from "express";
import { supabase } from "../supabase.js";
const router = express.Router();
import authMiddleware from "../middlewares/authMiddleware.js";
import requireRole from "../middlewares/requireRole.js";
import { supabaseAdmin } from "../supabaseAdmin.js";

// route for creating staff
router.post(
  "/create-staff",
  authMiddleware,
  requireRole("admin"),

  async (req, res) => {
    try {
      const {
        email,
        password,
        name,
        contact,
        address,
        adhar_card,
        experience_year,
      } = req.body;

      if (!email || !password || !name) {
        return res.status(400).json({
          error: "Required fields missing",
        });
      }

      const { data: existingUser } = await supabaseAdmin
        .from("profiles")
        .select("id")
        .eq("email", email)
        .maybeSingle();

      if (existingUser) {
        return res.status(400).json({
          error: "Email already registered",
        });
      }

      /* ======================
         1️⃣ Create Auth User
      ====================== */

      const { data: authData, error: authError } =
        await supabaseAdmin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
        });

      if (authError) {
        return res.status(400).json({
          error: authError.message,
        });
      }

      const userId = authData.user.id;

      /* ======================
         2️⃣ Insert Profile
      ====================== */

      const { error: profileError } = await supabaseAdmin
        .from("profiles")
        .insert({
          email,
          id: userId,
          name,
          contact,
          role: "staff",
        });

      if (profileError) {
        // Rollback auth user
        await supabaseAdmin.auth.admin.deleteUser(userId);

        return res.status(400).json({
          error: "Profile insert failed: " + profileError.message,
        });
      }

      /* ======================
         3️⃣ Insert Staff
      ====================== */

      const { error: staffError } = await supabaseAdmin.from("staff").insert({
        id: userId,
        name,
        contact,
        address,
        adhar_card,
        experience_year,
      });

      if (staffError) {
        // Rollback both
        await supabaseAdmin.from("profiles").delete().eq("id", userId);

        await supabaseAdmin.auth.admin.deleteUser(userId);

        return res.status(400).json({
          error: "Staff insert failed: " + staffError.message,
        });
      }

      /* ======================
         DONE
      ====================== */

      res.json({
        message: "✅ Staff created successfully",
      });
    } catch (err) {
      console.error("Create staff error:", err);

      res.status(500).json({
        error: "Server error",
      });
    }
  }
);

// getting all staff
router.get(
  "/all",
  authMiddleware,
  requireRole("admin"),

  async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from("profiles")
        .select(
          `
    id,
    name,
    email,
    contact,
    role,

    staff!fk_staff_profile (
      address,
      adhar_card,
      experience_year,
      created_at
    )
  `
        )
        .eq("role", "staff");

      console.log(data);

      if (error) throw error;

      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// UPDATE STAFF
router.put("/:id", authMiddleware, requireRole("admin"), async (req, res) => {
  try {
    const { id } = req.params;

    const { name, contact, address, experience_year } = req.body;

    /* Update profile */
    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .update({
        name,
        contact,
      })
      .eq("id", id);

    if (profileError) {
      return res.status(400).json({
        error: profileError.message,
      });
    }

    /* Update staff */
    const { error: staffError } = await supabaseAdmin
      .from("staff")
      .update({
        address,
        experience_year,
      })
      .eq("id", id);

    if (staffError) {
      return res.status(400).json({
        error: staffError.message,
      });
    }

    res.json({
      message: "✅ Staff updated",
    });
  } catch (err) {
    console.log("Update error", err);

    res.status(500).json({
      error: "Server error",
    });
  }
});





// DELETE STAFF
router.delete( "/:id",authMiddleware,requireRole("admin"),async (req, res) => {
    try {
      const { id } = req.params;

      // Delete from auth
      await supabaseAdmin.auth.admin.deleteUser(id);

      // Profile + staff cascade se delete ho jayega

      res.json({
        message: "✅ Staff deleted",
      });
    } catch (err) {
      console.log("Delete error", err);

      res.status(500).json({
        error: "Delete failed",
      });
    }
  }
);

export default router;
