import { useEffect, useState } from 'react';
import { Plus, Check, X } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { formatDate } from '../utils/formatters';

export default function LeavesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const canReview = ['ADMIN', 'HR_MANAGER'].includes(user?.role);

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [balances, setBalances] = useState([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [applyOpen, setApplyOpen] = useState(false);
  const [form, setForm] = useState({ leaveTypeId: '', startDate: '2026-12-10', endDate: '2026-12-11', reason: '' });

  const load = async (targetPage = page) => {
    setLoading(true);
    try {
      const [lRes, tRes, bRes] = await Promise.all([
        api.get('/leaves', { status: statusFilter, page: targetPage, limit: 10 }),
        api.get('/leaves/types'),
        user?.employeeId ? api.get('/leaves/balances', { year: 2026, employeeId: user.employeeId }) : Promise.resolve({ data: [] }),
      ]);
      setRows(lRes.data || []);
      setMeta(lRes.meta);
      setLeaveTypes(tRes.data || []);
      setBalances(bRes.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(page);
  }, [page, statusFilter]);

  const handleApply = async (e) => {
    e.preventDefault();
    try {
      await api.post('/leaves', { ...form, leaveTypeId: Number(form.leaveTypeId) });
      toast.success('Leave application submitted');
      setApplyOpen(false);
      setForm({ leaveTypeId: leaveTypes[0]?.leave_type_id || '', startDate: '2026-12-10', endDate: '2026-12-11', reason: '' });
      load(1);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleReview = async (leaveId, decision) => {
    const comment = window.prompt(`Optional comment for ${decision}:`, decision === 'APPROVED' ? 'Approved' : 'Declined');
    if (comment === null) return;
    try {
      await api.patch(`/leaves/${leaveId}/review`, { decision, comment });
      toast.success(`Leave ${decision.toLowerCase()} (atomic DB transaction)`);
      load(page);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCancel = async (leaveId) => {
    try {
      await api.patch(`/leaves/${leaveId}/cancel`, {});
      toast.info('Leave request cancelled');
      load(page);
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
    {
      key: 'leave_name',
      label: 'Leave Type',
      render: (r) => (
        <div>
          <div className="font-medium">{r.leave_name}</div>
          <span className={`text-[11px] font-medium ${r.is_paid ? 'text-emerald-600' : 'text-amber-600'}`}>
            {r.is_paid ? 'Paid Leave' : 'Unpaid (LWP)'}
          </span>
        </div>
      ),
    },
    {
      key: 'dates',
      label: 'Period',
      render: (r) => (
        <div className="text-xs">
          <div>{formatDate(r.start_date)} → {formatDate(r.end_date)}</div>
          <div className="font-semibold text-slate-600 dark:text-slate-300">{r.total_days} day(s)</div>
        </div>
      ),
    },
    { key: 'reason', label: 'Reason', render: (r) => <span className="text-xs max-w-xs block truncate" title={r.reason}>{r.reason}</span> },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          {canReview && r.status === 'PENDING' && (
            <>
              <button onClick={() => handleReview(r.leave_id, 'APPROVED')} className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300" title="Approve">
                <Check className="w-4 h-4" />
              </button>
              <button onClick={() => handleReview(r.leave_id, 'REJECTED')} className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300" title="Reject">
                <X className="w-4 h-4" />
              </button>
            </>
          )}
          {r.status === 'PENDING' && Number(r.employee_id) === Number(user?.employeeId) && (
            <button onClick={() => handleCancel(r.leave_id)} className="px-2.5 py-1 rounded-lg text-xs border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800">
              Cancel
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {balances.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {balances.map((b) => (
            <div key={b.leave_code} className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{b.leave_name}</span>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${b.is_paid ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'}`}>
                  {b.is_paid ? 'PAID' : 'UNPAID'}
                </span>
              </div>
              <div className="text-xl font-bold mt-1.5 text-slate-900 dark:text-white">{b.remaining_days} days left</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Used {b.used_days} of {b.allocated_days}</div>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
          <option value="">All Statuses</option>
          <option value="PENDING">PENDING</option>
          <option value="APPROVED">APPROVED</option>
          <option value="REJECTED">REJECTED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>

        {user?.employeeId && (
          <button
            onClick={() => {
              setForm({ ...form, leaveTypeId: leaveTypes[0]?.leave_type_id || '' });
              setApplyOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> Apply Leave
          </button>
        )}
      </div>

      <DataTable columns={columns} rows={rows} loading={loading} meta={meta} onPageChange={setPage} keyField="leave_id" />

      <Modal open={applyOpen} onClose={() => setApplyOpen(false)} title="Apply for Leave" size="sm">
        <form onSubmit={handleApply} className="space-y-4 text-sm">
          <div>
            <label className="block text-xs font-medium mb-1">Leave Type</label>
            <select required value={form.leaveTypeId} onChange={(e) => setForm({ ...form, leaveTypeId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
              {leaveTypes.map((lt) => (
                <option key={lt.leave_type_id} value={lt.leave_type_id}>
                  {lt.leave_name} ({lt.is_paid ? 'Paid' : 'Unpaid'})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Start Date</label>
              <input type="date" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">End Date</label>
              <input type="date" required value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Reason</label>
            <textarea required rows={3} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Provide brief reason..." className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setApplyOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold">Submit Request</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
