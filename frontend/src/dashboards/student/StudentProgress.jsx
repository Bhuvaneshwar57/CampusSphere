import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../../services/api';
import PageSkeleton from '../../components/common/LoadingSkeleton';

export default function StudentProgress() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/student/progress').then((res) => setData(res.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Academic Progress &amp; Analytics</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Visual breakdown of internal assessments, attendance correlation, and SGPA trajectory.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="cs-card p-5">
          <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">IA1 vs IA2 vs IA3 Progression</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.internalTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="subject" />
                <YAxis domain={[0, 25]} />
                <Tooltip />
                <Legend />
                <Bar dataKey="ia1" fill="#3B82F6" radius={[4, 4, 0, 0]} name="IA 1" />
                <Bar dataKey="ia2" fill="#7C3AED" radius={[4, 4, 0, 0]} name="IA 2" />
                <Bar dataKey="ia3" fill="#10B981" radius={[4, 4, 0, 0]} name="IA 3" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cs-card p-5">
          <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">Attendance % vs Internal Marks (/50)</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.attendanceVsMarks}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="subject" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="attendancePct" fill="#2563EB" radius={[4, 4, 0, 0]} name="Attendance %" />
                <Bar dataKey="internalTotal" fill="#8B5CF6" radius={[4, 4, 0, 0]} name="Internal (/50)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {data.sgpaHistory?.length > 0 && (
        <div className="cs-card p-5">
          <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">Semester SGPA Trend</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.sgpaHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="semester" />
                <YAxis domain={[0, 10]} />
                <Tooltip />
                <Line type="monotone" dataKey="sgpa" stroke="#2563EB" strokeWidth={3} dot={{ r: 5 }} name="SGPA" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
