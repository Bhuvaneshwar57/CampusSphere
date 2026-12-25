import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CalendarCheck, ClipboardCheck, Clock, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../../services/api';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import PageSkeleton from '../../components/common/LoadingSkeleton';
import { useAuth } from '../../context/AuthContext';

export default function ProfessorDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/professor/dashboard').then((res) => setData(res.data.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;
  if (!data) return null;

  const { stats, todayName, todaysClasses, recentSubmissions, attendanceOverview, classPerformance } = data;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-brand-700 via-brand-600 to-accent-600 p-6 text-white shadow-card">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">
              {user?.department_name} &bull; {user?.designation}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold">{user?.full_name}</h1>
            <p className="text-sm text-blue-100">Faculty ID: {user?.prof_faculty_id} &bull; Cabin: {user?.cabin_number || 'Faculty Block'}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/professor/attendance" className="rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-brand-700 hover:bg-blue-50">
              Mark Attendance
            </Link>
            <Link to="/professor/evaluations" className="rounded-xl bg-white/15 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur hover:bg-white/25">
              Evaluate Submissions
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Assigned Classes" value={stats.assignedSubjects} subtitle="Active subject-sections" icon={BookOpen} tone="blue" />
        <StatCard title="Total Students" value={stats.totalStudents} subtitle="Across your sections" icon={Users} tone="purple" />
        <StatCard title="Today's Classes" value={stats.todaysClassesCount} subtitle={todayName} icon={Clock} tone="emerald" />
        <StatCard title="Pending Evaluations" value={stats.pendingEvaluations} subtitle="Submissions to grade" icon={ClipboardCheck} tone="amber" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="cs-card p-5">
          <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">Class Attendance Overview (%)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceOverview.map((a) => ({ name: `${a.subject_code}-${a.section_name}`, pct: Number(a.avg_attendance) }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Bar dataKey="pct" fill="#2563EB" radius={[6, 6, 0, 0]} name="Avg Attendance %" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cs-card p-5">
          <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">Class Performance (Avg Internal /50)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={classPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="subject_code" />
                <YAxis domain={[0, 50]} />
                <Tooltip />
                <Bar dataKey="avg_internal" fill="#7C3AED" radius={[6, 6, 0, 0]} name="Average Internal" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="cs-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <CalendarCheck className="h-4 w-4 text-brand-600" /> Today&apos;s Teaching Schedule ({todayName})
            </h3>
            <Link to="/professor/timetable" className="text-xs font-semibold text-brand-600 hover:underline">Full Schedule</Link>
          </div>
          {todaysClasses.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">No lectures scheduled for {todayName}.</p>
          ) : (
            <div className="space-y-2.5">
              {todaysClasses.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">{c.subject_code} — {c.subject_name}</p>
                    <p className="text-xs text-slate-500">Section {c.section_name} &bull; Room {c.room_number}</p>
                  </div>
                  <span className="text-xs font-semibold text-brand-600">{c.start_time.slice(0, 5)} – {c.end_time.slice(0, 5)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="cs-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Recent Student Submissions</h3>
            <Link to="/professor/evaluations" className="text-xs font-semibold text-brand-600 hover:underline">Evaluate &rarr;</Link>
          </div>
          {recentSubmissions.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">No recent submissions yet.</p>
          ) : (
            <div className="space-y-2.5">
              {recentSubmissions.map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{s.student_name} ({s.usn})</p>
                    <p className="truncate text-xs text-slate-500">{s.subject_code} &bull; {s.assignment_title}</p>
                  </div>
                  <StatusBadge status={s.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
