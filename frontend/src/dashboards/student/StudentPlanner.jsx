import { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';

export default function StudentPlanner() {
  const [tasks, setTasks] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [form, setForm] = useState({ title: '', subjectId: '', dueDate: '', priority: 'medium', notes: '' });

  const load = async () => {
    const [tRes, sRes] = await Promise.all([api.get('/student/planner'), api.get('/student/subjects')]);
    setTasks(tRes.data.tasks || []);
    setSubjects(sRes.data.subjects || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await api.post('/student/planner', {
        ...form,
        subjectId: form.subjectId ? Number(form.subjectId) : null,
        dueDate: form.dueDate || null,
      });
      toast.success('Task added to your study planner.');
      setForm({ title: '', subjectId: '', dueDate: '', priority: 'medium', notes: '' });
      load();
    } catch {
      toast.error('Failed to add task.');
    }
  };

  const toggleDone = async (task) => {
    await api.put(`/student/planner/${task.id}`, { isCompleted: task.is_completed ? 0 : 1 });
    load();
  };

  const removeTask = async (id) => {
    await api.delete(`/student/planner/${id}`);
    setTasks((prev) => prev.filter((t) => t.id !== id));
    toast.success('Task removed.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Personal Study Planner &amp; Reminders</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Organize exam revision milestones, lab tasks, and study reminders.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form onSubmit={handleAdd} className="cs-card p-5 space-y-4 h-fit">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">New Study Reminder</h3>
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Task title..."
            className="cs-input"
            required
          />
          <select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} className="cs-input">
            <option value="">General Study</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.code} - {s.name}</option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input type="datetime-local" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="cs-input text-xs" />
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="cs-input">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Notes..." className="cs-input" />
          <button type="submit" className="cs-btn-primary w-full">
            <Plus className="h-4 w-4" /> Add Task
          </button>
        </form>

        <div className="space-y-3 lg:col-span-2">
          {tasks.map((t) => (
            <div key={t.id} className="cs-card flex items-center justify-between gap-3 p-4">
              <button onClick={() => toggleDone(t)} className="flex items-start gap-3 text-left flex-1">
                {t.is_completed ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                ) : (
                  <Circle className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
                )}
                <div>
                  <p className={`text-sm font-semibold ${t.is_completed ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                    {t.title}
                  </p>
                  <p className="text-xs text-slate-500">
                    {t.subject_code || 'General'} &bull; Priority: <strong className="capitalize">{t.priority}</strong>
                    {t.due_date ? ` • Due ${new Date(t.due_date).toLocaleString()}` : ''}
                  </p>
                </div>
              </button>
              <button onClick={() => removeTask(t.id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
