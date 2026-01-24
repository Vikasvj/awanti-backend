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

    const {
      user_id,
      product_type, // 👈 frontend se aata hai
      total_visits,
      start_date,
      end_date,
      address,
    } = req.body;

    console.log("AMC BODY ===>", req.body);

    try {

      // validation
      if (
        !user_id ||
        !product_type ||
        !total_visits ||
        !start_date ||
        !end_date ||
        !address
      ) {
        return res.status(400).json({
          error: "All fields are required",
        });
      }

      // check existing AMC
      const { data: existing, error: findErr } =
        await supabaseAdmin
          .from("amc_contracts")
          .select("*")
          .eq("user_id", user_id)
          .eq("product_name", product_type)
          .eq("status", "active")
          .maybeSingle(); // 👈 important

      if (findErr) {
        console.log("FIND ERROR:", findErr);
      }

      if (existing) {
        return res.status(400).json({
          error: "AMC already exists for this product",
        });
      }

      // insert
      const { data, error } = await supabaseAdmin
        .from("amc_contracts")
        .insert({
          user_id,

          product_name: product_type, // 👈 mapping
          address,

          total_visits: Number(total_visits),
          used_visits: 0,

          start_date,
          end_date,

          status: "active",
        })
        .select()
        .single();

      console.log("AMC DATA ===>", data);
      console.log("AMC ERROR ===>", error);

      if (error) {
        console.log("SUPABASE ERROR ===>", error);

        return res.status(400).json({
          error: error.message,
        });
      }

      res.json({
        message: "AMC contract created successfully",
        data,
      });

    } catch (err) {
      console.error("AMC CREATE ERROR:", err);

      res.status(500).json({
        error: "Server error",
      });
    }
  }
);


export default router;