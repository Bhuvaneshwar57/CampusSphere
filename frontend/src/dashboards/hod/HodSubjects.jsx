import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';

export default function HodSubjects() {
  const [subjects, setSubjects] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [openModal, setOpenModal] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', semesterId: '', credits: 4, subjectType: 'theory', syllabusSummary: '' });

  const load = async () => {
    const { data } = await api.get('/hod/meta');
    setSubjects(data.subjects || []);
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
      await api.post('/hod/subjects', { ...form, semesterId: Number(form.semesterId), credits: Number(form.credits) });
      toast.success('Subject created!');
      setOpenModal(false);
      setForm({ code: '', name: '', semesterId: String(semesters[0]?.id || ''), credits: 4, subjectType: 'theory', syllabusSummary: '' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create subject.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Subject &amp; Syllabus Management</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage department subjects, credits, and curriculum summaries.</p>
        </div>
        <button onClick={() => setOpenModal(true)} className="cs-btn-primary">
          <Plus className="h-4 w-4" /> Add Subject
        </button>
      </div>

      <DataTable
        rows={subjects}
        searchKeys={['code', 'name', 'subject_type']}
        columns={[
          { key: 'code', label: 'Code', sortable: true },
          { key: 'name', label: 'Subject Name', sortable: true },
          { key: 'semester_number', label: 'Semester', render: (r) => `Sem ${r.semester_number}` },
          { key: 'credits', label: 'Credits' },
          { key: 'subject_type', label: 'Type', render: (r) => <span className="capitalize">{r.subject_type}</span> },
          { key: 'syllabus_summary', label: 'Syllabus Summary', render: (r) => <span className="line-clamp-2 max-w-md text-xs">{r.syllabus_summary}</span> },
        ]}
      />

      <Modal open={openModal} onClose={() => setOpenModal(false)} title="Create Department Subject">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <input type="text" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="Code (e.g. CS506)" className="cs-input" required />
            <select value={form.semesterId} onChange={(e) => setForm({ ...form, semesterId: e.target.value })} className="cs-input" required>
              {semesters.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Subject Title" className="cs-input" required />
          <div className="grid grid-cols-2 gap-3">
            <input type="number" step="0.5" value={form.credits} onChange={(e) => setForm({ ...form, credits: e.target.value })} className="cs-input" placeholder="Credits" />
            <select value={form.subjectType} onChange={(e) => setForm({ ...form, subjectType: e.target.value })} className="cs-input">
              <option value="theory">Theory</option>
              <option value="lab">Lab</option>
              <option value="elective">Elective</option>
              <option value="project">Project</option>
            </select>
          </div>
          <textarea rows={3} value={form.syllabusSummary} onChange={(e) => setForm({ ...form, syllabusSummary: e.target.value })} placeholder="Syllabus topics..." className="cs-input" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpenModal(false)} className="cs-btn-secondary">Cancel</button>
            <button type="submit" className="cs-btn-primary">Create Subject</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
