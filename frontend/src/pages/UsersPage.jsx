import { useEffect, useState } from 'react';
import { Plus, Pencil, Shield } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';

export default function UsersPage() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('users');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ employeeId: '', username: '', email: '', password: '', roleId: '4', isActive: 1 });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [uRes, rRes, eRes, aRes] = await Promise.all([
        api.get('/users'),
        api.get('/users/roles'),
        api.get('/employees', { limit: 100 }),
        api.get('/users/audit-logs', { limit: 25 }),
      ]);
      setUsers(uRes.data || []);
      setRoles(rRes.data || []);
      setEmployees(eRes.data || []);
      setAuditLogs(aRes.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        employeeId: form.employeeId ? Number(form.employeeId) : null,
        username: form.username,
        email: form.email,
        roleId: Number(form.roleId),
        isActive: Number(form.isActive),
        ...(form.password ? { password: form.password } : {}),
      };
      if (editing) {
        await api.put(`/users/${editing.user_id}`, payload);
        toast.success('User account updated');
      } else {
        await api.post('/users', payload);
        toast.success('User account created');
      }
      setModalOpen(false);
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const userCols = [
    { key: 'username', label: 'Username', render: (r) => <span className="font-mono text-xs font-semibold">{r.username}</span> },
    { key: 'email', label: 'Email' },
    {
      key: 'role_name',
      label: 'Role',
      render: (r) => (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 text-xs font-semibold">
          <Shield className="w-3 h-3" /> {r.role_name}
        </span>
      ),
    },
    { key: 'employee_name', label: 'Linked Employee', render: (r) => r.employee_name ? `${r.employee_code} · ${r.employee_name}` : 'System Only' },
    {
      key: 'is_active',
      label: 'Status',
      render: (r) => (
        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${r.is_active ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-rose-50 text-rose-700'}`}>
          {r.is_active ? 'ACTIVE' : 'DISABLED'}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Edit',
      render: (r) => (
        <button
          onClick={() => {
            setEditing(r);
            setForm({
              employeeId: r.employee_id || '',
              username: r.username,
              email: r.email,
              password: '',
              roleId: String(r.role_id),
              isActive: r.is_active,
            });
            setModalOpen(true);
          }}
          className="p-1.5 rounded-lg hover:bg-indigo-50 text-indigo-600"
        >
          <Pencil className="w-4 h-4" />
        </button>
      ),
    },
  ];

  const auditCols = [
    { key: 'created_at', label: 'Timestamp', render: (r) => <span className="font-mono text-xs">{r.created_at}</span> },
    { key: 'username', label: 'Actor', render: (r) => r.username || 'SYSTEM/SP' },
    { key: 'action', label: 'Action', render: (r) => <span className="font-mono text-xs font-semibold text-indigo-600">{r.action}</span> },
    { key: 'table_name', label: 'Table' },
    { key: 'record_id', label: 'Record ID', render: (r) => <span className="font-mono text-xs">{r.record_id}</span> },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button onClick={() => setTab('users')} className={`px-4 py-2 rounded-xl text-xs font-semibold ${tab === 'users' ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'}`}>
            User Accounts & Roles
          </button>
          <button onClick={() => setTab('audit')} className={`px-4 py-2 rounded-xl text-xs font-semibold ${tab === 'audit' ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'}`}>
            Trigger & Security Audit Trail
          </button>
        </div>

        {tab === 'users' && (
          <button
            onClick={() => {
              setEditing(null);
              setForm({ employeeId: '', username: '', email: '', password: 'Password@123', roleId: '4', isActive: 1 });
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" /> Create User
          </button>
        )}
      </div>

      {tab === 'users' ? (
        <DataTable columns={userCols} rows={users} loading={loading} keyField="user_id" />
      ) : (
        <DataTable columns={auditCols} rows={auditLogs} loading={loading} keyField="audit_id" />
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit ${editing.username}` : 'Create RBAC User'} size="sm">
        <form onSubmit={handleSubmit} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-medium mb-1">Username</label>
            <input required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Email</label>
            <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Role</label>
            <select value={form.roleId} onChange={(e) => setForm({ ...form, roleId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
              {roles.map((r) => <option key={r.role_id} value={r.role_id}>{r.role_name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Linked Employee (Optional)</label>
            <select value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
              <option value="">None</option>
              {employees.map((e) => <option key={e.employee_id} value={e.employee_id}>{e.employee_code} — {e.first_name} {e.last_name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">{editing ? 'New Password (leave blank to keep)' : 'Password'}</label>
            <input type="password" required={!editing} minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Account Status</label>
            <select value={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
              <option value={1}>Active</option>
              <option value={0}>Disabled</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold">Save User</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
