import express from "express";
import { supabase } from "../supabase.js";
import { supabaseAdmin } from "../supabaseAdmin.js";
import requireRole from "../middlewares/requireRole.js";
import authMiddleware from "../middlewares/authMiddleware.js";
const router = express.Router();


router.post(
  "/create",
  authMiddleware,

  async (req, res) => {
    try {
      const { customer_name, phone, address, product_type, issue } = req.body;

      const userId = req.user.id;
console.log('====================================');
console.log("USER ID ===>", userId);
console.log('====================================');
      /* =========================
         1. Find Active AMC
      ========================= */

      const { data: amc } = await supabaseAdmin
        .from("amc_contracts")
        .select("*")
        .eq("user_id", userId)
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      // console.log("FOUND AMC ===>", amc);
      console.log('====================================');
      console.log("AMC ID ===>", amc.id);
      console.log('====================================');

      /* =========================
         2. Create Ticket
      ========================= */

      const { data: ticket, error } = await supabaseAdmin
        .from("tickets")
        .insert({
          customer_name,
          phone,
          address,
          product_type,
          issue,
          user_id: userId, 
          // 👇 MAIN LINE
          amc_id: amc ? amc.id : null,
        })
        .select()
        .single();

      if (error) {
        console.log("TICKET ERROR ===>", error);
        return res.status(400).json({ error: error.message });
      }

      /* =========================
         3. Update AMC
      ========================= */

      if (amc) {
        await supabaseAdmin
          .from("amc_contracts")
          .update({
            used_visits: amc.used_visits + 1,
          })
          .eq("id", amc.id);
      }

      res.json({
        message: "Ticket created",
        amc_used: !!amc,
        ticket,
      });
    } catch (err) {
      console.log("SERVER ERROR ===>", err);

      res.status(500).json({ error: "Server error" });
    }
  }
);

// GET ALL TICKETS (ADMIN ONLY)
router.get( "/all",authMiddleware,requireRole("admin"),async (req, res) => {
    try {
      const { data, error } = await supabaseAdmin
        .from("tickets")
        .select(`*,profiles ( name,email),
          amc_contracts (
            id,
            total_visits,
            used_visits
          )
        `)
        .order("created_at", { ascending: false });

      if (error) {
        console.log("FETCH ERROR ===>", error);
        return res.status(400).json({ error: error.message });
      }

      console.log('====================================');
      console.log(data);
      console.log('====================================');

      res.json(data);

    } catch (err) {
      console.log("SERVER ERROR ===>", err);

      res.status(500).json({ error: "Server error" });
    }
  }
);


// delete ticket permanently
router.delete("/:ticketId", requireRole("admin"), async (req, res) => {
  const { ticketId } = req.params;
  const { error } = await supabase.from("tickets").delete().eq("id", ticketId);

  if (error) {
    return res.status(500).json({ message: error.message });
  }

  res.json({
    message: "Ticket and all related logs deleted permanently",
  });
});

export default router;
