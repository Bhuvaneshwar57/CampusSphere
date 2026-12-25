import { useEffect, useState } from 'react';
import { AlertTriangle, Download } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import toast from 'react-hot-toast';
import api, { downloadApiReport } from '../../services/api';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import PageSkeleton from '../../components/common/LoadingSkeleton';

export default function StudentAttendance() {
  const [data, setData] = useState(null);
  const [subjectId, setSubjectId] = useState('');
  const [month, setMonth] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (subjectId) params.set('subjectId', subjectId);
      if (month) params.set('month', month);
      const res = await api.get(`/student/attendance?${params.toString()}`);
      setData(res.data);
    } catch {
      toast.error('Failed to load attendance.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [subjectId, month]);

  if (loading && !data) return <PageSkeleton />;
  if (!data) return null;

  const { summary, history, monthly, threshold } = data;
  const lowSubjects = summary.filter((s) => s.is_low);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Attendance Tracker</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Subject-wise, daily, and monthly attendance with threshold monitoring.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => downloadApiReport('/reports/attendance?format=csv', 'my_attendance.csv').catch(() => toast.error('Download failed'))}
            className="cs-btn-secondary"
          >
            <Download className="h-4 w-4" /> Export CSV
          </button>
          <button
            onClick={() => downloadApiReport('/reports/attendance?format=pdf', 'my_attendance.pdf').catch(() => toast.error('Download failed'))}
            className="cs-btn-primary"
          >
            <Download className="h-4 w-4" /> Download PDF
          </button>
        </div>
      </div>

      {lowSubjects.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/30 dark:text-rose-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div>
            <p className="font-bold">Action Required: Attendance Below {threshold}%</p>
            <p className="text-xs mt-0.5">
              {lowSubjects.map((s) => `${s.code} (${s.percentage}%)`).join(' • ')}
            </p>
          </div>
        </div>
      )}

      {/* Subject-wise Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {summary.map((s) => (
          <div key={s.subject_id} className="cs-card p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-brand-600 dark:text-brand-400">{s.code}</span>
              <span className={`text-lg font-extrabold ${s.is_low ? 'text-rose-600' : 'text-emerald-600'}`}>
                {s.percentage}%
              </span>
            </div>
            <h3 className="mt-1 font-bold text-slate-900 dark:text-white">{s.name}</h3>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full ${s.is_low ? 'bg-rose-500' : 'bg-emerald-500'}`}
                style={{ width: `${Math.min(100, s.percentage)}%` }}
              />
            </div>
            <div className="mt-3 flex justify-between text-xs text-slate-500">
              <span>Present: <strong className="text-emerald-600">{s.present_count}</strong></span>
              <span>On Duty: <strong className="text-blue-600">{s.on_duty_count}</strong></span>
              <span>Absent: <strong className="text-rose-600">{s.absent_count}</strong></span>
              <span>Total: <strong>{s.total_classes}</strong></span>
            </div>
          </div>
        ))}
      </div>

      {/* Monthly Chart */}
      {monthly.length > 0 && (
        <div className="cs-card p-5">
          <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">Monthly Attendance Trend</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[...monthly].reverse()}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Bar dataKey="percentage" fill="#2563EB" radius={[6, 6, 0, 0]} name="Attendance %" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Daily History with Filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Daily Attendance Log</h3>
          <div className="flex flex-wrap gap-2">
            <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="cs-input w-48 py-2">
              <option value="">All Subjects</option>
              {summary.map((s) => (
                <option key={s.subject_id} value={s.subject_id}>{s.code} - {s.name}</option>
              ))}
            </select>
            <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="cs-input w-40 py-2" />
          </div>
        </div>

        <DataTable
          rows={history}
          searchKeys={['subject_code', 'subject_name', 'status', 'professor_name']}
          searchPlaceholder="Filter daily log..."
          columns={[
            { key: 'attendance_date', label: 'Date', sortable: true, render: (r) => new Date(r.attendance_date).toLocaleDateString() },
            { key: 'period_number', label: 'Period', render: (r) => `Period ${r.period_number}` },
            { key: 'subject_code', label: 'Code', sortable: true },
            { key: 'subject_name', label: 'Subject' },
            { key: 'professor_name', label: 'Faculty' },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            { key: 'remarks', label: 'Remarks', render: (r) => r.remarks || '-' },
          ]}
        />
      </div>
    </div>
  );
}
