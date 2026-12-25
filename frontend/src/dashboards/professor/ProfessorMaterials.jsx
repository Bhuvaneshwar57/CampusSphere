import { useEffect, useState } from 'react';
import { Download, ExternalLink, Plus, Trash2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getAuthorizedFileUrl } from '../../services/api';
import Modal from '../../components/common/Modal';

export default function ProfessorMaterials() {
  const [materials, setMaterials] = useState([]);
  const [classes, setClasses] = useState([]);
  const [openModal, setOpenModal] = useState(false);
  const [file, setFile] = useState(null);
  const [form, setForm] = useState({
    subjectId: '',
    sectionId: '',
    moduleNumber: 1,
    moduleTitle: '',
    title: '',
    description: '',
    materialType: 'pdf',
    externalUrl: '',
  });

  const load = async () => {
    const [mRes, cRes] = await Promise.all([api.get('/materials'), api.get('/professor/classes')]);
    setMaterials(mRes.data.materials || []);
    const list = cRes.data.classes || [];
    setClasses(list);
    if (list[0] && !form.subjectId) {
      setForm((f) => ({ ...f, subjectId: String(list[0].subject_id), sectionId: String(list[0].section_id) }));
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => {
      if (v !== '') fd.append(k, v);
    });
    if (file) fd.append('file', file);

    try {
      await api.post('/materials', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Study material published!');
      setOpenModal(false);
      setFile(null);
      setForm((f) => ({ ...f, moduleTitle: '', title: '', description: '', externalUrl: '' }));
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/materials/${id}`);
      toast.success('Material deleted.');
      setMaterials((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed.');
    }
  };

  const uniqueSubjects = Array.from(new Map(classes.map((c) => [c.subject_id, c])).values());

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Study Materials</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Upload PDFs, PPTs, lecture notes, PYQs, and video links by module.</p>
        </div>
        <button onClick={() => setOpenModal(true)} className="cs-btn-primary">
          <Plus className="h-4 w-4" /> Upload Material
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {materials.map((m) => (
          <div key={m.id} className="cs-card flex flex-col justify-between p-5">
            <div>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">{m.subject_code}</span>
                  <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase dark:bg-slate-800">{m.material_type}</span>
                  <span className="text-xs text-slate-400">Module {m.module_number}</span>
                </div>
                <button onClick={() => handleDelete(m.id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <h3 className="mt-2.5 text-base font-bold text-slate-900 dark:text-white">{m.title}</h3>
              <p className="text-xs text-slate-500">{m.module_title} {m.section_name ? `• Sec ${m.section_name}` : '• All Sections'}</p>
              {m.description && <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{m.description}</p>}
            </div>
            <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              {m.file_url && (
                <a href={getAuthorizedFileUrl(m.file_url)} target="_blank" rel="noreferrer" className="cs-btn-secondary py-1.5 px-3 text-xs">
                  <Download className="h-3.5 w-3.5" /> {m.file_name}
                </a>
              )}
              {m.external_url && (
                <a href={m.external_url} target="_blank" rel="noreferrer" className="cs-btn-secondary py-1.5 px-3 text-xs">
                  <ExternalLink className="h-3.5 w-3.5" /> External Link
                </a>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal open={openModal} onClose={() => setOpenModal(false)} title="Publish Study Material">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Subject</label>
              <select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} className="cs-input" required>
                {uniqueSubjects.map((s) => (
                  <option key={s.subject_id} value={s.subject_id}>{s.subject_code} - {s.subject_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Type</label>
              <select value={form.materialType} onChange={(e) => setForm({ ...form, materialType: e.target.value })} className="cs-input">
                <option value="pdf">PDF</option>
                <option value="ppt">PPT</option>
                <option value="notes">Notes</option>
                <option value="video">Video Link</option>
                <option value="pyq">Previous Question Paper</option>
                <option value="syllabus">Syllabus</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Module #</label>
              <input type="number" min={0} value={form.moduleNumber} onChange={(e) => setForm({ ...form, moduleNumber: e.target.value })} className="cs-input" />
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Module Title</label>
              <input type="text" value={form.moduleTitle} onChange={(e) => setForm({ ...form, moduleTitle: e.target.value })} placeholder="e.g. Indexing & Transactions" className="cs-input" required />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Material Title</label>
            <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="cs-input" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Description</label>
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="cs-input" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Upload File (PDF, PPT, DOC, Image)</label>
            <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} className="cs-input" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">External / Video URL (Optional)</label>
            <input type="url" value={form.externalUrl} onChange={(e) => setForm({ ...form, externalUrl: e.target.value })} placeholder="https://..." className="cs-input" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpenModal(false)} className="cs-btn-secondary">Cancel</button>
            <button type="submit" className="cs-btn-primary"><Upload className="h-4 w-4" /> Publish Material</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
