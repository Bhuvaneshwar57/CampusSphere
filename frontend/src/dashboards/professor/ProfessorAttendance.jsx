import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCheck, Download, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { downloadApiReport } from '../../services/api';

export default function ProfessorAttendance() {
  const [searchParams] = useSearchParams();
  const [classes, setClasses] = useState([]);
  const [selectedKey, setSelectedKey] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [period, setPeriod] = useState(1);
  const [students, setStudents] = useState([]);
  const [alreadyMarked, setAlreadyMarked] = useState(false);
  const [allowOverwrite, setAllowOverwrite] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/professor/classes').then((res) => {
      const list = res.data.classes || [];
      setClasses(list);
      const qSub = searchParams.get('subjectId');
      const qSec = searchParams.get('sectionId');
      const matched = list.find((c) => String(c.subject_id) === qSub && String(c.section_id) === qSec) || list[0];
      if (matched) setSelectedKey(`${matched.subject_id}:${matched.section_id}`);
    });
  }, []);

  const loadSheet = async () => {
    if (!selectedKey || !date) return;
    const [subjectId, sectionId] = selectedKey.split(':');
    try {
      const { data } = await api.get(`/attendance/sheet?subjectId=${subjectId}&sectionId=${sectionId}&date=${date}&period=${period}`);
      setAlreadyMarked(data.alreadyMarked);
      setAllowOverwrite(false);
      setStudents(
        (data.students || []).map((s) => ({
          ...s,
          status: s.status || 'present',
          remarks: s.remarks || '',
        }))
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load student sheet.');
    }
  };

  useEffect(() => {
    loadSheet();
  }, [selectedKey, date, period]);

  const setAllStatus = (status) => {
    setStudents((prev) => prev.map((s) => ({ ...s, status })));
  };

  const handleSave = async () => {
    if (!selectedKey || students.length === 0) return;
    const [subjectId, sectionId] = selectedKey.split(':');
    setSaving(true);
    try {
      const { data } = await api.post('/attendance/mark', {
        subjectId: Number(subjectId),
        sectionId: Number(sectionId),
        attendanceDate: date,
        periodNumber: Number(period),
        allowOverwrite,
        entries: students.map((s) => ({
          studentId: s.student_id,
          status: s.status,
          remarks: s.remarks,
        })),
      });
      toast.success(data.message);
      loadSheet();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save attendance.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Attendance Management</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Mark Present, Absent, or On-Duty with duplicate entry protection.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => downloadApiReport('/reports/attendance?format=csv', 'class_attendance.csv')} className="cs-btn-secondary">
            <Download className="h-4 w-4" /> Export CSV
          </button>
          <button onClick={() => downloadApiReport('/reports/attendance?format=pdf', 'class_attendance.pdf')} className="cs-btn-primary">
            <Download className="h-4 w-4" /> Export PDF
          </button>
        </div>
      </div>

      {/* Selector Bar */}
      <div className="cs-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-slate-500">Subject &amp; Section</label>
          <select value={selectedKey} onChange={(e) => setSelectedKey(e.target.value)} className="cs-input">
            {classes.map((c) => (
              <option key={c.id} value={`${c.subject_id}:${c.section_id}`}>
                {c.subject_code} - {c.subject_name} (Sem {c.semester_number} Sec {c.section_name})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">Date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="cs-input" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">Period / Hour</label>
          <select value={period} onChange={(e) => setPeriod(Number(e.target.value))} className="cs-input">
            {[1, 2, 3, 4, 5, 6].map((p) => (
              <option key={p} value={p}>Period {p}</option>
            ))}
          </select>
        </div>
      </div>

      {alreadyMarked && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-amber-600" />
            <span>Attendance already exists for this date &amp; period (duplicate protection active).</span>
          </div>
          <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input type="checkbox" checked={allowOverwrite} onChange={(e) => setAllowOverwrite(e.target.checked)} />
            Enable Authorized Edit Mode
          </label>
        </div>
      )}

      <div className="cs-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 dark:border-slate-800">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setAllStatus('present')} className="cs-btn-secondary py-1.5 px-3 text-xs">
              <CheckCheck className="h-3.5 w-3.5 text-emerald-600" /> Mark All Present
            </button>
            <button type="button" onClick={() => setAllStatus('absent')} className="cs-btn-secondary py-1.5 px-3 text-xs">
              Mark All Absent
            </button>
          </div>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || (alreadyMarked && !allowOverwrite) || students.length === 0}
            className="cs-btn-primary"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving...' : alreadyMarked ? 'Update Attendance' : 'Save Attendance'}</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800/60">
              <tr>
                <th className="px-4 py-3">USN</th>
                <th className="px-4 py-3">Student Name</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {students.map((s) => (
                <tr key={s.student_id}>
                  <td className="px-4 py-3 font-semibold">{s.usn}</td>
                  <td className="px-4 py-3">{s.full_name}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { val: 'present', label: 'Present', cls: 'bg-emerald-600 text-white' },
                        { val: 'absent', label: 'Absent', cls: 'bg-rose-600 text-white' },
                        { val: 'on_duty', label: 'On Duty', cls: 'bg-blue-600 text-white' },
                      ].map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() =>
                            setStudents((prev) =>
                              prev.map((row) => (row.student_id === s.student_id ? { ...row, status: opt.val } : row))
                            )
                          }
                          className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                            s.status === opt.val
                              ? opt.cls
                              : 'border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="text"
                      value={s.remarks}
                      onChange={(e) =>
                        setStudents((prev) =>
                          prev.map((row) => (row.student_id === s.student_id ? { ...row, remarks: e.target.value } : row))
                        )
                      }
                      placeholder="Optional note..."
                      className="cs-input py-1.5 text-xs"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
