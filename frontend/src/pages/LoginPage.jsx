import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, LogIn, ShieldCheck, Sparkles, User } from 'lucide-react';
import toast from 'react-hot-toast';
import Logo from '../components/common/Logo';
import { ROLE_HOME, useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  { role: 'Student (CSE)', id: '1CS24CS001', name: 'Aarav Patel' },
  { role: 'Professor (CSE)', id: 'FACCS101', name: 'Prof. Ananya Sharma' },
  { role: 'HOD (CSE)', id: 'HODCSE01', name: 'Dr. Rajeshwari Rao' },
  { role: 'Super Admin', id: 'admin', name: 'Dr. Arvind Krishnan' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim()) {
      setError('Please enter your Username, USN, or Faculty ID.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const user = await login({ identifier: identifier.trim(), password, rememberMe });
      toast.success(`Welcome, ${user.full_name}`);
      navigate(ROLE_HOME[user.role] || '/');
    } catch (err) {
      const msg = err.response?.data?.message || 'Unable to sign in. Verify your credentials.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoId) => {
    setIdentifier(demoId);
    setPassword('Campus@123');
    setError('');
  };

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Left Hero Panel */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-800 via-brand-700 to-accent-700 p-12 text-white lg:flex">
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-purple-400/20 blur-3xl" />

        <div className="relative z-10">
          <Logo light />
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-blue-200" />
            <span>Unified Academic & Smart Learning Ecosystem</span>
          </div>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
            Empowering Students, Faculty &amp; Departments in One Connected Campus.
          </h1>
          <p className="text-base text-blue-100/90 leading-relaxed">
            Real-time attendance tracking, digital study materials, assignment evaluation, internal marks, SGPA/CGPA transcripts, online MCQ quizzes, and department approvals — built with enterprise role-based security.
          </p>
          <div className="grid grid-cols-3 gap-4 pt-2">
            {[
              { label: 'Role Portals', value: '4' },
              { label: 'Analytics & Reports', value: 'PDF / CSV' },
              { label: 'Access Security', value: 'JWT + RBAC' },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-sm">
                <p className="text-lg font-bold">{item.value}</p>
                <p className="text-xs text-blue-100/80">{item.label}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-blue-100/75">
          &copy; {new Date().getFullYear()} CampusSphere Smart Student Learning Portal
        </p>
      </div>

      {/* Right Login Form */}
      <div className="flex flex-1 flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden">
            <Logo />
          </div>

          <div className="cs-card p-7 sm:p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Sign in to CampusSphere</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Enter your Username, USN, or Faculty ID to continue
              </p>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Username / USN / Faculty ID
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="e.g. 1CS24CS001, FACCS101, HODCSE01, admin"
                    className="cs-input pl-10"
                    autoComplete="username"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="cs-input pl-10 pr-10"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span>Remember me</span>
                </label>
                <Link to="/forgot-password" className="font-semibold text-brand-600 hover:underline dark:text-brand-400">
                  Forgot password?
                </Link>
              </div>

              <button type="submit" disabled={submitting} className="cs-btn-primary w-full py-3">
                <LogIn className="h-4 w-4" />
                <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
              </button>
            </form>
          </div>

          {/* Seeded Demo Accounts */}
          <div className="cs-card p-5">
            <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              <ShieldCheck className="h-4 w-4 text-brand-600" />
              <span>Seeded Demo Accounts (Password: Campus@123)</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => fillDemo(acc.id)}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-left transition hover:border-brand-400 hover:bg-brand-50/50 dark:border-slate-700 dark:bg-slate-800/50 dark:hover:border-brand-500"
                >
                  <p className="text-[11px] font-bold text-brand-600 dark:text-brand-400">{acc.role}</p>
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{acc.id}</p>
                  <p className="truncate text-[10px] text-slate-500">{acc.name}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
