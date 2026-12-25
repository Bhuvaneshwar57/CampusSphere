import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../../services/api';
import DataTable from '../../components/common/DataTable';
import PageSkeleton from '../../components/common/LoadingSkeleton';

export default function HodWorkload() {
  const [professors, setProfessors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/hod/professors').then((res) => setProfessors(res.data.professors || [])).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Faculty Workload Distribution</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Weekly teaching hours and assigned sections across department faculty.</p>
      </div>

      <div className="cs-card p-5">
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={professors}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="full_name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="total_weekly_hours" fill="#7C3AED" radius={[6, 6, 0, 0]} name="Weekly Hours" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <DataTable
        rows={professors}
        searchKeys={['faculty_id', 'full_name', 'designation']}
        columns={[
          { key: 'faculty_id', label: 'Faculty ID', sortable: true },
          { key: 'full_name', label: 'Professor', sortable: true },
          { key: 'designation', label: 'Designation' },
          { key: 'assignment_count', label: 'Assigned Sections', sortable: true },
          { key: 'total_weekly_hours', label: 'Weekly Teaching Hours', sortable: true },
        ]}
      />
    </div>
  );
}
