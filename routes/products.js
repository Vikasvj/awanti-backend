import express from "express";
import { upload } from "../middlewares/upload.js";
import { supabaseAdmin } from "../supabaseAdmin.js";
import authMiddleware from "../middlewares/authMiddleware.js";
import  requireRole  from "../middlewares/requireRole.js";

const router = express.Router();


router.post(
  "/add",
  authMiddleware,
  requireRole("admin"),

  upload.array("images", 2),

  async (req, res) => {
    try {
      const { name, price, description } = req.body;
      const files = req.files;

      if (!name || !price || !description) {
        return res.status(400).json({ error: "Missing fields" });
      }

      if (!files || files.length === 0) {
        return res.status(400).json({ error: "Images required" });
      }

      const imageUrls = [];

      // Upload to Supabase Storage
      for (const file of files) {
        const fileName = `Products/${Date.now()}-${file.originalname}`;

        const { error } = await supabaseAdmin.storage
          .from("Products")
          .upload(fileName, file.buffer, {
            contentType: file.mimetype,
          });

        if (error) throw error;

        const { data } = supabaseAdmin.storage
          .from("Products")
          .getPublicUrl(fileName);

        imageUrls.push(data.publicUrl);
      }

      // Save in DB
      const { data, error } = await supabaseAdmin
        .from("products")
        .insert({
          name,
          price,
          description,
          images: imageUrls, // array
        })
        .select()
        .single();

      if (error) throw error;

      res.json({
        message: "Product added",
        data,
      });

    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Server error" });
    }
  }
);

/* ===========================
   GET ALL PRODUCTS
=========================== */
router.get("/", authMiddleware,requireRole("admin")||requireRole("staff"),async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    console.log('====================================');
    console.log(data);
    console.log('====================================');
    res.json(data);

  } catch {
    res.status(500).json({ error: "Server error" });
  }
});

/* ===========================
   UPDATE PRODUCT
=========================== */
router.put(
  "/:id",
  authMiddleware,
  requireRole("admin"),

  async (req, res) => {
    try {

      const { name, price, description } = req.body;
      const { id } = req.params;

      const { error } = await supabaseAdmin
        .from("products")
        .update({
          name,
          price,
          description,
        })
        .eq("id", id);

      if (error) throw error;

      res.json({ message: "Updated" });

    } catch {
      res.status(500).json({ error: "Update failed" });
    }
  }
);

/* ===========================
   DELETE PRODUCT
=========================== */
router.delete(
  "/delete/:id",
  authMiddleware,
  requireRole("admin"),

  async (req, res) => {
    try {

      const { id } = req.params;

      // Get images first
      const { data } = await supabaseAdmin
        .from("products")
        .select("images")
        .eq("id", id)
        .single();

      if (!data) return res.status(404).json({ error: "Not found" });

      // Remove images from storage
      const files = data.images.map(url =>
        url.split("/products/")[1]
      );

      await supabaseAdmin.storage
        .from("Products")
        .remove(files);

      // Delete record
      await supabaseAdmin
        .from("products")
        .delete()
        .eq("id", id);

      res.json({ message: "Deleted" });

    } catch {
      res.status(500).json({ error: "Delete failed" });
    }
  }
);

export default router;
