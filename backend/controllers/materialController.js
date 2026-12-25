const { query, queryOne } = require('../config/db');
const { verifyProfessorSubjectAccess } = require('../middleware/roleMiddleware');
const { createBulkNotifications } = require('../services/notificationService');
const { recordAudit } = require('../services/auditService');

async function listMaterials(req, res, next) {
  try {
    const { subjectId, type, bookmarkedOnly, search } = req.query;
    const params = [];

    let sql = `
      SELECT sm.*, sub.code AS subject_code, sub.name AS subject_name,
             u.full_name AS professor_name, sec.name AS section_name`;

    if (req.user.role === 'student') {
      sql += `, CASE WHEN bm.id IS NOT NULL THEN 1 ELSE 0 END AS is_bookmarked`;
    } else {
      sql += `, 0 AS is_bookmarked`;
    }

    sql += `
      FROM study_materials sm
      JOIN subjects sub ON sub.id = sm.subject_id
      JOIN professors p ON p.id = sm.professor_id
      JOIN users u ON u.id = p.user_id
      LEFT JOIN sections sec ON sec.id = sm.section_id`;

    if (req.user.role === 'student') {
      sql += `
      JOIN student_enrollments se ON se.subject_id = sm.subject_id AND se.student_id = ?
      LEFT JOIN study_material_bookmarks bm ON bm.material_id = sm.id AND bm.student_id = ?
      WHERE sm.is_published = 1 AND (sm.section_id IS NULL OR sm.section_id = se.section_id)`;
      params.push(req.user.studentId, req.user.studentId);
    } else if (req.user.role === 'professor') {
      sql += `
      WHERE (sm.professor_id = ? OR EXISTS (
        SELECT 1 FROM professor_subjects ps WHERE ps.professor_id = ? AND ps.subject_id = sm.subject_id
      ))`;
      params.push(req.user.professorId, req.user.professorId);
    } else if (req.user.role === 'hod') {
      sql += ' WHERE sub.department_id = ?';
      params.push(req.user.departmentId);
    } else {
      sql += ' WHERE 1=1';
    }

    if (subjectId) {
      sql += ' AND sm.subject_id = ?';
      params.push(subjectId);
    }
    if (type) {
      sql += ' AND sm.material_type = ?';
      params.push(type);
    }
    if (req.user.role === 'student' && bookmarkedOnly === 'true') {
      sql += ' AND bm.id IS NOT NULL';
    }
    if (search) {
      sql += ' AND (sm.title LIKE ? OR sm.module_title LIKE ? OR sub.name LIKE ? OR sub.code LIKE ?)';
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }

    sql += ' ORDER BY sub.code ASC, sm.module_number ASC, sm.created_at DESC';
    const materials = await query(sql, params);
    return res.json({ success: true, materials });
  } catch (err) {
    return next(err);
  }
}

