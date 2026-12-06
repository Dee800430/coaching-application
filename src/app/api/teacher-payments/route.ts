import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function POST(req: Request) {
  const user = await getSession(); if (!user || user.role !== "admin") return NextResponse.json({ error: "Admins only" }, { status: 403 });
  try {
    const { teacherId, amount, method, note } = await req.json();
    if (!ObjectId.isValid(teacherId) || !Number.isFinite(Number(amount)) || Number(amount) <= 0) return NextResponse.json({ error: "Enter a valid teacher and amount" }, { status: 400 });
    const db = await getDb(); const _id = new ObjectId(teacherId); const teacher: any = await db.collection("teachers").findOne({ _id });
    if (!teacher) return NextResponse.json({ error: "Teacher not found" }, { status: 404 });
    const paidAt = new Date(); const receiptNo = `PAY-${paidAt.getFullYear()}-${paidAt.getTime().toString().slice(-8)}`;
    const payment = { teacherId: _id, teacherName: teacher.name, amount: Number(amount), method: method || "Bank transfer", note: note || "", receiptNo, paidAt, paidBy: user.name };
    await db.collection("teacher_payments").insertOne(payment);
    return NextResponse.json({ payment: { ...payment, teacherId: teacherId } }, { status: 201 });
  } catch (e) { console.error(e); return NextResponse.json({ error: "Could not record salary payment" }, { status: 503 }); }
}
