import { Router } from "express";
import { getDB } from "../../config/db.js";

const router = Router();

// GET /api/departments : প্রতিটা department + কতজন verified doctor আছে
router.get("/", async (req, res) => {
  try {
    const db = getDB();

    const departments = await db.collection("departments").find().sort({ name: 1 }).toArray();

    // aggregation দিয়ে department-wise doctor সংখ্যা
    const counts = await db
      .collection("doctors")
      .aggregate([
        { $match: { verified: true, approvalStatus: "approved" } },
        { $group: { _id: "$specialty", doctorCount: { $sum: 1 } } },
      ])
      .toArray();

    const countMap = Object.fromEntries(counts.map((c) => [c._id, c.doctorCount]));

    res.json({
      departments: departments.map((d) => ({
        ...d,
        doctorCount: countMap[d.name] || 0,
      })),
    });
  } catch (error) {
    console.error("Departments error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;