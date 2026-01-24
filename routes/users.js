import authMiddleware from "../middlewares/authMiddleware.js";
import requireRole from "../middlewares/requireRole.js";
import { supabaseAdmin } from "../supabaseAdmin.js";
import express from "express";
const router= express.Router();
router.get(
  "/find",
  authMiddleware,
  requireRole("admin","staff"),

  async (req,res)=>{

    const { contact, email } = req.query;

    //agae dono empty ho tu error dedo
    if(!contact && !email){
      return res.status(400).json({error:"Phone or email required"});
    }

    let q = supabaseAdmin
      .from("profiles")
      .select("id,name,email,contact");

    if(contact) q = q.eq("contact",contact);
    if(email) q = q.eq("email",email);

    const {data,error} = await q.single();

    if(error || !data){
      return res.status(404).json({error:"User not found"});
    }

    res.json(data);
  }
);

export default router;