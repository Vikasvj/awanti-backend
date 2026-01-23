import express from "express";
import authMiddleware from "../middlewares/authMiddleware.js";
import requireRole from "../middlewares/requireRole.js";
import { supabaseAdmin } from "../supabaseAdmin.js";

const router = express.Router();

router.post(
  "/create",
  authMiddleware,
  requireRole("admin"),

  async (req, res) => {

    try {

      const {
        customer_name,
        email,
        phone,
        address,
        product_name,
        start_date,
        total_visits,
      } = req.body;

      if (!customer_name || !start_date) {
        return res.status(400).json({
          error: "Required fields missing",
        });
      }

      // Calculate end date (1 year)
      const end_date = new Date(start_date);
      end_date.setFullYear(end_date.getFullYear() + 1);

      const { data, error } = await supabaseAdmin
        .from("amc_contracts")
        .insert({
          customer_name,
          email,
          phone,
          address,
          product_name,
          start_date,
          end_date,
          total_visits,
        })
        .select()
        .single();

      if (error) throw error;

      res.json({
        message: "✅ AMC Created",
        data,
      });

    } catch (err) {

      console.error(err);

      res.status(500).json({
        error: "Server error",
      });
    }
  }
);


/* ===========================
   GET ALL AMC (Admin)
=========================== */
router.get(
  "/",
  authMiddleware,
  requireRole("admin"),

  async (req, res) => {

    try {

      const { data, error } = await supabaseAdmin
        .from("amc_contracts")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      res.json(data);

    } catch {

      res.status(500).json({
        error: "Server error",
      });
    }
  }
);


/* ===========================
   GET ACTIVE AMC (For Ticket Form)
=========================== */
router.get(
  "/active",
  authMiddleware,

  async (req, res) => {

    try {

      const { data, error } = await supabaseAdmin
        .from("amc_contracts")
        .select("id, customer_name, product_name, used_visits, total_visits")
        .eq("status", "active");

      if (error) throw error;

      res.json(data);

    } catch {

      res.status(500).json({
        error: "Server error",
      });
    }
  }
);


/* ===========================
   CANCEL AMC
=========================== */
router.put(
  "/cancel/:id",
  authMiddleware,
  requireRole("admin"),

  async (req, res) => {

    try {

      const { id } = req.params;

      await supabaseAdmin
        .from("amc_contracts")
        .update({ status: "cancelled" })
        .eq("id", id);

      res.json({
        message: "AMC Cancelled",
      });

    } catch {

      res.status(500).json({
        error: "Server error",
      });
    }
  }
);

export default router;
