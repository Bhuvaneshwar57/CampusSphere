import { useEffect, useState } from 'react';
import { History, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import Modal from '../../components/common/Modal';

export default function ProfessorMarks() {
  const [classes, setClasses] = useState([]);
  const [selectedKey, setSelectedKey] = useState('');
  const [students, setStudents] = useState([]);
  const [classAvg, setClassAvg] = useState(0);
  const [saving, setSaving] = useState(false);
  const [auditModal, setAuditModal] = useState(false);
  const [auditLogs, setAuditLogs] = useState([]);

  useEffect(() => {
    api.get('/professor/classes').then((res) => {
      const list = res.data.classes || [];
      setClasses(list);
      if (list[0]) setSelectedKey(`${list[0].subject_id}:${list[0].section_id}`);
    });
  }, []);

  const loadSheet = async () => {
    if (!selectedKey) return;
    const [subjectId, sectionId] = selectedKey.split(':');
    const { data } = await api.get(`/marks?subjectId=${subjectId}&sectionId=${sectionId}`);
    setStudents(data.students || []);
    setClassAvg(data.classAverage || 0);
  };

  useEffect(() => {
    loadSheet();
  }, [selectedKey]);

  const updateCell = (studentId, field, value) => {
    setStudents((prev) =>
      prev.map((s) => (s.student_id === studentId ? { ...s, [field]: value } : s))
    );
  };

  const handleSave = async () => {
    const [subjectId, sectionId] = selectedKey.split(':');
    setSaving(true);
    try {
      const { data } = await api.post('/marks/bulk', {
        subjectId: Number(subjectId),
        sectionId: Number(sectionId),
        entries: students,
      });
      toast.success(data.message);
      loadSheet();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save marks.');
    } finally {
      setSaving(false);
    }
  };

  const openHistory = async () => {
    const { data } = await api.get('/marks/audit-history');
    setAuditLogs(data.logs || []);
    setAuditModal(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Internal Assessment Marks</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Enter IA1, IA2, IA3, Assignment, and Lab scores with automatic audit trail.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={openHistory} className="cs-btn-secondary">
            <History className="h-4 w-4" /> Audit History
          </button>
          <button onClick={handleSave} disabled={saving || students.length === 0} className="cs-btn-primary">
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Marks'}
          </button>
        </div>
      </div>

      <div className="cs-card flex flex-wrap items-center justify-between gap-4 p-4">
        <select value={selectedKey} onChange={(e) => setSelectedKey(e.target.value)} className="cs-input max-w-md">
          {classes.map((c) => (
            <option key={c.id} value={`${c.subject_id}:${c.section_id}`}>
              {c.subject_code} - {c.subject_name} (Sec {c.section_name})
            </option>
          ))}
        </select>
        <div className="rounded-xl bg-brand-50 px-4 py-2 text-sm font-bold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
          Class Average: {classAvg} / 50
        </div>
      </div>

      <div className="cs-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/60">
            <tr>
              <th className="px-4 py-3">USN</th>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">IA 1 (/25)</th>
              <th className="px-4 py-3">IA 2 (/25)</th>
              <th className="px-4 py-3">IA 3 (/25)</th>
              <th className="px-4 py-3">Assign (/20)</th>
              <th className="px-4 py-3">Lab (/25)</th>
              <th className="px-4 py-3">Total (/50)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {students.map((s) => (
              <tr key={s.student_id}>
                <td className="px-4 py-3 font-semibold">{s.usn}</td>
                <td className="px-4 py-3">{s.full_name}</td>
                {['ia1_marks', 'ia2_marks', 'ia3_marks', 'assignment_marks', 'lab_marks', 'total_internal'].map((field) => (
                  <td key={field} className="px-3 py-2">
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={field === 'total_internal' ? 50 : 25}
                      value={s[field]}
                      onChange={(e) => updateCell(s.student_id, field, e.target.value)}
                      className="cs-input w-20 py-1.5 text-xs font-semibold"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={auditModal} onClose={() => setAuditModal(false)} title="Internal Marks Audit History" maxWidth="max-w-2xl">
        <div className="space-y-2.5 max-h-96 overflow-y-auto">
          {auditLogs.map((log) => (
            <div key={log.id} className="rounded-xl border border-slate-100 p-3 text-xs dark:border-slate-800">
              <div className="flex justify-between font-bold">
                <span className="text-brand-600">{log.action}</span>
                <span className="text-slate-400">{new Date(log.created_at).toLocaleString()}</span>
              </div>
              <p className="mt-1 text-slate-600 dark:text-slate-300">By: {log.actor_name} &bull; Entity: {log.entity_id}</p>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
