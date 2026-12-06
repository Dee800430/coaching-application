import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const user = await getSession(); if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!ObjectId.isValid(params.id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (user.role === "teacher" && user.teacherId !== params.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (user.role === "student") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const db = await getDb(); const _id = new ObjectId(params.id); const teacher = await db.collection("teachers").findOne({ _id });
    if (!teacher) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const payments = await db.collection("teacher_payments").find({ teacherId: _id }).sort({ paidAt: -1 }).limit(100).toArray();
    return NextResponse.json({ teacher: { ...teacher, _id: teacher._id.toString() }, payments: payments.map(p => ({ ...p, _id: p._id.toString(), teacherId: p.teacherId.toString() })) });
  } catch { return NextResponse.json({ error: "Database unavailable" }, { status: 503 }); }
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const user = await getSession(); if (!user || user.role !== "admin") return NextResponse.json({ error: "Admins only" }, { status: 403 });
  if (!ObjectId.isValid(params.id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await req.json(); const updates: any = {};
  for (const key of ["name", "phone", "subject", "status"]) if (typeof body[key] === "string") updates[key] = body[key].trim();
  if (body.monthlySalary !== undefined && Number.isFinite(Number(body.monthlySalary)) && Number(body.monthlySalary) >= 0) updates.monthlySalary = Number(body.monthlySalary);
  const db = await getDb(); const result = await db.collection("teachers").findOneAndUpdate({ _id: new ObjectId(params.id) }, { $set: updates }, { returnDocument: "after" });
  if (!result) return NextResponse.json({ error: "Teacher not found" }, { status: 404 });
  await db.collection("users").updateOne({ teacherId: new ObjectId(params.id) }, { $set: { name: result.name } });
  return NextResponse.json({ ...result, _id: result._id.toString() });
}
