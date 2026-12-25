import { useEffect, useState } from 'react';
import { Check, CheckCheck, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';

export default function HodApprovals() {
  const [requests, setRequests] = useState([]);
  const [notesMap, setNotesMap] = useState({});
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/hod/approvals');
      setRequests(data.requests || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleReview = async (id, status) => {
    try {
      const { data } = await api.put(`/hod/approvals/${id}`, {
        status,
        reviewNotes: notesMap[id] || '',
      });
      toast.success(data.message);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Approval Requests</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Review attendance corrections, timetable changes, and internal marks correction requests. Approved items update database records automatically.
        </p>
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
      ) : requests.length === 0 ? (
        <EmptyState icon={CheckCheck} title="No approval requests" description="Your department approval queue is currently empty." />
      ) : (
        <div className="space-y-4">
          {requests.map((r) => (
            <div key={r.id} className="cs-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-brand-50 px-2.5 py-0.5 text-xs font-bold uppercase text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                      {r.request_type.replace(/_/g, ' ')}
                    </span>
                    <StatusBadge status={r.status} />
                  </div>
                  <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">{r.title}</h3>
                  <p className="text-xs text-slate-500">
                    Requested by <strong>{r.requester_name}</strong> ({r.requester_email}) &bull; {new Date(r.created_at).toLocaleString()}
                  </p>
                </div>
              </div>

              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{r.reason}</p>

              {r.status === 'pending' ? (
                <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center dark:border-slate-800">
                  <input
                    type="text"
                    value={notesMap[r.id] || ''}
                    onChange={(e) => setNotesMap({ ...notesMap, [r.id]: e.target.value })}
                    placeholder="Optional review note..."
                    className="cs-input flex-1 py-2 text-xs"
                  />
                  <div className="flex gap-2">
                    <button onClick={() => handleReview(r.id, 'approved')} className="cs-btn-primary py-2 text-xs">
                      <Check className="h-3.5 w-3.5" /> Approve &amp; Apply
                    </button>
                    <button
                      onClick={() => handleReview(r.id, 'rejected')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      <X className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800">
                  Reviewed by <strong>{r.reviewer_name}</strong>
                  {r.review_notes ? ` • Note: ${r.review_notes}` : ''}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
