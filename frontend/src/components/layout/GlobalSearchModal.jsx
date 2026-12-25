import { useEffect, useState } from 'react';
import { BookOpen, FileText, FolderKanban, Megaphone, Search, User, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function GlobalSearchModal({ open, onClose }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [queryText, setQueryText] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      setQueryText('');
      setResults(null);
      return;
    }
    if (queryText.trim().length < 2) {
      setResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/search?q=${encodeURIComponent(queryText.trim())}`);
        setResults(data.results);
      } catch {
        setResults(null);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [queryText, open]);

  if (!open) return null;

  const prefix = user?.role === 'super_admin' ? '/admin' : `/${user?.role || 'student'}`;
  const go = (path) => {
    onClose();
    navigate(path);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 p-4 pt-20 backdrop-blur-sm">
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3.5 dark:border-slate-800">
          <Search className="h-5 w-5 text-brand-600" />
          <input
            autoFocus
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search subjects, study notes, assignments, announcements..."
            className="flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder-slate-400 dark:text-white"
          />
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-4 space-y-4">
          {loading && <p className="text-center text-sm text-slate-500">Searching CampusSphere...</p>}

          {!loading && queryText.trim().length < 2 && (
            <p className="py-6 text-center text-sm text-slate-400">Type at least 2 characters to search across your portal.</p>
          )}

          {!loading && results && (
            <>
              {results.subjects?.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">Subjects</p>
                  {results.subjects.map((s) => (
                    <button
                      key={`sub-${s.id}`}
                      onClick={() => go(`${prefix}/subjects`)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <BookOpen className="h-4 w-4 text-brand-600" />
                      <span className="font-semibold">{s.code}</span>
                      <span className="text-slate-600 dark:text-slate-300">{s.name}</span>
                    </button>
                  ))}
                </div>
              )}

              {results.materials?.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">Study Materials</p>
                  {results.materials.map((m) => (
                    <button
                      key={`mat-${m.id}`}
                      onClick={() => go(user?.role === 'hod' ? '/hod/subjects' : `${prefix}/materials`)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <FileText className="h-4 w-4 text-accent-600" />
                      <span className="font-medium">{m.title}</span>
                      <span className="ml-auto text-xs text-slate-400">{m.subject_code}</span>
                    </button>
                  ))}
                </div>
              )}

              {results.assignments?.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">Assignments</p>
                  {results.assignments.map((a) => (
                    <button
                      key={`asg-${a.id}`}
                      onClick={() => go(`${prefix}/assignments`)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <FolderKanban className="h-4 w-4 text-emerald-600" />
                      <span className="font-medium">{a.title}</span>
                      <span className="ml-auto text-xs text-slate-400">{a.subject_code}</span>
                    </button>
                  ))}
                </div>
              )}

              {results.announcements?.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">Announcements</p>
                  {results.announcements.map((an) => (
                    <button
                      key={`ann-${an.id}`}
                      onClick={() => go(`${prefix}/announcements`)}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Megaphone className="h-4 w-4 text-amber-600" />
                      <span className="font-medium">{an.title}</span>
                    </button>
                  ))}
                </div>
              )}

              {results.people?.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">People</p>
                  {results.people.map((p) => (
                    <button
                      key={`usr-${p.id}`}
                      onClick={() => go(user?.role === 'super_admin' ? '/admin/users' : '/hod/students')}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <User className="h-4 w-4 text-slate-500" />
                      <span className="font-medium">{p.full_name}</span>
                      <span className="text-xs text-slate-400">{p.institutional_id || p.role}</span>
                    </button>
                  ))}
                </div>
              )}

              {!results.subjects?.length &&
                !results.materials?.length &&
                !results.assignments?.length &&
                !results.announcements?.length &&
                !results.people?.length && (
                  <p className="py-6 text-center text-sm text-slate-500">No matching results found for &ldquo;{queryText}&rdquo;.</p>
                )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
