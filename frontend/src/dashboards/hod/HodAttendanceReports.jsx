import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import api, { downloadApiReport } from '../../services/api';
import DataTable from '../../components/common/DataTable';

export default function HodAttendanceReports() {
  const [report, setReport] = useState([]);

  useEffect(() => {
    api.get('/attendance/reports').then((res) => setReport(res.data.report || []));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Department Attendance Reports</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Subject-wise and student-level attendance breakdown across your department.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => downloadApiReport('/reports/attendance?format=csv', 'dept_attendance.csv')} className="cs-btn-secondary">
            <Download className="h-4 w-4" /> CSV
          </button>
          <button onClick={() => downloadApiReport('/reports/attendance?format=pdf', 'dept_attendance.pdf')} className="cs-btn-primary">
            <Download className="h-4 w-4" /> PDF
          </button>
        </div>
      </div>

      <DataTable
        rows={report}
        searchKeys={['usn', 'full_name', 'subject_code', 'subject_name']}
        columns={[
          { key: 'usn', label: 'USN', sortable: true },
          { key: 'full_name', label: 'Student', sortable: true },
          { key: 'subject_code', label: 'Subject', sortable: true },
          { key: 'section_name', label: 'Sec' },
          { key: 'present_count', label: 'Present' },
          { key: 'on_duty_count', label: 'On Duty' },
          { key: 'absent_count', label: 'Absent' },
          {
            key: 'percentage',
            label: 'Attendance %',
            sortable: true,
            render: (r) => <span className={`font-bold ${r.percentage < 75 ? 'text-rose-600' : 'text-emerald-600'}`}>{r.percentage}%</span>,
          },
        ]}
      />
    </div>
  );
}
