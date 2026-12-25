# CampusSphere – Application Architecture

## High-Level System Architecture

```mermaid
flowchart TB
  Browser["Browser (Desktop / Tablet / Mobile)"]
  SPA["React + Vite + Tailwind CSS SPA"]
  API["Express.js REST API (/api/*)"]
  Auth["JWT + RBAC + Scope Middleware"]
  MySQL[("MySQL Relational Database (38 Tables)")]
  Uploads["Local Disk Storage (backend/uploads/*)"]
  PDF["PDFKit & CSV Report Engine"]
  Gemini["Optional Gemini AI API"]

  Browser --> SPA
  SPA -->|Axios JSON + Bearer JWT| API
  API --> Auth
  Auth --> MySQL
  Auth --> Uploads
  Auth --> PDF
  Auth -.->|Only if GEMINI_API_KEY set| Gemini
```

## Security & Authorization Layers
1. **Authentication:** Passwords hashed with `bcryptjs` (10 rounds). Login issues signed JWTs (`7d` standard, `30d` with Remember Me).
2. **Role Guards:** Every route checks `authorizeRoles(...)`. Cross-role requests return `403 Forbidden`.
3. **Scope Isolation:**
   - **Students** only access records matching their `student_id`.
   - **Professors** only manage subjects/sections verified in `professor_subjects`.
   - **HODs** are strictly scoped to their `department_id`.
4. **Input & Upload Hardening:** `express-validator` validates payloads, `express-rate-limit` throttles `/api/auth/*`, and `multer` restricts file extensions, MIME types, and file sizes (`10MB`).
