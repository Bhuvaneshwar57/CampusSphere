import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, BookOpen, Building2, CheckCheck, GraduationCap, UserCheck } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../../services/api';
import StatCard from '../../components/common/StatCard';
import PageSkeleton from '../../components/common/LoadingSkeleton';

export default function HodDashboard({ overviewMode = false }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/hod/dashboard').then((res) => setData(res.data.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;
  if (!data) return null;

  const { department, stats, semesterCounts, lowAttendanceStudents, subjectPerformance, facultyWorkload } = data;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-brand-800 via-brand-700 to-accent-700 p-6 text-white shadow-card">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-100">
              <Building2 className="h-4 w-4" /> Department Portal ({department?.code})
            </p>
            <h1 className="mt-1 text-2xl font-extrabold">{department?.name}</h1>
            <p className="text-sm text-blue-100">{department?.building} &bull; {department?.description}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/hod/approvals" className="rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-brand-700 hover:bg-blue-50">
              Pending Approvals ({stats.pending_approvals})
            </Link>
            <Link to="/hod/reports" className="rounded-xl bg-white/15 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur hover:bg-white/25">
              Export Reports
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard title="Total Students" value={stats.total_students} subtitle="Active enrollment" icon={GraduationCap} tone="blue" />
        <StatCard title="Total Professors" value={stats.total_professors} subtitle="Department faculty" icon={UserCheck} tone="purple" />
        <StatCard title="Total Subjects" value={stats.total_subjects} subtitle="Offered courses" icon={BookOpen} tone="blue" />
        <StatCard title="Dept Attendance" value={`${stats.deptAttendance}%`} subtitle={`${stats.lowAttendanceCount} low attendance`} icon={AlertTriangle} tone={stats.deptAttendance >= 75 ? 'emerald' : 'amber'} />
        <StatCard title="Pending Approvals" value={stats.pending_approvals} subtitle="Corrections & changes" icon={CheckCheck} tone="amber" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="cs-card p-5">
          <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">Subject Attendance &amp; Internal Performance</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="code" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="attendance_pct" fill="#2563EB" radius={[4, 4, 0, 0]} name="Attendance %" />
                <Bar dataKey="avg_internal" fill="#7C3AED" radius={[4, 4, 0, 0]} name="Avg Internal (/50)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cs-card p-5">
          <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">
            {overviewMode ? 'Semester-wise Student Count' : 'Faculty Workload (Weekly Hours)'}
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overviewMode ? semesterCounts : facultyWorkload}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey={overviewMode ? 'semester_name' : 'full_name'} tick={{ fontSize: 11 }} />
                <YAxis />
                <Tooltip />
                <Bar
                  dataKey={overviewMode ? 'student_count' : 'total_weekly_hours'}
                  fill="#2563EB"
                  radius={[6, 6, 0, 0]}
                  name={overviewMode ? 'Students' : 'Weekly Hours'}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Low Attendance Students */}
      <div className="cs-card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-bold text-rose-600">
            <AlertTriangle className="h-4 w-4" /> Low Attendance Students (&lt; 75%)
          </h3>
          <Link to="/hod/students" className="text-xs font-semibold text-brand-600 hover:underline">Manage Students &rarr;</Link>
        </div>
        {lowAttendanceStudents.length === 0 ? (
          <p className="text-sm text-slate-500">All department students currently meet the 75% attendance requirement.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {lowAttendanceStudents.map((s) => (
              <div key={s.student_id} className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50/50 p-3 dark:border-rose-900 dark:bg-rose-950/20">
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{s.full_name}</p>
                  <p className="text-xs text-slate-500">{s.usn} &bull; Sem {s.semester_number} Sec {s.section_name}</p>
                </div>
                <span className="text-sm font-extrabold text-rose-600">{s.attendance_pct}%</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
