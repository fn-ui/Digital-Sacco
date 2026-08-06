import { apiFailure, authenticate, createSession } from "@/lib/auth";
import { loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = loginSchema.parse(await request.json());
    const user = await authenticate(body.email, body.password);
    if (!user) return Response.json({ error: "Invalid email or password" }, { status: 401 });
    await createSession(user);
    return Response.json({ user });
  } catch (error) { return apiFailure(error); }
}
