const { query, queryOne } = require('../config/db');
const { createBulkNotifications, createNotification } = require('../services/notificationService');

// --- ANNOUNCEMENTS ---
async function listAnnouncements(req, res, next) {
  try {
    const params = [];
    let sql = `
      SELECT a.*, u.full_name AS author_name, r.display_name AS author_role,
             d.code AS department_code, sec.name AS section_name
      FROM announcements a
      JOIN users u ON u.id = a.author_user_id
      JOIN roles r ON r.id = u.role_id
      LEFT JOIN departments d ON d.id = a.department_id
      LEFT JOIN sections sec ON sec.id = a.section_id
      WHERE 1=1`;

    if (req.user.role === 'student') {
      sql += ` AND a.target_role IN ('all', 'student')
               AND (a.department_id IS NULL OR a.department_id = ?)
               AND (a.section_id IS NULL OR a.section_id = ?)`;
      params.push(req.user.departmentId, req.user.sectionId);
    } else if (req.user.role === 'professor') {
      sql += ` AND (a.author_user_id = ? OR (a.target_role IN ('all', 'professor') AND (a.department_id IS NULL OR a.department_id = ?)))`;
      params.push(req.user.id, req.user.departmentId);
    } else if (req.user.role === 'hod') {
      sql += ` AND (a.department_id IS NULL OR a.department_id = ?)`;
      params.push(req.user.departmentId);
    }

    sql += ' ORDER BY a.is_pinned DESC, a.created_at DESC';
    const announcements = await query(sql, params);
    return res.json({ success: true, announcements });
  } catch (err) {
    return next(err);
  }
}

