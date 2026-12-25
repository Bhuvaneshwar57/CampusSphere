import { useEffect, useState } from 'react';
import { Megaphone, Pin, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../common/StatusBadge';
import Modal from '../common/Modal';
import EmptyState from '../common/EmptyState';

export default function AnnouncementsPage() {
  const { user } = useAuth();
  const canPublish = ['professor', 'hod', 'super_admin'].includes(user?.role);

  const [items, setItems] = useState([]);
  const [filterPriority, setFilterPriority] = useState('all');
  const [loading, setLoading] = useState(true);
  const [openModal, setOpenModal] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', targetRole: 'student', priority: 'normal', isPinned: false });

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/comm/announcements');
      setItems(data.announcements || []);
    } catch {
      toast.error('Failed to load announcements.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handlePublish = async (e) => {
    e.preventDefault();
    try {
      await api.post('/comm/announcements', form);
      toast.success('Announcement published!');
      setOpenModal(false);
      setForm({ title: '', content: '', targetRole: 'student', priority: 'normal', isPinned: false });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not publish announcement.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/comm/announcements/${id}`);
      toast.success('Announcement deleted.');
      setItems((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete.');
    }
  };

  const filtered = filterPriority === 'all' ? items : items.filter((a) => a.priority === filterPriority);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Announcements</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Official campus, department, and class broadcasts.</p>
        </div>
        <div className="flex items-center gap-2">
          <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} className="cs-input w-36 py-2">
            <option value="all">All Priority</option>
            <option value="urgent">Urgent</option>
            <option value="important">Important</option>
            <option value="normal">Normal</option>
          </select>
          {canPublish && (
            <button onClick={() => setOpenModal(true)} className="cs-btn-primary">
              <Plus className="h-4 w-4" />
              <span>Publish</span>
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Megaphone} title="No announcements" description="There are no announcements matching this filter." />
      ) : (
        <div className="space-y-4">
          {filtered.map((a) => (
            <div key={a.id} className="cs-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {a.is_pinned ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                        <Pin className="h-3 w-3" /> Pinned
                      </span>
                    ) : null}
                    <StatusBadge status={a.priority} />
                    <span className="text-xs font-medium text-slate-500">
                      Target: <strong className="capitalize">{a.target_role}</strong>
                      {a.department_code ? ` • ${a.department_code}` : ' • Campus-wide'}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{a.title}</h3>
                </div>
                {(a.author_user_id === user?.id || user?.role === 'super_admin' || user?.role === 'hod') && (
                  <button
                    onClick={() => handleDelete(a.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                    title="Delete announcement"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{a.content}</p>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-400 dark:border-slate-800">
                <span>
                  Posted by <strong className="text-slate-600 dark:text-slate-300">{a.author_name}</strong> ({a.author_role})
                </span>
                <span>{new Date(a.created_at).toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={openModal} onClose={() => setOpenModal(false)} title="Publish Announcement">
        <form onSubmit={handlePublish} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Title</label>
            <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="cs-input" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Audience</label>
              <select value={form.targetRole} onChange={(e) => setForm({ ...form, targetRole: e.target.value })} className="cs-input">
                <option value="all">All Users</option>
                <option value="student">Students</option>
                <option value="professor">Professors</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Priority</label>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="cs-input">
                <option value="normal">Normal</option>
                <option value="important">Important</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Message</label>
            <textarea rows={4} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} className="cs-input" required />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={form.isPinned} onChange={(e) => setForm({ ...form, isPinned: e.target.checked })} />
            Pin announcement to top
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpenModal(false)} className="cs-btn-secondary">Cancel</button>
            <button type="submit" className="cs-btn-primary">Publish Now</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
