import { ObjectId } from "mongodb";
import { apiFailure, requireSession } from "@/lib/auth";
import { getDb } from "@/lib/database";
import { serialise } from "@/lib/validation";

export async function GET() {
  try {
    const user = await requireSession(["member"]);
    if (!user.memberId) return Response.json({ error: "Customer account is not linked to a member" }, { status: 403 });
    const db = await getDb(); const memberId = new ObjectId(user.memberId);
    const [member, loans, savings, repayments] = await Promise.all([
      db.collection("members").findOne({ _id: memberId }, { projection: { nationalId: 0 } }),
      db.collection("loans").find({ memberId }).sort({ appliedAt: -1 }).toArray(),
      db.collection("savings").find({ memberId }).sort({ postedAt: -1 }).limit(100).toArray(),
      db.collection("repayments").aggregate([{ $lookup: { from: "loans", localField: "loanId", foreignField: "_id", as: "loan" } }, { $unwind: "$loan" }, { $match: { "loan.memberId": memberId } }, { $sort: { paidAt: -1 } }, { $limit: 100 }, { $project: { amount: 1, amountApplied: 1, reference: 1, method: 1, receiptNumber: 1, paidAt: 1, loanNumber: "$loan.loanNumber" } }]).toArray(),
    ]);
    if (!member) return Response.json({ error: "Member record not found" }, { status: 404 });
    return Response.json(serialise({ member, loans, savings, repayments }));
  } catch (error) { return apiFailure(error); }
}