async function createAnnouncement(req, res, next) {
  try {
    const {
      title,
      content,
      targetRole = 'all',
      departmentId = null,
      semesterId = null,
      sectionId = null,
      priority = 'normal',
      isPinned = false,
    } = req.body;

    const effectiveDept = req.user.role === 'super_admin' ? (departmentId || null) : req.user.departmentId;

    const result = await query(
      `INSERT INTO announcements (author_user_id, department_id, semester_id, section_id, target_role, title, content, priority, is_pinned)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, effectiveDept, semesterId || null, sectionId || null, targetRole, title, content, priority, isPinned ? 1 : 0]
    );

    // Notify targeted users
    let targetSql = 'SELECT u.id FROM users u JOIN roles r ON r.id = u.role_id LEFT JOIN students s ON s.user_id = u.id LEFT JOIN professors p ON p.user_id = u.id WHERE u.is_active = 1 AND u.id != ?';
    const tParams = [req.user.id];
    if (targetRole !== 'all') {
      targetSql += ' AND r.name = ?';
      tParams.push(targetRole);
    }
    if (effectiveDept) {
      targetSql += ' AND COALESCE(s.department_id, p.department_id) = ?';
      tParams.push(effectiveDept);
    }
    if (sectionId) {
      targetSql += ' AND s.section_id = ?';
      tParams.push(sectionId);
    }
    const recipients = await query(targetSql, tParams);
    await createBulkNotifications(
      recipients.map((r) => r.id),
      {
        category: 'announcement',
        title: `Announcement: ${title}`,
        message: content.slice(0, 140),
        link: targetRole === 'professor' ? '/professor/announcements' : '/student/announcements',
      }
    );

    const announcement = await queryOne('SELECT * FROM announcements WHERE id = ?', [result.insertId]);
    return res.status(201).json({ success: true, message: 'Announcement published.', announcement });
  } catch (err) {
    return next(err);
  }
}

async function deleteAnnouncement(req, res, next) {
  try {
    const row = await queryOne('SELECT * FROM announcements WHERE id = ?', [req.params.id]);
    if (!row) return res.status(404).json({ success: false, message: 'Announcement not found.' });
    if (req.user.role !== 'super_admin' && req.user.role !== 'hod' && row.author_user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }
    await query('DELETE FROM announcements WHERE id = ?', [req.params.id]);
    return res.json({ success: true, message: 'Announcement removed.' });
  } catch (err) {
    return next(err);
  }
}

// --- NOTIFICATIONS ---
async function listNotifications(req, res, next) {
  try {
    const notifications = await query(
      `SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 40`,
      [req.user.id]
    );
    const unreadCount = notifications.filter((n) => !n.is_read).length;
    return res.json({ success: true, unreadCount, notifications });
  } catch (err) {
    return next(err);
  }
}

async function markNotificationRead(req, res, next) {
  try {
    await query('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    return res.json({ success: true });
  } catch (err) {
    return next(err);
  }
}

async function markAllNotificationsRead(req, res, next) {
  try {
    await query('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [req.user.id]);
    return res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (err) {
    return next(err);
  }
}

// --- MESSAGES & ACADEMIC DOUBTS ---
async function getMessageContacts(req, res, next) {
  try {
    let contacts = [];
    if (req.user.role === 'student') {
      contacts = await query(
        `SELECT DISTINCT u.id, u.full_name, u.email, r.display_name AS role_display,
                p.faculty_id AS institutional_id, sub.id AS subject_id, sub.code AS subject_code, sub.name AS subject_name
         FROM student_enrollments se
         JOIN professor_subjects ps ON ps.subject_id = se.subject_id AND ps.section_id = se.section_id
         JOIN professors p ON p.id = ps.professor_id
         JOIN users u ON u.id = p.user_id
         JOIN roles r ON r.id = u.role_id
         JOIN subjects sub ON sub.id = se.subject_id
         WHERE se.student_id = ?
         ORDER BY u.full_name`,
        [req.user.studentId]
      );
    } else if (req.user.role === 'professor') {
      contacts = await query(
        `SELECT DISTINCT u.id, u.full_name, u.email, r.display_name AS role_display,
                s.usn AS institutional_id, sub.id AS subject_id, sub.code AS subject_code
         FROM professor_subjects ps
         JOIN student_enrollments se ON se.subject_id = ps.subject_id AND se.section_id = ps.section_id
         JOIN students s ON s.id = se.student_id
         JOIN users u ON u.id = s.user_id
         JOIN roles r ON r.id = u.role_id
         JOIN subjects sub ON sub.id = ps.subject_id
         WHERE ps.professor_id = ?
         ORDER BY u.full_name`,
        [req.user.professorId]
      );
    } else {
      contacts = await query(
        `SELECT u.id, u.full_name, u.email, r.display_name AS role_display
         FROM users u JOIN roles r ON r.id = u.role_id
         WHERE u.is_active = 1 AND u.id != ?
         ORDER BY u.full_name LIMIT 50`,
        [req.user.id]
      );
    }
    return res.json({ success: true, contacts });
  } catch (err) {
    return next(err);
  }
}

async function listMessages(req, res, next) {
  try {
    const messages = await query(
      `SELECT m.*,
              su.full_name AS sender_name, sr.name AS sender_role,
              ru.full_name AS receiver_name, rr.name AS receiver_role,
              sub.code AS subject_code, sub.name AS subject_name
       FROM messages m
       JOIN users su ON su.id = m.sender_id
       JOIN roles sr ON sr.id = su.role_id
       JOIN users ru ON ru.id = m.receiver_id
       JOIN roles rr ON rr.id = ru.role_id
       LEFT JOIN subjects sub ON sub.id = m.subject_id
       WHERE m.sender_id = ? OR m.receiver_id = ?
       ORDER BY m.created_at DESC`,
      [req.user.id, req.user.id]
    );
    return res.json({ success: true, messages });
  } catch (err) {
    return next(err);
  }
}

async function sendMessage(req, res, next) {
  try {
    const { receiverId, subjectId = null, threadType = 'direct', subjectLine, body } = req.body;
    const result = await query(
      `INSERT INTO messages (sender_id, receiver_id, subject_id, thread_type, subject_line, body)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user.id, receiverId, subjectId || null, threadType, subjectLine, body]
    );

    const receiver = await queryOne(
      'SELECT u.id, r.name AS role FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?',
      [receiverId]
    );
    if (receiver) {
      await createNotification({
        userId: receiver.id,
        category: 'system',
        title: threadType === 'doubt' ? `Academic Doubt: ${subjectLine}` : `New Message from ${req.user.fullName}`,
        message: body.slice(0, 120),
        link: receiver.role === 'professor' ? '/professor/messages' : '/student/messages',
      });
    }

    const msg = await queryOne('SELECT * FROM messages WHERE id = ?', [result.insertId]);
    return res.status(201).json({ success: true, message: 'Message sent.', data: msg });
  } catch (err) {
    return next(err);
  }
}

async function markMessageRead(req, res, next) {
  try {
    await query('UPDATE messages SET is_read = 1 WHERE id = ? AND receiver_id = ?', [req.params.id, req.user.id]);
    return res.json({ success: true });
  } catch (err) {
    return next(err);
  }
}

