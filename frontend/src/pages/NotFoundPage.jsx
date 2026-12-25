import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-center dark:bg-slate-950">
      <p className="text-6xl font-extrabold text-brand-600">404</p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">Page Not Found</h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">The requested CampusSphere route does not exist.</p>
      <Link to="/" className="cs-btn-primary mt-6">
        Go Home
      </Link>
    </div>
  );
}
