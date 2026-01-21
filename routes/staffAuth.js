import express from "express";
import { supabase } from '../supabase.js';
const router = express.Router();

// route for creating staff
router.post("/create", async (req, res) => {
  const { name, phone, address, adhar_card, experience_year } = req.body;

  const { data, error } = await supabase
    .from("staff")
    .insert([{ name, phone, address, adhar_card, experience_year }])
    .select()
    .single();

  if (error) return res.status(400).json({ error: error.message });

  res.json(data);
});

// route for updating staff
router.put("/edit/:id", async (req, res) => {
  const { id } = req.params;
  const { name, phone, address, adhar_card, experience_year } = req.body;

  const { data, error } = await supabase
    .from("staff")
    .update({ name, phone, address, adhar_card, experience_year })
    .eq("id", id)
    .select()
    .single();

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
