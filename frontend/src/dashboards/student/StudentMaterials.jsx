import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bookmark, Download, ExternalLink, FileText, Search, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getAuthorizedFileUrl } from '../../services/api';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';

export default function StudentMaterials() {
  const [searchParams] = useSearchParams();
  const [materials, setMaterials] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [filters, setFilters] = useState({
    subjectId: searchParams.get('subjectId') || '',
    type: '',
    bookmarkedOnly: false,
    search: '',
  });
  const [loading, setLoading] = useState(true);
  const [aiModal, setAiModal] = useState({ open: false, title: '', summary: '', loading: false });

  const load = async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (filters.subjectId) p.set('subjectId', filters.subjectId);
      if (filters.type) p.set('type', filters.type);
      if (filters.bookmarkedOnly) p.set('bookmarkedOnly', 'true');
      if (filters.search) p.set('search', filters.search);
      const [mRes, sRes] = await Promise.all([api.get(`/materials?${p.toString()}`), api.get('/student/subjects')]);
      setMaterials(mRes.data.materials || []);
      setSubjects(sRes.data.subjects || []);
    } catch {
      toast.error('Failed to load study materials.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [filters.subjectId, filters.type, filters.bookmarkedOnly]);

  const handleBookmark = async (id) => {
    try {
      const { data } = await api.post(`/materials/${id}/bookmark`);
      setMaterials((prev) => prev.map((m) => (m.id === id ? { ...m, is_bookmarked: data.bookmarked ? 1 : 0 } : m)));
      toast.success(data.message);
    } catch {
      toast.error('Bookmark action failed.');
    }
  };

  const handleSummarize = async (mat) => {
    setAiModal({ open: true, title: mat.title, summary: '', loading: true });
    try {
      const { data } = await api.post('/ai/summarize', { materialId: mat.id });
      setAiModal({ open: true, title: mat.title, summary: data.summary, loading: false });
    } catch (err) {
      setAiModal({
        open: true,
        title: mat.title,
        summary: err.response?.data?.message || 'AI Assistant is unavailable.',
        loading: false,
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Study Materials Library</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Download notes, PDFs, PPT decks, lecture videos, syllabus, and previous question papers.</p>
      </div>

      {/* Filter Bar */}
      <div className="cs-card flex flex-wrap items-center gap-3 p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && load()}
            placeholder="Search by title or module..."
            className="cs-input pl-9 py-2"
          />
        </div>
        <select value={filters.subjectId} onChange={(e) => setFilters({ ...filters, subjectId: e.target.value })} className="cs-input w-48 py-2">
          <option value="">All Subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>{s.code} - {s.name}</option>
          ))}
        </select>
        <select value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })} className="cs-input w-36 py-2">
          <option value="">All Types</option>
          <option value="notes">Notes</option>
          <option value="pdf">PDF</option>
          <option value="ppt">PPT</option>
          <option value="video">Video</option>
          <option value="pyq">PYQs</option>
          <option value="syllabus">Syllabus</option>
        </select>
        <button
          onClick={() => setFilters({ ...filters, bookmarkedOnly: !filters.bookmarkedOnly })}
          className={filters.bookmarkedOnly ? 'cs-btn-primary py-2' : 'cs-btn-secondary py-2'}
        >
          <Bookmark className="h-4 w-4" /> Bookmarked
        </button>
        <button onClick={load} className="cs-btn-secondary py-2">Apply</button>
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
      ) : materials.length === 0 ? (
        <EmptyState icon={FileText} title="No study materials found" description="Try adjusting your subject or type filters." />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {materials.map((m) => (
            <div key={m.id} className="cs-card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                      {m.subject_code}
                    </span>
                    <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {m.material_type}
                    </span>
                    <span className="text-xs text-slate-400">Module {m.module_number}</span>
                  </div>
                  <button
                    onClick={() => handleBookmark(m.id)}
                    aria-label="Toggle bookmark"
                    className={`rounded-lg p-1.5 transition ${m.is_bookmarked ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/40' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                  >
                    <Bookmark className="h-4 w-4" fill={m.is_bookmarked ? 'currentColor' : 'none'} />
                  </button>
                </div>
                <h3 className="mt-2.5 text-base font-bold text-slate-900 dark:text-white">{m.title}</h3>
                <p className="text-xs font-medium text-slate-500">{m.module_title} &bull; {m.professor_name}</p>
                {m.description && <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{m.description}</p>}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                {m.file_url && (
                  <a
                    href={getAuthorizedFileUrl(m.file_url)}
                    target="_blank"
                    rel="noreferrer"
                    className="cs-btn-primary py-1.5 px-3 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" /> Download {m.file_name ? `(${m.file_name.slice(0, 18)})` : 'File'}
                  </a>
                )}
                {m.external_url && (
                  <a href={m.external_url} target="_blank" rel="noreferrer" className="cs-btn-secondary py-1.5 px-3 text-xs">
                    <ExternalLink className="h-3.5 w-3.5" /> Open Link
                  </a>
                )}
                <button onClick={() => handleSummarize(m)} className="cs-btn-secondary py-1.5 px-3 text-xs">
                  <Sparkles className="h-3.5 w-3.5 text-accent-600" /> AI Summary
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={aiModal.open} onClose={() => setAiModal({ ...aiModal, open: false })} title={`AI Summary: ${aiModal.title}`}>
        {aiModal.loading ? (
          <p className="py-6 text-center text-sm text-slate-500">Generating AI summary...</p>
        ) : (
          <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {aiModal.summary}
          </div>
        )}
      </Modal>
    </div>
  );
}
