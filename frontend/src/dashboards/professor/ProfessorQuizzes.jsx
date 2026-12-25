import { useEffect, useState } from 'react';
import { BarChart2, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import Modal from '../../components/common/Modal';

export default function ProfessorQuizzes() {
  const [quizzes, setQuizzes] = useState([]);
  const [classes, setClasses] = useState([]);
  const [openCreate, setOpenCreate] = useState(false);
  const [resultsModal, setResultsModal] = useState(null);

  const [form, setForm] = useState({
    classKey: '',
    title: '',
    description: '',
    timeLimitMinutes: 10,
    questions: [
      { questionText: '', options: ['', '', '', ''], correctIndex: 0, marks: 1 },
    ],
  });

  const load = async () => {
    const [qRes, cRes] = await Promise.all([api.get('/quizzes'), api.get('/professor/classes')]);
    setQuizzes(qRes.data.quizzes || []);
    const list = cRes.data.classes || [];
    setClasses(list);
    if (list[0] && !form.classKey) {
      setForm((f) => ({ ...f, classKey: `${list[0].subject_id}:${list[0].section_id}` }));
    }
  };

  useEffect(() => {
    load();
  }, []);

  const addQuestion = () => {
    setForm((f) => ({
      ...f,
      questions: [...f.questions, { questionText: '', options: ['', '', '', ''], correctIndex: 0, marks: 1 }],
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const [subjectId, sectionId] = form.classKey.split(':');
    try {
      await api.post('/quizzes', {
        subjectId: Number(subjectId),
        sectionId: Number(sectionId),
        title: form.title,
        description: form.description,
        timeLimitMinutes: Number(form.timeLimitMinutes),
        questions: form.questions,
      });
      toast.success('Quiz published!');
      setOpenCreate(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to publish quiz.');
    }
  };

  const viewAttempts = async (quizId) => {
    const { data } = await api.get(`/quizzes/${quizId}/results`);
    setResultsModal(data);
  };

  const deleteQuiz = async (id) => {
    await api.delete(`/quizzes/${id}`);
    toast.success('Quiz deleted.');
    setQuizzes((prev) => prev.filter((q) => q.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Online MCQ Quizzes</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Build timed MCQ assessments with automatic evaluation.</p>
        </div>
        <button onClick={() => setOpenCreate(true)} className="cs-btn-primary">
          <Plus className="h-4 w-4" /> Create Quiz
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {quizzes.map((q) => (
          <div key={q.id} className="cs-card flex flex-col justify-between p-5">
            <div>
              <div className="flex items-start justify-between">
                <span className="rounded-lg bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                  {q.subject_code} &bull; Sec {q.section_name}
                </span>
                <button onClick={() => deleteQuiz(q.id)} className="rounded-lg p-1 text-slate-400 hover:text-rose-600">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <h3 className="mt-2.5 text-lg font-bold text-slate-900 dark:text-white">{q.title}</h3>
              <p className="mt-1 text-xs text-slate-500">{q.question_count} Questions &bull; {q.time_limit_minutes} mins &bull; Avg Score: {q.avg_score}</p>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
              <span className="text-slate-500">Attempts: <strong>{q.attempt_count}</strong></span>
              <button onClick={() => viewAttempts(q.id)} className="cs-btn-secondary py-1.5 px-3 text-xs">
                <BarChart2 className="h-3.5 w-3.5" /> View Results
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={openCreate} onClose={() => setOpenCreate(false)} title="Create MCQ Quiz" maxWidth="max-w-2xl">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <select value={form.classKey} onChange={(e) => setForm({ ...form, classKey: e.target.value })} className="cs-input" required>
              {classes.map((c) => (
                <option key={c.id} value={`${c.subject_id}:${c.section_id}`}>{c.subject_code} (Sec {c.section_name})</option>
              ))}
            </select>
            <input type="number" min={1} value={form.timeLimitMinutes} onChange={(e) => setForm({ ...form, timeLimitMinutes: e.target.value })} placeholder="Minutes" className="cs-input" required />
          </div>
          <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Quiz Title" className="cs-input" required />
          <input type="text" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Short description" className="cs-input" />

          <div className="space-y-4">
            {form.questions.map((q, qi) => (
              <div key={qi} className="rounded-xl border border-slate-200 p-4 space-y-2.5 dark:border-slate-700">
                <p className="text-xs font-bold text-brand-600">Question {qi + 1}</p>
                <input
                  type="text"
                  value={q.questionText}
                  onChange={(e) => {
                    const next = [...form.questions];
                    next[qi].questionText = e.target.value;
                    setForm({ ...form, questions: next });
                  }}
                  placeholder="Enter question..."
                  className="cs-input"
                  required
                />
                <div className="grid grid-cols-2 gap-2">
                  {q.options.map((opt, oi) => (
                    <div key={oi} className="flex items-center gap-1.5">
                      <input
                        type="radio"
                        name={`correct-${qi}`}
                        checked={q.correctIndex === oi}
                        onChange={() => {
                          const next = [...form.questions];
                          next[qi].correctIndex = oi;
                          setForm({ ...form, questions: next });
                        }}
                      />
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => {
                          const next = [...form.questions];
                          next[qi].options[oi] = e.target.value;
                          setForm({ ...form, questions: next });
                        }}
                        placeholder={`Option ${oi + 1}`}
                        className="cs-input py-1.5 text-xs"
                        required
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <button type="button" onClick={addQuestion} className="cs-btn-secondary text-xs">+ Add Question</button>
            <button type="submit" className="cs-btn-primary">Publish Quiz</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(resultsModal)} onClose={() => setResultsModal(null)} title={resultsModal ? `Results: ${resultsModal.quiz.title}` : ''}>
        {resultsModal && (
          <div className="space-y-2">
            {resultsModal.attempts.length === 0 ? (
              <p className="text-sm text-slate-500">No students have attempted this quiz yet.</p>
            ) : (
              resultsModal.attempts.map((a) => (
                <div key={a.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3 text-sm dark:border-slate-800">
                  <div>
                    <p className="font-bold">{a.full_name}</p>
                    <p className="text-xs text-slate-500">{a.usn}</p>
                  </div>
                  <span className="font-bold text-brand-600">{a.score} / {a.max_score}</span>
                </div>
              ))
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
