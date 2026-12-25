import { useEffect, useState } from 'react';
import { Award, Download, GraduationCap } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { downloadApiReport } from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import PageSkeleton from '../../components/common/LoadingSkeleton';
import EmptyState from '../../components/common/EmptyState';

export default function StudentResults() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/student/results').then((res) => setData(res.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;

  const semesterWise = data?.semesterWise || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Examination Results</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Published semester grades, SGPA, cumulative CGPA, and official transcripts.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => downloadApiReport('/reports/results?format=csv', 'exam_results.csv').catch(() => toast.error('Export failed'))} className="cs-btn-secondary">
            <Download className="h-4 w-4" /> CSV
          </button>
          <button onClick={() => downloadApiReport('/reports/results?format=pdf', 'exam_results.pdf').catch(() => toast.error('Export failed'))} className="cs-btn-primary">
            <Download className="h-4 w-4" /> Download Result PDF
          </button>
        </div>
      </div>

      {/* CGPA Highlight */}
      <div className="cs-card flex items-center justify-between bg-gradient-to-r from-brand-600 to-accent-600 p-6 text-white">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
            <GraduationCap className="h-7 w-7" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">Cumulative Performance</p>
            <h2 className="text-3xl font-extrabold">CGPA: {data?.cgpa || 'N/A'}</h2>
          </div>
        </div>
        <Award className="hidden h-12 w-12 text-white/30 sm:block" />
      </div>

      {semesterWise.length === 0 ? (
        <EmptyState icon={GraduationCap} title="No published results yet" description="Examination results will appear here once published by the controller." />
      ) : (
        semesterWise.map((sem) => (
          <div key={sem.id} className="cs-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-5 py-4 dark:border-slate-800 dark:bg-slate-800/50">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{sem.name}</h3>
                <p className="text-xs text-slate-500">{sem.semester_name} &bull; {sem.academic_year}</p>
              </div>
              <span className="rounded-xl bg-brand-600 px-3.5 py-1.5 text-sm font-bold text-white">
                SGPA: {sem.sgpa}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 text-xs uppercase text-slate-500 dark:border-slate-800">
                  <tr>
                    <th className="px-5 py-3">Code</th>
                    <th className="px-5 py-3">Subject</th>
                    <th className="px-5 py-3">Credits</th>
                    <th className="px-5 py-3">Internal</th>
                    <th className="px-5 py-3">External</th>
                    <th className="px-5 py-3">Total</th>
                    <th className="px-5 py-3">Grade</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {sem.results.map((r) => (
                    <tr key={r.id}>
                      <td className="px-5 py-3 font-semibold">{r.subject_code}</td>
                      <td className="px-5 py-3">{r.subject_name}</td>
                      <td className="px-5 py-3">{r.credits}</td>
                      <td className="px-5 py-3">{r.internal_marks}</td>
                      <td className="px-5 py-3">{r.external_marks}</td>
                      <td className="px-5 py-3 font-bold">{r.total_marks} / {r.max_marks}</td>
                      <td className="px-5 py-3 font-bold text-brand-600 dark:text-brand-400">{r.grade}</td>
                      <td className="px-5 py-3"><StatusBadge status={r.result_status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
