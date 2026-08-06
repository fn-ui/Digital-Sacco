import { z } from "zod";
import { apiFailure } from "@/lib/auth";
import { getDb } from "@/lib/database";

const schema = z.object({ type: z.enum(["portal_access", "membership"]), fullName: z.string().trim().min(2).max(100), email: z.string().trim().email(), phone: z.string().trim().min(7).max(20), memberNumber: z.string().trim().max(40).optional().default(""), nationalId: z.string().trim().min(5).max(30) }).superRefine((v,ctx)=>{if(v.type==="portal_access"&&!v.memberNumber)ctx.addIssue({code:"custom",message:"Member number is required",path:["memberNumber"]})});

export async function POST(request: Request) {
  try { const data=schema.parse(await request.json()); const db=await getDb(); const existing=await db.collection("accessRequests").findOne({email:data.email.toLowerCase(),type:data.type,status:"pending"}); if(existing)return Response.json({error:"A pending request already exists for this email"},{status:409}); if(data.type==="portal_access"){const member=await db.collection("members").findOne({memberNumber:data.memberNumber,nationalId:data.nationalId,status:"active"});if(!member)return Response.json({error:"We could not verify those membership details. Contact your branch for help."},{status:400});} const now=new Date(); await db.collection("accessRequests").insertOne({...data,email:data.email.toLowerCase(),status:"pending",createdAt:now,updatedAt:now}); return Response.json({message:data.type==="portal_access"?"Your portal access request has been sent to the SACCO team.":"Your membership application has been received."},{status:201}); } catch(error){return apiFailure(error)}
}
