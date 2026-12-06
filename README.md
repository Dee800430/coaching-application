# Fieldnote · Coaching management

A role-based coaching centre dashboard built with Next.js, TypeScript and MongoDB. Includes an admin dashboard, student directory and profiles, printable student barcode cards, daily attendance check-ins, fee history, and numbered receipts.

## Run locally

Requirements: Node.js 18+ and MongoDB 8 (local or hosted).

1. Copy `.env.example` to `.env.local`.
2. Set `MONGODB_URI` to your MongoDB connection string. Set `MONGODB_DB` to a new database name or the database you want this app to use. MongoDB creates the database and collections when the app first writes data; the app does not import or change the other databases/collections on your server.
3. Set a private `SESSION_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `.env.local`. For local development, the defaults are `admin@coaching.local` / `Admin@12345`.
4. Run `npm install`, then `npm run dev` and open `http://localhost:3000`.

The first successful sign-in creates the configured administrator account if it does not exist yet. The development defaults are seeded automatically when the app runs in development mode. Set strong credentials and a private session secret before deploying. New student email addresses are provisioned with the temporary password `Welcome123!`; change this before using student logins in a real deployment. Roles are `admin`, `teacher`, and `student`. Admins can add students and record fees; admins and teachers can mark attendance; students can view their own profile.

## Student cards

Each new student receives a unique human-readable card code. The directory opens the student's profile, where **Print student card** opens a print-friendly card with a Code 39 barcode and readable code. It works with a Code 39 capable keyboard-wedge USB barcode scanner; scan it into the attendance check-in field.

## Data

The app uses the configured database only, with `users`, `students`, `attendance`, `payments`, `teachers`, and `teacher_payments` collections. MongoDB indexes enforce unique emails, card codes, per-student-per-day attendance, and receipt numbers. Student fees and teacher salary payments are stored as separate payment events, preserving a history and receipt for every transaction. Admins can maintain teacher subject, phone, and monthly salary records; teachers can sign in to view their own teaching profile and salary history.
