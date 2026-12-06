import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Classroom — Coaching management", description: "A calmer way to manage your coaching centre." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
