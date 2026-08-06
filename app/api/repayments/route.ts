import { ObjectId } from "mongodb";
import { apiFailure, audit, requireSession } from "@/lib/auth";
import { getDb } from "@/lib/database";
import { repaymentSchema, sequence, serialise } from "@/lib/validation";

export async function GET() { try { await requireSession(); const db = await getDb(); const items = await db.collection("repayments").find().sort({ paidAt: -1 }).limit(200).toArray(); return Response.json({ repayments: serialise(items) }); } catch (error) { return apiFailure(error); } }
export async function POST(request: Request) {
  try { const user = await requireSession(["admin", "manager", "teller"]); const data = repaymentSchema.parse(await request.json()); const db = await getDb(); const loanId = new ObjectId(data.loanId); const loan = await db.collection("loans").findOne({ _id: loanId, status: { $in: ["approved", "watchlist"] } }); if (!loan) return Response.json({ error: "Active loan not found" }, { status: 404 }); const applied = Math.min(data.amount, Number(loan.outstandingBalance)); const balance = Math.max(0, Number(loan.outstandingBalance) - applied); const now = new Date(); const repayment = { ...data, loanId, receiptNumber: sequence("RCP"), amountApplied: applied, overpayment: data.amount - applied, paidAt: now, postedBy: user.id }; await db.collection("repayments").insertOne(repayment); await db.collection("loans").updateOne({ _id: loanId }, { $set: { outstandingBalance: balance, status: balance === 0 ? "paid" : loan.status, lastPaymentAt: now, updatedAt: now } }); await audit("repayment", "loan", data.loanId, user, { receiptNumber: repayment.receiptNumber, amount: data.amount }); return Response.json({ repayment: serialise(repayment), outstandingBalance: balance }, { status: 201 }); } catch (error) { return apiFailure(error); }
}
