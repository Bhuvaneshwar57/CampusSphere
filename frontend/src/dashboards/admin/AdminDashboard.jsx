import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, GraduationCap, ShieldCheck, Sparkles, UserCheck, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../../services/api';
import StatCard from '../../components/common/StatCard';
import PageSkeleton from '../../components/common/LoadingSkeleton';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/dashboard').then((res) => setData(res.data.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;
  if (!data) return null;

  const { counts, deptBreakdown, recentAudits, aiStatus } = data;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-brand-800 to-accent-700 p-6 text-white shadow-card">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-200">Super Admin Control Center</p>
            <h1 className="mt-1 text-2xl font-extrabold">CampusSphere System Administration</h1>
            <p className="text-sm text-blue-100">Manage institutional accounts, academic hierarchy, security audits, and global settings.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/users" className="rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-brand-800 hover:bg-blue-50">
              Manage Users
            </Link>
            <Link to="/admin/structure" className="rounded-xl bg-white/15 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur hover:bg-white/25">
              Academic Setup
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Active Users" value={`${counts.active_users} / ${counts.total_users}`} subtitle={`${counts.total_hods} HODs`} icon={Users} tone="blue" />
        <StatCard title="Total Students" value={counts.total_students} subtitle="Across all departments" icon={GraduationCap} tone="purple" />
        <StatCard title="Faculty Members" value={counts.total_professors} subtitle={`${counts.total_subjects} subjects`} icon={UserCheck} tone="emerald" />
        <StatCard title="Departments" value={counts.total_departments} subtitle={`${counts.audit_count} audit events`} icon={Building2} tone="amber" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="cs-card p-5 lg:col-span-2">
          <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">Department Capacity Overview</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="code" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="student_count" fill="#2563EB" radius={[4, 4, 0, 0]} name="Students" />
                <Bar dataKey="professor_count" fill="#7C3AED" radius={[4, 4, 0, 0]} name="Professors" />
                <Bar dataKey="subject_count" fill="#10B981" radius={[4, 4, 0, 0]} name="Subjects" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cs-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <ShieldCheck className="h-4 w-4 text-brand-600" /> Recent Audit Events
            </h3>
            <Link to="/admin/audit-logs" className="text-xs font-semibold text-brand-600 hover:underline">All Logs</Link>
          </div>

          <div className={`rounded-xl p-3 text-xs ${aiStatus?.configured ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'}`}>
            <p className="flex items-center gap-1.5 font-bold">
              <Sparkles className="h-3.5 w-3.5" /> AI Service: {aiStatus?.configured ? 'Connected' : 'Not Configured'}
            </p>
          </div>

          <div className="space-y-2">
            {recentAudits.slice(0, 5).map((log) => (
              <div key={log.id} className="rounded-xl border border-slate-100 p-2.5 text-xs dark:border-slate-800">
                <div className="flex justify-between font-semibold">
                  <span className="text-brand-600">{log.action}</span>
                  <span className="text-slate-400">{new Date(log.created_at).toLocaleDateString()}</span>
                </div>
                <p className="text-slate-500">{log.actor_name || 'System'} &bull; {log.entity_type}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
