export default function Logo({ compact = false, light = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 via-brand-700 to-accent-600 text-white shadow-md shadow-brand-600/25">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3L2 8l10 5 10-5-10-5z" />
          <path d="M6 10.5v5.2c0 1.8 2.7 3.3 6 3.3s6-1.5 6-3.3v-5.2" />
          <circle cx="19" cy="14" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className={`text-base font-extrabold tracking-tight ${light ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
            Campus<span className={light ? 'text-blue-200' : 'text-brand-600 dark:text-brand-400'}>Sphere</span>
          </div>
          <div className={`text-[10px] font-medium uppercase tracking-wider ${light ? 'text-blue-100/80' : 'text-slate-400'}`}>
            Smart Learning Portal
          </div>
        </div>
      )}
    </div>
  );
}
