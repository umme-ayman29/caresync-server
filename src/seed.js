import "dotenv/config";
import bcrypt from "bcryptjs";
import { connectDB, getDB } from "./config/db.js";

const departments = [
  { name: "Cardiology", icon: "HeartPulse", description: "Heart and blood vessel care, from hypertension to cardiac rehabilitation." },
  { name: "Neurology", icon: "Brain", description: "Diagnosis and treatment of brain, spine and nerve disorders." },
  { name: "Pediatrics", icon: "Baby", description: "Complete healthcare for infants, children and adolescents." },
  { name: "Dermatology", icon: "Sparkles", description: "Skin, hair and nail conditions, including allergies and acne." },
  { name: "Orthopedics", icon: "Bone", description: "Bone, joint and muscle care, sports injuries and surgery." },
  { name: "General Medicine", icon: "Stethoscope", description: "First-line consultation for fever, infections and chronic conditions." },
];

const doctors = [
  // Cardiology
  { name: "Dr. Rafiqul Islam", email: "doctor@caresync.com", img: "men/32", specialty: "Cardiology", location: "Dhaka", clinic: "Dhanmondi Heart & Vascular Center", fee: 1500, experience: 18, regNumber: "BMDC-A-48213", rating: 4.9, reviewCount: 312, bio: "Senior consultant cardiologist focused on hypertension, heart failure and preventive cardiology." },
  { name: "Dr. Nusrat Jahan", email: "nusrat.jahan@caresync.com", img: "women/44", specialty: "Cardiology", location: "Chattogram", clinic: "Port City Cardiac Care", fee: 1200, experience: 11, regNumber: "BMDC-A-52641", rating: 4.7, reviewCount: 187, bio: "Interventional cardiologist with special interest in coronary artery disease and ECG interpretation." },
  // Neurology
  { name: "Dr. Tanvir Ahmed", email: "tanvir.ahmed@caresync.com", img: "men/45", specialty: "Neurology", location: "Dhaka", clinic: "Gulshan Neuro Clinic", fee: 1800, experience: 15, regNumber: "BMDC-A-41876", rating: 4.8, reviewCount: 264, bio: "Neurologist treating migraine, epilepsy, stroke recovery and movement disorders." },
  { name: "Dr. Farzana Rahman", email: "farzana.rahman@caresync.com", img: "women/68", specialty: "Neurology", location: "Sylhet", clinic: "Surma Neuroscience Center", fee: 1400, experience: 9, regNumber: "BMDC-A-60392", rating: 4.6, reviewCount: 121, bio: "Specialist in headache disorders, neuropathy and sleep-related neurological problems." },
  // Pediatrics
  { name: "Dr. Shamima Akter", email: "shamima.akter@caresync.com", img: "women/21", specialty: "Pediatrics", location: "Dhaka", clinic: "Mirpur Child Care Hospital", fee: 900, experience: 14, regNumber: "BMDC-A-44127", rating: 4.9, reviewCount: 428, bio: "Pediatrician caring for newborns and children, with expertise in vaccination and growth monitoring." },
  { name: "Dr. Mahmudul Hasan", email: "mahmudul.hasan@caresync.com", img: "men/52", specialty: "Pediatrics", location: "Rajshahi", clinic: "Padma Children's Clinic", fee: 800, experience: 8, regNumber: "BMDC-A-62784", rating: 4.5, reviewCount: 96, bio: "Child health specialist for respiratory infections, nutrition and developmental concerns." },
  // Dermatology
  { name: "Dr. Sadia Karim", email: "sadia.karim@caresync.com", img: "women/33", specialty: "Dermatology", location: "Dhaka", clinic: "Banani Skin & Laser Clinic", fee: 1300, experience: 12, regNumber: "BMDC-A-47590", rating: 4.8, reviewCount: 233, bio: "Dermatologist treating acne, eczema, pigmentation, hair loss and allergic skin conditions." },
  { name: "Dr. Imran Hossain", email: "imran.hossain@caresync.com", img: "men/64", specialty: "Dermatology", location: "Khulna", clinic: "Rupsha Skin Care Center", fee: 1000, experience: 7, regNumber: "BMDC-A-63915", rating: 4.4, reviewCount: 78, bio: "Skin specialist for fungal infections, psoriasis and general dermatology." },
  // Orthopedics
  { name: "Dr. Kamrul Hasan", email: "kamrul.hasan@caresync.com", img: "men/75", specialty: "Orthopedics", location: "Dhaka", clinic: "Uttara Bone & Joint Hospital", fee: 1600, experience: 20, regNumber: "BMDC-A-38264", rating: 4.9, reviewCount: 356, bio: "Orthopedic surgeon with expertise in joint replacement, fractures and sports injuries." },
  { name: "Dr. Tasnim Sultana", email: "tasnim.sultana@caresync.com", img: "women/57", specialty: "Orthopedics", location: "Chattogram", clinic: "Agrabad Ortho & Spine Center", fee: 1250, experience: 10, regNumber: "BMDC-A-56048", rating: 4.6, reviewCount: 142, bio: "Specialist in back pain, arthritis management and physiotherapy-guided rehabilitation." },
  // General Medicine
  { name: "Dr. Abdul Karim", email: "abdul.karim@caresync.com", img: "men/18", specialty: "General Medicine", location: "Dhaka", clinic: "Mohakhali General Health Center", fee: 700, experience: 16, regNumber: "BMDC-A-42750", rating: 4.7, reviewCount: 389, bio: "Physician managing diabetes, thyroid disorders, fever, infections and routine health check-ups." },
  { name: "Dr. Rumana Parvin", email: "rumana.parvin@caresync.com", img: "women/79", specialty: "General Medicine", location: "Sylhet", clinic: "Zindabazar Family Clinic", fee: 600, experience: 6, regNumber: "BMDC-A-66231", rating: 4.5, reviewCount: 104, bio: "Family physician offering primary care, chronic disease follow-up and preventive screening." },
];