// --- EVENTS, PLACEMENTS & INTERNSHIPS ---
async function listEvents(req, res, next) {
  try {
    const { category } = req.query;
    let sql = `
      SELECT e.*, d.code AS department_code, u.full_name AS creator_name
      FROM events e
      LEFT JOIN departments d ON d.id = e.department_id
      JOIN users u ON u.id = e.created_by
      WHERE e.is_active = 1`;
    const params = [];
    if (category) {
      sql += ' AND e.category = ?';
      params.push(category);
    }
    sql += ' ORDER BY e.event_date ASC';
    const events = await query(sql, params);
    return res.json({ success: true, events });
  } catch (err) {
    return next(err);
  }
}

async function createEvent(req, res, next) {
  try {
    const { title, category = 'event', description, eventDate, location = '', organizer = '', registrationLink = null, departmentId = null } = req.body;
    const result = await query(
      `INSERT INTO events (department_id, created_by, title, category, description, event_date, location, organizer, registration_link)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [departmentId || req.user.departmentId || null, req.user.id, title, category, description, eventDate, location, organizer, registrationLink]
    );
    return res.status(201).json({ success: true, message: 'Event published.', id: result.insertId });
  } catch (err) {
    return next(err);
  }
}

// --- FEEDBACK ---
async function listFeedback(req, res, next) {
  try {
    let sql = `
      SELECT f.id, f.category, f.rating, f.comments, f.is_anonymous, f.status, f.created_at,
             sub.code AS subject_code, sub.name AS subject_name,
             CASE WHEN f.is_anonymous = 1 AND ? != 'student' THEN 'Anonymous Student' ELSE su.full_name END AS student_name,
             pu.full_name AS professor_name
      FROM feedback f
      JOIN students s ON s.id = f.student_id
      JOIN users su ON su.id = s.user_id
      LEFT JOIN subjects sub ON sub.id = f.subject_id
      LEFT JOIN professors p ON p.id = f.professor_id
      LEFT JOIN users pu ON pu.id = p.user_id
      WHERE 1=1`;
    const params = [req.user.role];

    if (req.user.role === 'student') {
      sql += ' AND f.student_id = ?';
      params.push(req.user.studentId);
    } else if (req.user.role === 'hod') {
      sql += ' AND s.department_id = ?';
      params.push(req.user.departmentId);
    }
    sql += ' ORDER BY f.created_at DESC';
    const items = await query(sql, params);
    return res.json({ success: true, feedback: items });
  } catch (err) {
    return next(err);
  }
}

async function submitFeedback(req, res, next) {
  try {
    const { subjectId = null, professorId = null, category = 'course', rating, comments, isAnonymous = false } = req.body;
    const result = await query(
      `INSERT INTO feedback (student_id, subject_id, professor_id, category, rating, comments, is_anonymous)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.user.studentId, subjectId || null, professorId || null, category, Number(rating), comments, isAnonymous ? 1 : 0]
    );
    return res.status(201).json({ success: true, message: 'Thank you! Your feedback has been submitted.', id: result.insertId });
  } catch (err) {
    return next(err);
  }
}

// --- LIBRARY ---
async function getLibrary(req, res, next) {
  try {
    const { search, category } = req.query;
    let bookSql = `
      SELECT b.*, d.code AS department_code
      FROM library_books b
      LEFT JOIN departments d ON d.id = b.department_id
      WHERE 1=1`;
    const params = [];
    if (search) {
      bookSql += ' AND (b.title LIKE ? OR b.author LIKE ? OR b.isbn LIKE ?)';
      const like = `%${search}%`;
      params.push(like, like, like);
    }
    if (category) {
      bookSql += ' AND b.category = ?';
      params.push(category);
    }
    bookSql += ' ORDER BY b.title';
    const books = await query(bookSql, params);

    let issues = [];
    if (req.user.role === 'student') {
      issues = await query(
        `SELECT li.*, b.title, b.author, b.isbn, b.shelf_location
         FROM library_issues li
         JOIN library_books b ON b.id = li.book_id
         WHERE li.student_id = ?
         ORDER BY li.issued_date DESC`,
        [req.user.studentId]
      );
    }

    return res.json({ success: true, books, issues });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listAnnouncements,
  createAnnouncement,
  deleteAnnouncement,
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getMessageContacts,
  listMessages,
  sendMessage,
  markMessageRead,
  listEvents,
  createEvent,
  listFeedback,
  submitFeedback,
  getLibrary,
};
