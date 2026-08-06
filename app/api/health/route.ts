import { getDb } from "@/lib/database";
export async function GET() { try { await getDb().then((db) => db.command({ ping: 1 })); return Response.json({ status: "healthy", database: "connected", timestamp: new Date().toISOString() }); } catch { return Response.json({ status: "unhealthy", database: "disconnected" }, { status: 503 }); } }
