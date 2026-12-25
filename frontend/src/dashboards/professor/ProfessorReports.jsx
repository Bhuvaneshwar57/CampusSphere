import { useEffect, useState } from 'react';
import { AlertTriangle, Download } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api, { downloadApiReport } from '../../services/api';
import DataTable from '../../components/common/DataTable';
import PageSkeleton from '../../components/common/LoadingSkeleton';

export default function ProfessorReports() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/professor/analytics').then((res) => setData(res.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Class Analytics &amp; Reports</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Attendance %, subject performance, assignment completion, and at-risk student alerts.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => downloadApiReport('/reports/attendance?format=csv', 'faculty_attendance_report.csv')} className="cs-btn-secondary">
            <Download className="h-4 w-4" /> CSV Report
          </button>
          <button onClick={() => downloadApiReport('/reports/attendance?format=pdf', 'faculty_attendance_report.pdf')} className="cs-btn-primary">
            <Download className="h-4 w-4" /> PDF Report
          </button>
        </div>
      </div>

      <div className="cs-card p-5">
        <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">Subject Performance &amp; Completion Comparison</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.subjectAnalytics}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="code" />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Legend />
              <Bar dataKey="attendance_pct" fill="#2563EB" radius={[5, 5, 0, 0]} name="Attendance %" />
              <Bar dataKey="assignment_completion_pct" fill="#7C3AED" radius={[5, 5, 0, 0]} name="Assignment Completion %" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="flex items-center gap-2 text-base font-bold text-rose-600 dark:text-rose-400">
          <AlertTriangle className="h-4 w-4" /> Students Requiring Academic Attention (&lt;75% Attendance or &lt;25 Internal)
        </h3>
        <DataTable
          rows={data.atRiskStudents}
          searchKeys={['usn', 'full_name', 'subject_code']}
          columns={[
            { key: 'usn', label: 'USN', sortable: true },
            { key: 'full_name', label: 'Student Name', sortable: true },
            { key: 'subject_code', label: 'Subject' },
            {
              key: 'attendance_pct',
              label: 'Attendance %',
              sortable: true,
              render: (r) => <span className={Number(r.attendance_pct) < 75 ? 'font-bold text-rose-600' : ''}>{r.attendance_pct}%</span>,
            },
            {
              key: 'total_internal',
              label: 'Internal (/50)',
              sortable: true,
              render: (r) => <span className={Number(r.total_internal) < 25 ? 'font-bold text-amber-600' : ''}>{r.total_internal}</span>,
            },
          ]}
        />
      </div>
    </div>
  );
}
