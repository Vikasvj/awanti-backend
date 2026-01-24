
import dotenv from "dotenv";
dotenv.config();
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/staffAuth.js';
import ticket from './routes/tickets.js';
import auth from './routes/authMe.js';
import products from "./routes/products.js";
import amcRoutes from "./routes/amc.js";
import users from "./routes/users.js";




const app = express();

app.use(cors({
  credentials: true,
  origin: 'http://localhost:5173'
}));
app.use(cookieParser());
app.use(express.json());

app.use("/staff", authRoutes);
app.use("/ticket", ticket);
app.use("/api", auth);
app.use("/products", products);
app.use("/amc", amcRoutes);
app.use("/users", users);


app.get("/", (req, res) => {
  res.send("Server is running  gdgrgr fvdf🚀");
});



app.listen(process.env.PORT||5000, (err) => {
    if(err) return console.log(err);
    console.log(`Server is running on port ${process.env.PORT}`);
});