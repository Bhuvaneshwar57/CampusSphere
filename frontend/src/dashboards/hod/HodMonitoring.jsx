import { useEffect, useState } from 'react';
import api from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import DataTable from '../../components/common/DataTable';
import PageSkeleton from '../../components/common/LoadingSkeleton';

export default function HodMonitoring({ mode = 'exams' }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/hod/monitoring').then((res) => setData(res.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;
  if (!data) return null;

  if (mode === 'assignments') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Assignment Monitoring</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Track assignment progress, student submissions, and faculty evaluation completion.</p>
        </div>
        <DataTable
          rows={data.assignments}
          searchKeys={['subject_code', 'title', 'professor_name']}
          columns={[
            { key: 'subject_code', label: 'Subject', sortable: true },
            { key: 'section_name', label: 'Sec' },
            { key: 'title', label: 'Assignment', sortable: true },
            { key: 'professor_name', label: 'Faculty' },
            { key: 'due_date', label: 'Due Date', render: (r) => new Date(r.due_date).toLocaleDateString() },
            { key: 'submitted_count', label: 'Submitted', render: (r) => `${r.submitted_count} / ${r.total_students}` },
            { key: 'evaluated_count', label: 'Evaluated' },
          ]}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Examination &amp; Marks Monitoring</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Monitor department exam schedules and internal assessment entry status.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {data.exams.map((ex) => (
          <div key={ex.id} className="cs-card flex items-center justify-between p-5">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white">{ex.name}</h3>
              <p className="text-xs text-slate-500">
                {ex.semester_name} &bull; {new Date(ex.start_date).toLocaleDateString()} – {new Date(ex.end_date).toLocaleDateString()}
              </p>
              <p className="mt-1 text-xs text-slate-500">Published Results: {ex.result_count}</p>
            </div>
            <StatusBadge status={ex.status} />
          </div>
        ))}
      </div>

      <DataTable
        rows={data.internalProgress}
        searchKeys={['code', 'name']}
        columns={[
          { key: 'code', label: 'Code', sortable: true },
          { key: 'name', label: 'Subject', sortable: true },
          { key: 'enrolled', label: 'Enrolled Students' },
          { key: 'marks_entered', label: 'Marks Entered' },
          { key: 'avg_internal', label: 'Avg Internal (/50)', sortable: true },
        ]}
      />
    </div>
  );
}
