import { useEffect, useState } from 'react';
import { AlertTriangle, BookOpen, Bot, HelpCircle, Send, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';

export default function AIStudyAssistantPanel() {
  const [status, setStatus] = useState(null);
  const [tab, setTab] = useState('ask');
  const [question, setQuestion] = useState('');
  const [subjectContext, setSubjectContext] = useState('');
  const [messages, setMessages] = useState([]);
  const [summaryInput, setSummaryInput] = useState({ title: '', content: '' });
  const [summaryResult, setSummaryResult] = useState('');
  const [quizForm, setQuizForm] = useState({ topic: '', difficulty: 'medium', count: 5 });
  const [practiceQuiz, setPracticeQuiz] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/ai/status').then((res) => setStatus(res.data)).catch(() => setStatus({ configured: false, message: 'AI status unavailable.' }));
  }, []);

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;
    setLoading(true);
    try {
      const { data } = await api.post('/ai/ask', { question, subjectContext });
      setMessages((prev) => [...prev, { q: question, a: data.answer }]);
      setQuestion('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'AI Assistant request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSummarize = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/ai/summarize', summaryInput);
      setSummaryResult(data.summary);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Summarization failed.');
    } finally {
      setLoading(false);
    }
  };

  const handlePracticeQuiz = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/ai/generate-quiz', quizForm);
      setPracticeQuiz(data.questions || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Practice quiz generation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
            <Sparkles className="h-6 w-6 text-accent-600" />
            AI Study Assistant
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Self-study tutoring, notes summarization, and practice MCQs (strictly separate from official exam records).
          </p>
        </div>
      </div>

      {status && !status.configured && (
        <div className="cs-card border-amber-300 bg-amber-50/70 p-5 dark:border-amber-800 dark:bg-amber-950/30">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="space-y-1 text-sm">
              <p className="font-bold text-amber-900 dark:text-amber-200">AI Study Assistant is Currently Unavailable</p>
              <p className="text-amber-800 dark:text-amber-300">{status.message}</p>
              <p className="text-xs text-amber-700 dark:text-amber-400">
                To enable live AI responses, add a valid <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono dark:bg-amber-900">GEMINI_API_KEY</code> in <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono dark:bg-amber-900">backend/.env</code> and restart the backend server.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'ask', label: 'Ask Study Question', icon: Bot },
          { id: 'summarize', label: 'Summarize Study Notes', icon: BookOpen },
          { id: 'quiz', label: 'Practice Quiz Generator', icon: HelpCircle },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                tab === item.id ? 'bg-brand-600 text-white' : 'cs-btn-secondary'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'ask' && (
        <div className="cs-card p-6 space-y-4">
          <form onSubmit={handleAsk} className="space-y-3">
            <input
              type="text"
              value={subjectContext}
              onChange={(e) => setSubjectContext(e.target.value)}
              placeholder="Optional subject context (e.g. CS501 DBMS - Indexing)"
              className="cs-input"
              disabled={!status?.configured}
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask any academic concept question..."
                className="cs-input flex-1"
                disabled={!status?.configured}
              />
              <button type="submit" disabled={!status?.configured || loading} className="cs-btn-primary">
                <Send className="h-4 w-4" />
                <span>{loading ? 'Thinking...' : 'Ask'}</span>
              </button>
            </div>
          </form>

          <div className="space-y-3 pt-2">
            {messages.map((m, idx) => (
              <div key={idx} className="space-y-2 rounded-xl border border-slate-100 p-4 dark:border-slate-800">
                <p className="text-xs font-bold text-brand-600">You: {m.q}</p>
                <p className="whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">{m.a}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'summarize' && (
        <div className="cs-card p-6 space-y-4">
          <form onSubmit={handleSummarize} className="space-y-3">
            <input
              type="text"
              value={summaryInput.title}
              onChange={(e) => setSummaryInput({ ...summaryInput, title: e.target.value })}
              placeholder="Topic or Note Title"
              className="cs-input"
              disabled={!status?.configured}
            />
            <textarea
              rows={5}
              value={summaryInput.content}
              onChange={(e) => setSummaryInput({ ...summaryInput, content: e.target.value })}
              placeholder="Paste lecture notes or material text to summarize..."
              className="cs-input"
              disabled={!status?.configured}
            />
            <button type="submit" disabled={!status?.configured || loading} className="cs-btn-primary">
              {loading ? 'Summarizing...' : 'Summarize Material'}
            </button>
          </form>
          {summaryResult && (
            <div className="rounded-xl bg-slate-50 p-4 text-sm whitespace-pre-wrap dark:bg-slate-800/70">
              {summaryResult}
            </div>
          )}
        </div>
      )}

      {tab === 'quiz' && (
        <div className="cs-card p-6 space-y-4">
          <form onSubmit={handlePracticeQuiz} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <input
              type="text"
              value={quizForm.topic}
              onChange={(e) => setQuizForm({ ...quizForm, topic: e.target.value })}
              placeholder="Topic (e.g. Deadlocks, B+ Trees)"
              className="cs-input sm:col-span-2"
              disabled={!status?.configured}
            />
            <select
              value={quizForm.difficulty}
              onChange={(e) => setQuizForm({ ...quizForm, difficulty: e.target.value })}
              className="cs-input"
              disabled={!status?.configured}
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
            <button type="submit" disabled={!status?.configured || loading} className="cs-btn-primary">
              {loading ? 'Generating...' : 'Generate MCQs'}
            </button>
          </form>

          {practiceQuiz.length > 0 && (
            <div className="space-y-3">
              {practiceQuiz.map((q, i) => (
                <div key={i} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{i + 1}. {q.question}</p>
                  <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    {(q.options || []).map((opt, oi) => (
                      <li key={oi} className={oi === q.correctIndex ? 'font-semibold text-emerald-600 dark:text-emerald-400' : ''}>
                        {String.fromCharCode(65 + oi)}. {opt}
                      </li>
                    ))}
                  </ul>
                  {q.explanation && <p className="mt-2 text-xs text-slate-500">Explanation: {q.explanation}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
