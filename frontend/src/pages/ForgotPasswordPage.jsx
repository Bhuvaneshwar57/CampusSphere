import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import Logo from '../components/common/Logo';

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('');
  const [devToken, setDevToken] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim()) return toast.error('Enter your Username, Email, USN, or Faculty ID.');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { identifier: identifier.trim() });
      toast.success(data.message);
      if (data.devResetToken) setDevToken(data.devResetToken);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to process request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <Logo />
        </div>
        <div className="cs-card p-7">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Reset Your Password</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Enter your Username, Email, USN, or Faculty ID to receive a reset token.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="e.g. 1CS24CS001 or user@campussphere.edu"
              className="cs-input"
            />
            <button type="submit" disabled={loading} className="cs-btn-primary w-full">
              <KeyRound className="h-4 w-4" />
              <span>{loading ? 'Generating...' : 'Request Reset Token'}</span>
            </button>
          </form>

          {devToken && (
            <div className="mt-4 rounded-xl border border-brand-200 bg-brand-50 p-4 text-xs dark:border-brand-800 dark:bg-brand-950/40">
              <p className="font-semibold text-brand-800 dark:text-brand-300">Development Reset Token Generated:</p>
              <code className="mt-1 block break-all rounded bg-white p-2 font-mono text-[11px] text-slate-800 dark:bg-slate-900 dark:text-slate-200">
                {devToken}
              </code>
              <Link
                to={`/reset-password?token=${encodeURIComponent(devToken)}`}
                className="mt-2 inline-block font-semibold text-brand-700 underline dark:text-brand-300"
              >
                Continue to Reset Password &rarr;
              </Link>
            </div>
          )}

          <div className="mt-5 text-center">
            <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-brand-600 dark:text-slate-400">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
