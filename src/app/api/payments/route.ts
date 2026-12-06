import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
export async function POST(req: Request) {
 const user = await getSession(); if (!user || user.role !== "admin") return NextResponse.json({ error: "Admins only" }, { status: 403 });
 try {
  const { studentId, amount, method, note } = await req.json();
  if (!ObjectId.isValid(studentId) || !Number.isFinite(Number(amount)) || Number(amount) <= 0) return NextResponse.json({ error: "Enter a valid student and amount" }, { status: 400 });
  const db = await getDb(); const _id = new ObjectId(studentId); const student: any = await db.collection("students").findOne({ _id });
  if (!student) return NextResponse.json({ error: "Student not found" }, { status: 404 });
  const paidAt = new Date(); const receiptNo = `RC-${paidAt.getFullYear()}-${paidAt.getTime().toString().slice(-8)}`;
  const payment = { studentId: _id, studentName: student.name, amount: Number(amount), method: method || "Cash", note: note || "", receiptNo, paidAt, receivedBy: user.name };
  await db.collection("payments").insertOne(payment);
  const payments = await db.collection("payments").find({ studentId: _id }).toArray();
  return NextResponse.json({ payment: { ...payment, _id: "", studentId: studentId }, totalPaid: payments.reduce((n, x) => n + Number(x.amount), 0) }, { status: 201 });
 } catch (e) { console.error(e); return NextResponse.json({ error: "Could not record payment" }, { status: 503 }); }
}
