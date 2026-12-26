const { query, queryOne, withTransaction } = require('../config/db');
const { hashPassword } = require('../utils/hash');
const { recordAudit } = require('../services/auditService');
const env = require('../config/env');

const aiStatus = () => ({
  configured: Boolean(env.ai.geminiApiKey),
  model: env.ai.geminiModel,
  message: env.ai.geminiApiKey
    ? 'AI service is configured.'
    : 'AI service is not configured.',
});

async function getDashboard(req, res, next) {
  try {
    const counts = await queryOne(`
      SELECT
        COUNT(*) AS total_users,
        SUM(is_active = 1) AS active_users,
        SUM(role_id = (SELECT id FROM roles WHERE name = 'hod')) AS total_hods,
        SUM(role_id = (SELECT id FROM roles WHERE name = 'student')) AS total_students,
        SUM(role_id = (SELECT id FROM roles WHERE name = 'professor')) AS total_professors
      FROM users
    `);

    const structure = await queryOne(`
      SELECT
        (SELECT COUNT(*) FROM subjects WHERE is_active = 1) AS total_subjects,
        (SELECT COUNT(*) FROM departments WHERE is_active = 1) AS total_departments,
        (SELECT COUNT(*) FROM audit_logs) AS audit_count
    `);

    const deptBreakdown = await query(`
      SELECT
        d.code,
        (SELECT COUNT(*) FROM students s WHERE s.department_id = d.id) AS student_count,
        (SELECT COUNT(*) FROM professors p WHERE p.department_id = d.id) AS professor_count,
        (SELECT COUNT(*) FROM subjects su WHERE su.department_id = d.id AND su.is_active = 1) AS subject_count
      FROM departments d
      WHERE d.is_active = 1
      ORDER BY d.name
    `);

    const recentAudits = await query(`
      SELECT
        a.id,
        a.action,
        a.created_at,
        u.full_name AS actor_name,
        a.entity_type
      FROM audit_logs a
      LEFT JOIN users u ON u.id = a.user_id
      ORDER BY a.created_at DESC
      LIMIT 10
    `);

    return res.json({
      success: true,
      data: {
        counts: { ...counts, ...structure },
        deptBreakdown,
        recentAudits,
        aiStatus: aiStatus(),
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function listUsers(req, res, next) {
  try {
    const { role, search } = req.query;

    let sql = `
      SELECT
        u.id,
        u.username,
        u.email,
        u.full_name,
        u.is_active,
        r.display_name AS role_display,
        d.code AS department_code,
        COALESCE(s.usn, p.faculty_id, h.faculty_id) AS institutional_id
      FROM users u
      JOIN roles r ON r.id = u.role_id
      LEFT JOIN students s ON s.user_id = u.id
      LEFT JOIN professors p ON p.user_id = u.id
      LEFT JOIN hods h ON h.user_id = u.id
      LEFT JOIN departments d ON d.id = COALESCE(
        s.department_id,
        p.department_id,
        h.department_id
      )
      WHERE 1 = 1
    `;

    const params = [];

    if (role) {
      sql += ' AND r.name = ?';
      params.push(role);
    }

    if (search) {
      sql += `
        AND (
          u.username LIKE ?
          OR u.email LIKE ?
          OR u.full_name LIKE ?
          OR s.usn LIKE ?
          OR p.faculty_id LIKE ?
          OR h.faculty_id LIKE ?
        )
      `;
      const term = `%${search}%`;
      params.push(term, term, term, term, term, term);
    }

    sql += ' ORDER BY u.created_at DESC';

    const users = await query(sql, params);

    return res.json({ success: true, users });
  } catch (err) {
    return next(err);
  }
}

async function createUser(req, res, next) {
  try {
    const {
      role,
      username,
      email,
      password,
      fullName,
      phone = null,
      departmentId,
      usn,
      admissionNumber,
      semesterId,
      sectionId,
      batchYear = new Date().getFullYear(),
      facultyId,
      designation = 'Assistant Professor',
      qualification = '',
    } = req.body;

    if (!password || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'A password of at least 8 characters is required.',
      });
    }

    const roleRow = await queryOne(
      'SELECT id, name FROM roles WHERE name = ?',
      [role]
    );

    if (!roleRow) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role selected.',
      });
    }

    if (role !== 'super_admin') {
      if (!departmentId) {
        return res.status(400).json({
          success: false,
          message: 'A department is required for this role.',
        });
      }

      const department = await queryOne(
        'SELECT id FROM departments WHERE id = ? AND is_active = 1',
        [departmentId]
      );

      if (!department) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or inactive department.',
        });
      }
    }

    if (role === 'student') {
      const section = await queryOne(
        `SELECT id FROM sections
         WHERE id = ? AND department_id = ? AND semester_id = ?`,
        [sectionId, departmentId, semesterId]
      );

      if (!section) {
        return res.status(400).json({
          success: false,
          message: 'The selected section does not match the department and semester.',
        });
      }
    }

    const passwordHash = await hashPassword(password);

    const createdUserId = await withTransaction(async (conn) => {
      const [userRes] = await conn.execute(
        `INSERT INTO users
         (role_id, username, email, password_hash, full_name, phone, is_active)
         VALUES (?, ?, ?, ?, ?, ?, 1)`,
        [roleRow.id, username, email, passwordHash, fullName, phone]
      );

      const userId = userRes.insertId;

      if (role === 'student') {
        const [yearRows] = await conn.execute(
          'SELECT id FROM academic_years WHERE is_current = 1 LIMIT 1'
        );

        if (!yearRows.length) {
          throw new Error('Set a current academic year before creating students.');
        }

        const academicYearId = yearRows[0].id;

        const [studentResult] = await conn.execute(
          `INSERT INTO students
           (user_id, usn, admission_number, department_id,
            current_semester_id, section_id, batch_year)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            userId,
            usn || username,
            admissionNumber || `ADM-${Date.now()}`,
            departmentId,
            semesterId,
            sectionId,
            Number(batchYear),
          ]
        );

        const [subjects] = await conn.execute(
          `SELECT id FROM subjects
           WHERE department_id = ? AND semester_id = ? AND is_active = 1`,
          [departmentId, semesterId]
        );

        for (const subject of subjects) {
          await conn.execute(
            `INSERT IGNORE INTO student_enrollments
             (student_id, subject_id, semester_id, section_id, academic_year_id)
             VALUES (?, ?, ?, ?, ?)`,
            [
              studentResult.insertId,
              subject.id,
              semesterId,
              sectionId,
              academicYearId,
            ]
          );
        }
      } else if (role === 'professor') {
        await conn.execute(
          `INSERT INTO professors
           (user_id, faculty_id, department_id, designation, qualification)
           VALUES (?, ?, ?, ?, ?)`,
          [userId, facultyId || username, departmentId, designation, qualification]
        );
      } else if (role === 'hod') {
        await conn.execute(
          `INSERT INTO hods
           (user_id, faculty_id, department_id, qualification, appointed_date)
           VALUES (?, ?, ?, ?, CURDATE())`,
          [userId, facultyId || username, departmentId, qualification]
        );
      }

      return userId;
    });

    await recordAudit({
      userId: req.user.id,
      action: 'USER_CREATED',
      entityType: 'users',
      entityId: createdUserId,
      newValues: { role, username, email, fullName },
      ipAddress: req.ip,
    });

    return res.status(201).json({
      success: true,
      message: `${role} account created successfully.`,
      userId: createdUserId,
    });
  } catch (err) {
    return next(err);
  }
}

async function toggleUserStatus(req, res, next) {
  try {
    const userId = Number(req.params.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID.',
      });
    }

    if (userId === Number(req.user.id)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own account.',
      });
    }

    const user = await queryOne(
      'SELECT id, is_active FROM users WHERE id = ?',
      [userId]
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const newStatus = user.is_active ? 0 : 1;

    await query(
      'UPDATE users SET is_active = ? WHERE id = ?',
      [newStatus, userId]
    );

    await recordAudit({
      userId: req.user.id,
      action: newStatus ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
      entityType: 'users',
      entityId: userId,
      oldValues: { is_active: user.is_active },
      newValues: { is_active: newStatus },
      ipAddress: req.ip,
    });

    return res.json({
      success: true,
      message: newStatus ? 'User activated successfully.' : 'User deactivated successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

async function resetUserPassword(req, res, next) {
  try {
    const userId = Number(req.params.id);
    const { newPassword } = req.body;

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID.',
      });
    }

    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters.',
      });
    }

    const user = await queryOne(
      'SELECT id FROM users WHERE id = ?',
      [userId]
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const passwordHash = await hashPassword(newPassword);

    await query(
      'UPDATE users SET password_hash = ? WHERE id = ?',
      [passwordHash, userId]
    );

    await recordAudit({
      userId: req.user.id,
      action: 'USER_PASSWORD_RESET',
      entityType: 'users',
      entityId: userId,
      ipAddress: req.ip,
    });

    return res.json({
      success: true,
      message: 'Password reset successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

async function getAcademicStructure(req, res, next) {
  try {
    const [departments, academicYears, semesters, sections, subjects] =
      await Promise.all([
        query(`
          SELECT id, code, name, building
          FROM departments
          ORDER BY name
        `),
        query(`
          SELECT id, label, start_date, end_date, is_current
          FROM academic_years
          ORDER BY start_date DESC
        `),
        query(`
          SELECT s.id, s.academic_year_id, ay.label AS academic_year,
                 s.number, s.name, s.is_active
          FROM semesters s
          JOIN academic_years ay ON ay.id = s.academic_year_id
          ORDER BY ay.start_date DESC, s.number
        `),
        query(`
          SELECT s.id, d.code AS department_code,
                 sem.number AS semester_number, s.name,
                 s.room_number, s.capacity
          FROM sections s
          JOIN departments d ON d.id = s.department_id
          JOIN semesters sem ON sem.id = s.semester_id
          ORDER BY d.code, sem.number, s.name
        `),
        query(`
          SELECT su.id, su.code, su.name, d.code AS department_code,
                 sem.number AS semester_number, su.credits, su.subject_type
          FROM subjects su
          JOIN departments d ON d.id = su.department_id
          JOIN semesters sem ON sem.id = su.semester_id
          ORDER BY d.code, sem.number, su.code
        `),
      ]);

    return res.json({
      success: true,
      departments,
      academicYears,
      semesters,
      sections,
      subjects,
    });
  } catch (err) {
    return next(err);
  }
}

async function createDepartment(req, res, next) {
  try {
    const { code, name, building = null } = req.body;

    const result = await query(
      `INSERT INTO departments (code, name, building)
       VALUES (?, ?, ?)`,
      [code.trim(), name.trim(), building]
    );

    await recordAudit({
      userId: req.user.id,
      action: 'DEPARTMENT_CREATED',
      entityType: 'departments',
      entityId: result.insertId,
      newValues: { code, name, building },
      ipAddress: req.ip,
    });

    return res.status(201).json({
      success: true,
      message: 'Department created successfully.',
      departmentId: result.insertId,
    });
  } catch (err) {
    return next(err);
  }
}

async function createAcademicYear(req, res, next) {
  try {
    const { label, startDate, endDate, isCurrent = false } = req.body;

    if (new Date(startDate) >= new Date(endDate)) {
      return res.status(400).json({
        success: false,
        message: 'End date must be after start date.',
      });
    }

    const result = await withTransaction(async (conn) => {
      if (isCurrent) {
        await conn.execute(
          'UPDATE academic_years SET is_current = 0'
        );
      }

      const [insertResult] = await conn.execute(
        `INSERT INTO academic_years
         (label, start_date, end_date, is_current)
         VALUES (?, ?, ?, ?)`,
        [label.trim(), startDate, endDate, isCurrent ? 1 : 0]
      );

      return insertResult.insertId;
    });

    await recordAudit({
      userId: req.user.id,
      action: 'ACADEMIC_YEAR_CREATED',
      entityType: 'academic_years',
      entityId: result,
      newValues: { label, startDate, endDate, isCurrent },
      ipAddress: req.ip,
    });

    return res.status(201).json({
      success: true,
      message: 'Academic year created successfully.',
      academicYearId: result,
    });
  } catch (err) {
    return next(err);
  }
}

async function createSemester(req, res, next) {
  try {
    const { academicYearId, number, name } = req.body;

    const year = await queryOne(
      'SELECT id FROM academic_years WHERE id = ?',
      [academicYearId]
    );

    if (!year) {
      return res.status(400).json({
        success: false,
        message: 'Academic year not found.',
      });
    }

    const result = await query(
      `INSERT INTO semesters (academic_year_id, number, name)
       VALUES (?, ?, ?)`,
      [academicYearId, number, name.trim()]
    );

    await recordAudit({
      userId: req.user.id,
      action: 'SEMESTER_CREATED',
      entityType: 'semesters',
      entityId: result.insertId,
      newValues: { academicYearId, number, name },
      ipAddress: req.ip,
    });

    return res.status(201).json({
      success: true,
      message: 'Semester created successfully.',
      semesterId: result.insertId,
    });
  } catch (err) {
    return next(err);
  }
}

async function createSection(req, res, next) {
  try {
    const {
      departmentId,
      semesterId,
      name,
      roomNumber = null,
      capacity = null,
    } = req.body;

    const semester = await queryOne(
      'SELECT id FROM semesters WHERE id = ?',
      [semesterId]
    );

    const department = await queryOne(
      'SELECT id FROM departments WHERE id = ? AND is_active = 1',
      [departmentId]
    );

    if (!semester || !department) {
      return res.status(400).json({
        success: false,
        message: 'Invalid department or semester.',
      });
    }

    const result = await query(
      `INSERT INTO sections
       (department_id, semester_id, name, room_number, capacity)
       VALUES (?, ?, ?, ?, ?)`,
      [departmentId, semesterId, name.trim(), roomNumber, capacity]
    );

    await recordAudit({
      userId: req.user.id,
      action: 'SECTION_CREATED',
      entityType: 'sections',
      entityId: result.insertId,
      newValues: { departmentId, semesterId, name, roomNumber, capacity },
      ipAddress: req.ip,
    });

    return res.status(201).json({
      success: true,
      message: 'Section created successfully.',
      sectionId: result.insertId,
    });
  } catch (err) {
    return next(err);
  }
}

async function createSubject(req, res, next) {
  try {
    const {
      code,
      name,
      departmentId,
      semesterId,
      credits = 4.0,
      subjectType = 'theory',
    } = req.body;

    const [department, semester] = await Promise.all([
      queryOne(
        'SELECT id FROM departments WHERE id = ? AND is_active = 1',
        [departmentId]
      ),
      queryOne(
        'SELECT id FROM semesters WHERE id = ?',
        [semesterId]
      ),
    ]);

    if (!department || !semester) {
      return res.status(400).json({
        success: false,
        message: 'Invalid department or semester.',
      });
    }

    const result = await query(
      `INSERT INTO subjects
       (code, name, department_id, semester_id, credits, subject_type)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [code.trim(), name.trim(), departmentId, semesterId, credits, subjectType]
    );

    await recordAudit({
      userId: req.user.id,
      action: 'SUBJECT_CREATED',
      entityType: 'subjects',
      entityId: result.insertId,
      newValues: { code, name, departmentId, semesterId, credits, subjectType },
      ipAddress: req.ip,
    });

    return res.status(201).json({
      success: true,
      message: 'Subject created successfully.',
      subjectId: result.insertId,
    });
  } catch (err) {
    return next(err);
  }
}

async function getAuditLogs(req, res, next) {
  try {
    const logs = await query(`
      SELECT
        a.id,
        a.created_at,
        a.action,
        a.entity_type,
        a.entity_id,
        a.ip_address,
        u.full_name,
        u.username
      FROM audit_logs a
      LEFT JOIN users u ON u.id = a.user_id
      ORDER BY a.created_at DESC
      LIMIT 200
    `);

    return res.json({ success: true, logs });
  } catch (err) {
    return next(err);
  }
}

async function getSettings(req, res, next) {
  try {
    const storedSettings = await query(
      `SELECT setting_key, setting_value
       FROM system_settings
       ORDER BY setting_key`
    );

    const defaults = {
      institution_name: 'CampusSphere',
      low_attendance_threshold: '75',
      max_upload_mb: String(env.upload.maxFileSizeMb),
    };

    const settingsMap = { ...defaults };

    for (const setting of storedSettings) {
      settingsMap[setting.setting_key] = setting.setting_value;
    }

    const settings = Object.entries(settingsMap).map(
      ([setting_key, setting_value]) => ({
        setting_key,
        setting_value,
      })
    );

    return res.json({
      success: true,
      settings,
      aiStatus: aiStatus(),
    });
  } catch (err) {
    return next(err);
  }
}

async function updateSettings(req, res, next) {
  try {
    const { settings } = req.body;

    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
      return res.status(400).json({
        success: false,
        message: 'A valid settings object is required.',
      });
    }

    const allowedKeys = new Set([
      'institution_name',
      'low_attendance_threshold',
      'max_upload_mb',
    ]);

    const entries = Object.entries(settings);

    if (!entries.length) {
      return res.status(400).json({
        success: false,
        message: 'No settings were provided.',
      });
    }

    for (const [key, value] of entries) {
      if (!allowedKeys.has(key)) {
        return res.status(400).json({
          success: false,
          message: `Setting '${key}' is not allowed.`,
        });
      }

      if (key === 'institution_name') {
        if (typeof value !== 'string' || !value.trim()) {
          return res.status(400).json({
            success: false,
            message: 'Institution name cannot be empty.',
          });
        }
      }

      if (key === 'low_attendance_threshold') {
        const number = Number(value);
        if (!Number.isFinite(number) || number < 50 || number > 95) {
          return res.status(400).json({
            success: false,
            message: 'Attendance threshold must be between 50 and 95.',
          });
        }
      }

      if (key === 'max_upload_mb') {
        const number = Number(value);
        if (!Number.isInteger(number) || number < 1 || number > 50) {
          return res.status(400).json({
            success: false,
            message: 'Maximum upload size must be between 1 and 50 MB.',
          });
        }
      }
    }

    for (const [key, value] of entries) {
      const settingValue =
        typeof value === 'string' ? value.trim() : String(value);

      await query(
        `INSERT INTO system_settings
         (setting_key, setting_value, updated_by)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE
           setting_value = VALUES(setting_value),
           updated_by = VALUES(updated_by)`,
        [key, settingValue, req.user.id]
      );
    }

    await recordAudit({
      userId: req.user.id,
      action: 'SYSTEM_SETTINGS_UPDATED',
      entityType: 'system_settings',
      newValues: settings,
      ipAddress: req.ip,
    });

    return res.json({
      success: true,
      message: 'Settings updated successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDashboard,
  listUsers,
  createUser,
  toggleUserStatus,
  resetUserPassword,
  getAcademicStructure,
  createDepartment,
  createAcademicYear,
  createSemester,
  createSection,
  createSubject,
  getAuditLogs,
  getSettings,
  updateSettings,
};