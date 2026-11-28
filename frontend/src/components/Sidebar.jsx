import {
  LayoutDashboard,
  Users,
  Building2,
  Briefcase,
  Clock,
  CalendarDays,
  Wallet,
  Calculator,
  FileText,
  Landmark,
  BarChart3,
  ShieldCheck,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'HR_MANAGER', 'FINANCE_MANAGER', 'EMPLOYEE'] },
  { to: '/employees', label: 'Employees', icon: Users, roles: ['ADMIN', 'HR_MANAGER', 'FINANCE_MANAGER'] },
  { to: '/departments', label: 'Departments', icon: Building2, roles: ['ADMIN', 'HR_MANAGER'] },
  { to: '/designations', label: 'Designations', icon: Briefcase, roles: ['ADMIN', 'HR_MANAGER'] },
  { to: '/attendance', label: 'Attendance', icon: Clock, roles: ['ADMIN', 'HR_MANAGER', 'EMPLOYEE'] },
  { to: '/leaves', label: 'Leave Management', icon: CalendarDays, roles: ['ADMIN', 'HR_MANAGER', 'EMPLOYEE'] },
  { to: '/salary-structures', label: 'Salary Structures', icon: Wallet, roles: ['ADMIN', 'FINANCE_MANAGER'] },
  { to: '/payroll', label: 'Run Payroll', icon: Calculator, roles: ['ADMIN', 'FINANCE_MANAGER'] },
  { to: '/payslips', label: 'Payslips', icon: FileText, roles: ['ADMIN', 'FINANCE_MANAGER', 'EMPLOYEE'] },
  { to: '/finance', label: 'Finance & Rules', icon: Landmark, roles: ['ADMIN', 'FINANCE_MANAGER'] },
  { to: '/reports', label: 'Reports & Lab 4 SQL', icon: BarChart3, roles: ['ADMIN', 'HR_MANAGER', 'FINANCE_MANAGER'] },
  { to: '/users', label: 'Users & RBAC', icon: ShieldCheck, roles: ['ADMIN'] },
];

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();
  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(user?.role));

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white font-bold shadow-sm">
              P
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                PulsePay HRMS
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Payroll & Attendance
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 border border-slate-200/70 dark:border-slate-700/60">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
              {user?.fullName || user?.username}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {user?.designationTitle || user?.role}
            </div>
            <span className="inline-block mt-2 px-2 py-0.5 text-[10px] font-semibold rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
              {user?.role?.replace('_', ' ')}
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
