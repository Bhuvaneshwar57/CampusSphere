import { useEffect, useState } from 'react';
import { Calendar, ExternalLink, MapPin } from 'lucide-react';
import api from '../../services/api';
import EmptyState from '../../components/common/EmptyState';

export default function StudentEvents() {
  const [events, setEvents] = useState([]);
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const q = category ? `?category=${category}` : '';
    api.get(`/comm/events${q}`).then((res) => setEvents(res.data.events || [])).finally(() => setLoading(false));
  }, [category]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Events, Placements &amp; Internships</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Stay updated with campus hackathons, placement bootcamps, internships, and exam schedules.</p>
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="cs-input w-48 py-2">
          <option value="">All Categories</option>
          <option value="event">College Events</option>
          <option value="placement">Placement Updates</option>
          <option value="internship">Internships</option>
          <option value="exam_schedule">Exam Schedules</option>
        </select>
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
      ) : events.length === 0 ? (
        <EmptyState icon={Calendar} title="No upcoming events" description="Check back later for new campus updates." />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {events.map((ev) => (
            <div key={ev.id} className="cs-card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold uppercase text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                    {ev.category.replace('_', ' ')}
                  </span>
                  <span className="text-xs text-slate-500">{new Date(ev.event_date).toLocaleString()}</span>
                </div>
                <h3 className="mt-2.5 text-lg font-bold text-slate-900 dark:text-white">{ev.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">{ev.description}</p>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800">
                <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {ev.location || 'Campus'}</span>
                {ev.registration_link && (
                  <a href={ev.registration_link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline">
                    Register / Info <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
