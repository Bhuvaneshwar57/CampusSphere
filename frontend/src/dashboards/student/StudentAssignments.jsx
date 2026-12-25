import { useEffect, useState } from 'react';
import { ClipboardList, Download, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getAuthorizedFileUrl } from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';

export default function StudentAssignments() {
  const [assignments, setAssignments] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitTarget, setSubmitTarget] = useState(null);
  const [file, setFile] = useState(null);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const q = statusFilter ? `?status=${statusFilter}` : '';
      const { data } = await api.get(`/assignments${q}`);
      setAssignments(data.assignments || []);
    } catch {
      toast.error('Failed to load assignments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return toast.error('Please select a file to upload.');
    const formData = new FormData();
    formData.append('file', file);
    formData.append('studentNotes', notes);
    setSubmitting(true);
    try {
      const { data } = await api.post(`/assignments/${submitTarget.id}/submit`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(data.message);
      setSubmitTarget(null);
      setFile(null);
      setNotes('');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Assignments &amp; Submissions</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Read instructions, upload solutions, and check faculty evaluations.</p>
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="cs-input w-48 py-2">
          <option value="">All Assignments</option>
          <option value="pending">Pending Submission</option>
          <option value="submitted">Submitted</option>
          <option value="evaluated">Evaluated</option>
          <option value="resubmit_requested">Resubmit Requested</option>
        </select>
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
      ) : assignments.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No assignments" description="No assignments match your current filter." />
      ) : (
        <div className="space-y-4">
          {assignments.map((a) => {
            const canSubmit = !a.submission_id || a.allow_resubmission || a.submission_status === 'resubmit_requested';
            return (
              <div key={a.id} className="cs-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                        {a.subject_code}
                      </span>
                      <StatusBadge status={a.submission_status || 'pending'} />
                      <span className="text-xs text-slate-500">Max Marks: {a.max_marks}</span>
                    </div>
                    <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">{a.title}</h3>
                    <p className="text-xs text-slate-500">
                      {a.subject_name} &bull; {a.professor_name} &bull; Due: <strong>{new Date(a.due_date).toLocaleString()}</strong>
                    </p>
                  </div>

                  {canSubmit && (
                    <button onClick={() => setSubmitTarget(a)} className="cs-btn-primary">
                      <Upload className="h-4 w-4" />
                      <span>{a.submission_id ? 'Resubmit File' : 'Submit Assignment'}</span>
                    </button>
                  )}
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{a.instructions}</p>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  {a.attachment_url && (
                    <a href={getAuthorizedFileUrl(a.attachment_url)} target="_blank" rel="noreferrer" className="cs-btn-secondary py-1.5 px-3 text-xs">
                      <Download className="h-3.5 w-3.5" /> Reference File ({a.attachment_name})
                    </a>
                  )}
                  {a.submission_file_url && (
                    <a href={getAuthorizedFileUrl(a.submission_file_url)} target="_blank" rel="noreferrer" className="cs-btn-secondary py-1.5 px-3 text-xs">
                      <Download className="h-3.5 w-3.5" /> My Upload ({a.submission_file_name})
                    </a>
                  )}
                </div>

                {(a.marks_obtained !== null && a.marks_obtained !== undefined) || a.feedback ? (
                  <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs dark:border-emerald-900 dark:bg-emerald-950/30">
                    <p className="font-bold text-emerald-800 dark:text-emerald-300">
                      Evaluation Score: {a.marks_obtained ?? '-'} / {a.max_marks}
                    </p>
                    {a.feedback && <p className="mt-1 text-emerald-700 dark:text-emerald-200">Faculty Feedback: {a.feedback}</p>}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(submitTarget)}
        onClose={() => setSubmitTarget(null)}
        title={submitTarget ? `Submit: ${submitTarget.title}` : ''}
        subtitle="Supported: PDF, DOCX, ZIP, TXT, Code files, Images (max 10 MB)"
      >
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Upload Solution File</label>
            <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} className="cs-input" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Notes for Faculty (Optional)</label>
            <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="cs-input" placeholder="Any comments about your solution..." />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSubmitTarget(null)} className="cs-btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="cs-btn-primary">
              {submitting ? 'Uploading...' : 'Upload Submission'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
