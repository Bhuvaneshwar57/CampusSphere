const { query, queryOne, withTransaction } = require('../config/db');
const { verifyProfessorSubjectAccess } = require('../middleware/roleMiddleware');
const { createBulkNotifications } = require('../services/notificationService');

async function listQuizzes(req, res, next) {
  try {
    const params = [];
    let sql = `
      SELECT q.*, sub.code AS subject_code, sub.name AS subject_name, sec.name AS section_name,
             u.full_name AS professor_name,
             (SELECT COUNT(*) FROM quiz_questions qq WHERE qq.quiz_id = q.id) AS question_count`;

    if (req.user.role === 'student') {
      sql += `, qa.id AS attempt_id, qa.score, qa.max_score, qa.status AS attempt_status, qa.submitted_at`;
    } else {
      sql += `, (SELECT COUNT(*) FROM quiz_attempts qa2 WHERE qa2.quiz_id = q.id AND qa2.status = 'completed') AS attempt_count,
                (SELECT ROUND(IFNULL(AVG(qa3.score), 0), 1) FROM quiz_attempts qa3 WHERE qa3.quiz_id = q.id AND qa3.status = 'completed') AS avg_score`;
    }

    sql += `
      FROM quizzes q
      JOIN subjects sub ON sub.id = q.subject_id
      JOIN sections sec ON sec.id = q.section_id
      JOIN professors p ON p.id = q.professor_id
      JOIN users u ON u.id = p.user_id`;

    if (req.user.role === 'student') {
      sql += `
      JOIN student_enrollments se ON se.subject_id = q.subject_id AND se.section_id = q.section_id AND se.student_id = ?
      LEFT JOIN quiz_attempts qa ON qa.quiz_id = q.id AND qa.student_id = ?
      WHERE q.is_published = 1`;
      params.push(req.user.studentId, req.user.studentId);
    } else if (req.user.role === 'professor') {
      sql += ' WHERE q.professor_id = ?';
      params.push(req.user.professorId);
    } else if (req.user.role === 'hod') {
      sql += ' WHERE sub.department_id = ?';
      params.push(req.user.departmentId);
    } else {
      sql += ' WHERE 1=1';
    }

    sql += ' ORDER BY q.created_at DESC';
    const quizzes = await query(sql, params);
    return res.json({ success: true, quizzes });
  } catch (err) {
    return next(err);
  }
}

