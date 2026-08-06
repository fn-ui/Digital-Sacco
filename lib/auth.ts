import { compare, hash } from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { getDb } from "./database";

const COOKIE = "saccoflow_session";
const secret = () => {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) throw new Error("AUTH_SECRET must be at least 32 characters");
  return new TextEncoder().encode(value);
};

export type SessionUser = { id: string; email: string; name: string; role: "admin" | "manager" | "teller" | "auditor" | "member"; memberId?: string };

export async function createSession(user: SessionUser) {
  const token = await new SignJWT(user).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("8h").sign(secret());
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 60 * 60 * 8 });
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

export async function getSession(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload as unknown as SessionUser;
  } catch { return null; }
}

export async function requireSession(roles?: SessionUser["role"][]) {
  const user = await getSession();
  if (!user) throw new ApiError("Authentication required", 401);
  if (roles && !roles.includes(user.role)) throw new ApiError("You do not have permission for this action", 403);
  return user;
}

export async function authenticate(email: string, password: string) {
  const db = await getDb();
  const normalized = email.trim().toLowerCase();
  let user = await db.collection("users").findOne({ email: normalized, active: true });
  if (!user && normalized === process.env.ADMIN_EMAIL?.toLowerCase() && process.env.ADMIN_PASSWORD) {
    const now = new Date();
    const document = { email: normalized, name: process.env.ADMIN_NAME || "SACCO Administrator", passwordHash: await hash(process.env.ADMIN_PASSWORD, 12), role: "admin", active: true, createdAt: now, updatedAt: now };
    const result = await db.collection("users").insertOne(document);
    user = { ...document, _id: result.insertedId };
  }
  if (!user || !(await compare(password, String(user.passwordHash)))) return null;
  await db.collection("users").updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });
  return { id: user._id.toString(), email: String(user.email), name: String(user.name), role: user.role as SessionUser["role"], ...(user.memberId ? { memberId: user.memberId.toString() } : {}) };
}

export class ApiError extends Error { constructor(message: string, public status = 400) { super(message); } }

export function apiFailure(error: unknown) {
  const named = error instanceof Error ? error.name : "";
  const duplicate = typeof error === "object" && error !== null && "code" in error && error.code === 11000;
  const databaseUnavailable = named === "MongoServerSelectionError" || named === "MongoNetworkError";
  const validation = named === "ZodError" || named === "BSONError";
  const status = error instanceof ApiError ? error.status : databaseUnavailable ? 503 : duplicate ? 409 : validation ? 400 : 500;
  const message = error instanceof ApiError ? error.message : databaseUnavailable ? "The database is unavailable. Check the MongoDB Atlas connection settings." : duplicate ? "A record with those unique details already exists" : validation && error instanceof Error ? error.message : "An unexpected server error occurred";
  if (status === 500) console.error(error);
  return Response.json({ error: message }, { status });
}

export async function audit(action: string, entity: string, entityId: string, user: SessionUser, details?: object) {
  const db = await getDb();
  await db.collection("auditLogs").insertOne({ action, entity, entityId, actorId: user.id, actorEmail: user.email, details: details || {}, createdAt: new Date() });
}
