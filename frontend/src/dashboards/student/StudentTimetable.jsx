import { useEffect, useState } from 'react';
import { Calendar, Clock, MapPin } from 'lucide-react';
import api from '../../services/api';
import PageSkeleton from '../../components/common/LoadingSkeleton';
import StatusBadge from '../../components/common/StatusBadge';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function StudentTimetable() {
  const [slots, setSlots] = useState([]);
  const [exams, setExams] = useState([]);
  const [view, setView] = useState('weekly');
  const [selectedDay, setSelectedDay] = useState('Monday');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/student/timetable')
      .then((res) => {
        setSlots(res.data.slots || []);
        setExams(res.data.exams || []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSkeleton />;

  const daysToShow = view === 'weekly' ? DAYS : [selectedDay];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Class &amp; Exam Timetable</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Daily and weekly class schedule, lab hours, rooms, and upcoming exams.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setView('weekly')} className={view === 'weekly' ? 'cs-btn-primary py-2' : 'cs-btn-secondary py-2'}>
            Weekly View
          </button>
          <button onClick={() => setView('daily')} className={view === 'daily' ? 'cs-btn-primary py-2' : 'cs-btn-secondary py-2'}>
            Daily View
          </button>
        </div>
      </div>

      {view === 'daily' && (
        <div className="flex flex-wrap gap-2">
          {DAYS.map((d) => (
            <button
              key={d}
              onClick={() => setSelectedDay(d)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                selectedDay === d ? 'bg-brand-600 text-white' : 'cs-btn-secondary py-2'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {daysToShow.map((day) => {
          const daySlots = slots.filter((s) => s.day_of_week === day);
          return (
            <div key={day} className="cs-card p-5">
              <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <Calendar className="h-4 w-4 text-brand-600" /> {day}
              </h3>
              {daySlots.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">No scheduled sessions.</p>
              ) : (
                <div className="space-y-2.5">
                  {daySlots.map((slot) => (
                    <div key={slot.id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-brand-600 dark:text-brand-400">{slot.subject_code}</span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          slot.session_type === 'lab'
                            ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300'
                            : 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                        }`}>
                          {slot.session_type}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{slot.subject_name}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {slot.start_time.slice(0, 5)} – {slot.end_time.slice(0, 5)}</span>
                        <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {slot.room_number}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{slot.professor_name}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Examination Schedule */}
      <div className="cs-card p-5">
        <h3 className="mb-3 text-base font-bold text-slate-900 dark:text-white">Examination Schedules</h3>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {exams.map((ex) => (
            <div key={ex.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-4 dark:border-slate-800">
              <div>
                <p className="font-bold text-slate-900 dark:text-white">{ex.name}</p>
                <p className="text-xs text-slate-500">
                  {new Date(ex.start_date).toLocaleDateString()} – {new Date(ex.end_date).toLocaleDateString()} &bull; {ex.exam_type}
                </p>
              </div>
              <StatusBadge status={ex.status} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
