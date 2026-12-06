import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
import bcrypt from "bcryptjs";

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const db = await getDb();
    if (user.role === "teacher") {
      if (!user.teacherId || !ObjectId.isValid(user.teacherId)) return NextResponse.json({ error: "Teacher profile is not linked" }, { status: 404 });
      const _id = new ObjectId(user.teacherId);
      const teacher = await db.collection("teachers").findOne({ _id });
      if (!teacher) return NextResponse.json({ error: "Teacher profile not found" }, { status: 404 });
      const payments = await db.collection("teacher_payments").find({ teacherId: _id }).sort({ paidAt: -1 }).limit(100).toArray();
      return NextResponse.json({ teacher: { ...teacher, _id: teacher._id.toString() }, payments: payments.map(p => ({ ...p, _id: p._id.toString(), teacherId: p.teacherId.toString() })) });
    }
    if (user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const users = await db.collection("users").find({}, { projection: { passwordHash: 0 } }).sort({ createdAt: -1 }).toArray();
    const ids = users.filter(x => x.teacherId).map(x => x.teacherId);
    const teachers = ids.length ? await db.collection("teachers").find({ _id: { $in: ids } }).toArray() : [];
    const byId = new Map(teachers.map(t => [t._id.toString(), t]));
    return NextResponse.json(users.map(x => ({ ...x, _id: x._id.toString(), studentId: x.studentId?.toString(), teacherId: x.teacherId?.toString(), teacher: x.teacherId ? byId.get(x.teacherId.toString()) : undefined })));
  } catch (e) { console.error(e); return NextResponse.json({ error: "Database unavailable" }, { status: 503 }); }
}

export async function POST(req: Request) {
  const admin = await getSession();
  if (!admin || admin.role !== "admin") return NextResponse.json({ error: "Admins only" }, { status: 403 });
  try {
    const { name, email, password, role, subject, phone, monthlySalary } = await req.json();
    if (!name?.trim() || !email?.trim() || !password || String(password).length < 8 || !["admin", "teacher"].includes(role)) return NextResponse.json({ error: "Enter a name, email, 8 character password, and valid role" }, { status: 400 });
    if (role === "teacher" && (!subject?.trim() || !Number.isFinite(Number(monthlySalary)) || Number(monthlySalary) < 0)) return NextResponse.json({ error: "Subject and a valid monthly salary are required for a teacher" }, { status: 400 });
    const db = await getDb(); const normalizedEmail = email.toLowerCase().trim();
    if (await db.collection("users").findOne({ email: normalizedEmail })) return NextResponse.json({ error: "That email already has an account" }, { status: 409 });
    const now = new Date(); let teacherId: ObjectId | undefined;
    if (role === "teacher") {
      const t = await db.collection("teachers").insertOne({ name: name.trim(), email: normalizedEmail, phone: phone?.trim() || "", subject: subject.trim(), monthlySalary: Number(monthlySalary), status: "active", joinedAt: now, createdAt: now });
      teacherId = t.insertedId;
    }
    const doc: any = { name: name.trim(), email: normalizedEmail, passwordHash: await bcrypt.hash(password, 12), role, createdAt: now };
    if (teacherId) doc.teacherId = teacherId;
    const result = await db.collection("users").insertOne(doc);
    return NextResponse.json({ _id: result.insertedId.toString(), name: doc.name, email: doc.email, role: doc.role, teacherId: teacherId?.toString() }, { status: 201 });
  } catch (e) { console.error(e); return NextResponse.json({ error: "Could not create account" }, { status: 503 }); }
}
