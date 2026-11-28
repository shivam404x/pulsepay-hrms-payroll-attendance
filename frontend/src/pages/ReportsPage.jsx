import { useEffect, useState } from 'react';
import { Download, DatabaseZap } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatCurrency, downloadCsv } from '../utils/formatters';

export default function ReportsPage() {
  const toast = useToast();
  const [year, setYear] = useState('2026');
  const [month, setMonth] = useState('10');

  const [monthly, setMonthly] = useState([]);
  const [deptReport, setDeptReport] = useState({ departments: [], topEarnersByDepartment: [] });
  const [attReport, setAttReport] = useState([]);
  const [explains, setExplains] = useState([]);
  const [tab, setTab] = useState('expenditure');

  useEffect(() => {
    Promise.all([
      api.get('/reports/monthly-payroll'),
      api.get('/reports/department-expenditure', { year, month }),
      api.get('/reports/attendance', { year, month: month === '10' ? 10 : Number(month) }),
      api.get('/reports/explain'),
    ])
      .then(([mRes, dRes, aRes, eRes]) => {
        setMonthly(mRes.data || []);
        setDeptReport(dRes.data || { departments: [], topEarnersByDepartment: [] });
        setAttReport(aRes.data?.records || []);
        setExplains(eRes.data || []);
      })
      .catch((err) => toast.error(err.message));
  }, [year, month]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'expenditure', label: 'Dept Expenditure (CTE + RANK)' },
            { id: 'monthly', label: 'Monthly Payroll (LAG)' },
            { id: 'attendance', label: 'Attendance & Overtime' },
            { id: 'explain', label: 'Lab 4 EXPLAIN Plans' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                tab === t.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select value={month} onChange={(e) => setMonth(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
            <option value="9">September</option>
            <option value="10">October</option>
            <option value="11">November</option>
          </select>
          <select value={year} onChange={(e) => setYear(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
            <option value="2026">2026</option>
          </select>
          <button
            onClick={() => {
              if (tab === 'expenditure') downloadCsv(`dept_expenditure_${year}_${month}.csv`, deptReport.departments);
              if (tab === 'monthly') downloadCsv('monthly_payroll_report.csv', monthly);
              if (tab === 'attendance') downloadCsv(`attendance_report_${year}_${month}.csv`, attReport);
              if (tab === 'explain') {
                const flat = explains.flatMap((ex) =>
                  ex.plan.map((p) => ({ query: ex.name, table: p.table, type: p.type, key: p.key || 'NONE', rows: p.rows, extra: p.Extra || '' }))
                );
                downloadCsv('explain_plans_lab4.csv', flat);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>
      </div>

      {tab === 'expenditure' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-bold mb-4">Department Salary Expenditure & Budget Share</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptReport.departments}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="department_code" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`} />
                  <Tooltip formatter={(val) => formatCurrency(val)} />
                  <Bar dataKey="total_net" name="Net Payout" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="monthly_budget" name="Monthly Budget" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Rank</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Paid Staff</th>
                  <th className="px-4 py-3">Gross Total</th>
                  <th className="px-4 py-3">Net Total</th>
                  <th className="px-4 py-3">Company Share</th>
                  <th className="px-4 py-3">Budget Util.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {deptReport.departments.map((d) => (
                  <tr key={d.department_id}>
                    <td className="px-4 py-3 font-bold text-indigo-600">#{d.expenditure_rank}</td>
                    <td className="px-4 py-3 font-medium">{d.department_name}</td>
                    <td className="px-4 py-3">{d.headcount}</td>
                    <td className="px-4 py-3">{formatCurrency(d.total_gross)}</td>
                    <td className="px-4 py-3 font-semibold">{formatCurrency(d.total_net)}</td>
                    <td className="px-4 py-3">{d.payroll_share_pct || 0}%</td>
                    <td className="px-4 py-3">{d.budget_utilization_pct || 0}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'monthly' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Period</th>
                <th className="px-4 py-3">Processed</th>
                <th className="px-4 py-3">Basic</th>
                <th className="px-4 py-3">Allowances</th>
                <th className="px-4 py-3">Overtime Pay</th>
                <th className="px-4 py-3">Deductions</th>
                <th className="px-4 py-3">Net Payout</th>
                <th className="px-4 py-3">MoM Variance (LAG)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {monthly.map((m) => (
                <tr key={m.period_label}>
                  <td className="px-4 py-3 font-semibold">{m.period_label}</td>
                  <td className="px-4 py-3">{m.employees_processed}</td>
                  <td className="px-4 py-3">{formatCurrency(m.total_basic)}</td>
                  <td className="px-4 py-3">{formatCurrency(m.total_allowances)}</td>
                  <td className="px-4 py-3">{formatCurrency(m.total_overtime_pay)}</td>
                  <td className="px-4 py-3 text-rose-600">-{formatCurrency(m.total_deductions)}</td>
                  <td className="px-4 py-3 font-bold">{formatCurrency(m.total_net)}</td>
                  <td className={`px-4 py-3 font-semibold ${Number(m.mom_variance) >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {Number(m.mom_variance) >= 0 ? '+' : ''}{formatCurrency(m.mom_variance)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'attendance' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Present / Logged</th>
                <th className="px-4 py-3">Absent</th>
                <th className="px-4 py-3">Work Hrs</th>
                <th className="px-4 py-3">OT Hrs</th>
                <th className="px-4 py-3">Attendance %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {attReport.map((a) => (
                <tr key={a.employee_id}>
                  <td className="px-4 py-3 font-mono text-xs">{a.employee_code}</td>
                  <td className="px-4 py-3 font-medium">{a.employee_name}</td>
                  <td className="px-4 py-3">{a.department_name}</td>
                  <td className="px-4 py-3">{a.present_days} / {a.logged_days}</td>
                  <td className="px-4 py-3 text-rose-600">{a.absent_days}</td>
                  <td className="px-4 py-3">{a.total_work_hours}h</td>
                  <td className="px-4 py-3 font-semibold text-indigo-600">{a.total_overtime_hours}h</td>
                  <td className="px-4 py-3 font-bold">{a.attendance_pct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'explain' && (
        <div className="space-y-4">
          {explains.map((item) => (
            <div key={item.name} className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <DatabaseZap className="w-4 h-4 text-indigo-600" />
                {item.name}
              </div>
              <pre className="p-3 rounded-xl bg-slate-950 text-slate-100 text-xs overflow-x-auto">{item.sql}</pre>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Table</th>
                      <th className="px-3 py-2">Type</th>
                      <th className="px-3 py-2">Key Used</th>
                      <th className="px-3 py-2">Rows Examined</th>
                      <th className="px-3 py-2">Extra</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                    {item.plan.map((p, i) => (
                      <tr key={i}>
                        <td className="px-3 py-2 font-semibold">{p.table}</td>
                        <td className="px-3 py-2 text-emerald-600">{p.type}</td>
                        <td className="px-3 py-2 text-indigo-600">{p.key || 'NONE'}</td>
                        <td className="px-3 py-2">{p.rows}</td>
                        <td className="px-3 py-2">{p.Extra}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {item.analyzeTree && (
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    MySQL 8.0 EXPLAIN ANALYZE (Actual Execution Tree & Timings)
                  </div>
                  <pre className="p-3 rounded-xl bg-slate-900 text-emerald-300 text-[11px] overflow-x-auto whitespace-pre-wrap">
                    {item.analyzeTree}
                  </pre>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
