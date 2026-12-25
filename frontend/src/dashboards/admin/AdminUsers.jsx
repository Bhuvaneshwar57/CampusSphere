import { useEffect, useState } from 'react';
import { KeyRound, Plus, Power } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [structure, setStructure] = useState({ departments: [], semesters: [], sections: [] });
  const [roleFilter, setRoleFilter] = useState('');
  const [openCreate, setOpenCreate] = useState(false);
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  const [form, setForm] = useState({
    role: 'student',
    username: '',
    email: '',
    fullName: '',
    password: '',
    phone: '',
    departmentId: '',
    usn: '',
    admissionNumber: '',
    semesterId: '',
    sectionId: '',
    facultyId: '',
    designation: 'Assistant Professor',
  });

  const load = async () => {
    const [uRes, sRes] = await Promise.all([
      api.get(`/admin/users${roleFilter ? `?role=${roleFilter}` : ''}`),
      api.get('/admin/structure'),
    ]);
    setUsers(uRes.data.users || []);
    setStructure(sRes.data);
    if (!form.departmentId && sRes.data.departments?.[0]) {
      setForm((f) => ({
        ...f,
        departmentId: String(sRes.data.departments[0].id),
        semesterId: String(sRes.data.semesters?.find((x) => x.is_active)?.id || sRes.data.semesters?.[0]?.id || ''),
        sectionId: String(sRes.data.sections?.[0]?.id || ''),
      }));
    }
  };

  useEffect(() => {
    load();
  }, [roleFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/users', {
        ...form,
        departmentId: form.departmentId ? Number(form.departmentId) : null,
        semesterId: form.semesterId ? Number(form.semesterId) : null,
        sectionId: form.sectionId ? Number(form.sectionId) : null,
      });
      toast.success('Account created successfully!');
      setOpenCreate(false);
      setForm((f) => ({ ...f, username: '', email: '', fullName: '', password: '', usn: '', admissionNumber: '', facultyId: '' }));
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create user.');
    }
  };

  const toggleStatus = async (user) => {
    try {
      const { data } = await api.patch(`/admin/users/${user.id}/status`);
      toast.success(data.message);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed.');
    }
  };

  const handleResetPass = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post(`/admin/users/${resetTarget.id}/reset-password`, { newPassword });
      toast.success(data.message);
      setResetTarget(null);
      setNewPassword('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">User Account Management</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Provision Student, Professor, and HOD accounts, toggle status, and reset passwords.</p>
        </div>
        <div className="flex gap-2">
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="cs-input w-40 py-2">
            <option value="">All Roles</option>
            <option value="student">Students</option>
            <option value="professor">Professors</option>
            <option value="hod">HODs</option>
            <option value="super_admin">Super Admins</option>
          </select>
          <button onClick={() => setOpenCreate(true)} className="cs-btn-primary">
            <Plus className="h-4 w-4" /> Create Account
          </button>
        </div>
      </div>

      <DataTable
        rows={users}
        searchKeys={['username', 'email', 'full_name', 'institutional_id', 'department_code']}
        columns={[
          { key: 'username', label: 'Username', sortable: true },
          { key: 'full_name', label: 'Full Name', sortable: true },
          { key: 'role_display', label: 'Role', sortable: true },
          { key: 'department_code', label: 'Dept', render: (r) => r.department_code || 'All' },
          { key: 'email', label: 'Email' },
          {
            key: 'is_active',
            label: 'Status',
            render: (r) => <StatusBadge status={r.is_active ? 'active' : 'inactive'} />,
          },
          {
            key: 'actions',
            label: 'Actions',
            render: (r) => (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => toggleStatus(r)}
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                  title={r.is_active ? 'Deactivate' : 'Activate'}
                >
                  <Power className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => {
                    setResetTarget(r);
                    setNewPassword('');
                  }}
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                  title="Reset Password"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                </button>
              </div>
            ),
          },
        ]}
      />

      <Modal open={openCreate} onClose={() => setOpenCreate(false)} title="Create New Account" maxWidth="max-w-2xl">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-500">Account Role</label>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="cs-input">
                <option value="student">Student</option>
                <option value="professor">Professor</option>
                <option value="hod">HOD</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-500">Department</label>
              <select value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })} className="cs-input" disabled={form.role === 'super_admin'}>
                {structure.departments.map((d) => <option key={d.id} value={d.id}>{d.code} - {d.name}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input type="text" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="Full Name" className="cs-input" required />
            <input type="text" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="Username / USN / Faculty ID" className="cs-input" required />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email address" className="cs-input" required />
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Initial Password (min 6 chars)" className="cs-input" required />
          </div>

          {form.role === 'student' && (
            <div className="grid grid-cols-3 gap-2">
              <input type="text" value={form.admissionNumber} onChange={(e) => setForm({ ...form, admissionNumber: e.target.value })} placeholder="Admission No" className="cs-input" />
              <select value={form.semesterId} onChange={(e) => setForm({ ...form, semesterId: e.target.value })} className="cs-input">
                {structure.semesters.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <select value={form.sectionId} onChange={(e) => setForm({ ...form, sectionId: e.target.value })} className="cs-input">
                {structure.sections.map((s) => <option key={s.id} value={s.id}>{s.department_code} Sem {s.semester_number} Sec {s.name}</option>)}
              </select>
            </div>
          )}

          {(form.role === 'professor' || form.role === 'hod') && (
            <div className="grid grid-cols-2 gap-3">
              <input type="text" value={form.facultyId} onChange={(e) => setForm({ ...form, facultyId: e.target.value })} placeholder="Faculty ID (optional if same as username)" className="cs-input" />
              <input type="text" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} placeholder="Designation" className="cs-input" />
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpenCreate(false)} className="cs-btn-secondary">Cancel</button>
            <button type="submit" className="cs-btn-primary">Create User</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(resetTarget)} onClose={() => setResetTarget(null)} title={`Reset Password: ${resetTarget?.full_name || ''}`}>
        <form onSubmit={handleResetPass} className="space-y-4">
          <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password (min 6 chars)" className="cs-input" required />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setResetTarget(null)} className="cs-btn-secondary">Cancel</button>
            <button type="submit" className="cs-btn-primary">Update Password</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
