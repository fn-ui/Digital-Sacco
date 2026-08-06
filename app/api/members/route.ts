import { apiFailure, audit, requireSession } from "@/lib/auth";
import { getDb } from "@/lib/database";
import { memberSchema, sequence, serialise } from "@/lib/validation";

export async function GET(request: Request) {
  try { await requireSession(); const db = await getDb(); const q = new URL(request.url).searchParams.get("q")?.trim(); const filter = q ? { $or: [{ fullName: { $regex: q, $options: "i" } }, { memberNumber: { $regex: q, $options: "i" } }, { phone: { $regex: q, $options: "i" } }] } : {}; const members = await db.collection("members").find(filter).sort({ createdAt: -1 }).limit(200).toArray(); return Response.json({ members: serialise(members) }); } catch (error) { return apiFailure(error); }
}

export async function POST(request: Request) {
  try { const user = await requireSession(["admin", "manager", "teller"]); const data = memberSchema.parse(await request.json()); const db = await getDb(); const now = new Date(); const document = { ...data, memberNumber: sequence("MBR"), status: "active", savingsBalance: 0, joinedAt: now, createdAt: now, updatedAt: now, createdBy: user.id }; const result = await db.collection("members").insertOne(document); await audit("create", "member", result.insertedId.toString(), user, { memberNumber: document.memberNumber }); return Response.json({ member: serialise({ ...document, _id: result.insertedId }) }, { status: 201 }); } catch (error) { return apiFailure(error); }
}
