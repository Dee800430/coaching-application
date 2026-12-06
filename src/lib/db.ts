import { MongoClient, Db } from "mongodb";

const uri = process.env.MONGODB_URI || "mongodb://localhost:27017";
const options = {};
let client: MongoClient;
let clientPromise: Promise<MongoClient>;

declare global { var _mongoClientPromise: Promise<MongoClient> | undefined; }

if (!process.env.MONGODB_URI) console.warn("MONGODB_URI is not set; using mongodb://localhost:27017");
if (process.env.NODE_ENV === "development") {
  if (!global._mongoClientPromise) {
    client = new MongoClient(uri, options);
    global._mongoClientPromise = client.connect();
  }
  clientPromise = global._mongoClientPromise;
} else {
  client = new MongoClient(uri, options);
  clientPromise = client.connect();
}

export async function getDb(): Promise<Db> {
  const connected = await clientPromise;
  const db = connected.db(process.env.MONGODB_DB || "coaching_management");
  await Promise.all([
    db.collection("students").createIndex({ cardCode: 1 }, { unique: true }),
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db.collection("attendance").createIndex({ studentId: 1, date: 1 }, { unique: true }),
    db.collection("payments").createIndex({ receiptNo: 1 }, { unique: true }),
    db.collection("payments").createIndex({ studentId: 1, paidAt: -1 }),
    db.collection("teachers").createIndex({ email: 1 }, { unique: true }),
    db.collection("teacher_payments").createIndex({ receiptNo: 1 }, { unique: true }),
    db.collection("teacher_payments").createIndex({ teacherId: 1, paidAt: -1 })
  ]);
  return db;
}
