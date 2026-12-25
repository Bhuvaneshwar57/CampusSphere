import { Moon, Shield, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { useState } from 'react';

export default function SettingsPage() {
  const { theme, toggleTheme } = useTheme();
  const { user, refreshUser } = useAuth();
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });

  const handleThemeSync = async () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    toggleTheme();
    try {
      await api.put('/profile', { themePreference: next });
      await refreshUser();
      toast.success(`Switched to ${next} mode`);
    } catch {
      // Local preference still updated
    }
  };

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/auth/change-password', passwords);
      toast.success(data.message);
      setPasswords({ currentPassword: '', newPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update password.');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Portal Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Customize theme appearance and security credentials.</p>
      </div>

      <div className="cs-card flex items-center justify-between p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
            {theme === 'dark' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Appearance Theme</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Current mode: <strong className="capitalize">{theme}</strong></p>
          </div>
        </div>
        <button onClick={handleThemeSync} className="cs-btn-secondary">
          Switch to {theme === 'dark' ? 'Light' : 'Dark'} Mode
        </button>
      </div>

      <form onSubmit={handlePasswordUpdate} className="cs-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-brand-600" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Security &amp; Password ({user?.username})</h3>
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
          <button type="submit" className="cs-btn-primary">Update Password</button>
        </div>
      </form>
    </div>
  );
}
