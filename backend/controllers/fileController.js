
const { queryOne } = require('../config/db');
const supabase = require('../config/supabase');

const VALID_BUCKETS = new Set([
  'profiles',
  'materials',
  'assignments',
  'submissions',
]);

async function canAccessFile(req, bucket, fileUrl) {
  const user = req.user;

  if (bucket === 'profiles') {
    const profile = await queryOne(
      'SELECT id FROM users WHERE id = ? AND avatar_url = ?',
      [user.id, fileUrl]
    );

    return Boolean(profile);
  }

  if (bucket === 'materials') {
    const material = await queryOne(
      `SELECT sm.id
       FROM study_materials sm
       JOIN subjects sub ON sub.id = sm.subject_id
       WHERE sm.file_url = ?
       AND (
         (? = 'student' AND sm.is_published = 1 AND EXISTS (
           SELECT 1 FROM student_enrollments se
           WHERE se.student_id = ?
           AND se.subject_id = sm.subject_id
           AND (sm.section_id IS NULL OR sm.section_id = se.section_id)
         ))
         OR (? = 'professor' AND (
           sm.professor_id = ?
           OR EXISTS (
             SELECT 1 FROM professor_subjects ps
             WHERE ps.professor_id = ? AND ps.subject_id = sm.subject_id
           )
         ))
         OR (? = 'hod' AND sub.department_id = ?)
       )
       LIMIT 1`,
      [
        fileUrl,
        user.role, user.studentId,
        user.role, user.professorId, user.professorId,
        user.role, user.departmentId,
      ]
    );

    return Boolean(material);
  }

  if (bucket === 'assignments') {
    const assignment = await queryOne(
      `SELECT a.id
       FROM assignments a
       JOIN subjects sub ON sub.id = a.subject_id
       WHERE a.attachment_url = ?
       AND (
         (? = 'student' AND a.is_published = 1 AND EXISTS (
           SELECT 1 FROM student_enrollments se
           WHERE se.student_id = ?
           AND se.subject_id = a.subject_id
           AND se.section_id = a.section_id
         ))
         OR (? = 'professor' AND a.professor_id = ?)
         OR (? = 'hod' AND sub.department_id = ?)
       )
       LIMIT 1`,
      [
        fileUrl,
        user.role, user.studentId,
        user.role, user.professorId,
        user.role, user.departmentId,
      ]
    );

    return Boolean(assignment);
  }

  if (bucket === 'submissions') {
    const submission = await queryOne(
      `SELECT asub.id
       FROM assignment_submissions asub
       JOIN assignments a ON a.id = asub.assignment_id
       JOIN subjects sub ON sub.id = a.subject_id
       WHERE asub.file_url = ?
       AND (
         (? = 'student' AND asub.student_id = ?)
         OR (? = 'professor' AND a.professor_id = ?)
         OR (? = 'hod' AND sub.department_id = ?)
       )
       LIMIT 1`,
      [
        fileUrl,
        user.role, user.studentId,
        user.role, user.professorId,
        user.role, user.departmentId,
      ]
    );

    return Boolean(submission);
  }

  return false;
}

async function serveUploadedFile(req, res, next) {
  try {
    const { bucket, filename } = req.params;

    if (!VALID_BUCKETS.has(bucket)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid file category.',
      });
    }

    if (
      !filename ||
      filename !== require('path').basename(filename) ||
      filename.includes('..')
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid filename.',
      });
    }

    const fileUrl = `/api/files/${bucket}/${filename}`;

    const allowed = await canAccessFile(req, bucket, fileUrl);

    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to access this file.',
      });
    }

    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(filename, 60);

    if (error || !data?.signedUrl) {
      return res.status(404).json({
        success: false,
        message: 'File not found or unavailable.',
      });
    }

    return res.redirect(data.signedUrl);
  } catch (err) {
    return next(err);
  }
}

module.exports = { serveUploadedFile };

