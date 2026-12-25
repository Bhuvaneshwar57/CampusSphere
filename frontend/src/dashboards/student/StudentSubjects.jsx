import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, FolderOpen, Mail, MapPin, User } from 'lucide-react';
import api from '../../services/api';
import PageSkeleton from '../../components/common/LoadingSkeleton';
import Modal from '../../components/common/Modal';

export default function StudentSubjects() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    api.get('/student/subjects').then((res) => setSubjects(res.data.subjects || [])).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Enrolled Subjects</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">View course syllabus, faculty mentors, credits, and study resources.</p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {subjects.map((sub) => (
          <div key={sub.id} className="cs-card flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                  {sub.code}
                </span>
                <span className="text-xs font-semibold uppercase text-slate-500">{sub.subject_type} &bull; {sub.credits} Credits</span>
              </div>
              <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">{sub.name}</h3>
              <p className="mt-1.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{sub.syllabus_summary}</p>

              <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
                <div className="flex items-center gap-2"><User className="h-3.5 w-3.5 text-brand-500" /> {sub.professor_name || 'Faculty TBA'}</div>
                {sub.cabin_number && <div className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 text-brand-500" /> Cabin {sub.cabin_number}</div>}
                {sub.professor_email && <div className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-brand-500" /> {sub.professor_email}</div>}
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2">
              <button onClick={() => setSelected(sub)} className="cs-btn-secondary flex-1 py-2 text-xs">
                <BookOpen className="h-3.5 w-3.5" /> View Syllabus
              </button>
              <Link to={`/student/materials?subjectId=${sub.id}`} className="cs-btn-primary flex-1 py-2 text-xs">
                <FolderOpen className="h-3.5 w-3.5" /> Materials ({sub.material_count})
              </Link>
            </div>
          </div>
        ))}
      </div>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected ? `${selected.code} — ${selected.name}` : ''} subtitle={selected ? `${selected.credits} Credits • ${selected.subject_type}` : ''}>
        {selected && (
          <div className="space-y-4 text-sm">
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white">Syllabus Overview</h4>
              <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">{selected.syllabus_summary || 'Syllabus summary not uploaded yet.'}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
              <p className="text-xs font-semibold text-slate-500">Course Instructor</p>
              <p className="font-bold text-slate-900 dark:text-white">{selected.professor_name || 'TBA'}</p>
              <p className="text-xs text-slate-500">{selected.professor_email}</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
