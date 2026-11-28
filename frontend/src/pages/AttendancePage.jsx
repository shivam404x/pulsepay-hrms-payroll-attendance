import { useEffect, useState } from 'react';
import { LogIn, LogOut, Plus, Search } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { formatDate } from '../utils/formatters';

export default function AttendancePage() {
  const { user } = useAuth();
  const toast = useToast();
  const isHR = ['ADMIN', 'HR_MANAGER'].includes(user?.role);

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  const [year, setYear] = useState('2026');
  const [month, setMonth] = useState('11');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const [markOpen, setMarkOpen] = useState(false);
  const [markForm, setMarkForm] = useState({
    employeeId: '',
    attendanceDate: '2026-11-28',
    checkInTime: '09:00:00',
    checkOutTime: '18:30:00',
    status: 'PRESENT',
    remarks: 'Regular shift',
  });

  const load = async (targetPage = page) => {
    setLoading(true);
    try {
      const res = await api.get('/attendance', { year, month, status, q, page: targetPage, limit: 12 });
      setRows(res.data || []);
      setMeta(res.meta);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isHR) {
      api.get('/employees', { limit: 100 }).then((r) => setEmployees(r.data || [])).catch(() => {});
    }
  }, [isHR]);

  useEffect(() => {
    load(page);
  }, [page, year, month, status]);

  const handleSelfCheckIn = async () => {
    try {
      await api.post('/attendance/check-in', {});
      toast.success('Checked in for today');
      load(1);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSelfCheckOut = async () => {
    try {
      const res = await api.post('/attendance/check-out', {});
      toast.success(`Checked out (${res.data.work_hours}h logged by DB trigger)`);
      load(1);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleMarkSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/attendance/mark', {
        ...markForm,
        employeeId: Number(markForm.employeeId),
      });
      toast.success(`Saved (${res.data.work_hours}h, OT: ${res.data.overtime_hours}h via trigger)`);
      setMarkOpen(false);
      load(page);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const columns = [
    { key: 'attendance_date', label: 'Date', render: (r) => <span className="font-medium">{formatDate(r.attendance_date)}</span> },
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
    { key: 'check_in_time', label: 'Check In', render: (r) => <span className="font-mono text-xs">{r.check_in_time || '--'}</span> },
    { key: 'check_out_time', label: 'Check Out', render: (r) => <span className="font-mono text-xs">{r.check_out_time || '--'}</span> },
    { key: 'work_hours', label: 'Work Hrs', render: (r) => <strong>{r.work_hours}h</strong> },
    { key: 'overtime_hours', label: 'Overtime', render: (r) => <span className={Number(r.overtime_hours) > 0 ? 'text-indigo-600 font-semibold' : 'text-slate-400'}>{r.overtime_hours}h</span> },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {isHR && (
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setPage(1);
                    load(1);
                  }
                }}
                placeholder="Employee code/name..."
                className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
          )}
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
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
            <option value="">All Statuses</option>
            <option value="PRESENT">PRESENT</option>
            <option value="WORK_FROM_HOME">WORK FROM HOME</option>
            <option value="LATE">LATE</option>
            <option value="HALF_DAY">HALF DAY</option>
            <option value="ABSENT">ABSENT</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          {user?.employeeId && (
            <>
              <button onClick={handleSelfCheckIn} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold">
                <LogIn className="w-3.5 h-3.5" /> Check In
              </button>
              <button onClick={handleSelfCheckOut} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold">
                <LogOut className="w-3.5 h-3.5" /> Check Out
              </button>
            </>
          )}
          {isHR && (
            <button
              onClick={() => {
                setMarkForm({ ...markForm, employeeId: employees[0]?.employee_id || '' });
                setMarkOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
            >
              <Plus className="w-4 h-4" /> Mark Attendance
            </button>
          )}
        </div>
      </div>

      <DataTable columns={columns} rows={rows} loading={loading} meta={meta} onPageChange={setPage} keyField="attendance_id" />

      <Modal open={markOpen} onClose={() => setMarkOpen(false)} title="Mark / Update Employee Attendance" size="sm">
        <form onSubmit={handleMarkSubmit} className="space-y-4 text-sm">
          <div>
            <label className="block text-xs font-medium mb-1">Employee</label>
            <select required value={markForm.employeeId} onChange={(e) => setMarkForm({ ...markForm, employeeId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
              {employees.map((e) => (
                <option key={e.employee_id} value={e.employee_id}>{e.employee_code} — {e.first_name} {e.last_name}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Date</label>
              <input type="date" required value={markForm.attendanceDate} onChange={(e) => setMarkForm({ ...markForm, attendanceDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Status</label>
              <select value={markForm.status} onChange={(e) => setMarkForm({ ...markForm, status: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                <option value="PRESENT">PRESENT</option>
                <option value="WORK_FROM_HOME">WORK_FROM_HOME</option>
                <option value="LATE">LATE</option>
                <option value="HALF_DAY">HALF_DAY</option>
                <option value="ABSENT">ABSENT</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Check-In (HH:MM:SS)</label>
              <input value={markForm.checkInTime} onChange={(e) => setMarkForm({ ...markForm, checkInTime: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Check-Out (HH:MM:SS)</label>
              <input value={markForm.checkOutTime} onChange={(e) => setMarkForm({ ...markForm, checkOutTime: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Remarks</label>
            <input value={markForm.remarks} onChange={(e) => setMarkForm({ ...markForm, remarks: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <p className="text-[11px] text-slate-500">
            MySQL trigger automatically calculates work hours and overtime (&gt; 8h/day).
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setMarkOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold">Save Log</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
