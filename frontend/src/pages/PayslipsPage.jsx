import { useEffect, useState } from 'react';
import { FileText, Download } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import PayslipModal from '../components/PayslipModal';
import { formatCurrency, formatMonthName } from '../utils/formatters';
import { downloadPayslipPdf } from '../utils/payslipPdf';

export default function PayslipsPage() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [year, setYear] = useState('2026');
  const [month, setMonth] = useState('');
  const [payslip, setPayslip] = useState(null);

  const load = async (targetPage = page) => {
    setLoading(true);
    try {
      const res = await api.get('/payroll', { year, month, page: targetPage, limit: 12 });
      setRows(res.data || []);
      setMeta(res.meta);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(page);
  }, [page, year, month]);

  const fetchPayslip = async (payrollId, autoDownload = false) => {
    try {
      const res = await api.get(`/payroll/${payrollId}/payslip`);
      if (autoDownload) {
        downloadPayslipPdf(res.data);
        toast.success('Payslip PDF downloaded');
      } else {
        setPayslip(res.data);
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  const columns = [
    { key: 'period', label: 'Pay Period', render: (r) => <span className="font-semibold">{formatMonthName(r.pay_year, r.pay_month)}</span> },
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
    { key: 'gross_salary', label: 'Gross', render: (r) => formatCurrency(r.gross_salary) },
    { key: 'deductions', label: 'Deductions', render: (r) => <span className="text-rose-600">-{formatCurrency(Number(r.total_deductions) + Number(r.unpaid_leave_deduction))}</span> },
    { key: 'net_salary', label: 'Net Pay', render: (r) => <strong>{formatCurrency(r.net_salary)}</strong> },
    { key: 'payroll_status', label: 'Status', render: (r) => <StatusBadge status={r.payroll_status} /> },
    {
      key: 'actions',
      label: 'Statement',
      render: (r) => (
        <div className="flex items-center gap-2">
          <button onClick={() => fetchPayslip(r.payroll_id, false)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium">
            <FileText className="w-3.5 h-3.5" /> View
          </button>
          <button onClick={() => fetchPayslip(r.payroll_id, true)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 text-xs font-semibold">
            <Download className="w-3.5 h-3.5" /> PDF
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          View itemized earnings & deductions statements and download official PDF payslips.
        </p>
        <div className="flex gap-2">
          <select value={month} onChange={(e) => { setMonth(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
            <option value="">All Months</option>
            <option value="9">September</option>
            <option value="10">October</option>
            <option value="11">November</option>
            <option value="12">December</option>
          </select>
          <select value={year} onChange={(e) => { setYear(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
            <option value="2026">2026</option>
            <option value="2025">2025</option>
          </select>
        </div>
      </div>

      <DataTable columns={columns} rows={rows} loading={loading} meta={meta} onPageChange={setPage} keyField="payroll_id" />

      <PayslipModal open={Boolean(payslip)} onClose={() => setPayslip(null)} payslip={payslip} />
    </div>
  );
}
