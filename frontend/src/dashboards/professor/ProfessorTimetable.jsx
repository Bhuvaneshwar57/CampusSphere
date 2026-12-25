import { useEffect, useState } from 'react';
import { Calendar, Clock, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';

export default function ProfessorTimetable() {
  const [slots, setSlots] = useState([]);
  const [requests, setRequests] = useState([]);
  const [form, setForm] = useState({ requestType: 'timetable_change', targetTable: 'timetables', title: '', reason: '' });

  const load = async () => {
    const [tRes, rRes] = await Promise.all([api.get('/professor/timetable'), api.get('/professor/requests')]);
    setSlots(tRes.data.slots || []);
    setRequests(rRes.data.requests || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleRequest = async (e) => {
    e.preventDefault();
    try {
      await api.post('/professor/requests', {
        ...form,
        proposedPayload: { requested_by_professor: true },
      });
      toast.success('Correction/change request sent to HOD.');
      setForm({ requestType: 'timetable_change', targetTable: 'timetables', title: '', reason: '' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Teaching Timetable &amp; HOD Requests</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">View your weekly lectures and submit timetable/attendance/marks change requests.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {slots.map((s) => (
          <div key={s.id} className="cs-card p-4">
            <div className="flex items-center justify-between text-xs font-bold text-brand-600">
              <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {s.day_of_week}</span>
              <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {s.start_time.slice(0, 5)} – {s.end_time.slice(0, 5)}</span>
            </div>
            <h3 className="mt-2 font-bold text-slate-900 dark:text-white">{s.subject_code} — {s.subject_name}</h3>
            <p className="text-xs text-slate-500">Sem {s.semester_number} &bull; Section {s.section_name} &bull; Room {s.room_number}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form onSubmit={handleRequest} className="cs-card p-5 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Submit Approval Request to HOD</h3>
          <select
            value={form.requestType}
            onChange={(e) => {
              const type = e.target.value;
              const tbl = type === 'timetable_change' ? 'timetables' : type === 'attendance_correction' ? 'attendance' : 'internal_marks';
              setForm({ ...form, requestType: type, targetTable: tbl });
            }}
            className="cs-input"
          >
            <option value="timetable_change">Timetable Change Request</option>
            <option value="attendance_correction">Attendance Correction Request</option>
            <option value="marks_correction">Internal Marks Correction Request</option>
          </select>
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Request title (e.g. Move Friday CS501 class to TB-305)"
            className="cs-input"
            required
          />
          <textarea
            rows={3}
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            placeholder="Reason & details..."
            className="cs-input"
            required
          />
          <button type="submit" className="cs-btn-primary">
            <Send className="h-4 w-4" /> Submit to HOD
          </button>
        </form>

        <div className="cs-card p-5 space-y-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">My Submitted Requests</h3>
          {requests.length === 0 ? (
            <p className="text-sm text-slate-400">No requests submitted yet.</p>
          ) : (
            requests.map((r) => (
              <div key={r.id} className="rounded-xl border border-slate-100 p-3.5 text-xs dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 dark:text-white">{r.title}</span>
                  <StatusBadge status={r.status} />
                </div>
                <p className="mt-1 text-slate-500">{r.reason}</p>
                {r.review_notes && <p className="mt-1 font-medium text-brand-600">HOD Note: {r.review_notes}</p>}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
