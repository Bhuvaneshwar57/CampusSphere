import { useEffect, useState } from 'react';
import { Send, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';

export default function StudentFeedback() {
  const [subjects, setSubjects] = useState([]);
  const [feedbackList, setFeedbackList] = useState([]);
  const [form, setForm] = useState({ subjectId: '', category: 'course', rating: 5, comments: '', isAnonymous: false });
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    const [sRes, fRes] = await Promise.all([api.get('/student/subjects'), api.get('/comm/feedback')]);
    setSubjects(sRes.data.subjects || []);
    setFeedbackList(fRes.data.feedback || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/comm/feedback', {
        ...form,
        subjectId: form.subjectId ? Number(form.subjectId) : null,
      });
      toast.success(data.message);
      setForm({ subjectId: '', category: 'course', rating: 5, comments: '', isAnonymous: false });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Academic Feedback</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Share constructive feedback on courses, faculty, or campus facilities.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form onSubmit={handleSubmit} className="cs-card p-6 space-y-4 h-fit">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Submit Feedback</h3>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="cs-input">
              <option value="course">Course Curriculum</option>
              <option value="faculty">Faculty Teaching</option>
              <option value="infrastructure">Lab &amp; Infrastructure</option>
              <option value="portal">CampusSphere Portal</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Subject (Optional)</label>
            <select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} className="cs-input">
              <option value="">General</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.code} - {s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Rating</label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setForm({ ...form, rating: star })}
                  className={`rounded-lg p-1.5 ${star <= form.rating ? 'text-amber-500' : 'text-slate-300'}`}
                >
                  <Star className="h-5 w-5" fill={star <= form.rating ? 'currentColor' : 'none'} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Comments</label>
            <textarea rows={4} value={form.comments} onChange={(e) => setForm({ ...form, comments: e.target.value })} className="cs-input" required />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={form.isAnonymous} onChange={(e) => setForm({ ...form, isAnonymous: e.target.checked })} />
            Submit anonymously
          </label>
          <button type="submit" disabled={submitting} className="cs-btn-primary w-full">
            <Send className="h-4 w-4" /> Submit Feedback
          </button>
        </form>

        <div className="space-y-3 lg:col-span-2">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">My Submitted Feedback</h3>
          {feedbackList.map((f) => (
            <div key={f.id} className="cs-card p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-semibold uppercase dark:bg-slate-800">{f.category}</span>
                  {f.subject_code && <span className="text-xs font-bold text-brand-600">{f.subject_code}</span>}
                  <span className="text-xs font-bold text-amber-500">{'★'.repeat(f.rating)}</span>
                </div>
                <StatusBadge status={f.status === 'reviewed' ? 'approved' : 'pending'} label={f.status} />
              </div>
              <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{f.comments}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
