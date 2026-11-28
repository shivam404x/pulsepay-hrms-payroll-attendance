import { useEffect, useState } from 'react';
import { Play, CreditCard, FileText, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import PayslipModal from '../components/PayslipModal';
import { formatCurrency, formatMonthName } from '../utils/formatters';

export default function PayrollPage() {
  const toast = useToast();

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  const [year, setYear] = useState('2026');
  const [month, setMonth] = useState('11');
  const [departmentId, setDepartmentId] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const [singleEmpId, setSingleEmpId] = useState('');
  const [running, setRunning] = useState(false);
  const [payslip, setPayslip] = useState(null);

  const load = async (targetPage = page) => {
    setLoading(true);
    try {
      const res = await api.get('/payroll', { year, month, departmentId, status, page: targetPage, limit: 12 });
      setRows(res.data || []);
      setMeta(res.meta);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.all([api.get('/departments'), api.get('/employees', { limit: 100 })])
      .then(([dRes, eRes]) => {
        setDepartments(dRes.data || []);
        setEmployees(eRes.data || []);
        if (eRes.data?.length) setSingleEmpId(String(eRes.data[0].employee_id));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    load(page);
  }, [page, year, month, departmentId, status]);

  const handleBatchRun = async () => {
    setRunning(true);
    try {
      const res = await api.post('/payroll/process-batch', {
        departmentId: departmentId ? Number(departmentId) : null,
        year: Number(year),
        month: Number(month),
      });
      toast.success(res.message);
      load(1);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRunning(false);
    }
  };

  const handleSingleRun = async () => {
    if (!singleEmpId) return;
    setRunning(true);
    try {
      await api.post('/payroll/process-single', {
        employeeId: Number(singleEmpId),
        year: Number(year),
        month: Number(month),
      });
      toast.success('Single employee payroll calculated via ACID stored procedure');
      load(1);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRunning(false);
    }
  };

  const handleMarkPaid = async (payrollId) => {
    try {
      await api.patch(`/payroll/${payrollId}/pay`, {
        paymentMethod: 'NEFT',
        paymentReference: `NEFT-${year}${String(month).padStart(2, '0')}-${payrollId}`,
      });
      toast.success('Payment settled and audit logged');
      load(page);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleBatchPay = async () => {
    try {
      const res = await api.post('/payroll/batch-pay', {
        year: Number(year),
        month: Number(month),
        paymentMethod: 'NEFT',
      });
      toast.success(res.message);
      load(page);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openPayslip = async (payrollId) => {
    try {
      const res = await api.get(`/payroll/${payrollId}/payslip`);
      setPayslip(res.data);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const columns = [
    {
      key: 'employee',
      label: 'Employee',
      render: (r) => (
        <div>
          <div className="font-medium text-slate-900 dark:text-white">{r.employee_name}</div>
          <div className="text-xs text-slate-500">{r.employee_code} · {r.department_name}</div>
        </div>
      ),
    },
    { key: 'period', label: 'Period', render: (r) => <span className="text-xs font-medium">{formatMonthName(r.pay_year, r.pay_month)}</span> },
    {
      key: 'attendance',
      label: 'Days / OT',
      render: (r) => (
        <div className="text-xs">
          <span>P: {r.present_days}/{r.working_days}</span>
          {Number(r.unpaid_leave_days) + Number(r.absent_days) > 0 && (
            <span className="ml-1.5 text-rose-600">· LWP/Abs: {Number(r.unpaid_leave_days) + Number(r.absent_days)}</span>
          )}
          <div className="text-slate-400">OT: {r.overtime_hours}h</div>
        </div>
      ),
    },
    { key: 'gross_salary', label: 'Gross', render: (r) => formatCurrency(r.gross_salary) },
    {
      key: 'deductions',
      label: 'Deductions',
      render: (r) => (
        <span className="text-rose-600 dark:text-rose-400">
          -{formatCurrency(Number(r.total_deductions) + Number(r.unpaid_leave_deduction))}
        </span>
      ),
    },
    { key: 'net_salary', label: 'Net Pay', render: (r) => <strong className="text-slate-900 dark:text-white">{formatCurrency(r.net_salary)}</strong> },
    { key: 'payroll_status', label: 'Status', render: (r) => <StatusBadge status={r.payroll_status} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button onClick={() => openPayslip(r.payroll_id)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium">
            <FileText className="w-3.5 h-3.5" /> Payslip
          </button>
          {r.payroll_status === 'PROCESSED' && (
            <button onClick={() => handleMarkPaid(r.payroll_id)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" /> Pay
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Payroll Execution Control Panel */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Automated Payroll Calculation Engine</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Executes MySQL stored procedure <code className="font-mono">sp_process_department_payroll</code> inside ACID transactions with configurable rules and duplicate-month protection.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              disabled={running}
              onClick={handleBatchRun}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5" /> {running ? 'Processing...' : `Run Batch Payroll (${formatMonthName(Number(year), Number(month))})`}
            </button>
            <button
              onClick={handleBatchPay}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
            >
              <CreditCard className="w-3.5 h-3.5" /> Settle All Processed
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-sm">
          <select value={month} onChange={(e) => { setMonth(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
            <option value="9">September</option>
            <option value="10">October</option>
            <option value="11">November</option>
            <option value="12">December</option>
          </select>
          <select value={year} onChange={(e) => { setYear(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
            <option value="2026">2026</option>
            <option value="2025">2025</option>
          </select>
          <select value={departmentId} onChange={(e) => { setDepartmentId(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
            <option value="">All Departments</option>
            {departments.map((d) => <option key={d.department_id} value={d.department_id}>{d.department_name}</option>)}
          </select>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
            <option value="">All Statuses</option>
            <option value="PROCESSED">PROCESSED</option>
            <option value="PAID">PAID</option>
          </select>
          <div className="flex gap-1.5">
            <select value={singleEmpId} onChange={(e) => setSingleEmpId(e.target.value)} className="flex-1 min-w-0 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs">
              {employees.map((e) => (
                <option key={e.employee_id} value={e.employee_id}>{e.employee_code} · {e.first_name}</option>
              ))}
            </select>
            <button disabled={running} onClick={handleSingleRun} className="px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold shrink-0">
              Run 1
            </button>
          </div>
        </div>
      </div>

      <DataTable columns={columns} rows={rows} loading={loading} meta={meta} onPageChange={setPage} keyField="payroll_id" />

      <PayslipModal open={Boolean(payslip)} onClose={() => setPayslip(null)} payslip={payslip} />
    </div>
  );
}
