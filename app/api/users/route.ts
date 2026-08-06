import { hash } from "bcryptjs";
import { z } from "zod";
import { apiFailure, audit, requireSession } from "@/lib/auth";
import { getDb } from "@/lib/database";
import { serialise } from "@/lib/validation";

const staffSchema = z.object({ name: z.string().trim().min(2).max(100), email: z.string().trim().email(), password: z.string().min(12).max(200), role: z.enum(["admin", "manager", "teller", "auditor"]) });
export async function GET() { try { await requireSession(["admin"]); const db = await getDb(); const users = await db.collection("users").find({}, { projection: { passwordHash: 0 } }).sort({ name: 1 }).toArray(); return Response.json({ users: serialise(users) }); } catch (error) { return apiFailure(error); } }
export async function POST(request: Request) { try { const actor = await requireSession(["admin"]); const data = staffSchema.parse(await request.json()); const db = await getDb(); const now = new Date(); const document = { name: data.name, email: data.email.toLowerCase(), passwordHash: await hash(data.password, 12), role: data.role, active: true, createdAt: now, updatedAt: now, createdBy: actor.id }; const result = await db.collection("users").insertOne(document); await audit("create", "user", result.insertedId.toString(), actor, { email: document.email, role: document.role }); return Response.json({ user: serialise({ ...document, passwordHash: undefined, _id: result.insertedId }) }, { status: 201 }); } catch (error) { return apiFailure(error); } }
