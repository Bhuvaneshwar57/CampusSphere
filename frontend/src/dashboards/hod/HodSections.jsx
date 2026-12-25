import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import Modal from '../../components/common/Modal';

export default function HodSections() {
  const [sections, setSections] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [openModal, setOpenModal] = useState(false);
  const [form, setForm] = useState({ semesterId: '', name: '', roomNumber: '', capacity: 60 });

  const load = async () => {
    const { data } = await api.get('/hod/meta');
    setSections(data.sections || []);
    setSemesters(data.semesters || []);
    if (data.semesters?.[0] && !form.semesterId) {
      setForm((f) => ({ ...f, semesterId: String(data.semesters[0].id) }));
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/hod/sections', { ...form, semesterId: Number(form.semesterId), capacity: Number(form.capacity) });
      toast.success('Section created!');
      setOpenModal(false);
      setForm({ semesterId: String(semesters[0]?.id || ''), name: '', roomNumber: '', capacity: 60 });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create section.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Semesters &amp; Sections</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage department classroom sections and enrollment capacity.</p>
        </div>
        <button onClick={() => setOpenModal(true)} className="cs-btn-primary">
          <Plus className="h-4 w-4" /> Add Section
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {sections.map((sec) => (
          <div key={sec.id} className="cs-card p-5">
            <div className="flex items-center justify-between">
              <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                Section {sec.name}
              </span>
              <span className="text-xs text-slate-500">{sec.semester_name}</span>
            </div>
            <p className="mt-3 text-lg font-bold text-slate-900 dark:text-white">Room {sec.room_number || 'TBA'}</p>
            <p className="mt-1 text-xs text-slate-500">Enrolled Students: <strong>{sec.student_count}</strong> / {sec.capacity}</p>
          </div>
        ))}
      </div>

      <Modal open={openModal} onClose={() => setOpenModal(false)} title="Create New Section">
        <form onSubmit={handleCreate} className="space-y-4">
          <select value={form.semesterId} onChange={(e) => setForm({ ...form, semesterId: e.target.value })} className="cs-input" required>
            {semesters.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <div className="grid grid-cols-3 gap-2">
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Sec (e.g. C)" className="cs-input" required />
            <input type="text" value={form.roomNumber} onChange={(e) => setForm({ ...form, roomNumber: e.target.value })} placeholder="Room" className="cs-input" />
            <input type="number" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} placeholder="Capacity" className="cs-input" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpenModal(false)} className="cs-btn-secondary">Cancel</button>
            <button type="submit" className="cs-btn-primary">Create</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
