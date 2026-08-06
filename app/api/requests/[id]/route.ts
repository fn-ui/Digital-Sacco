import { ObjectId } from "mongodb";
import { z } from "zod";
import { apiFailure, audit, requireSession } from "@/lib/auth";
import { getDb } from "@/lib/database";
const schema=z.object({status:z.enum(["reviewed","approved","rejected"])});
export async function PATCH(request:Request,context:{params:Promise<{id:string}>}){try{const user=await requireSession(["admin","manager"]);const {id}=await context.params;const {status}=schema.parse(await request.json());const db=await getDb();const result=await db.collection("accessRequests").findOneAndUpdate({_id:new ObjectId(id)},{$set:{status,reviewedAt:new Date(),reviewedBy:user.id,updatedAt:new Date()}},{returnDocument:"after"});if(!result)return Response.json({error:"Request not found"},{status:404});await audit("decision","accessRequest",id,user,{status});return Response.json({request:JSON.parse(JSON.stringify(result))})}catch(error){return apiFailure(error)}}
