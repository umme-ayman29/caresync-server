import { MongoClient, ServerApiVersion } from "mongodb";

const client = new MongoClient(process.env.MONGODB_URI, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: false,
    deprecationErrors: true,
  },
});

let db;

export const connectDB = async () => {
  if (db) return db;
  await client.connect();
  db = client.db("caresync");
  console.log("MongoDB connected");
  return db;
};

export const getDB = () => {
  if (!db) throw new Error("Database not connected");
  return db;
};