const run = async () => {
  await connectDB();
  const db = getDB();
  const users = db.collection("users");
  const depts = db.collection("departments");
  const docs = db.collection("doctors");

  await users.createIndex({ email: 1 }, { unique: true });
  await docs.createIndex({ userId: 1 }, { unique: true });
  await depts.createIndex({ name: 1 }, { unique: true });

  // Admin
  await users.updateOne(
    { email: "admin@caresync.com" },
    {
      $set: {
        name: "CareSync Admin",
        passwordHash: await bcrypt.hash("Admin@1234", 10),
        role: "admin",
        image: "https://randomuser.me/api/portraits/men/10.jpg",
        status: "active",
      },
      $setOnInsert: { phone: "", bio: "Platform administrator", createdAt: new Date() },
    },
    { upsert: true }
  );

  // Demo patient
  await users.updateOne(
    { email: "patient@caresync.com" },
    {
      $set: {
        name: "Ayesha Siddiqua",
        passwordHash: await bcrypt.hash("Patient@1234", 10),
        role: "user",
        image: "https://randomuser.me/api/portraits/women/12.jpg",
        status: "active",
      },
      $setOnInsert: { phone: "01711000000", bio: "", createdAt: new Date() },
    },
    { upsert: true }
  );

  // Departments
  for (const d of departments) {
    await depts.updateOne({ name: d.name }, { $set: d }, { upsert: true });
  }

  // Doctors (user + doctor profile)
  const doctorHash = await bcrypt.hash("Doctor@1234", 10);
  for (const d of doctors) {
    const image = `https://randomuser.me/api/portraits/${d.img}.jpg`;

    const user = await users.findOneAndUpdate(
      { email: d.email },
      {
        $set: { name: d.name, passwordHash: doctorHash, role: "operator", image, status: "active" },
        $setOnInsert: { phone: "", bio: d.bio, createdAt: new Date() },
      },
      { upsert: true, returnDocument: "after" }
    );

    await docs.updateOne(
      { userId: user._id },
      {
        $set: {
          name: d.name,
          email: d.email,
          image,
          specialty: d.specialty,
          location: d.location,
          clinic: d.clinic,
          fee: d.fee,
          experience: d.experience,
          regNumber: d.regNumber,
          licenseDoc: "",
          verified: true,
          approvalStatus: "approved",
          rating: d.rating,
          reviewCount: d.reviewCount,
          bio: d.bio,
        },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true }
    );
  }

  console.log("Seed completed:");
  console.log(`- departments: ${await depts.countDocuments()}`);
  console.log(`- doctors: ${await docs.countDocuments()}`);
  console.log(`- users: ${await users.countDocuments()}`);
  process.exit(0);
};

run().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});