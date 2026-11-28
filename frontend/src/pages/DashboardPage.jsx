import { useEffect, useState } from 'react';
import {
  Users,
  Wallet,
  Clock,
  CalendarClock,
  Building2,
  CheckCircle2,
  FileText,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import { formatCurrency, formatDate, formatMonthName } from '../utils/formatters';

const PIE_COLORS = ['#10b981', '#0ea5e9', '#f59e0b', '#f97316', '#ef4444', '#8b5cf6'];

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    api.get('/dashboard/overview')
      .then((res) => setData(res.data))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
        ))}
      </div>
    );
  }

  if (!data) return null;

  if (data.scope === 'EMPLOYEE') {
    const { kpis, period, leaveBalances, latestPayslip, recentAttendance, myLeaves } = data;
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Present Days"
            value={`${kpis.presentDays} / ${kpis.loggedDays}`}
            subtitle={formatMonthName(period.attYear, period.attMonth)}
            icon={Clock}
            accent="emerald"
          />
          <StatCard
            title="Hours & Overtime"
            value={`${kpis.totalHours}h`}
            subtitle={`${kpis.overtimeHours}h overtime logged`}
            icon={CheckCircle2}
            accent="sky"
          />
          <StatCard
            title="Paid Leave Balance"
            value={`${kpis.totalRemainingPaidLeaves} days`}
            subtitle="Available annual paid quota"
            icon={CalendarClock}
            accent="amber"
          />
          <StatCard
            title="Latest Net Salary"
            value={formatCurrency(kpis.latestNetSalary)}
            subtitle={latestPayslip ? formatMonthName(latestPayslip.pay_year, latestPayslip.pay_month) : 'No payslip yet'}
            icon={Wallet}
            accent="indigo"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">My Leave Balances</h3>
            <div className="space-y-3">
              {leaveBalances.map((b) => (
                <div key={b.leave_code} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <div>
                    <div className="text-sm font-medium">{b.leave_name} ({b.leave_code})</div>
                    <div className="text-xs text-slate-500">
                      Used {b.used_days} of {b.allocated_days} days · {b.is_paid ? 'Paid' : 'Unpaid'}
                    </div>
                  </div>
                  <span className="text-lg font-bold text-indigo-600 dark:text-indigo-400">
                    {b.remaining_days} left
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">Recent Attendance</h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {recentAttendance.slice(0, 6).map((a) => (
                <div key={a.attendance_date} className="py-2.5 flex items-center justify-between">
                  <div>
                    <div className="font-medium">{formatDate(a.attendance_date)}</div>
                    <div className="text-xs text-slate-500">
                      {a.check_in_time || '--'} to {a.check_out_time || '--'} ({a.work_hours}h)
                    </div>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
              ))}
            </div>
          </div>
        </div>

        {myLeaves.length > 0 && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Recent Leave Requests</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {myLeaves.map((l) => (
                <div key={l.leave_id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{l.leave_name}</span>
                    <StatusBadge status={l.status} />
                  </div>
                  <div className="text-slate-500">{formatDate(l.start_date)} – {formatDate(l.end_date)} ({l.total_days}d)</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const { kpis, period, charts, recentPendingLeaves } = data;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Active Workforce"
          value={kpis.activeEmployees}
          subtitle={`${kpis.totalDepartments} departments · ${kpis.probationEmployees} probation`}
          icon={Users}
          accent="indigo"
        />
        <StatCard
          title="Latest Net Payroll"
          value={formatCurrency(kpis.latestPayrollNet)}
          subtitle={`${formatMonthName(period.latestYear, period.latestMonth)} (${kpis.latestPaidCount}/${kpis.latestPayrollCount} paid)`}
          icon={Wallet}
          accent="emerald"
        />
        <StatCard
          title="Attendance Rate"
          value={`${kpis.attendanceRatePct}%`}
          subtitle={`${kpis.monthlyOvertimeHours}h overtime · ${formatMonthName(period.attYear, period.attMonth)}`}
          icon={Clock}
          accent="sky"
        />
        <StatCard
          title="Pending Leave Approvals"
          value={kpis.pendingLeaves}
          subtitle="Awaiting HR / Admin review"
          icon={CalendarClock}
          accent="amber"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Department-Wise Net Payroll ({formatMonthName(period.latestYear, period.latestMonth)})
              </h3>
              <p className="text-xs text-slate-500">Real-time MySQL aggregation across departments</p>
            </div>
            <Building2 className="w-4 h-4 text-slate-400" />
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.deptPayroll}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="department_code" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`} />
                <Tooltip formatter={(val) => formatCurrency(val)} />
                <Bar dataKey="total_gross" name="Gross Salary" fill="#818cf8" radius={[6, 6, 0, 0]} />
                <Bar dataKey="total_net" name="Net Salary" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Attendance Distribution
            </h3>
            <p className="text-xs text-slate-500">{formatMonthName(period.attYear, period.attMonth)}</p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.attendanceBreakdown}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {charts.attendanceBreakdown.map((entry, idx) => (
                    <Cell key={entry.status} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-xs mt-2">
            {charts.attendanceBreakdown.map((item, idx) => (
              <div key={item.status} className="flex items-center justify-between px-2 py-1 rounded bg-slate-50 dark:bg-slate-800/60">
                <span className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ background: PIE_COLORS[idx % PIE_COLORS.length] }} />
                  <span className="truncate">{item.status.replace(/_/g, ' ')}</span>
                </span>
                <span className="font-semibold">{item.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Monthly Payroll Trend & Pending Leaves */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Monthly Payroll Trend</h3>
              <p className="text-xs text-slate-500">Gross vs Net payout across processed periods</p>
            </div>
            <FileText className="w-4 h-4 text-slate-400" />
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="period_label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`} />
                <Tooltip formatter={(val) => formatCurrency(val)} />
                <Area type="monotone" dataKey="total_gross" name="Gross" stroke="#6366f1" fill="#6366f1" fillOpacity={0.18} />
                <Area type="monotone" dataKey="total_net" name="Net" stroke="#10b981" fill="#10b981" fillOpacity={0.18} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Pending Leave Queue</h3>
            <p className="text-xs text-slate-500">Latest requests awaiting HR approval</p>
          </div>
          {!recentPendingLeaves.length ? (
            <div className="py-12 text-center text-sm text-slate-500">All leave requests are up to date.</div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentPendingLeaves.map((l) => (
                <div key={l.leave_id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <div className="font-medium text-slate-900 dark:text-white truncate">
                      {l.employee_name} <span className="text-xs text-slate-400">({l.employee_code})</span>
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {l.department_name} · {l.leave_name} ({l.total_days}d: {formatDate(l.start_date)})
                    </div>
                  </div>
                  <StatusBadge status={l.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
