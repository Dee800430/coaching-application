import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
export async function GET(_req: Request, { params }: { params: { id: string } }) {
 const user = await getSession(); if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
 if (!ObjectId.isValid(params.id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
 if (user.role === "student" && user.studentId !== params.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
 try {
  const db = await getDb(); const _id = new ObjectId(params.id); const student = await db.collection("students").findOne({ _id });
  if (!student) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const [payments, attendance] = await Promise.all([user.role === "admin" || user.role === "student" ? db.collection("payments").find({ studentId: _id }).sort({ paidAt: -1 }).limit(100).toArray() : Promise.resolve([]), db.collection("attendance").find({ studentId: _id }).sort({ date: -1 }).limit(100).toArray()]);
  return NextResponse.json({ student: { ...student, _id: student._id.toString() }, payments: payments.map(x => ({ ...x, _id: x._id.toString(), studentId: x.studentId.toString() })), attendance: attendance.map(x => ({ ...x, _id: x._id.toString(), studentId: x.studentId.toString() })) });
 } catch (e) { console.error(e); return NextResponse.json({ error: "Database unavailable" }, { status: 503 }); }
}
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
 const user = await getSession(); if (!user || user.role !== "admin") return NextResponse.json({ error: "Admins only" }, { status: 403 });
 if (!ObjectId.isValid(params.id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
 const body = await req.json(); const updates: any = {};
 for (const key of ["name", "phone", "email", "course", "status"]) if (typeof body[key] === "string") updates[key] = body[key].trim();
 if (body.monthlyFee !== undefined && Number.isFinite(Number(body.monthlyFee))) updates.monthlyFee = Number(body.monthlyFee);
 const db = await getDb(); const result = await db.collection("students").findOneAndUpdate({ _id: new ObjectId(params.id) }, { $set: updates }, { returnDocument: "after" });
 return result ? NextResponse.json({ ...result, _id: result._id.toString() }) : NextResponse.json({ error: "Not found" }, { status: 404 });
}
