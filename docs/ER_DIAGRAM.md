# CampusSphere – MySQL Database ER Diagram & Schema Guide

The relational schema in [`database/schema.sql`](../database/schema.sql) implements **38 normalized tables** using `InnoDB` and `utf8mb4_unicode_ci` with strict foreign keys, composite unique constraints (preventing duplicate attendance, enrollments, or marks), and query indexes.

## Entity-Relationship Diagram

```mermaid
erDiagram
  roles ||--o{ users : "has"
  departments ||--o{ students : "enrolls"
  departments ||--o{ professors : "employs"
  departments ||--o{ hods : "managed_by"
  departments ||--o{ subjects : "offers"
  departments ||--o{ sections : "contains"

  academic_years ||--o{ semesters : "spans"
  semesters ||--o{ sections : "divides"
  semesters ||--o{ subjects : "schedules"

  users ||--o| students : "student_profile"
  users ||--o| professors : "professor_profile"
  users ||--o| hods : "hod_profile"
  users ||--o{ notifications : "receives"
  users ||--o{ messages : "communicates"
  users ||--o{ study_planner_tasks : "plans"
  users ||--o{ audit_logs : "audits"

  students ||--o{ student_enrollments : "takes"
  subjects ||--o{ student_enrollments : "has"
  sections ||--o{ student_enrollments : "groups"

  professors ||--o{ professor_subjects : "assigned"
  subjects ||--o{ professor_subjects : "taught_by"
  sections ||--o{ professor_subjects : "assigned_to"

  students ||--o{ attendance : "marked"
  subjects ||--o{ attendance : "tracked"
  sections ||--o{ timetables : "scheduled"
  subjects ||--o{ timetables : "slotted"

  subjects ||--o{ study_materials : "hosts"
  students ||--o{ study_material_bookmarks : "bookmarks"
  study_materials ||--o{ study_material_bookmarks : "saved_in"

  subjects ||--o{ assignments : "assigns"
  assignments ||--o{ assignment_submissions : "collects"
  students ||--o{ assignment_submissions : "submits"

  students ||--o{ internal_marks : "scores"
  subjects ||--o{ internal_marks : "evaluates"
  examinations ||--o{ examination_results : "publishes"
  students ||--o{ examination_results : "achieves"

  subjects ||--o{ quizzes : "tests"
  quizzes ||--o{ quiz_questions : "includes"
  quiz_questions ||--o{ quiz_options : "offers"
  quizzes ||--o{ quiz_attempts : "taken"
  quiz_attempts ||--o{ quiz_answers : "records"

  departments ||--o{ approval_requests : "reviews"
  library_books ||--o{ library_issues : "lent_via"
  students ||--o{ library_issues : "borrows"
```

## Core Normalization & Integrity Highlights
- **Role Isolation:** `users.role_id -> roles.id` links to role-specific profile tables (`students`, `professors`, `hods`) with unique `user_id` FKs.
- **Duplicate Prevention:**
  - `attendance`: `UNIQUE (student_id, subject_id, attendance_date, period_number)` prevents accidental double-marking for the same period.
  - `student_enrollments`: `UNIQUE (student_id, subject_id, semester_id)`.
  - `internal_marks`: `UNIQUE (student_id, subject_id, semester_id)`.
  - `examination_results`: `UNIQUE (examination_id, student_id, subject_id)`.
  - `assignment_submissions`: `UNIQUE (assignment_id, student_id)` (updates existing row cleanly on allowed resubmission).
  - `quiz_attempts`: `UNIQUE (quiz_id, student_id)`.
- **Auditability:** `audit_logs` records actor, action, entity, before/after JSON snapshots, and IP address for marks updates, approvals, role/account updates, and password resets.
