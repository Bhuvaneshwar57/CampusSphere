const aiService = require('../services/aiService');
const { queryOne } = require('../config/db');

async function getStatus(_req, res) {
  return res.json({ success: true, ...aiService.getAiStatus() });
}

async function ask(req, res, next) {
  try {
    const { question, subjectContext = '' } = req.body;
    if (!question || !question.trim()) {
      return res.status(400).json({ success: false, message: 'Please enter a study question.' });
    }
    const answer = await aiService.askStudyQuestion({ question: question.trim(), subjectContext });
    return res.json({ success: true, answer, disclaimer: 'AI-generated study guidance (separate from official academic records).' });
  } catch (err) {
    return next(err);
  }
}

async function summarize(req, res, next) {
  try {
    const { materialId, title = 'Study Notes', content = '' } = req.body;
    let resolvedTitle = title;
    let resolvedContent = content;

    if (materialId && !resolvedContent) {
      const mat = await queryOne(
        `SELECT sm.title, sm.module_title, sm.description, sub.name AS subject_name, sub.syllabus_summary
         FROM study_materials sm
         JOIN subjects sub ON sub.id = sm.subject_id
         WHERE sm.id = ?`,
        [materialId]
      );
      if (mat) {
        resolvedTitle = `${mat.subject_name} - ${mat.title}`;
        resolvedContent = `Module: ${mat.module_title}\nDescription: ${mat.description || ''}\nSyllabus Context: ${mat.syllabus_summary || ''}`;
      }
    }

    if (!resolvedContent.trim()) {
      return res.status(400).json({ success: false, message: 'Provide text content or select a study material to summarize.' });
    }

    const summary = await aiService.summarizeMaterial({ title: resolvedTitle, content: resolvedContent });
    return res.json({ success: true, title: resolvedTitle, summary });
  } catch (err) {
    return next(err);
  }
}

async function generateQuiz(req, res, next) {
  try {
    const { topic, difficulty = 'medium', count = 5 } = req.body;
    if (!topic || !topic.trim()) {
      return res.status(400).json({ success: false, message: 'Please specify a topic for practice questions.' });
    }
    const questions = await aiService.generatePracticeQuiz({
      topic: topic.trim(),
      difficulty,
      count: Math.min(10, Math.max(1, Number(count) || 5)),
    });
    return res.json({ success: true, questions, disclaimer: 'Practice questions for self-study only.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getStatus,
  ask,
  summarize,
  generateQuiz,
};
