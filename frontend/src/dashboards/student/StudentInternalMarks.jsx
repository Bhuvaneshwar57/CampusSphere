import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../../services/api';
import DataTable from '../../components/common/DataTable';
import PageSkeleton from '../../components/common/LoadingSkeleton';

export default function StudentInternalMarks() {
  const [marks, setMarks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/student/internal-marks').then((res) => setMarks(res.data.marks || [])).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Internal Assessment Marks</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">IA1, IA2, IA3, Assignment, and Lab evaluation breakdown.</p>
      </div>

      {marks.length > 0 && (
        <div className="cs-card p-5">
          <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">Internal Score Comparison</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={marks}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="subject_code" />
                <YAxis domain={[0, 50]} />
                <Tooltip />
                <Bar dataKey="total_internal" fill="#2563EB" radius={[6, 6, 0, 0]} name="Total Internal (/50)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <DataTable
        rows={marks}
        searchKeys={['subject_code', 'subject_name', 'professor_name']}
        columns={[
          { key: 'subject_code', label: 'Code', sortable: true },
          { key: 'subject_name', label: 'Subject', sortable: true },
          { key: 'ia1_marks', label: 'IA 1' },
          { key: 'ia2_marks', label: 'IA 2' },
          { key: 'ia3_marks', label: 'IA 3' },
          { key: 'assignment_marks', label: 'Assignment' },
          { key: 'lab_marks', label: 'Lab' },
          {
            key: 'total_internal',
            label: 'Total',
            sortable: true,
            render: (r) => (
              <span className="font-bold text-brand-600 dark:text-brand-400">
                {r.total_internal} / {r.max_internal}
              </span>
            ),
          },
          { key: 'professor_name', label: 'Faculty' },
        ]}
      />
    </div>
  );
}
