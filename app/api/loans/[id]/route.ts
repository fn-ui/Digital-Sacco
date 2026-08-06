import { ObjectId } from "mongodb";
import { z } from "zod";
import { apiFailure, audit, requireSession } from "@/lib/auth";
import { getDb } from "@/lib/database";

const decisionSchema = z.object({ status: z.enum(["approved", "rejected", "watchlist"]), note: z.string().trim().max(300).optional().default("") });
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try { const user = await requireSession(["admin", "manager"]); const { id } = await context.params; const data = decisionSchema.parse(await request.json()); const db = await getDb(); const now = new Date(); const update: Record<string, unknown> = { status: data.status, decisionNote: data.note, decidedAt: now, decidedBy: user.id, updatedAt: now }; if (data.status === "approved") { update.disbursedAt = now; update.dueDate = new Date(now.getTime() + 30 * 86400000); } const result = await db.collection("loans").findOneAndUpdate({ _id: new ObjectId(id), status: { $in: ["pending", "review", "watchlist"] } }, { $set: update }, { returnDocument: "after" }); if (!result) return Response.json({ error: "Loan not found or already decided" }, { status: 404 }); await audit("decision", "loan", id, user, { status: data.status }); return Response.json({ loan: JSON.parse(JSON.stringify(result)) }); } catch (error) { return apiFailure(error); }
}
