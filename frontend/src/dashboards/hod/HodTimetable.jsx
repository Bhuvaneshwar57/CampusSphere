import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import Modal from '../../components/common/Modal';

export default function HodTimetable() {
  const [slots, setSlots] = useState([]);
  const [meta, setMeta] = useState({ subjects: [], sections: [], semesters: [] });
  const [professors, setProfessors] = useState([]);
  const [openModal, setOpenModal] = useState(false);
  const [form, setForm] = useState({
    semesterId: '',
    sectionId: '',
    subjectId: '',
    professorId: '',
    dayOfWeek: 'Monday',
    startTime: '09:00',
    endTime: '10:00',
    roomNumber: '',
    sessionType: 'lecture',
  });

  const load = async () => {
    const [tRes, mRes, pRes] = await Promise.all([api.get('/hod/timetables'), api.get('/hod/meta'), api.get('/hod/professors')]);
    setSlots(tRes.data.slots || []);
    setMeta(mRes.data);
    setProfessors(pRes.data.professors || []);
    if (!form.semesterId && mRes.data.semesters?.[0]) {
      setForm((f) => ({
        ...f,
        semesterId: String(mRes.data.semesters.find((x) => x.is_active)?.id || mRes.data.semesters[0].id),
        sectionId: String(mRes.data.sections?.[0]?.id || ''),
        subjectId: String(mRes.data.subjects?.[0]?.id || ''),
        professorId: String(pRes.data.professors?.[0]?.id || ''),
      }));
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await api.post('/hod/timetables', {
        ...form,
        semesterId: Number(form.semesterId),
        sectionId: Number(form.sectionId),
        subjectId: Number(form.subjectId),
        professorId: Number(form.professorId),
      });
      toast.success('Timetable slot added!');
      setOpenModal(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add slot.');
    }
  };

  const handleDelete = async (id) => {
    await api.delete(`/hod/timetables/${id}`);
    toast.success('Slot removed.');
    setSlots((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Timetable Management</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Schedule and maintain department section timetables.</p>
        </div>
        <button onClick={() => setOpenModal(true)} className="cs-btn-primary">
          <Plus className="h-4 w-4" /> Add Timetable Slot
        </button>
      </div>

      <div className="cs-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/60">
            <tr>
              <th className="px-4 py-3">Day</th>
              <th className="px-4 py-3">Time</th>
              <th className="px-4 py-3">Section</th>
              <th className="px-4 py-3">Subject</th>
              <th className="px-4 py-3">Professor</th>
              <th className="px-4 py-3">Room</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {slots.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3 font-semibold">{s.day_of_week}</td>
                <td className="px-4 py-3">{s.start_time.slice(0, 5)} – {s.end_time.slice(0, 5)}</td>
                <td className="px-4 py-3">Sem {s.semester_number} Sec {s.section_name}</td>
                <td className="px-4 py-3">{s.subject_code} - {s.subject_name}</td>
                <td className="px-4 py-3">{s.professor_name}</td>
                <td className="px-4 py-3">{s.room_number}</td>
                <td className="px-4 py-3 capitalize">{s.session_type}</td>
                <td className="px-4 py-3">
                  <button onClick={() => handleDelete(s.id)} className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={openModal} onClose={() => setOpenModal(false)} title="Add Timetable Slot">
        <form onSubmit={handleAdd} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <select value={form.semesterId} onChange={(e) => setForm({ ...form, semesterId: e.target.value })} className="cs-input">
              {meta.semesters.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select value={form.sectionId} onChange={(e) => setForm({ ...form, sectionId: e.target.value })} className="cs-input">
              {meta.sections.map((s) => <option key={s.id} value={s.id}>Sec {s.name} (Sem {s.semester_number})</option>)}
            </select>
          </div>
          <select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} className="cs-input">
            {meta.subjects.map((s) => <option key={s.id} value={s.id}>{s.code} - {s.name}</option>)}
          </select>
          <select value={form.professorId} onChange={(e) => setForm({ ...form, professorId: e.target.value })} className="cs-input">
            {professors.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
          </select>
          <div className="grid grid-cols-3 gap-2">
            <select value={form.dayOfWeek} onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value })} className="cs-input">
              {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} className="cs-input" />
            <input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} className="cs-input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input type="text" value={form.roomNumber} onChange={(e) => setForm({ ...form, roomNumber: e.target.value })} placeholder="Room (e.g. TB-301)" className="cs-input" required />
            <select value={form.sessionType} onChange={(e) => setForm({ ...form, sessionType: e.target.value })} className="cs-input">
              <option value="lecture">Lecture</option>
              <option value="lab">Lab</option>
              <option value="tutorial">Tutorial</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpenModal(false)} className="cs-btn-secondary">Cancel</button>
            <button type="submit" className="cs-btn-primary">Save Slot</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
