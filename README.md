# CampusSphere – Smart Student Learning Portal

**CampusSphere** is a full-stack college management and smart learning portal built with **React (Vite + Tailwind CSS)**, **Node.js / Express**, and **MySQL**. It connects **Students**, **Professors**, **Heads of Department (HODs)**, and a **Super Admin** through role-isolated dashboards, real-time analytics, and secure REST APIs.

---

## Key Features

- **Authentication & Security:** JWT authentication, bcryptjs password hashing, rate-limited auth endpoints, Helmet HTTP headers, parameterized SQL queries, Multer upload validation, Forgot/Reset Password flow, and immutable audit logs.
- **Student Portal (19 routes):** Dashboard widgets, Profile & avatar upload, Enrolled Subjects & Syllabus, Subject/Daily/Monthly Attendance with `<75%` warnings + PDF/CSV export, Daily/Weekly Timetable & Exam Schedule, Study Materials + Bookmarks, Assignment upload & resubmission, Timed Auto-Graded Online Quizzes, Internal Marks, Semester Results with SGPA/CGPA + PDF Transcript, Academic Progress Recharts, Announcements, Messages & Academic Doubts, Events/Placements/Internships, Central Library, Feedback, Study Planner, and AI Study Assistant.
- **Professor Portal (16 routes):** Assigned Classes & Subjects, Student Roster, Attendance Marking with duplicate-entry protection & authorized edit mode, Study Material uploads (PDF/PPT/Notes/Video), Assignment creation & Evaluation/Resubmission requests, Internal Marks bulk entry with audit history, MCQ Quiz Builder, Teaching Timetable & HOD Correction Requests, Announcements, Student Doubts, and Class Analytics & Reports.
- **HOD Portal (16 routes, department-scoped):** Department Overview, Student Management & Academic Support flagging, Professor Allocations & Workload Analytics, Subject/Section/Timetable Management, Exam & Assignment Monitoring, Approval Requests Queue (auto-applies approved attendance, timetable, and marks changes), and Department PDF/CSV Reports.
- **Super Admin Portal:** User provisioning (Student, Professor, HOD, Admin), role & account status management, secure password resets, Department/Academic Year/Semester/Section/Subject setup, Audit Log viewer, and System Settings.
- **Smart Modules:** AI Study Assistant (Gemini API adapter with explicit unavailable state when `GEMINI_API_KEY` is unconfigured), Global Search (`Cmd/Search`), Notifications Bell, and Light/Dark Mode.

---

## Project Structure

```text
CampusSphere/
├── frontend/          # React 18 + Vite + Tailwind CSS + Recharts + Lucide Icons
├── backend/           # Node.js + Express REST API + Multer + PDFKit + JWT
├── database/          # schema.sql (38 tables), seed.sql, setup.js
├── docs/              # Architecture, ER Diagram, API Docs, Testing Guide
├── .env.example
├── .gitignore
└── README.md
```

---

## Installation & Setup

### 1. Prerequisites
- **Node.js** v20+ (verified on v26.14.0)
- **MySQL** 8.0+ running locally on port `3306`

### 2. Configure Environment Variables
Edit `backend/.env` (created from `.env.example`) and set your MySQL credentials:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=YOUR_MYSQL_PASSWORD
DB_NAME=campussphere

JWT_SECRET=your_random_32_plus_char_secret
GEMINI_API_KEY=   # Optional: leave empty to display unavailable state
```

And `frontend/.env`:
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### 3. Install Dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 4. Initialize MySQL Database & Demo Seed Data
```bash
cd backend
npm run db:setup
```
Or manually execute `database/schema.sql` followed by `database/seed.sql` in MySQL.

### 5. Run the Application
In two terminals:
```bash
# Terminal 1: Backend API (http://localhost:5000)
cd backend && npm run dev

# Terminal 2: Frontend SPA (http://localhost:5173)
cd frontend && npm run dev
```

---

## Seeded Demo Accounts

All seeded demo accounts use password: **`Campus@123`**

| Role | Login ID (Username / USN / Faculty ID) | Name | Department |
|---|---|---|---|
| **Student (Primary)** | `1CS24CS001` | Aarav Patel | CSE (Sem 5, Sec A) |
| **Student (At-Risk)** | `1CS24CS003` | Rohan Deshmukh | CSE (Sem 5, Sec A) |
| **Student (ECE)** | `1CS24EC001` | Aditya Verma | ECE (Sem 5, Sec A) |
| **Professor (CSE)** | `FACCS101` | Prof. Ananya Sharma | CSE |
| **Professor (CSE)** | `FACCS102` | Prof. Karthik Nair | CSE |
| **Professor (ECE)** | `FACEC201` | Prof. Meera Iyer | ECE |
| **HOD (CSE)** | `HODCSE01` | Dr. Rajeshwari Rao | CSE |
| **HOD (ECE)** | `HODECE01` | Dr. Vikram Kulkarni | ECE |
| **Super Admin** | `admin` | Dr. Arvind Krishnan | System-wide |

---

## Running Tests

```bash
# Backend unit + API/RBAC integration tests
cd backend && npm test

# Frontend production build check
cd frontend && npm run build
```

See [docs/TESTING_GUIDE.md](docs/TESTING_GUIDE.md), [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md), [docs/ER_DIAGRAM.md](docs/ER_DIAGRAM.md), and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for full details.
