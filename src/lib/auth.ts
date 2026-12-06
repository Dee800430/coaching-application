import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { getDb } from "@/lib/db";
import { ObjectId } from "mongodb";

const secret = new TextEncoder().encode(process.env.SESSION_SECRET || "development-only-change-this-secret-32-chars");
export type SessionUser = { id: string; name: string; email: string; role: "admin" | "teacher" | "student"; studentId?: string; teacherId?: string };
export async function createSession(user: SessionUser) {
  const token = await new SignJWT(user).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("7d").sign(secret);
  cookies().set("session", token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
}
export async function getSession(): Promise<SessionUser | null> {
  const token = cookies().get("session")?.value;
  if (!token) return null;
  try { const { payload } = await jwtVerify(token, secret); return payload as unknown as SessionUser; } catch { return null; }
}
export async function requireUser(roles?: SessionUser["role"][]) {
  const user = await getSession();
  if (!user || (roles && !roles.includes(user.role))) throw new Error("Unauthorized");
  return user;
}
export async function ensureAdmin() {
  const email = process.env.ADMIN_EMAIL || (process.env.NODE_ENV === "development" ? "admin@coaching.local" : undefined);
  const password = process.env.ADMIN_PASSWORD || (process.env.NODE_ENV === "development" ? "Admin@12345" : undefined);
  if (!email || !password) return;
  const db = await getDb();
  const exists = await db.collection("users").findOne({ email: email.toLowerCase() });
  if (!exists) {
    const bcrypt = await import("bcryptjs");
    await db.collection("users").insertOne({ name: "Administrator", email: email.toLowerCase(), passwordHash: await bcrypt.hash(password, 12), role: "admin", createdAt: new Date() });
  }
}
export const validId = (id: string) => ObjectId.isValid(id);
