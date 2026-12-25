import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import Modal from '../../components/common/Modal';

export default function ProfessorAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [classes, setClasses] = useState([]);
  const [openModal, setOpenModal] = useState(false);
  const [attachment, setAttachment] = useState(null);
  const [form, setForm] = useState({
    classKey: '',
    title: '',
    instructions: '',
    maxMarks: 20,
    dueDate: '',
    allowResubmission: true,
  });

  const load = async () => {
    const [aRes, cRes] = await Promise.all([api.get('/assignments'), api.get('/professor/classes')]);
    setAssignments(aRes.data.assignments || []);
    const list = cRes.data.classes || [];
    setClasses(list);
    if (list[0] && !form.classKey) {
      setForm((f) => ({ ...f, classKey: `${list[0].subject_id}:${list[0].section_id}` }));
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    const [subjectId, sectionId] = form.classKey.split(':');
    const fd = new FormData();
    fd.append('subjectId', subjectId);
    fd.append('sectionId', sectionId);
    fd.append('title', form.title);
    fd.append('instructions', form.instructions);
    fd.append('maxMarks', form.maxMarks);
    fd.append('dueDate', form.dueDate.replace('T', ' ') + ':00');
    fd.append('allowResubmission', form.allowResubmission);
    if (attachment) fd.append('attachment', attachment);

    try {
      await api.post('/assignments', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Assignment published!');
      setOpenModal(false);
      setAttachment(null);
      setForm((f) => ({ ...f, title: '', instructions: '', dueDate: '' }));
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create assignment.');
    }
  };

  const handleDelete = async (id) => {
    await api.delete(`/assignments/${id}`);
    toast.success('Assignment deleted.');
    setAssignments((prev) => prev.filter((a) => a.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Assignments</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Create coursework tasks, attach reference sheets, and track submission counts.</p>
        </div>
        <button onClick={() => setOpenModal(true)} className="cs-btn-primary">
          <Plus className="h-4 w-4" /> Create Assignment
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {assignments.map((a) => (
          <div key={a.id} className="cs-card flex flex-col justify-between p-5">
            <div>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                    {a.subject_code} &bull; Sec {a.section_name}
                  </span>
                  <span className="text-xs text-slate-500">Max: {a.max_marks}</span>
                </div>
                <button onClick={() => handleDelete(a.id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <h3 className="mt-2.5 text-lg font-bold text-slate-900 dark:text-white">{a.title}</h3>
              <p className="mt-1 text-xs text-slate-500">Due: {new Date(a.due_date).toLocaleString()}</p>
              <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">{a.instructions}</p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
              <span className="text-slate-500">
                Submissions: <strong>{a.submission_count} / {a.total_students}</strong>
                {a.pending_evaluations > 0 && <span className="ml-2 text-amber-600 font-semibold">({a.pending_evaluations} pending)</span>}
              </span>
              <Link to={`/professor/evaluations?assignmentId=${a.id}`} className="cs-btn-secondary py-1.5 px-3 text-xs">
                <ClipboardCheck className="h-3.5 w-3.5" /> Evaluate
              </Link>
            </div>
          </div>
        ))}
      </div>

      <Modal open={openModal} onClose={() => setOpenModal(false)} title="Create New Assignment">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Class</label>
            <select value={form.classKey} onChange={(e) => setForm({ ...form, classKey: e.target.value })} className="cs-input" required>
              {classes.map((c) => (
                <option key={c.id} value={`${c.subject_id}:${c.section_id}`}>
                  {c.subject_code} - {c.subject_name} (Sec {c.section_name})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Assignment Title</label>
            <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="cs-input" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Instructions</label>
            <textarea rows={3} value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} className="cs-input" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Max Marks</label>
              <input type="number" value={form.maxMarks} onChange={(e) => setForm({ ...form, maxMarks: e.target.value })} className="cs-input" required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Due Date &amp; Time</label>
              <input type="datetime-local" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="cs-input" required />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Reference File (Optional)</label>
            <input type="file" onChange={(e) => setAttachment(e.target.files?.[0] || null)} className="cs-input" />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={form.allowResubmission} onChange={(e) => setForm({ ...form, allowResubmission: e.target.checked })} />
            Allow student resubmission
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpenModal(false)} className="cs-btn-secondary">Cancel</button>
            <button type="submit" className="cs-btn-primary">Publish Assignment</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