async function createQuiz(req, res, next) {
  try {
    const { subjectId, sectionId, title, description = '', timeLimitMinutes = 15, questions = [] } = req.body;
    if (!questions || questions.length === 0) {
      return res.status(400).json({ success: false, message: 'Add at least one MCQ question.' });
    }

    if (req.user.role === 'professor') {
      const allowed = await verifyProfessorSubjectAccess(req.user.professorId, subjectId, sectionId);
      if (!allowed) return res.status(403).json({ success: false, message: 'You are not assigned to this class.' });
    }

    const totalMarks = questions.reduce((acc, q) => acc + Number(q.marks || 1), 0);

    const quizId = await withTransaction(async (conn) => {
      const [quizRes] = await conn.execute(
        `INSERT INTO quizzes (subject_id, section_id, professor_id, title, description, time_limit_minutes, total_marks, is_published)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
        [subjectId, sectionId, req.user.professorId, title, description, Number(timeLimitMinutes), totalMarks]
      );
      const qId = quizRes.insertId;

      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        const [qqRes] = await conn.execute(
          `INSERT INTO quiz_questions (quiz_id, question_text, marks, question_order) VALUES (?, ?, ?, ?)`,
          [qId, q.questionText, Number(q.marks || 1), i + 1]
        );
        const questionId = qqRes.insertId;

        for (let j = 0; j < (q.options || []).length; j++) {
          const opt = q.options[j];
          const optText = typeof opt === 'string' ? opt : opt.optionText;
          const isCorrect = typeof opt === 'string' ? j === Number(q.correctIndex) : Boolean(opt.isCorrect);
          await conn.execute(
            `INSERT INTO quiz_options (question_id, option_text, is_correct) VALUES (?, ?, ?)`,
            [questionId, optText, isCorrect ? 1 : 0]
          );
        }
      }
      return qId;
    });

    const enrolled = await query(
      `SELECT DISTINCT s.user_id
       FROM student_enrollments se
       JOIN students s ON s.id = se.student_id
       WHERE se.subject_id = ? AND se.section_id = ?`,
      [subjectId, sectionId]
    );
    await createBulkNotifications(
      enrolled.map((e) => e.user_id),
      {
        category: 'quiz',
        title: `New Online Quiz: ${title}`,
        message: `${questions.length} questions • ${timeLimitMinutes} mins time limit.`,
        link: '/student/quizzes',
      }
    );

    return res.status(201).json({ success: true, message: 'Quiz published successfully.', quizId });
  } catch (err) {
    return next(err);
  }
}

async function deleteQuiz(req, res, next) {
  try {
    const quiz = await queryOne('SELECT * FROM quizzes WHERE id = ?', [req.params.id]);
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found.' });
    if (req.user.role === 'professor' && quiz.professor_id !== req.user.professorId) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }
    await query('DELETE FROM quizzes WHERE id = ?', [req.params.id]);
    return res.json({ success: true, message: 'Quiz deleted.' });
  } catch (err) {
    return next(err);
  }
}

async function startQuizAttempt(req, res, next) {
  try {
    const quizId = req.params.id;
    const studentId = req.user.studentId;

    const quiz = await queryOne(
      `SELECT q.*, sub.code AS subject_code, sub.name AS subject_name
       FROM quizzes q
       JOIN subjects sub ON sub.id = q.subject_id
       JOIN student_enrollments se ON se.subject_id = q.subject_id AND se.section_id = q.section_id
       WHERE q.id = ? AND se.student_id = ? AND q.is_published = 1`,
      [quizId, studentId]
    );
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found for your enrolled classes.' });

    const existingAttempt = await queryOne(
      'SELECT * FROM quiz_attempts WHERE quiz_id = ? AND student_id = ?',
      [quizId, studentId]
    );
    if (existingAttempt && existingAttempt.status === 'completed') {
      return res.status(400).json({ success: false, message: 'You have already completed this quiz.' });
    }

    let attemptId = existingAttempt?.id;
    if (!attemptId) {
      const ins = await query(
        `INSERT INTO quiz_attempts (quiz_id, student_id, max_score, status) VALUES (?, ?, ?, 'in_progress')`,
        [quizId, studentId, quiz.total_marks]
      );
      attemptId = ins.insertId;
    }

    const questions = await query(
      `SELECT id, question_text, marks, question_order FROM quiz_questions WHERE quiz_id = ? ORDER BY question_order`,
      [quizId]
    );
    const options = await query(
      `SELECT qo.id, qo.question_id, qo.option_text
       FROM quiz_options qo
       JOIN quiz_questions qq ON qq.id = qo.question_id
       WHERE qq.quiz_id = ?
       ORDER BY qo.id`,
      [quizId]
    );

    const payloadQuestions = questions.map((q) => ({
      ...q,
      options: options.filter((o) => o.question_id === q.id),
    }));

    return res.json({ success: true, attemptId, quiz, questions: payloadQuestions });
  } catch (err) {
    return next(err);
  }
}

async function submitQuizAttempt(req, res, next) {
  try {
    const quizId = req.params.id;
    const studentId = req.user.studentId;
    const { answers = {} } = req.body; // { [questionId]: selectedOptionId }

    const attempt = await queryOne(
      'SELECT * FROM quiz_attempts WHERE quiz_id = ? AND student_id = ?',
      [quizId, studentId]
    );
    if (!attempt) return res.status(404).json({ success: false, message: 'No active quiz attempt found.' });
    if (attempt.status === 'completed') {
      return res.status(400).json({ success: false, message: 'Quiz attempt already submitted.' });
    }

    const questions = await query('SELECT id, marks FROM quiz_questions WHERE quiz_id = ?', [quizId]);
    const correctOptions = await query(
      `SELECT qo.id AS option_id, qo.question_id
       FROM quiz_options qo
       JOIN quiz_questions qq ON qq.id = qo.question_id
       WHERE qq.quiz_id = ? AND qo.is_correct = 1`,
      [quizId]
    );
    const correctMap = new Map(correctOptions.map((c) => [c.question_id, c.option_id]));

    let score = 0;
    let maxScore = 0;

    await withTransaction(async (conn) => {
      for (const q of questions) {
        const qMarks = Number(q.marks || 1);
        maxScore += qMarks;
        const selectedOptionId = answers[q.id] ? Number(answers[q.id]) : null;
        const isCorrect = selectedOptionId && correctMap.get(q.id) === selectedOptionId ? 1 : 0;
        const awarded = isCorrect ? qMarks : 0;
        score += awarded;

        await conn.execute(
          `INSERT INTO quiz_answers (attempt_id, question_id, selected_option_id, is_correct, marks_awarded)
           VALUES (?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE selected_option_id = VALUES(selected_option_id), is_correct = VALUES(is_correct), marks_awarded = VALUES(marks_awarded)`,
          [attempt.id, q.id, selectedOptionId, isCorrect, awarded]
        );
      }

      await conn.execute(
        `UPDATE quiz_attempts SET submitted_at = NOW(), score = ?, max_score = ?, status = 'completed' WHERE id = ?`,
        [score, maxScore, attempt.id]
      );
    });

    return res.json({
      success: true,
      message: 'Quiz submitted and evaluated!',
      result: { score, maxScore, percentage: maxScore > 0 ? Number(((score / maxScore) * 100).toFixed(1)) : 0 },
    });
  } catch (err) {
    return next(err);
  }
}

async function getQuizResults(req, res, next) {
  try {
    const quizId = req.params.id;
    const quiz = await queryOne(
      `SELECT q.*, sub.code AS subject_code, sub.name AS subject_name
       FROM quizzes q JOIN subjects sub ON sub.id = q.subject_id WHERE q.id = ?`,
      [quizId]
    );
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found.' });

    if (req.user.role === 'student') {
      const attempt = await queryOne(
        'SELECT * FROM quiz_attempts WHERE quiz_id = ? AND student_id = ?',
        [quizId, req.user.studentId]
      );
      if (!attempt) return res.status(404).json({ success: false, message: 'No attempt found.' });

      const breakdown = await query(
        `SELECT qq.id, qq.question_text, qq.marks,
                qa.selected_option_id, qa.is_correct, qa.marks_awarded,
                sel_o.option_text AS selected_text,
                cor_o.id AS correct_option_id, cor_o.option_text AS correct_text
         FROM quiz_questions qq
         LEFT JOIN quiz_answers qa ON qa.question_id = qq.id AND qa.attempt_id = ?
         LEFT JOIN quiz_options sel_o ON sel_o.id = qa.selected_option_id
         LEFT JOIN quiz_options cor_o ON cor_o.question_id = qq.id AND cor_o.is_correct = 1
         WHERE qq.quiz_id = ?
         ORDER BY qq.question_order`,
        [attempt.id, quizId]
      );
      return res.json({ success: true, quiz, attempt, breakdown });
    }

    const attempts = await query(
      `SELECT qa.*, s.usn, u.full_name
       FROM quiz_attempts qa
       JOIN students s ON s.id = qa.student_id
       JOIN users u ON u.id = s.user_id
       WHERE qa.quiz_id = ?
       ORDER BY qa.score DESC`,
      [quizId]
    );
    return res.json({ success: true, quiz, attempts });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listQuizzes,
  createQuiz,
  deleteQuiz,
  startQuizAttempt,
  submitQuizAttempt,
  getQuizResults,
};
