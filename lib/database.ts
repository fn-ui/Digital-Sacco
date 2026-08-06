import { MongoClient, ServerApiVersion, type Db } from "mongodb";

const uri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB || "saccoflow";

declare global {
  var saccoMongoClient: Promise<MongoClient> | undefined;
  var saccoIndexesReady: Promise<void> | undefined;
}

function clientPromise() {
  if (!uri) throw new Error("MONGODB_URI is not configured");
  if (!global.saccoMongoClient) {
    const client = new MongoClient(uri, {
      serverApi: { version: ServerApiVersion.v1, strict: true, deprecationErrors: true },
      maxPoolSize: 20,
      minPoolSize: 1,
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      retryWrites: true,
    });
    global.saccoMongoClient = client.connect();
  }
  return global.saccoMongoClient;
}

export async function getDb(): Promise<Db> {
  const db = (await clientPromise()).db(databaseName);
  if (!global.saccoIndexesReady) {
    global.saccoIndexesReady = Promise.all([
      db.collection("users").createIndex({ email: 1 }, { unique: true }),
      db.collection("members").createIndex({ memberNumber: 1 }, { unique: true }),
      db.collection("members").createIndex({ nationalId: 1 }, { unique: true }),
      db.collection("members").createIndex({ phone: 1 }, { unique: true }),
      db.collection("members").createIndex({ fullName: "text", phone: "text", nationalId: "text" }),
      db.collection("loans").createIndex({ loanNumber: 1 }, { unique: true }),
      db.collection("loans").createIndex({ memberId: 1, status: 1 }),
      db.collection("repayments").createIndex({ loanId: 1, paidAt: -1 }),
      db.collection("savings").createIndex({ memberId: 1, postedAt: -1 }),
      db.collection("auditLogs").createIndex({ createdAt: -1 }),
      db.collection("loginAttempts").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      db.collection("accessRequests").createIndex({ status: 1, createdAt: -1 }),
      db.collection("accessRequests").createIndex({ email: 1, type: 1, status: 1 }),
    ]).then(() => undefined);
  }
  await global.saccoIndexesReady;
  return db;
}

export async function getMongoClient() {
  return clientPromise();
}
