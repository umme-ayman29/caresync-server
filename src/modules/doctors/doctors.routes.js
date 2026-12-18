import { Router } from "express";
import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";

const router = Router();

// search-এ বিশেষ অক্ষর (. * + ? ইত্যাদি) থাকলে regex ভাঙে, তাই escape করা হয়
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// শুধু approved + verified doctor public list-এ দেখাবে
const publicFilter = { verified: true, approvalStatus: "approved" };

// ---------- FEATURED (Home page) ----------
// অবশ্যই "/:id" এর আগে থাকতে হবে, নইলে "featured" কে id ভাবা হবে
router.get("/featured", async (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 6, 1), 12);

    const doctors = await getDB()
      .collection("doctors")
      .find(publicFilter)
      .sort({ rating: -1, reviewCount: -1 })
      .limit(limit)
      .toArray();

    res.json({ doctors });
  } catch (error) {
    console.error("Featured doctors error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------- LOCATIONS (filter dropdown-এর জন্য) ----------
router.get("/locations", async (req, res) => {
  try {
    const locations = await getDB().collection("doctors").distinct("location", publicFilter);
    res.json({ locations: locations.sort() });
  } catch (error) {
    console.error("Locations error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------- ALL DOCTORS: compound filter + sort + pagination ----------
// GET /api/doctors?search=&department=&location=&minFee=&maxFee=&sort=&page=&limit=
router.get("/", async (req, res) => {
  try {
    const { search, department, location, minFee, maxFee, sort = "rating" } = req.query;

    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 8, 1), 50);

    const query = { ...publicFilter };

    // ১. search: নাম, specialty, clinic বা location-এ খোঁজা
    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), "i");
      query.$or = [
        { name: regex },
        { specialty: regex },
        { clinic: regex },
        { location: regex },
      ];
    }

    // ২. department filter
    if (department && department !== "all") {
      query.specialty = department;
    }

    // ৩. location filter
    if (location && location !== "all") {
      query.location = new RegExp(`^${escapeRegex(location.trim())}$`, "i");
    }

    // ৪. fee range (min / max)
    const feeRange = {};
    if (minFee !== undefined && minFee !== "" && !isNaN(minFee)) feeRange.$gte = Number(minFee);
    if (maxFee !== undefined && maxFee !== "" && !isNaN(maxFee)) feeRange.$lte = Number(maxFee);
    if (Object.keys(feeRange).length) query.fee = feeRange;

    // ৫. sorting (_id দিয়ে tie-break, যাতে page বদলালে order এলোমেলো না হয়)
    const sortOptions = {
      rating: { rating: -1, reviewCount: -1, _id: 1 },
      fee_asc: { fee: 1, _id: 1 },
      fee_desc: { fee: -1, _id: 1 },
      experience: { experience: -1, _id: 1 },
    };
    const sortBy = sortOptions[sort] || sortOptions.rating;

    const col = getDB().collection("doctors");

    // ৬. server-side pagination: .skip() ও .limit()
    const [total, doctors] = await Promise.all([
      col.countDocuments(query),
      col
        .find(query)
        .sort(sortBy)
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray(),
    ]);

    res.json({
      doctors,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error("Doctors list error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------- SINGLE DOCTOR ----------
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid doctor id" });
    }

    const doctor = await getDB()
      .collection("doctors")
      .findOne({ _id: new ObjectId(id), ...publicFilter });

    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    res.json({ doctor });
  } catch (error) {
    console.error("Doctor details error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;