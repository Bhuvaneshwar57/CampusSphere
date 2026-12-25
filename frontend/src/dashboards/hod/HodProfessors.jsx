import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import Modal from '../../components/common/Modal';

export default function HodProfessors() {
  const [professors, setProfessors] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [meta, setMeta] = useState({ subjects: [], semesters: [], sections: [] });
  const [openModal, setOpenModal] = useState(false);
  const [form, setForm] = useState({ professorId: '', subjectId: '', semesterId: '', sectionId: '', weeklyHours: 4 });

  const load = async () => {
    const [pRes, mRes] = await Promise.all([api.get('/hod/professors'), api.get('/hod/meta')]);
    const profs = pRes.data.professors || [];
    const subs = mRes.data.subjects || [];
    const sems = mRes.data.semesters || [];
    const secs = mRes.data.sections || [];
    setProfessors(profs);
    setAssignments(pRes.data.assignments || []);
    setMeta({ subjects: subs, semesters: sems, sections: secs });
    if (profs[0] && !form.professorId) {
      setForm({
        professorId: String(profs[0].id),
        subjectId: String(subs[0]?.id || ''),
        semesterId: String(sems.find((x) => x.is_active)?.id || sems[0]?.id || ''),
        sectionId: String(secs[0]?.id || ''),
        weeklyHours: 4,
      });
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAssign = async (e) => {
    e.preventDefault();
    try {
      await api.post('/hod/professor-assignments', {
        professorId: Number(form.professorId),
        subjectId: Number(form.subjectId),
        semesterId: Number(form.semesterId),
        sectionId: Number(form.sectionId),
        weeklyHours: Number(form.weeklyHours),
      });
      toast.success('Subject assigned to professor!');
      setOpenModal(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Assignment failed.');
    }
  };

  const handleRemove = async (id) => {
    await api.delete(`/hod/professor-assignments/${id}`);
    toast.success('Assignment removed.');
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Professor Management &amp; Allocations</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Assign subjects, semesters, and sections to department faculty.</p>
        </div>
        <button onClick={() => setOpenModal(true)} className="cs-btn-primary">
          <Plus className="h-4 w-4" /> Assign Subject
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {professors.map((p) => (
          <div key={p.id} className="cs-card p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold text-brand-600">{p.faculty_id}</p>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{p.full_name}</h3>
                <p className="text-xs text-slate-500">{p.designation} &bull; {p.qualification}</p>
              </div>
              <span className="rounded-xl bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                {p.total_weekly_hours} hrs/wk
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-500">Specialization: {p.specialization || 'General'}</p>
          </div>
        ))}
      </div>

      <div className="cs-card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Active Subject-Section Allocations</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/60">
              <tr>
                <th className="px-4 py-3">Professor</th>
                <th className="px-4 py-3">Subject</th>
                <th className="px-4 py-3">Semester</th>
                <th className="px-4 py-3">Section</th>
                <th className="px-4 py-3">Weekly Hrs</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {assignments.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3 font-semibold">{a.professor_name}</td>
                  <td className="px-4 py-3">{a.subject_code} - {a.subject_name}</td>
                  <td className="px-4 py-3">Sem {a.semester_number}</td>
                  <td className="px-4 py-3">Sec {a.section_name}</td>
                  <td className="px-4 py-3">{a.weekly_hours}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => handleRemove(a.id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={openModal} onClose={() => setOpenModal(false)} title="Assign Subject to Professor">
        <form onSubmit={handleAssign} className="space-y-4">
          <select value={form.professorId} onChange={(e) => setForm({ ...form, professorId: e.target.value })} className="cs-input" required>
            {professors.map((p) => <option key={p.id} value={p.id}>{p.full_name} ({p.faculty_id})</option>)}
          </select>
          <select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} className="cs-input" required>
            {meta.subjects.map((s) => <option key={s.id} value={s.id}>{s.code} - {s.name}</option>)}
          </select>
          <div className="grid grid-cols-3 gap-2">
            <select value={form.semesterId} onChange={(e) => setForm({ ...form, semesterId: e.target.value })} className="cs-input" required>
              {meta.semesters.map((s) => <option key={s.id} value={s.id}>Sem {s.number}</option>)}
            </select>
            <select value={form.sectionId} onChange={(e) => setForm({ ...form, sectionId: e.target.value })} className="cs-input" required>
              {meta.sections.map((s) => <option key={s.id} value={s.id}>Sec {s.name} (Sem {s.semester_number})</option>)}
            </select>
            <input type="number" min={1} max={20} value={form.weeklyHours} onChange={(e) => setForm({ ...form, weeklyHours: e.target.value })} className="cs-input" placeholder="Hrs/wk" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpenModal(false)} className="cs-btn-secondary">Cancel</button>
            <button type="submit" className="cs-btn-primary">Assign</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
