const { query } = require('../config/db');
const { getFullUserProfile } = require('./authController');
const { recordAudit } = require('../services/auditService');

async function getProfile(req, res, next) {
  try {
    const profile = await getFullUserProfile(req.user.id);
    return res.json({ success: true, profile });
  } catch (err) {
    return next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const { phone, themePreference, address, guardianPhone, cabinNumber, officeRoom } = req.body;

    if (phone !== undefined || themePreference !== undefined) {
      const updates = [];
      const params = [];
      if (phone !== undefined) {
        updates.push('phone = ?');
        params.push(phone);
      }
      if (themePreference && ['light', 'dark'].includes(themePreference)) {
        updates.push('theme_preference = ?');
        params.push(themePreference);
      }
      if (updates.length > 0) {
        params.push(req.user.id);
        await query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);
      }
    }

    if (req.user.role === 'student' && req.user.studentId && (address !== undefined || guardianPhone !== undefined)) {
      await query(
        `UPDATE students
         SET address = COALESCE(?, address),
             guardian_phone = COALESCE(?, guardian_phone)
         WHERE id = ?`,
        [address ?? null, guardianPhone ?? null, req.user.studentId]
      );
    }

    if (req.user.role === 'professor' && req.user.professorId && cabinNumber !== undefined) {
      await query('UPDATE professors SET cabin_number = ? WHERE id = ?', [cabinNumber, req.user.professorId]);
    }

    if (req.user.role === 'hod' && req.user.hodId && officeRoom !== undefined) {
      await query('UPDATE hods SET office_room = ? WHERE id = ?', [officeRoom, req.user.hodId]);
    }

    await recordAudit({
      userId: req.user.id,
      action: 'PROFILE_UPDATED',
      entityType: 'users',
      entityId: req.user.id,
      newValues: { phone, themePreference },
      ipAddress: req.ip,
    });

    const profile = await getFullUserProfile(req.user.id);
    return res.json({ success: true, message: 'Profile updated successfully.', profile });
  } catch (err) {
    return next(err);
  }
}

async function uploadAvatar(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please select an image file to upload.' });
    }
    const avatarUrl = `/api/files/profiles/${req.file.filename}`;
    await query('UPDATE users SET avatar_url = ? WHERE id = ?', [avatarUrl, req.user.id]);
    const profile = await getFullUserProfile(req.user.id);
    return res.json({ success: true, message: 'Profile picture updated.', avatarUrl, profile });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getProfile,
  updateProfile,
  uploadAvatar,
};
