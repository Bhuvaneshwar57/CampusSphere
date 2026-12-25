const env = require('../config/env');

function getAiStatus() {
  const configured = Boolean(env.ai.geminiApiKey);
  return {
    configured,
    provider: configured ? 'Google Gemini API' : null,
    model: configured ? env.ai.geminiModel : null,
    message: configured
      ? 'AI Study Assistant is connected and ready.'
      : 'AI Study Assistant is currently unavailable. Configure GEMINI_API_KEY in backend/.env to enable academic Q&A, material summarization, and practice quiz generation.',
  };
}

async function callGemini(prompt, systemInstruction) {
  if (!env.ai.geminiApiKey) {
    const err = new Error('AI Study Assistant is unavailable because GEMINI_API_KEY is not configured.');
    err.statusCode = 503;
    throw err;
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.ai.geminiModel)}:generateContent?key=${encodeURIComponent(env.ai.geminiApiKey)}`;
  const body = {
    systemInstruction: {
      parts: [{ text: systemInstruction }],
    },
    contents: [
      {
        role: 'user',
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 1500,
    },
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text();
    const err = new Error(`AI provider error (${response.status}): ${text.slice(0, 240)}`);
    err.statusCode = 502;
    throw err;
  }

  const data = await response.json();
  const reply = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('\n').trim();
  if (!reply) {
    const err = new Error('AI provider returned an empty response.');
    err.statusCode = 502;
    throw err;
  }
  return reply;
}

async function askStudyQuestion({ question, subjectContext = '' }) {
  const system =
    'You are CampusSphere AI Study Assistant, a helpful academic tutor for university engineering students. ' +
    'Give clear, accurate, step-by-step explanations. Do not fabricate official grades, exam results, or university policies.';
  const prompt = subjectContext
    ? `Subject Context: ${subjectContext}\n\nStudent Question: ${question}`
    : question;
  return callGemini(prompt, system);
}

async function summarizeMaterial({ title, content }) {
  const system =
    'You are CampusSphere AI Study Assistant. Summarize the provided study material into concise bullet points, key definitions, and 3 quick revision takeaways.';
  const prompt = `Material Title: ${title}\n\nContent:\n${content}`;
  return callGemini(prompt, system);
}

async function generatePracticeQuiz({ topic, difficulty = 'medium', count = 5 }) {
  const system =
    'You are CampusSphere AI Study Assistant. Generate practice MCQs strictly for student self-study (not official exams). ' +
    'Respond ONLY with valid JSON array of objects: [{"question":"...","options":["...","...","...","..."],"correctIndex":0,"explanation":"..."}].';
  const prompt = `Generate ${count} ${difficulty}-difficulty multiple-choice practice questions on: ${topic}.`;
  const raw = await callGemini(prompt, system);
  const cleaned = raw.replace(/```json|```/g, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    return [{ question: raw, options: ['Option A', 'Option B', 'Option C', 'Option D'], correctIndex: 0, explanation: 'Review generated response.' }];
  }
}

module.exports = {
  getAiStatus,
  askStudyQuestion,
  summarizeMaterial,
  generatePracticeQuiz,
};
