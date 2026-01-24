import express from "express";
import  authMiddleware  from "../middlewares/authMiddleware.js";
const router = express.Router();


// route for authCOntext to verify that user is loggedin and to set acceess_token and refresh_token
router.get("/auth/me", authMiddleware, (req, res) => {
  res.json({
    id: req.user.id,
    email: req.user.email,
    name: req.user.name,
    role: req.user.role,
  });
});


export default router;