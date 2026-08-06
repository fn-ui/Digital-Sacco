import { ObjectId } from "mongodb";
import { z } from "zod";
import { apiFailure, audit, requireSession } from "@/lib/auth";
import { getDb } from "@/lib/database";
import { sequence, serialise } from "@/lib/validation";

const schema = z.object({ product: z.enum(["Business Loan", "Emergency Loan", "Development Loan", "School Fees Loan"]), principal: z.coerce.number().positive().max(10_000_000), termMonths: z.coerce.number().int().min(1).max(60), purpose: z.string().trim().min(3).max(300) });
export async function POST(request: Request) {
  try { const user = await requireSession(["member"]); if (!user.memberId) return Response.json({ error: "Customer account is not linked" }, { status: 403 }); const data = schema.parse(await request.json()); const db = await getDb(); const memberId = new ObjectId(user.memberId); const member = await db.collection("members").findOne({ _id: memberId, status: "active" }); if (!member) return Response.json({ error: "Active membership required" }, { status: 403 }); const annualRate = 12; const r = annualRate / 100 / 12; const monthlyPayment = Math.round(data.principal * r * Math.pow(1+r,data.termMonths)/(Math.pow(1+r,data.termMonths)-1)); const now = new Date(); const document = { ...data, memberId, annualRate, monthlyPayment, loanNumber: sequence("LN"), outstandingBalance: data.principal, status: "pending", channel: "member-portal", appliedAt: now, createdAt: now, updatedAt: now, createdBy: user.id }; const result = await db.collection("loans").insertOne(document); await audit("create", "loan", result.insertedId.toString(), user, { channel: "member-portal", principal: data.principal }); return Response.json({ loan: serialise({ ...document, _id: result.insertedId }) }, { status: 201 }); } catch (error) { return apiFailure(error); }
}
