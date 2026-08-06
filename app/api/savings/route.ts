import { ObjectId } from "mongodb";
import { apiFailure, audit, requireSession } from "@/lib/auth";
import { getDb } from "@/lib/database";
import { savingsSchema, sequence, serialise } from "@/lib/validation";

export async function GET() { try { await requireSession(); const db = await getDb(); const items = await db.collection("savings").find().sort({ postedAt: -1 }).limit(200).toArray(); return Response.json({ transactions: serialise(items) }); } catch (error) { return apiFailure(error); } }
export async function POST(request: Request) {
  try { const user = await requireSession(["admin", "manager", "teller"]); const data = savingsSchema.parse(await request.json()); const db = await getDb(); const memberId = new ObjectId(data.memberId); const delta = data.type === "deposit" ? data.amount : -data.amount; const member = await db.collection("members").findOneAndUpdate({ _id: memberId, status: "active", ...(data.type === "withdrawal" ? { savingsBalance: { $gte: data.amount } } : {}) }, { $inc: { savingsBalance: delta }, $set: { updatedAt: new Date() } }, { returnDocument: "after" }); if (!member) return Response.json({ error: "Member not found or insufficient savings balance" }, { status: 400 }); const transaction = { ...data, memberId, transactionNumber: sequence("SAV"), balanceAfter: member.savingsBalance, postedAt: new Date(), postedBy: user.id }; await db.collection("savings").insertOne(transaction); await audit(data.type, "savings", memberId.toString(), user, { amount: data.amount, transactionNumber: transaction.transactionNumber }); return Response.json({ transaction: serialise(transaction), balance: member.savingsBalance }, { status: 201 }); } catch (error) { return apiFailure(error); }
}
