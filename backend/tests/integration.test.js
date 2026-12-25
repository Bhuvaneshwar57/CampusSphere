const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../server');
const { pool, testConnection } = require('../config/db');

let dbAvailable = false;

describe('CampusSphere API & RBAC Integration Tests', () => {
  const tokens = {};

  before(async () => {
    try {
      await testConnection();
      dbAvailable = true;
    } catch (err) {
      console.warn('Skipping DB-backed integration assertions (MySQL not connected):', err.message);
    }
  });

  after(async () => {
    await pool.end();
  });

  it('GET /api/health responds with valid status', async () => {
    const res = await request(app).get('/api/health');
    if (dbAvailable) {
      assert.equal(res.status, 200);
      assert.equal(res.body.database, 'connected');
    } else {
      assert.equal(res.status, 503);
    }
  });

  it('rejects unauthenticated access to protected routes', async () => {
    const res = await request(app).get('/api/student/dashboard');
    assert.equal(res.status, 401);
  });

  it('validates login inputs', async () => {
    const res = await request(app).post('/api/auth/login').send({ identifier: '', password: '' });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  it('logs in all 4 seeded roles and enforces strict RBAC isolation', async (t) => {
    if (!dbAvailable) return t.skip('Database not connected');

    const logins = [
      ['student', '1CS24CS001'],
      ['professor', 'FACCS101'],
      ['hod', 'HODCSE01'],
      ['super_admin', 'admin'],
    ];

    for (const [role, id] of logins) {
      const res = await request(app).post('/api/auth/login').send({ identifier: id, password: 'Campus@123' });
      assert.equal(res.status, 200, `Expected 200 login for ${role}`);
      assert.equal(res.body.user.role, role);
      assert.ok(res.body.token);
      tokens[role] = res.body.token;
    }

    // Cross-role access must return 403
    const stuToAdmin = await request(app).get('/api/admin/dashboard').set('Authorization', `Bearer ${tokens.student}`);
    assert.equal(stuToAdmin.status, 403);

    const stuToProf = await request(app).get('/api/professor/dashboard').set('Authorization', `Bearer ${tokens.student}`);
    assert.equal(stuToProf.status, 403);

    const profToHod = await request(app).get('/api/hod/dashboard').set('Authorization', `Bearer ${tokens.professor}`);
    assert.equal(profToHod.status, 403);

    const hodToAdmin = await request(app).get('/api/admin/users').set('Authorization', `Bearer ${tokens.hod}`);
    assert.equal(hodToAdmin.status, 403);
  });

  it('loads Student dashboard, attendance, results, materials and quizzes', async (t) => {
    if (!dbAvailable) return t.skip('Database not connected');

    const dash = await request(app).get('/api/student/dashboard').set('Authorization', `Bearer ${tokens.student}`);
    assert.equal(dash.status, 200);
    assert.ok(dash.body.data.stats.enrolledSubjects >= 5);

    const att = await request(app).get('/api/student/attendance').set('Authorization', `Bearer ${tokens.student}`);
    assert.equal(att.status, 200);
    assert.ok(Array.isArray(att.body.summary));

    const results = await request(app).get('/api/student/results').set('Authorization', `Bearer ${tokens.student}`);
    assert.equal(results.status, 200);
    assert.ok(results.body.cgpa > 0);

    const materials = await request(app).get('/api/materials').set('Authorization', `Bearer ${tokens.student}`);
    assert.equal(materials.status, 200);
    assert.ok(materials.body.materials.length > 0);

    const quizzes = await request(app).get('/api/quizzes').set('Authorization', `Bearer ${tokens.student}`);
    assert.equal(quizzes.status, 200);
    assert.ok(quizzes.body.quizzes.length > 0);
  });

  it('enforces duplicate attendance protection for Professor', async (t) => {
    if (!dbAvailable) return t.skip('Database not connected');

    const res = await request(app)
      .post('/api/attendance/mark')
      .set('Authorization', `Bearer ${tokens.professor}`)
      .send({
        subjectId: 1,
        sectionId: 1,
        attendanceDate: '2026-11-16',
        periodNumber: 1,
        allowOverwrite: false,
        entries: [{ studentId: 1, status: 'present' }],
      });
    assert.equal(res.status, 409);
  });

  it('loads HOD department-scoped data & approvals', async (t) => {
    if (!dbAvailable) return t.skip('Database not connected');

    const dash = await request(app).get('/api/hod/dashboard').set('Authorization', `Bearer ${tokens.hod}`);
    assert.equal(dash.status, 200);
    assert.equal(dash.body.data.department.code, 'CSE');

    const approvals = await request(app).get('/api/hod/approvals').set('Authorization', `Bearer ${tokens.hod}`);
    assert.equal(approvals.status, 200);
    assert.ok(approvals.body.requests.length >= 1);
  });

  it('loads Super Admin dashboard & audit logs', async (t) => {
    if (!dbAvailable) return t.skip('Database not connected');

    const dash = await request(app).get('/api/admin/dashboard').set('Authorization', `Bearer ${tokens.super_admin}`);
    assert.equal(dash.status, 200);
    assert.ok(dash.body.data.counts.total_users >= 12);

    const logs = await request(app).get('/api/admin/audit-logs').set('Authorization', `Bearer ${tokens.super_admin}`);
    assert.equal(logs.status, 200);
    assert.ok(logs.body.logs.length >= 1);
  });
});
