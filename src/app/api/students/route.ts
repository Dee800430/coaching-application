import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
export async function GET() {
  const user = await getSession(); if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const db = await getDb();
    const query: any = user.role === "student" ? { _id: new ObjectId(user.studentId) } : {};
    const students = await db.collection("students").find(query).sort({ createdAt: -1 }).toArray();
    return NextResponse.json(students.map(s => ({ ...s, _id: s._id.toString() })));
  } catch (e) { console.error(e); return NextResponse.json({ error: "Database unavailable" }, { status: 503 }); }
}
export async function POST(req: Request) {
  const user = await getSession(); if (!user || !["admin", "teacher"].includes(user.role)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await req.json();
    if (!body.name?.trim() || !body.phone?.trim()) return NextResponse.json({ error: "Name and phone are required" }, { status: 400 });
    const db = await getDb();
    const now = new Date();
    const student = { name: body.name.trim(), phone: body.phone.trim(), email: body.email?.trim() || "", course: body.course?.trim() || "General coaching", status: "active", cardCode: `STU-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`, monthlyFee: Number(body.monthlyFee) || 0, joinedAt: now, createdAt: now };
    const result = await db.collection("students").insertOne(student);
    if (body.email) {
      const bcrypt = await import("bcryptjs");
      await db.collection("users").updateOne({ email: body.email.toLowerCase().trim() }, { $setOnInsert: { name: student.name, email: body.email.toLowerCase().trim(), passwordHash: await bcrypt.hash("Welcome123!", 12), role: "student", studentId: result.insertedId, createdAt: now, mustChangePassword: true } }, { upsert: true });
    }
    return NextResponse.json({ ...student, _id: result.insertedId.toString() }, { status: 201 });
  } catch (e) { console.error(e); return NextResponse.json({ error: "Could not create student. Check for duplicate information." }, { status: 500 }); }
}
