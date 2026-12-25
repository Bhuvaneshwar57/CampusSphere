import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { ROLE_HOME, useAuth } from '../context/AuthContext';

export default function UnauthorizedPage() {
  const { user } = useAuth();
  const home = user ? ROLE_HOME[user.role] : '/login';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-center dark:bg-slate-950">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-950/60">
        <ShieldAlert className="h-8 w-8" />
      </div>
      <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">Access Restricted</h1>
      <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
        Your role does not have permission to view this dashboard or endpoint.
      </p>
      <Link to={home} className="cs-btn-primary mt-6">
        Return to My Portal
      </Link>
    </div>
  );
}
