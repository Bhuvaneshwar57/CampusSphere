import { useEffect, useState } from 'react';
import api from '../../services/api';
import DataTable from '../../components/common/DataTable';
import PageSkeleton from '../../components/common/LoadingSkeleton';

export default function ProfessorStudents() {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjectId, setSubjectId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/professor/classes'), api.get('/professor/students')])
      .then(([cRes, sRes]) => {
        setClasses(cRes.data.classes || []);
        setStudents(sRes.data.students || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleFilter = async (subId) => {
    setSubjectId(subId);
    const { data } = await api.get(`/professor/students${subId ? `?subjectId=${subId}` : ''}`);
    setStudents(data.students || []);
  };

  if (loading) return <PageSkeleton />;

  const uniqueSubjects = Array.from(new Map(classes.map((c) => [c.subject_id, c])).values());

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Assigned Student Roster</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Monitor enrolled students, attendance percentages, and internal scores.</p>
        </div>
        <select value={subjectId} onChange={(e) => handleFilter(e.target.value)} className="cs-input w-56 py-2">
          <option value="">All Assigned Subjects</option>
          {uniqueSubjects.map((s) => (
            <option key={s.subject_id} value={s.subject_id}>{s.subject_code} - {s.subject_name}</option>
          ))}
        </select>
      </div>

      <DataTable
        rows={students}
        searchKeys={['usn', 'full_name', 'email', 'subject_code']}
        searchPlaceholder="Search by USN, name, or subject..."
        columns={[
          { key: 'usn', label: 'USN', sortable: true },
          { key: 'full_name', label: 'Student Name', sortable: true },
          { key: 'subject_code', label: 'Subject', sortable: true },
          { key: 'section_name', label: 'Sec' },
          {
            key: 'attendance_pct',
            label: 'Attendance %',
            sortable: true,
            render: (r) => (
              <span className={`font-bold ${Number(r.attendance_pct) < 75 ? 'text-rose-600' : 'text-emerald-600'}`}>
                {r.attendance_pct}%
              </span>
            ),
          },
          {
            key: 'total_internal',
            label: 'Internal (/50)',
            sortable: true,
            render: (r) => <span className="font-semibold">{r.total_internal}</span>,
          },
          { key: 'email', label: 'Email' },
        ]}
      />
    </div>
  );
}
