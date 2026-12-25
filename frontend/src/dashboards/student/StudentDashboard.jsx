import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CalendarCheck,
  CheckSquare,
  ClipboardList,
  Clock,
  GraduationCap,
  Megaphone,
  Sparkles,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../../services/api';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import PageSkeleton from '../../components/common/LoadingSkeleton';

export default function StudentDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/student/dashboard')
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;
  if (!data) return null;

  const { student, threshold, stats, todayName, todaysTimetable, attendanceBySubject, upcomingAssignments, announcements, internalMarks, plannerTasks } = data;
  const lowAttendanceSubjects = attendanceBySubject.filter((s) => s.is_low);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-700 via-brand-600 to-accent-600 p-6 text-white shadow-card">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">
              {student.department_name} &bull; {student.semester_name} &bull; Section {student.section_name}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Welcome back, {student.full_name}</h1>
            <p className="mt-1 text-sm text-blue-100">
              USN: <span className="font-semibold text-white">{student.usn}</span> &bull; Admission: {student.admission_number} &bull; Room {student.room_number}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/student/ai-assistant" className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur hover:bg-white/25">
              <Sparkles className="h-4 w-4" /> AI Study Assistant
            </Link>
            <Link to="/student/quizzes" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-brand-700 hover:bg-blue-50">
              Take Online Quiz
            </Link>
          </div>
        </div>
      </div>

      {/* Low Attendance Alert */}
      {lowAttendanceSubjects.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold">Low Attendance Warning (&lt; {threshold}%)</p>
            <p className="text-xs mt-0.5">
              You have low attendance in:{' '}
              {lowAttendanceSubjects.map((s) => `${s.code} (${s.percentage}%)`).join(', ')}.{' '}
              <Link to="/student/attendance" className="font-semibold underline">View details</Link>
            </p>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Overall Attendance"
          value={`${stats.overallAttendance}%`}
          subtitle={stats.lowAttendanceCount ? `${stats.lowAttendanceCount} subject below ${threshold}%` : 'All subjects on track'}
          icon={CalendarCheck}
          tone={stats.overallAttendance >= threshold ? 'emerald' : 'amber'}
        />
        <StatCard
          title="Enrolled Subjects"
          value={stats.enrolledSubjects}
          subtitle={`Semester ${student.semester_number}`}
          icon={BookOpen}
          tone="blue"
        />
        <StatCard
          title="Pending Assignments"
          value={stats.pendingAssignments}
          subtitle="Awaiting submission"
          icon={ClipboardList}
          tone="purple"
        />
        <StatCard
          title="Cumulative CGPA"
          value={stats.cgpa || 'N/A'}
          subtitle="Published semesters"
          icon={GraduationCap}
          tone="blue"
        />
      </div>

      {/* Charts + Today Timetable */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="cs-card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Internal Marks &amp; Attendance Overview</h3>
              <p className="text-xs text-slate-500">Subject-wise internal score (out of 50) &amp; attendance %</p>
            </div>
            <Link to="/student/progress" className="text-xs font-semibold text-brand-600 hover:underline">
              Full Analytics &rarr;
            </Link>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={attendanceBySubject.map((att) => {
                  const im = internalMarks.find((m) => m.subject_id === att.subject_id);
                  return {
                    code: att.code,
                    Attendance: att.percentage,
                    InternalPct: im ? Math.round((Number(im.total_internal) / Number(im.max_internal || 50)) * 100) : 0,
                  };
                })}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="code" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="Attendance" fill="#2563EB" radius={[6, 6, 0, 0]} name="Attendance %" />
                <Bar dataKey="InternalPct" fill="#7C3AED" radius={[6, 6, 0, 0]} name="Internal Marks %" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cs-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-brand-600" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Today&apos;s Timetable ({todayName})</h3>
            </div>
            <Link to="/student/timetable" className="text-xs font-semibold text-brand-600 hover:underline">Weekly</Link>
          </div>
          {todaysTimetable.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">No classes scheduled for {todayName}.</p>
          ) : (
            <div className="space-y-2.5">
              {todaysTimetable.map((slot) => (
                <div key={slot.id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-brand-600 dark:text-brand-400">{slot.subject_code}</span>
                    <span className="text-[11px] font-medium text-slate-500">
                      {slot.start_time.slice(0, 5)} – {slot.end_time.slice(0, 5)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">{slot.subject_name}</p>
                  <p className="text-xs text-slate-500">{slot.professor_name} &bull; Room {slot.room_number}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom 3-Column Widgets */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Upcoming Assignments */}
        <div className="cs-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <ClipboardList className="h-4 w-4 text-accent-600" /> Upcoming Assignments
            </h3>
            <Link to="/student/assignments" className="text-xs font-semibold text-brand-600 hover:underline">View all</Link>
          </div>
          <div className="space-y-2.5">
            {upcomingAssignments.slice(0, 4).map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{a.title}</p>
                  <p className="text-xs text-slate-500">{a.subject_code} &bull; Due {new Date(a.due_date).toLocaleDateString()}</p>
                </div>
                <StatusBadge status={a.submission_status || 'pending'} />
              </div>
            ))}
          </div>
        </div>

        {/* Recent Announcements */}
        <div className="cs-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Megaphone className="h-4 w-4 text-amber-600" /> Recent Announcements
            </h3>
            <Link to="/student/announcements" className="text-xs font-semibold text-brand-600 hover:underline">All</Link>
          </div>
          <div className="space-y-2.5">
            {announcements.slice(0, 4).map((an) => (
              <div key={an.id} className="rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{an.title}</p>
                  <StatusBadge status={an.priority} />
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{an.content}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Pending Study Tasks & Marks Summary */}
        <div className="cs-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <CheckSquare className="h-4 w-4 text-emerald-600" /> Pending Study Tasks
            </h3>
            <Link to="/student/planner" className="text-xs font-semibold text-brand-600 hover:underline">Planner</Link>
          </div>
          {plannerTasks.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">No pending tasks in your planner.</p>
          ) : (
            <div className="space-y-2">
              {plannerTasks.map((t) => (
                <div key={t.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{t.title}</p>
                    <p className="text-xs text-slate-400">{t.subject_code || 'General'} &bull; Priority: {t.priority}</p>
                  </div>
                  <Award className="h-4 w-4 shrink-0 text-slate-300" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
