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

      const { error: staffError } = await supabaseAdmin
        .from("staff")
        .insert({
          id: userId,
          name,
          contact,
          address,
          adhar_card,
          experience_year,
        });

      if (staffError) {

        // Rollback both
        await supabaseAdmin
          .from("profiles")
          .delete()
          .eq("id", userId);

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


// route for updating staff
router.put("/edit/:id", async (req, res) => {
  const { id } = req.params;
  const { name, phone, address, adhar_card, experience_year } = req.body;

  const { data, error } = await supabase
    .from("staff")
    .update({ name, phone, address, adhar_card, experience_year })
    .eq("id", id)
    .select()
    .maybeSingle();

  if (error) return res.status(400).json({ error: error.message });

  res.json(data);
});

router.delete("/delete/:id", async (req, res) => {
  const { id } = req.params;

  const { error } = await supabase.from("staff").delete().eq("id", id);

  if (error) return res.status(400).json({ error: error.message });

  res.json({ message: "Deleted successfully" });
});

export default router;
