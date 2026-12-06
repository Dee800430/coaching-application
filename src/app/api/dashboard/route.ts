import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/auth";
export async function GET() {
 const user = await getSession(); if (!user || user.role === "student") return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
 try {
  const db = await getDb(); const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()); const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit" }).formatToParts(new Date()); const year = Number(parts.find(x=>x.type==="year")?.value); const monthNo = Number(parts.find(x=>x.type==="month")?.value); const month = new Date(Date.UTC(year, monthNo-1, 1) - 330 * 60 * 1000);
  const [students, todayAttendance, monthPayments, recentPayments] = await Promise.all([
   db.collection("students").countDocuments({ status: "active" }), db.collection("attendance").countDocuments({ date: today }), db.collection("payments").find({ paidAt: { $gte: month } }).toArray(), db.collection("payments").find().sort({ paidAt: -1 }).limit(5).toArray()
  ]);
  const attendance = await db.collection("attendance").find({ date: today }).sort({ checkedInAt: -1 }).limit(5).toArray();
  return NextResponse.json({ students, todayAttendance, collected: monthPayments.reduce((n,x)=>n+Number(x.amount),0), recentPayments: recentPayments.map(p=>({...p,_id:p._id.toString(), studentId:p.studentId.toString()})), attendance: attendance.map(a=>({...a,_id:a._id.toString(),studentId:a.studentId.toString()})) });
 } catch(e) { console.error(e); return NextResponse.json({ error:"Database unavailable" }, { status:503 }); }
}
