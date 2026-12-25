import { useState } from 'react';
import { Camera, KeyRound, Mail, Phone, Save, UserCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getAuthorizedFileUrl } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [guardianPhone, setGuardianPhone] = useState(user?.guardian_phone || '');
  const [cabinNumber, setCabinNumber] = useState(user?.cabin_number || '');
  const [officeRoom, setOfficeRoom] = useState(user?.office_room || '');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/profile', { phone, address, guardianPhone, cabinNumber, officeRoom });
      await refreshUser();
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('avatar', file);
    setUploading(true);
    try {
      await api.post('/profile/avatar', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      await refreshUser();
      toast.success('Profile picture updated.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload image.');
    } finally {
      setUploading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwords.newPassword.length < 6) return toast.error('New password must be at least 6 characters.');
    try {
      const { data } = await api.put('/auth/change-password', passwords);
      toast.success(data.message);
      setPasswords({ currentPassword: '', newPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password change failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Profile</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">View institutional records and manage permitted contact details.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Identity Summary Card */}
        <div className="cs-card p-6 text-center">
          <div className="relative mx-auto w-28 h-28">
            {user?.avatar_url ? (
              <img
                src={getAuthorizedFileUrl(user.avatar_url)}
                alt={user.full_name}
                className="h-28 w-28 rounded-2xl object-cover ring-4 ring-brand-50 dark:ring-brand-950"
              />
            ) : (
              <div className="flex h-28 w-28 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-accent-600 text-3xl font-bold text-white shadow-lg">
                {(user?.full_name || 'CS').slice(0, 2).toUpperCase()}
              </div>
            )}
            <label className="absolute -bottom-2 -right-2 flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-brand-600 text-white shadow-md hover:bg-brand-700">
              <Camera className="h-4 w-4" />
              <input type="file" accept="image/*" onChange={handleAvatarUpload} disabled={uploading} className="hidden" />
            </label>
          </div>

          <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">{user?.full_name}</h2>
          <p className="text-xs font-semibold text-brand-600 dark:text-brand-400">{user?.role_display}</p>

          <div className="mt-5 space-y-2.5 text-left text-xs border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Username / ID</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">{user?.usn || user?.prof_faculty_id || user?.hod_faculty_id || user?.username}</span>
            </div>
            {user?.admission_number && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Admission No</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{user.admission_number}</span>
              </div>
            )}
            {user?.department_name && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Department</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{user.department_code}</span>
              </div>
            )}
            {user?.semester_number && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Semester / Sec</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">Sem {user.semester_number} • Sec {user.section_name}</span>
              </div>
            )}
            {user?.designation && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Designation</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{user.designation}</span>
              </div>
            )}
            <div className="flex items-center gap-2 pt-2 text-slate-600 dark:text-slate-300">
              <Mail className="h-3.5 w-3.5 text-brand-500" />
              <span className="truncate">{user?.email}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <Phone className="h-3.5 w-3.5 text-brand-500" />
              <span>{user?.phone || 'Not set'}</span>
            </div>
          </div>
        </div>

        {/* Editable Forms */}
        <div className="space-y-6 lg:col-span-2">
          <form onSubmit={handleSave} className="cs-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-brand-600" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Contact &amp; Permitted Updates</h3>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Phone Number</label>
                <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="cs-input" />
              </div>
              {user?.role === 'student' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Guardian Phone</label>
                  <input type="text" value={guardianPhone} onChange={(e) => setGuardianPhone(e.target.value)} className="cs-input" />
                </div>
              )}
              {user?.role === 'professor' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Cabin Number</label>
                  <input type="text" value={cabinNumber} onChange={(e) => setCabinNumber(e.target.value)} className="cs-input" />
                </div>
              )}
              {user?.role === 'hod' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Office Room</label>
                  <input type="text" value={officeRoom} onChange={(e) => setOfficeRoom(e.target.value)} className="cs-input" />
                </div>
              )}
            </div>
            {user?.role === 'student' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Residential Address</label>
                <textarea rows={2} value={address} onChange={(e) => setAddress(e.target.value)} className="cs-input" />
              </div>
            )}
            <div className="flex justify-end">
              <button type="submit" disabled={saving} className="cs-btn-primary">
                <Save className="h-4 w-4" />
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>

          <form onSubmit={handlePasswordChange} className="cs-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-accent-600" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Change Account Password</h3>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Current Password</label>
                <input
                  type="password"
                  value={passwords.currentPassword}
                  onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                  className="cs-input"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">New Password</label>
                <input
                  type="password"
                  value={passwords.newPassword}
                  onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                  className="cs-input"
                  required
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button type="submit" className="cs-btn-secondary">
                Update Password
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
