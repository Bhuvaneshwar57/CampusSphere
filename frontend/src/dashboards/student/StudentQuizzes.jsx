import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, HelpCircle, Play, Trophy } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';

export default function StudentQuizzes() {
  const [quizzes, setQuizzes] = useState([]);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [reviewData, setReviewData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/quizzes');
      setQuizzes(data.quizzes || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!activeQuiz || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(timer);
          handleSubmitQuiz();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [activeQuiz, secondsLeft]);

  const handleStart = async (quiz) => {
    try {
      const { data } = await api.post(`/quizzes/${quiz.id}/start`);
      setActiveQuiz(data.quiz);
      setQuestions(data.questions || []);
      setAnswers({});
      setSecondsLeft((data.quiz.time_limit_minutes || 10) * 60);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to start quiz.');
    }
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;
    const quizId = activeQuiz.id;
    try {
      const { data } = await api.post(`/quizzes/${quizId}/submit`, { answers });
      toast.success(`Quiz completed! Score: ${data.result.score} / ${data.result.maxScore}`);
      setActiveQuiz(null);
      setQuestions([]);
      load();
      viewResults(quizId);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed.');
    }
  };

  const viewResults = async (quizId) => {
    try {
      const { data } = await api.get(`/quizzes/${quizId}/results`);
      setReviewData(data);
    } catch {
      toast.error('Unable to load quiz result.');
    }
  };

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Online MCQ Quizzes</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Attempt timed subject quizzes with instant automated grading and answer review.</p>
      </div>

      {activeQuiz && (
        <div className="cs-card border-2 border-brand-500 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <span className="text-xs font-bold text-brand-600">{activeQuiz.subject_code}</span>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">{activeQuiz.title}</h2>
            </div>
            <div className="inline-flex items-center gap-2 rounded-xl bg-rose-50 px-4 py-2 text-sm font-bold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
              <Clock className="h-4 w-4" /> Time Left: {formatTimer(secondsLeft)}
            </div>
          </div>

          <div className="space-y-5">
            {questions.map((q, idx) => (
              <div key={q.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <p className="font-semibold text-slate-900 dark:text-white">
                  Q{idx + 1}. {q.question_text} <span className="text-xs text-slate-400">({q.marks} mark)</span>
                </p>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {q.options.map((opt) => (
                    <label
                      key={opt.id}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 text-sm transition ${
                        Number(answers[q.id]) === opt.id
                          ? 'border-brand-600 bg-brand-50/70 dark:bg-brand-950/40'
                          : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        checked={Number(answers[q.id]) === opt.id}
                        onChange={() => setAnswers({ ...answers, [q.id]: opt.id })}
                      />
                      <span>{opt.option_text}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3">
            <button onClick={handleSubmitQuiz} className="cs-btn-primary">
              <CheckCircle2 className="h-4 w-4" /> Submit Quiz Answers
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
      ) : quizzes.length === 0 ? (
        <EmptyState icon={HelpCircle} title="No quizzes published yet" description="Your professors have not published any online quizzes yet." />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {quizzes.map((q) => (
            <div key={q.id} className="cs-card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-lg bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                    {q.subject_code}
                  </span>
                  <span className="text-xs text-slate-500">{q.question_count} Questions &bull; {q.time_limit_minutes} mins</span>
                </div>
                <h3 className="mt-2.5 text-lg font-bold text-slate-900 dark:text-white">{q.title}</h3>
                <p className="mt-1 text-xs text-slate-500">{q.description}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                {q.attempt_status === 'completed' ? (
                  <>
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-600">
                      <Trophy className="h-4 w-4" /> Score: {q.score} / {q.max_score}
                    </span>
                    <button onClick={() => viewResults(q.id)} className="cs-btn-secondary py-1.5 px-3 text-xs">
                      Review Answers
                    </button>
                  </>
                ) : (
                  <>
                    <span className="text-xs text-slate-500">Total Marks: {q.total_marks}</span>
                    <button onClick={() => handleStart(q)} disabled={Boolean(activeQuiz)} className="cs-btn-primary py-1.5 px-4 text-xs">
                      <Play className="h-3.5 w-3.5" /> Start Quiz
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(reviewData)}
        onClose={() => setReviewData(null)}
        title={reviewData ? `Quiz Result: ${reviewData.quiz.title}` : ''}
        subtitle={reviewData ? `Score: ${reviewData.attempt.score} / ${reviewData.attempt.max_score}` : ''}
      >
        {reviewData && (
          <div className="space-y-3">
            {reviewData.breakdown.map((b, idx) => (
              <div key={b.id} className="rounded-xl border border-slate-200 p-3.5 text-xs dark:border-slate-700">
                <p className="font-bold text-slate-900 dark:text-white">Q{idx + 1}. {b.question_text}</p>
                <p className={`mt-1.5 ${b.is_correct ? 'text-emerald-600' : 'text-rose-600'}`}>
                  Your answer: {b.selected_text || 'Not answered'} ({b.is_correct ? 'Correct' : 'Incorrect'})
                </p>
                {!b.is_correct && (
                  <p className="mt-0.5 text-emerald-600">Correct answer: {b.correct_text}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
