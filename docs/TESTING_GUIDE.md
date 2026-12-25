# CampusSphere – Testing & Verification Guide

## 1. Automated Backend Tests
Run the Node test runner (`unit.test.js` + `integration.test.js`):
```bash
cd backend
npm test
```
Covers:
- Password hashing & verification (`bcryptjs`)
- JWT signing & verification
- Grade & SGPA/CGPA weighted computation
- CSV escaping & AI unavailable state detection
- Live API login across all 4 roles (`student`, `professor`, `hod`, `super_admin`)
- Cross-role RBAC enforcement (`403 Forbidden`)
- Duplicate attendance entry guard (`409 Conflict`)
- HOD department scoping & approval queue

## 2. Frontend Build Verification
```bash
cd frontend
npm run build
```

## 3. Manual / Browser E2E Checklist
1. **Login & Auth:** Test invalid credentials, show/hide password, Remember Me, Forgot/Reset password, and role redirects.
2. **Student Workflow:** Check dashboard widgets, `<75%` low-attendance warning on CS503, download attendance PDF/CSV, bookmark study material, submit assignment, attempt timed quiz & review score, inspect Sem 4 SGPA/CGPA transcript.
3. **Professor Workflow:** Mark attendance for a new date, verify duplicate protection on existing date (`2026-11-16`), upload material, evaluate student submission, enter internal marks & view audit log, create MCQ quiz.
4. **HOD Workflow:** Review CSE dashboard stats, filter at-risk students, assign faculty subject, approve pending request in Approval Requests and verify underlying change.
5. **Super Admin Workflow:** Create a new user, toggle active status, inspect audit logs, update settings.
6. **Responsive & Theme:** Verify Light/Dark mode toggle and mobile sidebar drawer on `<768px` viewport.
