import { useEffect, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import api from '../../services/api';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';

export default function StudentLibrary() {
  const [books, setBooks] = useState([]);
  const [issues, setIssues] = useState([]);
  const [search, setSearch] = useState('');

  const load = async (q = '') => {
    const { data } = await api.get(`/comm/library${q ? `?search=${encodeURIComponent(q)}` : ''}`);
    setBooks(data.books || []);
    setIssues(data.issues || []);
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Central Library</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Browse catalog availability, shelf locations, and your borrowed books.</p>
      </div>

      {/* Borrowed Books */}
      <div className="cs-card p-5">
        <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
          <BookOpen className="h-4 w-4 text-brand-600" /> My Borrowed Books
        </h3>
        {issues.length === 0 ? (
          <p className="text-sm text-slate-500">You have no issued books on record.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {issues.map((i) => (
              <div key={i.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-4 dark:border-slate-800">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{i.title}</p>
                  <p className="text-xs text-slate-500">
                    Issued: {new Date(i.issued_date).toLocaleDateString()} &bull; Due: {new Date(i.due_date).toLocaleDateString()}
                  </p>
                  {Number(i.fine_amount) > 0 && <p className="mt-1 text-xs font-semibold text-rose-600">Fine: ₹{i.fine_amount}</p>}
                </div>
                <StatusBadge status={i.status === 'returned' ? 'evaluated' : i.status === 'overdue' ? 'urgent' : 'submitted'} label={i.status} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Catalog */}
      <div className="space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && load(search)}
              placeholder="Search books by title, author, or ISBN..."
              className="cs-input pl-9 py-2"
            />
          </div>
          <button onClick={() => load(search)} className="cs-btn-primary py-2">Search Catalog</button>
        </div>

        <DataTable
          rows={books}
          columns={[
            { key: 'isbn', label: 'ISBN' },
            { key: 'title', label: 'Title', sortable: true },
            { key: 'author', label: 'Author', sortable: true },
            { key: 'category', label: 'Category' },
            { key: 'shelf_location', label: 'Shelf' },
            {
              key: 'available_copies',
              label: 'Availability',
              render: (r) => (
                <span className={`font-semibold ${r.available_copies > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {r.available_copies} / {r.total_copies} available
                </span>
              ),
            },
          ]}
        />
      </div>
    </div>
  );
}
