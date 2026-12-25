import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CalendarCheck, FolderOpen, Users } from 'lucide-react';
import api from '../../services/api';
import PageSkeleton from '../../components/common/LoadingSkeleton';

export default function ProfessorClasses({ mode = 'classes' }) {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/professor/classes').then((res) => setClasses(res.data.classes || [])).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {mode === 'subjects' ? 'My Assigned Subjects' : 'My Assigned Classes & Sections'}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage enrolled students, attendance, study materials, and assessments for your assigned courses.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {classes.map((c) => (
          <div key={c.id} className="cs-card flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                  {c.subject_code}
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  Sem {c.semester_number} &bull; Sec {c.section_name}
                </span>
              </div>
              <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">{c.subject_name}</h3>
              <p className="mt-1 text-xs text-slate-500">{c.department_name} &bull; Room {c.room_number} &bull; {c.weekly_hours} hrs/wk</p>
              {mode === 'subjects' && c.syllabus_summary && (
                <p className="mt-2 line-clamp-3 text-xs text-slate-600 dark:text-slate-300">{c.syllabus_summary}</p>
              )}
              <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <Users className="h-4 w-4 text-brand-600" /> {c.student_count} Enrolled Students
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2">
              <Link to={`/professor/attendance?subjectId=${c.subject_id}&sectionId=${c.section_id}`} className="cs-btn-primary py-2 text-xs">
                <CalendarCheck className="h-3.5 w-3.5" /> Attendance
              </Link>
              <Link to={`/professor/materials?subjectId=${c.subject_id}`} className="cs-btn-secondary py-2 text-xs">
                <FolderOpen className="h-3.5 w-3.5" /> Materials
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
