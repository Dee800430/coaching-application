import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/db";
import { createSession, ensureAdmin } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    await ensureAdmin();
    const { email, password } = await req.json();
    const db = await getDb();
    const user: any = await db.collection("users").findOne({ email: String(email).toLowerCase().trim() });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) return NextResponse.json({ error: "Email or password is incorrect" }, { status: 401 });
    await createSession({ id: user._id.toString(), name: user.name, email: user.email, role: user.role, studentId: user.studentId?.toString(), teacherId: user.teacherId?.toString() });
    return NextResponse.json({ user: { name: user.name, email: user.email, role: user.role } });
  } catch (e) { console.error(e); return NextResponse.json({ error: "Could not connect to the database. Check MongoDB and your environment settings." }, { status: 503 }); }
}
