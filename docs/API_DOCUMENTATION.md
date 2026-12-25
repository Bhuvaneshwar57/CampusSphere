# CampusSphere – REST API Documentation

Base URL: `http://localhost:5000/api`
Authentication Header: `Authorization: Bearer <jwt_token>`

## 1. Authentication & Profile
- `POST /auth/login` — Body: `{ identifier, password, rememberMe }`
- `GET /auth/me` — Returns current authenticated user profile
- `POST /auth/logout` — Logs audit event and ends session
- `POST /auth/forgot-password` — Generates reset token (`devResetToken` in dev mode)
- `POST /auth/reset-password` — Body: `{ token, newPassword }`
- `PUT /auth/change-password` — Body: `{ currentPassword, newPassword }`
- `GET /profile`, `PUT /profile`, `POST /profile/avatar` (multipart `avatar`)

## 2. Student Endpoints (`/api/student/*` — Role: `student`)
- `GET /student/dashboard` — Aggregated student widgets, stats, today's timetable, upcoming tasks
- `GET /student/subjects` — Enrolled subjects + faculty + syllabus summary
- `GET /student/attendance?subjectId=&month=` — Subject summary, monthly trend, daily log
- `GET /student/timetable` — Weekly/daily timetable & examination schedule
- `GET /student/internal-marks` — Subject-wise IA1/IA2/IA3/Assignment/Lab marks
- `GET /student/results` — Published semester results, SGPA, cumulative CGPA
- `GET /student/progress` — Analytics chart datasets
- `GET|POST /student/planner`, `PUT|DELETE /student/planner/:id` — Study planner tasks

## 3. Professor Endpoints (`/api/professor/*` — Role: `professor`)
- `GET /professor/dashboard` — Teaching KPIs, today's schedule, recent submissions, charts
- `GET /professor/classes` — Assigned subject-section cohorts
- `GET /professor/students?subjectId=&sectionId=&search=` — Student roster with attendance & marks
- `GET /professor/timetable` — Weekly faculty timetable
- `GET /professor/analytics` — Subject analytics & at-risk student list
- `GET|POST /professor/requests` — Submit/view HOD correction requests

## 4. Attendance, Materials, Assignments, Marks & Quizzes
- `GET /attendance/sheet?subjectId=&sectionId=&date=&period=`
- `POST /attendance/mark` — Marks attendance with duplicate-entry protection (`409` unless `allowOverwrite: true`)
- `GET /attendance/reports` — Professor/HOD attendance report
- `GET|POST /materials`, `PUT|DELETE /materials/:id`, `POST /materials/:id/bookmark`
- `GET|POST /assignments`, `DELETE /assignments/:id`, `POST /assignments/:id/submit`, `GET /assignments/:id/submissions`, `PUT /assignments/submissions/:submissionId/evaluate`
- `GET /marks?subjectId=&sectionId=`, `POST /marks/bulk`, `GET /marks/audit-history`
- `GET|POST /quizzes`, `DELETE /quizzes/:id`, `POST /quizzes/:id/start`, `POST /quizzes/:id/submit`, `GET /quizzes/:id/results`

## 5. HOD Endpoints (`/api/hod/*` — Role: `hod`, Dept-scoped)
- `GET /hod/dashboard`, `GET /hod/students`, `GET /hod/professors`
- `POST /hod/professor-assignments`, `DELETE /hod/professor-assignments/:id`
- `GET /hod/meta`, `POST /hod/subjects`, `PUT /hod/subjects/:id`, `POST /hod/sections`
- `GET|POST /hod/timetables`, `DELETE /hod/timetables/:id`
- `GET /hod/monitoring`, `GET /hod/approvals`, `PUT /hod/approvals/:id`

## 6. Super Admin Endpoints (`/api/admin/*` — Role: `super_admin`)
- `GET /admin/dashboard`, `GET|POST /admin/users`, `PATCH /admin/users/:id/status`, `POST /admin/users/:id/reset-password`
- `GET /admin/structure`, `POST /admin/departments|academic-years|semesters|sections|subjects`
- `GET /admin/audit-logs`, `GET|PUT /admin/settings`

## 7. Communication, Reports, AI & Search
- `GET|POST /comm/announcements`, `DELETE /comm/announcements/:id`
- `GET /comm/notifications`, `PATCH /comm/notifications/read-all`, `PATCH /comm/notifications/:id/read`
- `GET /comm/messages/contacts`, `GET|POST /comm/messages`, `PATCH /comm/messages/:id/read`
- `GET|POST /comm/events`, `GET|POST /comm/feedback`, `GET /comm/library`
- `GET /reports/attendance?format=csv|pdf`, `GET /reports/results?format=csv|pdf`, `GET /reports/department?type=performance|workload&format=csv|pdf`
- `GET /ai/status`, `POST /ai/ask|summarize|generate-quiz`
- `GET /search?q=...`
- `GET /files/:bucket/:filename`
