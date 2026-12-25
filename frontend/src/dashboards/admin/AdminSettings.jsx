import { useEffect, useState } from 'react';
import { Save, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';

export default function AdminSettings() {
  const [values, setValues] = useState({});
  const [aiStatus, setAiStatus] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/admin/settings').then((res) => {
      const map = {};
      (res.data.settings || []).forEach((s) => {
        map[s.setting_key] = s.setting_value;
      });
      setValues(map);
      setAiStatus(res.data.aiStatus);
    });
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/admin/settings', { settings: values });
      toast.success('System settings updated!');
    } catch {
      toast.error('Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Global Application Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Configure institution branding, attendance thresholds, and integrations.</p>
      </div>

      <form onSubmit={handleSave} className="cs-card p-6 space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Institution Display Name</label>
          <input
            type="text"
            value={values.institution_name || ''}
            onChange={(e) => setValues({ ...values, institution_name: e.target.value })}
            className="cs-input"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Low Attendance Threshold (%)</label>
            <input
              type="number"
              min={50}
              max={95}
              value={values.low_attendance_threshold || '75'}
              onChange={(e) => setValues({ ...values, low_attendance_threshold: e.target.value })}
              className="cs-input"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Max Upload File Size (MB)</label>
            <input
              type="number"
              min={1}
              max={50}
              value={values.max_upload_mb || '10'}
              onChange={(e) => setValues({ ...values, max_upload_mb: e.target.value })}
              className="cs-input"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="cs-btn-primary">
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      <div className="cs-card p-6 space-y-2">
        <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
          <Sparkles className="h-4 w-4 text-accent-600" /> AI Study Assistant Configuration
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-300">{aiStatus?.message}</p>
      </div>
    </div>
  );
}
