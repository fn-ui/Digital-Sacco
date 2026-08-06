import { apiFailure, authenticate, createSession } from "@/lib/auth";
import { getDb } from "@/lib/database";
import { loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = loginSchema.parse(await request.json());
    const db = await getDb();
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const key = `${body.email.toLowerCase()}:${ip}`;
    const existing = await db.collection("loginAttempts").findOne({ key });
    if (existing && Number(existing.count) >= 5 && new Date(existing.expiresAt) > new Date()) {
      return Response.json({ error: "Too many sign-in attempts. Try again in 15 minutes." }, { status: 429, headers: { "Retry-After": "900" } });
    }
    const user = await authenticate(body.email, body.password);
    if (!user) { await db.collection("loginAttempts").updateOne({ key }, { $inc: { count: 1 }, $set: { expiresAt: new Date(Date.now() + 15 * 60 * 1000), lastAttemptAt: new Date() } }, { upsert: true }); return Response.json({ error: "Invalid email or password" }, { status: 401 }); }
    await db.collection("loginAttempts").deleteOne({ key });
    await createSession(user);
    return Response.json({ user });
  } catch (error) { return apiFailure(error); }
}
