import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, User, ArrowRight, Shield, Moon, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';

const DEMO_ACCOUNTS = [
  { label: 'Admin', username: 'admin', desc: 'Full System Access' },
  { label: 'HR Manager', username: 'priya.hr', desc: 'Employees, Attendance & Leaves' },
  { label: 'Finance Manager', username: 'rohan.finance', desc: 'Payroll, Rules & Payments' },
  { label: 'Employee', username: 'ananya.sharma', desc: 'Self-Service Only' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('admin');
  const [password, setPassword] = useState('Password@123');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await login(identifier.trim(), password);
      toast.success(`Welcome back, ${user.fullName}`);
      navigate('/');
    } catch (err) {
      toast.error(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-950">
      {/* Left Brand Panel */}
      <div className="lg:w-5/12 bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-700 text-white p-8 sm:p-12 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-violet-400/20 blur-2xl" />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center font-bold text-lg">
              P
            </div>
            <div>
              <div className="font-bold text-lg tracking-tight">PulsePay HRMS</div>
              <div className="text-xs text-indigo-100">Enterprise Payroll & Attendance</div>
            </div>
          </div>
          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition"
            title="Toggle theme"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <div className="relative z-10 my-12 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-medium">
            <Shield className="w-3.5 h-3.5" />
            MySQL 8.0 · ACID Transactions · RBAC · Lab 1–4 Integrated
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold leading-tight">
            Unified Workforce Operations & Automated Payroll
          </h2>
          <p className="text-indigo-100 text-sm leading-relaxed max-w-md">
            Built on a normalized 3NF relational database with stored procedures, triggers,
            configurable statutory rules, CTE analytics, and strict role-based isolation.
          </p>
          <div className="grid grid-cols-2 gap-3 pt-2 max-w-md text-xs">
            <div className="p-3 rounded-xl bg-white/10 backdrop-blur">
              <div className="font-semibold">Automated Payroll</div>
              <div className="text-indigo-100 mt-0.5">Transactional SP & duplicate guard</div>
            </div>
            <div className="p-3 rounded-xl bg-white/10 backdrop-blur">
              <div className="font-semibold">Live Analytics</div>
              <div className="text-indigo-100 mt-0.5">CTEs, Window Functions & EXPLAIN</div>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-indigo-200">
          PulsePay Technologies Pvt. Ltd. · Enterprise DBMS Platform
        </div>
      </div>

      {/* Right Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Sign in to your workspace</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Enter your credentials or select a demo role below.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-5"
          >
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Username or Email
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="admin or email@pulsepay.io"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Quick-Fill Role Credentials
              </span>
              <span className="text-[11px] font-mono text-slate-400">Pass: Password@123</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.username}
                  type="button"
                  onClick={() => {
                    setIdentifier(acc.username);
                    setPassword('Password@123');
                  }}
                  className={`text-left p-2.5 rounded-xl border text-xs transition ${
                    identifier === acc.username
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/15'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="font-semibold text-slate-900 dark:text-white">{acc.label}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{acc.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
