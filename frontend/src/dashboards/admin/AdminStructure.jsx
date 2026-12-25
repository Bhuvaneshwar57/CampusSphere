import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import DataTable from '../../components/common/DataTable';

export default function AdminStructure() {
  const [data, setData] = useState({ departments: [], academicYears: [], semesters: [], sections: [], subjects: [] });
  const [tab, setTab] = useState('departments');
  const [deptForm, setDeptForm] = useState({ code: '', name: '', building: '' });
  const [ayForm, setAyForm] = useState({ label: '', startDate: '', endDate: '', isCurrent: true });
  const [semForm, setSemForm] = useState({ academicYearId: '', number: 1, name: '' });

  const load = async () => {
    const res = await api.get('/admin/structure');
    setData(res.data);
    if (!semForm.academicYearId && res.data.academicYears?.[0]) {
      setSemForm((f) => ({ ...f, academicYearId: String(res.data.academicYears[0].id) }));
    }
  };

  useEffect(() => {
    load();
  }, []);

  const addDepartment = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/departments', deptForm);
      toast.success('Department created!');
      setDeptForm({ code: '', name: '', building: '' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const addAcademicYear = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/academic-years', ayForm);
      toast.success('Academic year created!');
      setAyForm({ label: '', startDate: '', endDate: '', isCurrent: false });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const addSemester = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/semesters', { ...semForm, academicYearId: Number(semForm.academicYearId), number: Number(semForm.number) });
      toast.success('Semester created!');
      setSemForm((f) => ({ ...f, name: '' }));
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Academic Structure Setup</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Manage departments, academic years, semesters, sections, and subjects.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {['departments', 'academicYears', 'semesters', 'sections', 'subjects'].map((t) => (
          <button key={t} onClick={() => setTab(t)} className={tab === t ? 'cs-btn-primary py-2 capitalize' : 'cs-btn-secondary py-2 capitalize'}>
            {t.replace(/([A-Z])/g, ' $1')}
          </button>
        ))}
      </div>

      {tab === 'departments' && (
        <div className="space-y-4">
          <form onSubmit={addDepartment} className="cs-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-4">
            <input type="text" value={deptForm.code} onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })} placeholder="Code (e.g. MECH)" className="cs-input" required />
            <input type="text" value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} placeholder="Department Name" className="cs-input" required />
            <input type="text" value={deptForm.building} onChange={(e) => setDeptForm({ ...deptForm, building: e.target.value })} placeholder="Building" className="cs-input" />
            <button type="submit" className="cs-btn-primary"><Plus className="h-4 w-4" /> Add Department</button>
          </form>
          <DataTable rows={data.departments} columns={[{ key: 'code', label: 'Code' }, { key: 'name', label: 'Department' }, { key: 'building', label: 'Building' }]} />
        </div>
      )}

      {tab === 'academicYears' && (
        <div className="space-y-4">
          <form onSubmit={addAcademicYear} className="cs-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-4">
            <input type="text" value={ayForm.label} onChange={(e) => setAyForm({ ...ayForm, label: e.target.value })} placeholder="Label (e.g. 2027-2028)" className="cs-input" required />
            <input type="date" value={ayForm.startDate} onChange={(e) => setAyForm({ ...ayForm, startDate: e.target.value })} className="cs-input" required />
            <input type="date" value={ayForm.endDate} onChange={(e) => setAyForm({ ...ayForm, endDate: e.target.value })} className="cs-input" required />
            <button type="submit" className="cs-btn-primary"><Plus className="h-4 w-4" /> Add Year</button>
          </form>
          <DataTable rows={data.academicYears} columns={[{ key: 'label', label: 'Academic Year' }, { key: 'start_date', label: 'Start', render: (r) => new Date(r.start_date).toLocaleDateString() }, { key: 'end_date', label: 'End', render: (r) => new Date(r.end_date).toLocaleDateString() }, { key: 'is_current', label: 'Current', render: (r) => (r.is_current ? 'Yes' : 'No') }]} />
        </div>
      )}

      {tab === 'semesters' && (
        <div className="space-y-4">
          <form onSubmit={addSemester} className="cs-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-4">
            <select value={semForm.academicYearId} onChange={(e) => setSemForm({ ...semForm, academicYearId: e.target.value })} className="cs-input">
              {data.academicYears.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
            </select>
            <input type="number" min={1} max={8} value={semForm.number} onChange={(e) => setSemForm({ ...semForm, number: e.target.value })} placeholder="Sem #" className="cs-input" />
            <input type="text" value={semForm.name} onChange={(e) => setSemForm({ ...semForm, name: e.target.value })} placeholder="Display Name" className="cs-input" required />
            <button type="submit" className="cs-btn-primary"><Plus className="h-4 w-4" /> Add Semester</button>
          </form>
          <DataTable rows={data.semesters} columns={[{ key: 'academic_year', label: 'Academic Year' }, { key: 'number', label: 'Sem #' }, { key: 'name', label: 'Name' }]} />
        </div>
      )}

      {tab === 'sections' && (
        <DataTable rows={data.sections} columns={[{ key: 'department_code', label: 'Dept' }, { key: 'semester_number', label: 'Sem' }, { key: 'name', label: 'Section' }, { key: 'room_number', label: 'Room' }, { key: 'capacity', label: 'Capacity' }]} />
      )}

      {tab === 'subjects' && (
        <DataTable rows={data.subjects} searchKeys={['code', 'name', 'department_code']} columns={[{ key: 'code', label: 'Code' }, { key: 'name', label: 'Subject' }, { key: 'department_code', label: 'Dept' }, { key: 'semester_number', label: 'Sem' }, { key: 'credits', label: 'Credits' }]} />
      )}
    </div>
  );
}
