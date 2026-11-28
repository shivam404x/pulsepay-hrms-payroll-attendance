import { useEffect, useState } from 'react';
import { Pencil, History } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { formatCurrency, formatDate } from '../utils/formatters';

export default function SalaryStructuresPage() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [includeHistory, setIncludeHistory] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    employeeId: '',
    employeeLabel: '',
    effectiveFrom: '2026-11-01',
    basicSalary: '',
    hraPercent: '40',
    transportAllowance: '2500',
    medicalAllowance: '2000',
    specialAllowance: '8000',
    overtimeHourlyRate: '450',
  });

  const load = () => {
    setLoading(true);
    api.get('/salary-structures', { includeHistory: includeHistory ? 'true' : 'false' })
      .then((res) => setRows(res.data || []))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, [includeHistory]);

  const openRevise = (row) => {
    setForm({
      employeeId: row.employee_id,
      employeeLabel: `${row.employee_code} — ${row.employee_name}`,
      effectiveFrom: '2026-11-01',
      basicSalary: row.basic_salary,
      hraPercent: row.hra_percent,
      transportAllowance: row.transport_allowance,
      medicalAllowance: row.medical_allowance,
      specialAllowance: row.special_allowance,
      overtimeHourlyRate: row.overtime_hourly_rate,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/salary-structures', {
        employeeId: Number(form.employeeId),
        effectiveFrom: form.effectiveFrom,
        basicSalary: Number(form.basicSalary),
        hraPercent: Number(form.hraPercent),
        transportAllowance: Number(form.transportAllowance),
        medicalAllowance: Number(form.medicalAllowance),
        specialAllowance: Number(form.specialAllowance),
        overtimeHourlyRate: Number(form.overtimeHourlyRate),
      });
      toast.success('Salary structure revised and activated');
      setModalOpen(false);
      load();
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
    { key: 'effective_from', label: 'Effective From', render: (r) => formatDate(r.effective_from) },
    { key: 'basic_salary', label: 'Basic', render: (r) => formatCurrency(r.basic_salary) },
    { key: 'hra_percent', label: 'HRA %', render: (r) => `${r.hra_percent}%` },
    { key: 'overtime_hourly_rate', label: 'OT / Hr', render: (r) => formatCurrency(r.overtime_hourly_rate) },
    { key: 'fixed_gross_monthly', label: 'Fixed Monthly Gross', render: (r) => <strong>{formatCurrency(r.fixed_gross_monthly)}</strong> },
    {
      key: 'is_active',
      label: 'Version',
      render: (r) => (
        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${r.is_active ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-slate-100 text-slate-500 dark:bg-slate-800'}`}>
          {r.is_active ? 'ACTIVE' : 'ARCHIVED'}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Revise',
      render: (r) =>
        r.is_active ? (
          <button onClick={() => openRevise(r)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 text-xs font-semibold">
            <Pencil className="w-3.5 h-3.5" /> Revise
          </button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Versioned compensation packages. Revising creates a new effective structure transactionally.
        </p>
        <button
          onClick={() => setIncludeHistory((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border ${
            includeHistory ? 'bg-indigo-600 text-white border-indigo-600' : 'border-slate-300 dark:border-slate-700'
          }`}
        >
          <History className="w-3.5 h-3.5" /> {includeHistory ? 'Showing All Versions' : 'Show Revision History'}
        </button>
      </div>

      <DataTable columns={columns} rows={rows} loading={loading} keyField="structure_id" />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={`Revise Salary — ${form.employeeLabel}`} size="md">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block text-xs font-medium mb-1">Effective From</label>
            <input type="date" required value={form.effectiveFrom} onChange={(e) => setForm({ ...form, effectiveFrom: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Basic Salary (INR)</label>
            <input type="number" min="1000" required value={form.basicSalary} onChange={(e) => setForm({ ...form, basicSalary: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">HRA (% of Basic)</label>
            <input type="number" step="0.5" min="0" max="100" required value={form.hraPercent} onChange={(e) => setForm({ ...form, hraPercent: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Transport Allowance</label>
            <input type="number" min="0" required value={form.transportAllowance} onChange={(e) => setForm({ ...form, transportAllowance: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Medical Allowance</label>
            <input type="number" min="0" required value={form.medicalAllowance} onChange={(e) => setForm({ ...form, medicalAllowance: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Special Allowance</label>
            <input type="number" min="0" required value={form.specialAllowance} onChange={(e) => setForm({ ...form, specialAllowance: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium mb-1">Overtime Hourly Rate (INR/hr)</label>
            <input type="number" min="0" required value={form.overtimeHourlyRate} onChange={(e) => setForm({ ...form, overtimeHourlyRate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700">Activate Revision</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
