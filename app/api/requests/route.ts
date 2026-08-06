import { apiFailure, requireSession } from "@/lib/auth";
import { getDb } from "@/lib/database";
import { serialise } from "@/lib/validation";
export async function GET(){try{await requireSession(["admin","manager"]);const db=await getDb();const requests=await db.collection("accessRequests").find().sort({createdAt:-1}).limit(200).toArray();return Response.json({requests:serialise(requests)})}catch(error){return apiFailure(error)}}
