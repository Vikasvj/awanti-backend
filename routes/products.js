import express from "express";
import { v4 as uuidv4 } from "uuid";

import { supabase } from "../supabase.js";
import authMiddleware from "../middlewares/adminMiddleware.js";
import adminMiddleware from "../middlewares/adminMiddleware.js";
import { upload } from "../middlewares/uploadMiddleware.js";
const router = express.Router();


router.post(
  "/products",
  authMiddleware,    // 🔐 logged in?
  adminMiddleware,   // 🛑 admin?
  async (req, res) => {
    // yahan sirf ADMIN aa sakta hai
    res.json({ message: "Product added successfully" });
  }
);
    


export default router;
