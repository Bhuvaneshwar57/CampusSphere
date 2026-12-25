const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { signToken, verifyToken } = require('../utils/jwt');
const { hashPassword, comparePassword } = require('../utils/hash');
const { calculateGrade, computeGpaFromResults } = require('../services/gpaService');
const { toCsv } = require('../services/reportService');
const { getAiStatus } = require('../services/aiService');

describe('CampusSphere Core Unit Tests', () => {
  it('hashes and verifies passwords with bcrypt', async () => {
    const hash = await hashPassword('Campus@123');
    assert.ok(hash.startsWith('$2'));
    assert.equal(await comparePassword('Campus@123', hash), true);
    assert.equal(await comparePassword('WrongPass', hash), false);
  });

  it('signs and verifies JWT payloads', () => {
    const token = signToken({ userId: 7, role: 'student' }, false);
    const decoded = verifyToken(token);
    assert.equal(decoded.userId, 7);
    assert.equal(decoded.role, 'student');
  });

  it('computes grades and weighted SGPA/CGPA accurately', () => {
    assert.deepEqual(calculateGrade(92, 100), { grade: 'O', gradePoints: 10, status: 'pass' });
    assert.deepEqual(calculateGrade(35, 100), { grade: 'F', gradePoints: 0, status: 'fail' });
    const gpa = computeGpaFromResults([
      { credits: 4, grade_points: 9 },
      { credits: 4, grade_points: 8 },
      { credits: 3, grade_points: 10 },
    ]);
    // (36 + 32 + 30) / 11 = 98 / 11 = 8.91
    assert.equal(gpa, 8.91);
  });

  it('escapes CSV values cleanly', () => {
    const csv = toCsv(
      [
        { key: 'code', label: 'Code' },
        { key: 'name', label: 'Subject' },
      ],
      [{ code: 'CS501', name: 'Database, "Systems"' }]
    );
    assert.equal(csv, 'Code,Subject\nCS501,"Database, ""Systems"""');
  });

  it('reports AI assistant status honestly based on GEMINI_API_KEY', () => {
    const status = getAiStatus();
    assert.equal(typeof status.configured, 'boolean');
    assert.ok(status.message.length > 10);
  });
});
