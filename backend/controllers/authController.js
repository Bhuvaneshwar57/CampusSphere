const crypto = require('crypto');
const { query, queryOne } = require('../config/db');
const { comparePassword, hashPassword } = require('../utils/hash');
const { signToken } = require('../utils/jwt');
const { recordAudit } = require('../services/auditService');
const env = require('../config/env');

async function getFullUserProfile(userId) {
  return queryOne(
    `SELECT u.id, u.username, u.email, u.full_name, u.phone, u.avatar_url, u.theme_preference, u.is_active, u.last_login_at,
            r.name AS role, r.display_name AS role_display,
            s.id AS student_id, s.usn, s.admission_number, s.batch_year, s.dob, s.gender, s.blood_group,
            s.guardian_name, s.guardian_phone, s.address, s.current_semester_id, s.section_id,
            p.id AS professor_id, p.faculty_id AS prof_faculty_id, p.designation, p.qualification AS prof_qualification,
            p.specialization, p.joining_date, p.cabin_number,
            h.id AS hod_id, h.faculty_id AS hod_faculty_id, h.qualification AS hod_qualification,
            h.appointed_date, h.office_room,
            COALESCE(d_s.id, d_p.id, d_h.id) AS department_id,
            COALESCE(d_s.code, d_p.code, d_h.code) AS department_code,
            COALESCE(d_s.name, d_p.name, d_h.name) AS department_name,
            sem.number AS semester_number, sem.name AS semester_name,
            sec.name AS section_name, sec.room_number
     FROM users u
     JOIN roles r ON r.id = u.role_id
     LEFT JOIN students s ON s.user_id = u.id
     LEFT JOIN professors p ON p.user_id = u.id
     LEFT JOIN hods h ON h.user_id = u.id
     LEFT JOIN departments d_s ON d_s.id = s.department_id
     LEFT JOIN departments d_p ON d_p.id = p.department_id
     LEFT JOIN departments d_h ON d_h.id = h.department_id
     LEFT JOIN semesters sem ON sem.id = s.current_semester_id
     LEFT JOIN sections sec ON sec.id = s.section_id
     WHERE u.id = ?`,
    [userId]
  );
}

async function login(req, res, next) {
  try {
    const { identifier, password, rememberMe = false } = req.body;
    const cleanId = String(identifier || '').trim();

    const userRow = await queryOne(
      `SELECT u.id, u.username, u.email, u.password_hash, u.full_name, u.is_active, r.name AS role
       FROM users u
       JOIN roles r ON r.id = u.role_id
       LEFT JOIN students s ON s.user_id = u.id
       LEFT JOIN professors p ON p.user_id = u.id
       LEFT JOIN hods h ON h.user_id = u.id
       WHERE u.username = ? OR u.email = ? OR s.usn = ? OR p.faculty_id = ? OR h.faculty_id = ?
       LIMIT 1`,
      [cleanId, cleanId, cleanId, cleanId, cleanId]
    );

    if (!userRow) {
      return res.status(401).json({ success: false, message: 'Invalid username/USN/Faculty ID or password.' });
    }

    if (!userRow.is_active) {
      return res.status(403).json({ success: false, message: 'Your account has been deactivated. Contact the administrator.' });
    }

    const valid = await comparePassword(String(password || ''), userRow.password_hash);
    if (!valid) {
      await recordAudit({
        userId: userRow.id,
        action: 'LOGIN_FAILED',
        entityType: 'users',
        entityId: userRow.id,
        ipAddress: req.ip,
      });
      return res.status(401).json({ success: false, message: 'Invalid username/USN/Faculty ID or password.' });
    }

    await query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [userRow.id]);
    const profile = await getFullUserProfile(userRow.id);
    const token = signToken({ userId: userRow.id, role: userRow.role }, Boolean(rememberMe));

    await recordAudit({
      userId: userRow.id,
      action: 'LOGIN_SUCCESS',
      entityType: 'users',
      entityId: userRow.id,
      ipAddress: req.ip,
    });

    return res.json({
      success: true,
      message: `Welcome back, ${profile.full_name}!`,
      token,
      user: profile,
    });
  } catch (err) {
    return next(err);
  }
}

async function getMe(req, res, next) {
  try {
    const profile = await getFullUserProfile(req.user.id);
    return res.json({ success: true, user: profile });
  } catch (err) {
    return next(err);
  }
}

async function logout(req, res, next) {
  try {
    await recordAudit({
      userId: req.user.id,
      action: 'LOGOUT',
      entityType: 'users',
      entityId: req.user.id,
      ipAddress: req.ip,
    });
    return res.json({ success: true, message: 'Logged out successfully.' });
  } catch (err) {
    return next(err);
  }
}

async function forgotPassword(req, res, next) {
  try {
    const cleanId = String(req.body.identifier || '').trim();
    const user = await queryOne(
      `SELECT u.id, u.email, u.full_name
       FROM users u
       LEFT JOIN students s ON s.user_id = u.id
       LEFT JOIN professors p ON p.user_id = u.id
       LEFT JOIN hods h ON h.user_id = u.id
       WHERE u.username = ? OR u.email = ? OR s.usn = ? OR p.faculty_id = ? OR h.faculty_id = ?
       LIMIT 1`,
      [cleanId, cleanId, cleanId, cleanId, cleanId]
    );

    if (!user) {
      return res.json({
        success: true,
        message: 'If a matching account exists, password reset instructions have been generated.',
      });
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    await query(
      `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 MINUTE))`,
      [user.id, tokenHash]
    );

    await recordAudit({
      userId: user.id,
      action: 'PASSWORD_RESET_REQUESTED',
      entityType: 'users',
      entityId: user.id,
      ipAddress: req.ip,
    });

    const payload = {
      success: true,
      message: 'Password reset token generated (valid for 30 minutes).',
    };
    if (env.nodeEnv === 'development') {
      payload.devResetToken = rawToken;
    }
    return res.json(payload);
  } catch (err) {
    return next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { token, newPassword } = req.body;
    const tokenHash = crypto.createHash('sha256').update(String(token || '').trim()).digest('hex');

    const record = await queryOne(
      `SELECT id, user_id, expires_at, used_at
       FROM password_reset_tokens
       WHERE token_hash = ?
       ORDER BY id DESC LIMIT 1`,
      [tokenHash]
    );

    if (!record || record.used_at || new Date(record.expires_at) < new Date()) {
      return res.status(400).json({ success: false, message: 'Reset token is invalid or has expired.' });
    }

    const newHash = await hashPassword(newPassword);
    await query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, record.user_id]);
    await query('UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?', [record.id]);

    await recordAudit({
      userId: record.user_id,
      action: 'PASSWORD_RESET_COMPLETED',
      entityType: 'users',
      entityId: record.user_id,
      ipAddress: req.ip,
    });

    return res.json({ success: true, message: 'Password has been reset successfully. You can now log in.' });
  } catch (err) {
    return next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await queryOne('SELECT id, password_hash FROM users WHERE id = ?', [req.user.id]);
    const matches = await comparePassword(currentPassword, user.password_hash);
    if (!matches) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    }

    const newHash = await hashPassword(newPassword);
    await query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.user.id]);

    await recordAudit({
      userId: req.user.id,
      action: 'PASSWORD_CHANGED',
      entityType: 'users',
      entityId: req.user.id,
      ipAddress: req.ip,
    });

    return res.json({ success: true, message: 'Password updated successfully.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getFullUserProfile,
  login,
  getMe,
  logout,
  forgotPassword,
  resetPassword,
  changePassword,
};
