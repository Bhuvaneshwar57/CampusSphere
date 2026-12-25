export default function StatCard({ title, value, subtitle, icon: Icon, tone = 'blue', badge = null, onClick }) {
  const tones = {
    blue: 'bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400',
    purple: 'bg-accent-50 text-accent-600 dark:bg-purple-950/60 dark:text-purple-400',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
  };

  return (
    <div
      onClick={onClick}
      className={`cs-card p-5 ${onClick ? 'cursor-pointer hover:-translate-y-0.5 hover:border-brand-300 dark:hover:border-brand-700' : ''} transition-all`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tones[tone] || tones.blue}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {badge && <div className="mt-3">{badge}</div>}
    </div>
  );
}
