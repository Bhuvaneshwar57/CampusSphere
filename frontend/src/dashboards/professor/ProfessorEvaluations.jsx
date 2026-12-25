import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getAuthorizedFileUrl } from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';

export default function ProfessorEvaluations() {
  const [searchParams] = useSearchParams();
  const [assignments, setAssignments] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [submissions, setSubmissions] = useState([]);
  const [activeAssignment, setActiveAssignment] = useState(null);
  const [evalTarget, setEvalTarget] = useState(null);
  const [evalForm, setEvalForm] = useState({ marksObtained: '', feedback: '', status: 'evaluated' });

  useEffect(() => {
    api.get('/assignments').then((res) => {
      const list = res.data.assignments || [];
      setAssignments(list);
      const qId = searchParams.get('assignmentId');
      const target = list.find((a) => String(a.id) === qId) || list[0];
      if (target) setSelectedId(String(target.id));
    });
  }, []);

  const loadSubmissions = async () => {
    if (!selectedId) return;
    const { data } = await api.get(`/assignments/${selectedId}/submissions`);
    setActiveAssignment(data.assignment);
    setSubmissions(data.submissions || []);
  };

  useEffect(() => {
    loadSubmissions();
  }, [selectedId]);

  const handleEvaluate = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/assignments/submissions/${evalTarget.submission_id}/evaluate`, evalForm);
      toast.success('Evaluation saved!');
      setEvalTarget(null);
      loadSubmissions();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Evaluation failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Assignment Evaluation</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Review student submissions, assign marks, and request resubmissions.</p>
        </div>
        <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className="cs-input w-72 py-2">
          {assignments.map((a) => (
            <option key={a.id} value={a.id}>{a.subject_code} - {a.title}</option>
          ))}
        </select>
      </div>

      <div className="cs-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/60">
              <tr>
                <th className="px-4 py-3">USN</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Submission</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Marks</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {submissions.map((s) => (
                <tr key={s.student_id}>
                  <td className="px-4 py-3 font-semibold">{s.usn}</td>
                  <td className="px-4 py-3">{s.full_name}</td>
                  <td className="px-4 py-3">
                    {s.file_url ? (
                      <a href={getAuthorizedFileUrl(s.file_url)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:underline">
                        <Download className="h-3.5 w-3.5" /> {s.file_name}
                      </a>
                    ) : (
                      <span className="text-xs text-slate-400">Not submitted</span>
                    )}
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={s.status || 'pending'} /></td>
                  <td className="px-4 py-3 font-bold">
                    {s.marks_obtained !== null && s.marks_obtained !== undefined ? `${s.marks_obtained} / ${activeAssignment?.max_marks}` : '-'}
                  </td>
                  <td className="px-4 py-3">
                    {s.submission_id && (
                      <button
                        onClick={() => {
                          setEvalTarget(s);
                          setEvalForm({
                            marksObtained: s.marks_obtained ?? '',
                            feedback: s.feedback || '',
                            status: 'evaluated',
                          });
                        }}
                        className="cs-btn-secondary py-1 px-3 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Evaluate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(evalTarget)}
        onClose={() => setEvalTarget(null)}
        title={evalTarget ? `Evaluate: ${evalTarget.full_name} (${evalTarget.usn})` : ''}
        subtitle={activeAssignment ? `${activeAssignment.title} (Max ${activeAssignment.max_marks} marks)` : ''}
      >
        <form onSubmit={handleEvaluate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Decision</label>
              <select value={evalForm.status} onChange={(e) => setEvalForm({ ...evalForm, status: e.target.value })} className="cs-input">
                <option value="evaluated">Evaluate &amp; Grade</option>
                <option value="resubmit_requested">Request Resubmission</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Marks Obtained</label>
              <input
                type="number"
                step="0.5"
                min={0}
                max={activeAssignment?.max_marks || 100}
                value={evalForm.marksObtained}
                onChange={(e) => setEvalForm({ ...evalForm, marksObtained: e.target.value })}
                className="cs-input"
                required={evalForm.status === 'evaluated'}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Feedback</label>
            <textarea rows={3} value={evalForm.feedback} onChange={(e) => setEvalForm({ ...evalForm, feedback: e.target.value })} className="cs-input" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEvalTarget(null)} className="cs-btn-secondary">Cancel</button>
            <button type="submit" className="cs-btn-primary">Save Evaluation</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
