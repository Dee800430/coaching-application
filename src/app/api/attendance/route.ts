import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
export async function POST(req: Request) {
 const user = await getSession(); if (!user || !["admin", "teacher"].includes(user.role)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
 try {
  const { cardCode } = await req.json(); if (!cardCode?.trim()) return NextResponse.json({ error: "Scan or enter a card code" }, { status: 400 });
  const db = await getDb(); const student: any = await db.collection("students").findOne({ cardCode: cardCode.trim().toUpperCase(), status: "active" });
  if (!student) return NextResponse.json({ error: "No active student found for this card" }, { status: 404 });
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const prior = await db.collection("attendance").findOne({ studentId: student._id, date });
  if (prior) return NextResponse.json({ error: `${student.name} is already marked present today` }, { status: 409 });
  const result = await db.collection("attendance").insertOne({ studentId: student._id, studentName: student.name, cardCode: student.cardCode, date, checkedInAt: new Date(), markedBy: user.name });
  return NextResponse.json({ ok: true, student: { _id: student._id.toString(), name: student.name, course: student.course, cardCode: student.cardCode }, attendanceId: result.insertedId.toString() }, { status: 201 });
 } catch (e: any) { if (e?.code === 11000) return NextResponse.json({ error: "Attendance was already marked today" }, { status: 409 }); console.error(e); return NextResponse.json({ error: "Could not save attendance" }, { status: 503 }); }
}
