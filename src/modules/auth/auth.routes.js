import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";
import { verifyToken } from "../../middleware/auth.js";

const router = Router();

// কমপক্ষে ৬ অক্ষর, ১টা uppercase, ১টা lowercase
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z]).{6,}$/;
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const signToken = (user) =>
  jwt.sign(
    {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

// password বাদ দিয়ে user পাঠানোর জন্য
const safeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  image: user.image || "",
  phone: user.phone || "",
  bio: user.bio || "",
  status: user.status,
});

// ---------- REGISTER ----------
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role, image } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Invalid email address" });
    }
    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        message: "Password must be at least 6 characters with one uppercase and one lowercase letter",
      });
    }

    // শুধু user (patient) বা operator (doctor), admin register করা যাবে না
    const safeRole = role === "operator" ? "operator" : "user";

    const users = getDB().collection("users");
    const normalizedEmail = email.toLowerCase().trim();

    const exists = await users.findOne({ email: normalizedEmail });
    if (exists) {
      return res.status(409).json({ message: "An account with this email already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const newUser = {
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: safeRole,
      image: image || "",
      phone: "",
      bio: "",
      status: "active",
      createdAt: new Date(),
    };

    const result = await users.insertOne(newUser);
    newUser._id = result.insertedId;

    res.status(201).json({
      message: "Registration successful",
      token: signToken(newUser),
      user: safeUser(newUser),
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------- LOGIN ----------
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const users = getDB().collection("users");
    const user = await users.findOne({ email: email.toLowerCase().trim() });

    if (!user || !user.passwordHash) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (user.status === "suspended") {
      return res.status(403).json({ message: "Your account has been suspended" });
    }

    res.json({
      message: "Login successful",
      token: signToken(user),
      user: safeUser(user),
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------- ME (reload-এ login টিকিয়ে রাখার জন্য) ----------
router.get("/me", verifyToken, async (req, res) => {
  try {
    const user = await getDB()
      .collection("users")
      .findOne({ _id: new ObjectId(req.user.id) });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    if (user.status === "suspended") {
      return res.status(403).json({ message: "Your account has been suspended" });
    }

    res.json({ user: safeUser(user) });
  } catch (error) {
    console.error("Me error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;