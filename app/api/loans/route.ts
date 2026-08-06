import { ObjectId } from "mongodb";
import { apiFailure, audit, requireSession } from "@/lib/auth";
import { getDb } from "@/lib/database";
import { loanSchema, sequence, serialise } from "@/lib/validation";

export async function GET(request: Request) {
  try { await requireSession(); const db = await getDb(); const status = new URL(request.url).searchParams.get("status"); const match = status ? { status } : {}; const loans = await db.collection("loans").aggregate([{ $match: match }, { $sort: { appliedAt: -1 } }, { $limit: 200 }, { $lookup: { from: "members", localField: "memberId", foreignField: "_id", as: "member" } }, { $unwind: { path: "$member", preserveNullAndEmptyArrays: true } }, { $project: { loanNumber: 1, product: 1, principal: 1, outstandingBalance: 1, annualRate: 1, termMonths: 1, status: 1, appliedAt: 1, dueDate: 1, memberId: 1, memberName: "$member.fullName", memberNumber: "$member.memberNumber" } }]).toArray(); return Response.json({ loans: serialise(loans) }); } catch (error) { return apiFailure(error); }
}

export async function POST(request: Request) {
  try { const user = await requireSession(["admin", "manager"]); const data = loanSchema.parse(await request.json()); const db = await getDb(); const memberId = new ObjectId(data.memberId); const member = await db.collection("members").findOne({ _id: memberId, status: "active" }); if (!member) return Response.json({ error: "Active member not found" }, { status: 404 }); const now = new Date(); const monthlyRate = data.annualRate / 100 / 12; const monthlyPayment = monthlyRate === 0 ? data.principal / data.termMonths : data.principal * monthlyRate * Math.pow(1 + monthlyRate, data.termMonths) / (Math.pow(1 + monthlyRate, data.termMonths) - 1); const document = { ...data, memberId, loanNumber: sequence("LN"), monthlyPayment: Math.round(monthlyPayment), outstandingBalance: data.principal, status: "pending", appliedAt: now, createdAt: now, updatedAt: now, createdBy: user.id }; const result = await db.collection("loans").insertOne(document); await audit("create", "loan", result.insertedId.toString(), user, { loanNumber: document.loanNumber, principal: data.principal }); return Response.json({ loan: serialise({ ...document, _id: result.insertedId, memberName: member.fullName }) }, { status: 201 }); } catch (error) { return apiFailure(error); }
}
