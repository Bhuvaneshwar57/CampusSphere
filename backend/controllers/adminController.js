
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
      batchYear = 2026,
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

    const passwordHash = await hashPassword(password);

    const createdUserId = await withTransaction(async (conn) => {
      const [userRes] = await conn.execute(
        `INSERT INTO users (role_id, username, email, password_hash, full_name, phone, is_active)
         VALUES (?, ?, ?, ?, ?, ?, 1)`,
        [roleRow.id, username, email, passwordHash, fullName, phone]
      );

      const userId = userRes.insertId;

      if (role === 'student') {
        const [stuRes] = await conn.execute(
          `INSERT INTO students (user_id, usn, admission_number, department_id, current_semester_id, section_id, batch_year)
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

        const studentId = stuRes.insertId;

        const [ayRows] = await conn.execute(
          'SELECT id FROM academic_years WHERE is_current = 1 LIMIT 1'
        );
        const ayId = ayRows[0]?.id || 2;

        const [subRows] = await conn.execute(
          'SELECT id FROM subjects WHERE department_id = ? AND semester_id = ? AND is_active = 1',
          [departmentId, semesterId]
        );

        for (const sub of subRows) {
          await conn.execute(
            `INSERT IGNORE INTO student_enrollments (student_id, subject_id, semester_id, section_id, academic_year_id)
             VALUES (?, ?, ?, ?, ?)`,
            [studentId, sub.id, semesterId, sectionId, ayId]
          );
        }
      } else if (role === 'professor') {
        await conn.execute(
          `INSERT INTO professors (user_id, faculty_id, department_id, designation, qualification)
           VALUES (?, ?, ?, ?, ?)`,
          [userId, facultyId || username, departmentId, designation, qualification]
        );
      } else if (role === 'hod') {
        await conn.execute(
          `INSERT INTO hods (user_id, faculty_id, department_id, qualification, appointed_date)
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
