import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import api from '../../services/api';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';

export default function HodStudents() {
  const [students, setStudents] = useState([]);
  const [meta, setMeta] = useState({ semesters: [], sections: [] });
  const [filters, setFilters] = useState({ semesterId: '', sectionId: '', supportOnly: false });

  const load = async () => {
    const p = new URLSearchParams();
    if (filters.semesterId) p.set('semesterId', filters.semesterId);
    if (filters.sectionId) p.set('sectionId', filters.sectionId);
    if (filters.supportOnly) p.set('supportOnly', 'true');
    const [sRes, mRes] = await Promise.all([api.get(`/hod/students?${p.toString()}`), api.get('/hod/meta')]);
    setStudents(sRes.data.students || []);
    setMeta({ semesters: mRes.data.semesters || [], sections: mRes.data.sections || [] });
  };

  useEffect(() => {
    load();
  }, [filters.semesterId, filters.sectionId, filters.supportOnly]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Department Student Management</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Monitor enrollment, attendance, marks, and identify students needing academic support.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select value={filters.semesterId} onChange={(e) => setFilters({ ...filters, semesterId: e.target.value })} className="cs-input w-40 py-2">
            <option value="">All Semesters</option>
            {meta.semesters.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <select value={filters.sectionId} onChange={(e) => setFilters({ ...filters, sectionId: e.target.value })} className="cs-input w-36 py-2">
            <option value="">All Sections</option>
            {meta.sections.map((sec) => (
              <option key={sec.id} value={sec.id}>Sem {sec.semester_number} - Sec {sec.name}</option>
            ))}
          </select>
          <button
            onClick={() => setFilters({ ...filters, supportOnly: !filters.supportOnly })}
            className={filters.supportOnly ? 'cs-btn-primary py-2' : 'cs-btn-secondary py-2'}
          >
            <AlertTriangle className="h-4 w-4" /> Academic Support
          </button>
        </div>
      </div>

      <DataTable
        rows={students}
        searchKeys={['usn', 'full_name', 'email', 'admission_number']}
        searchPlaceholder="Search student by USN or name..."
        columns={[
          { key: 'usn', label: 'USN', sortable: true },
          { key: 'full_name', label: 'Name', sortable: true },
          { key: 'semester_number', label: 'Sem', render: (r) => `Sem ${r.semester_number}` },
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
          { key: 'avg_internal', label: 'Avg Internal (/50)', sortable: true },
          {
            key: 'is_active',
            label: 'Status',
            render: (r) => <StatusBadge status={r.is_active ? 'active' : 'inactive'} />,
          },
        ]}
      />
    </div>
  );
}
