import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../../services/api';
import DataTable from '../../components/common/DataTable';
import PageSkeleton from '../../components/common/LoadingSkeleton';

export default function HodPerformance() {
  const [data, setData] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/hod/dashboard'), api.get('/hod/students')])
      .then(([dRes, sRes]) => {
        setData(dRes.data.data);
        setStudents(sRes.data.students || []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Academic Performance Analytics</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Subject-wise internal assessment averages and student performance tracking.</p>
      </div>

      <div className="cs-card p-5">
        <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">Subject Performance Comparison</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.subjectPerformance}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="code" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="avg_internal" fill="#7C3AED" radius={[5, 5, 0, 0]} name="Avg Internal (/50)" />
              <Bar dataKey="attendance_pct" fill="#2563EB" radius={[5, 5, 0, 0]} name="Attendance %" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <DataTable
        rows={students}
        searchKeys={['usn', 'full_name']}
        columns={[
          { key: 'usn', label: 'USN', sortable: true },
          { key: 'full_name', label: 'Student Name', sortable: true },
          { key: 'semester_number', label: 'Sem', render: (r) => `Sem ${r.semester_number}` },
          { key: 'section_name', label: 'Sec' },
          { key: 'attendance_pct', label: 'Attendance %', sortable: true },
          { key: 'avg_internal', label: 'Avg Internal (/50)', sortable: true },
        ]}
      />
    </div>
  );
}