async function createMaterial(req, res, next) {
  try {
    const {
      subjectId,
      sectionId = null,
      moduleNumber = 1,
      moduleTitle,
      title,
      description = '',
      materialType = 'notes',
      externalUrl = null,
      isPublished = true,
    } = req.body;

    if (req.user.role === 'professor') {
      const allowed = await verifyProfessorSubjectAccess(req.user.professorId, subjectId, sectionId || null);
      if (!allowed) {
        return res.status(403).json({ success: false, message: 'You are not assigned to this subject.' });
      }
    }

    const fileUrl = req.file ? `/api/files/materials/${req.file.filename}` : null;
    const fileName = req.file ? req.file.originalname : null;
    const fileSize = req.file ? req.file.size : null;

    const result = await query(
      `INSERT INTO study_materials
       (subject_id, professor_id, section_id, module_number, module_title, title, description, material_type, file_url, file_name, file_size_bytes, external_url, is_published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        subjectId,
        req.user.professorId,
        sectionId || null,
        Number(moduleNumber),
        moduleTitle || `Module ${moduleNumber}`,
        title,
        description,
        materialType,
        fileUrl,
        fileName,
        fileSize,
        externalUrl || null,
        isPublished === 'false' || isPublished === false ? 0 : 1,
      ]
    );

    if (isPublished !== 'false' && isPublished !== false) {
      const enrolled = await query(
        `SELECT DISTINCT s.user_id
         FROM student_enrollments se
         JOIN students s ON s.id = se.student_id
         WHERE se.subject_id = ? ${sectionId ? 'AND se.section_id = ?' : ''}`,
        sectionId ? [subjectId, sectionId] : [subjectId]
      );
      await createBulkNotifications(
        enrolled.map((e) => e.user_id),
        {
          category: 'material',
          title: `New Study Material: ${title}`,
          message: `Uploaded under Module ${moduleNumber} (${moduleTitle || 'Resources'}).`,
          link: '/student/materials',
        }
      );
    }

    await recordAudit({
      userId: req.user.id,
      action: 'MATERIAL_CREATED',
      entityType: 'study_materials',
      entityId: result.insertId,
      newValues: { title, subjectId, materialType },
      ipAddress: req.ip,
    });

    const material = await queryOne('SELECT * FROM study_materials WHERE id = ?', [result.insertId]);
    return res.status(201).json({ success: true, message: 'Study material published.', material });
  } catch (err) {
    return next(err);
  }
}

async function updateMaterial(req, res, next) {
  try {
    const { id } = req.params;
    const existing = await queryOne('SELECT * FROM study_materials WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ success: false, message: 'Material not found.' });

    if (req.user.role === 'professor' && existing.professor_id !== req.user.professorId) {
      return res.status(403).json({ success: false, message: 'You can only edit your own materials.' });
    }

    const { moduleNumber, moduleTitle, title, description, materialType, externalUrl, isPublished } = req.body;
    await query(
      `UPDATE study_materials
       SET module_number = COALESCE(?, module_number),
           module_title = COALESCE(?, module_title),
           title = COALESCE(?, title),
           description = COALESCE(?, description),
           material_type = COALESCE(?, material_type),
           external_url = COALESCE(?, external_url),
           is_published = COALESCE(?, is_published)
       WHERE id = ?`,
      [
        moduleNumber ?? null,
        moduleTitle ?? null,
        title ?? null,
        description ?? null,
        materialType ?? null,
        externalUrl ?? null,
        isPublished !== undefined ? (isPublished ? 1 : 0) : null,
        id,
      ]
    );

    const material = await queryOne('SELECT * FROM study_materials WHERE id = ?', [id]);
    return res.json({ success: true, message: 'Study material updated.', material });
  } catch (err) {
    return next(err);
  }
}

async function deleteMaterial(req, res, next) {
  try {
    const { id } = req.params;
    const existing = await queryOne('SELECT * FROM study_materials WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ success: false, message: 'Material not found.' });

    if (req.user.role === 'professor' && existing.professor_id !== req.user.professorId) {
      return res.status(403).json({ success: false, message: 'You can only delete your own materials.' });
    }

    await query('DELETE FROM study_materials WHERE id = ?', [id]);
    return res.json({ success: true, message: 'Study material deleted.' });
  } catch (err) {
    return next(err);
  }
}

async function toggleBookmark(req, res, next) {
  try {
    const { id } = req.params;
    const studentId = req.user.studentId;
    const existing = await queryOne(
      'SELECT id FROM study_material_bookmarks WHERE student_id = ? AND material_id = ?',
      [studentId, id]
    );
    if (existing) {
      await query('DELETE FROM study_material_bookmarks WHERE id = ?', [existing.id]);
      return res.json({ success: true, bookmarked: false, message: 'Bookmark removed.' });
    }
    await query('INSERT INTO study_material_bookmarks (student_id, material_id) VALUES (?, ?)', [studentId, id]);
    return res.json({ success: true, bookmarked: true, message: 'Material bookmarked.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listMaterials,
  createMaterial,
  updateMaterial,
  deleteMaterial,
  toggleBookmark,
};
