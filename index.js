import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDB, getDB } from "./src/config/db.js";
import authRoutes from "./src/modules/auth/auth.routes.js";
import doctorRoutes from "./src/modules/doctors/doctors.routes.js";
import departmentRoutes from "./src/modules/departments/departments.routes.js";

const app = express();

app.use(
  cors({
    origin: [process.env.CLIENT_URL, "http://localhost:3000"],
    credentials: true,
  })
);
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "CareSync API is running" });
});

app.use("/api/auth", authRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/departments", departmentRoutes);

const port = process.env.PORT || 5000;

connectDB()
  .then(async () => {
    await getDB().collection("users").createIndex({ email: 1 }, { unique: true });
    app.listen(port, () => console.log(`Server running on port ${port}`));
  })
  .catch((err) => {
    console.error("MongoDB connection failed:", err.message);
  });

export default app;