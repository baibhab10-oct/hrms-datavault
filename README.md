# DATA VAULT — HRMS

Full-stack HR Management System built with Next.js + PostgreSQL, deployable on Vercel.

## 🚀 Quick Deploy

### 1. Set up PostgreSQL (Free with Neon)
1. Sign up at [neon.tech](https://neon.tech)
2. Create a new project named `hrms`
3. In the SQL Editor, paste and run the entire contents of `lib/schema.sql`
4. Copy your **Connection String**

### 2. Deploy to Vercel
```bash
npm install -g vercel
vercel
```

### 3. Add Environment Variables in Vercel Dashboard
- `DATABASE_URL` → your Neon connection string (postgres://...)
- `JWT_SECRET` → any random string (min 32 chars), e.g. run: `openssl rand -base64 32`

### 4. Login
- **Email:** admin@datavault.com
- **Password:** admin123

---

## 🏗 Tech Stack
- **Frontend:** Next.js (React), custom CSS design system
- **Backend:** Next.js API Routes
- **Database:** PostgreSQL (Neon/Supabase/Railway compatible)
- **Auth:** JWT + httpOnly cookies
- **Deploy:** Vercel

## 📦 Features
- ✅ Employee CRUD (add, edit, delete, search, filter)
- ✅ Department management with budget tracking
- ✅ Payroll calculation (Basic, HRA, DA, Bonus, Deductions)
- ✅ Leave requests (apply, approve, reject)
- ✅ Attendance records
- ✅ Performance reviews
- ✅ Training programs
- ✅ Asset management
- ✅ Donations & Campaign tracking
- ✅ Reports & Analytics
- ✅ Audit log
- ✅ 6 themes (Aurora, Dark, Light, Corporate, Neon, Mono)
- ✅ Real authentication (JWT)
- ✅ Persistent PostgreSQL database

## 🔧 Local Development
```bash
npm install
cp .env.example .env.local
# Fill in your DATABASE_URL and JWT_SECRET
npm run dev
# Open http://localhost:3000
```

## 🗄 Database Setup
Run `lib/schema.sql` in your PostgreSQL instance. It:
- Creates all 12 tables
- Seeds a default admin user
- Seeds 20 employees, departments, assets, leave requests, etc.

## 📁 Project Structure
```
pages/
  index.js          → Full HRMS app (login + dashboard)
  api/
    auth/           → login, logout, me
    employees/      → CRUD + search
    leave/          → apply, approve, reject
    assets/         → CRUD
    performance/    → reviews CRUD
    training/       → programs CRUD
    departments/    → list
    payroll/        → computed payroll
    attendance/     → records
    donations/      → CRUD
    campaigns/      → CRUD
    audit/          → log viewer
    stats/          → dashboard counters
lib/
  db.js             → PostgreSQL pool
  auth.js           → JWT helpers
  schema.sql        → Full DB schema + seed data
```
