import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { formatCurrency } from '../utils/formatters';

export default function DesignationsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const canEdit = ['ADMIN', 'HR_MANAGER'].includes(user?.role);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ designationCode: '', title: '', gradeLevel: 'L3', minSalary: '', maxSalary: '' });

  const load = () => {
    setLoading(true);
    api.get('/designations')
      .then((res) => setRows(res.data || []))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ designationCode: '', title: '', gradeLevel: 'L3', minSalary: '45000', maxSalary: '85000' });
    setModalOpen(true);
  };

  const openEdit = (d) => {
    setEditing(d);
    setForm({
      designationCode: d.designation_code,
      title: d.title,
      gradeLevel: d.grade_level,
      minSalary: d.min_salary,
      maxSalary: d.max_salary,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, minSalary: Number(form.minSalary), maxSalary: Number(form.maxSalary) };
      if (editing) {
        await api.put(`/designations/${editing.designation_id}`, payload);
        toast.success('Designation updated');
      } else {
        await api.post('/designations', payload);
        toast.success('Designation created');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (d) => {
    if (!window.confirm(`Delete designation ${d.title}?`)) return;
    try {
      await api.delete(`/designations/${d.designation_id}`);
      toast.success('Designation deleted');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const columns = [
    { key: 'designation_code', label: 'Code', render: (r) => <span className="font-mono text-xs font-semibold">{r.designation_code}</span> },
    { key: 'title', label: 'Role Title', render: (r) => <span className="font-medium text-slate-900 dark:text-white">{r.title}</span> },
    { key: 'grade_level', label: 'Grade', render: (r) => <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 text-xs font-semibold">{r.grade_level}</span> },
    { key: 'min_salary', label: 'Min Salary Band', render: (r) => formatCurrency(r.min_salary) },
    { key: 'max_salary', label: 'Max Salary Band', render: (r) => formatCurrency(r.max_salary) },
    { key: 'employee_count', label: 'Employees' },
    ...(canEdit ? [{
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button onClick={() => openEdit(r)} className="p-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-500/15 text-indigo-600">
            <Pencil className="w-4 h-4" />
          </button>
          {user?.role === 'ADMIN' && (
            <button onClick={() => handleDelete(r)} className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/15 text-rose-600">
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    }] : []),
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage job titles, career grades, and compensation ranges.
        </p>
        {canEdit && (
          <button onClick={openCreate} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold">
            <Plus className="w-4 h-4" /> New Designation
          </button>
        )}
      </div>

      <DataTable columns={columns} rows={rows} loading={loading} keyField="designation_id" />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Designation' : 'New Designation'} size="sm">
        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div>
            <label className="block text-xs font-medium mb-1">Code</label>
            <input required value={form.designationCode} onChange={(e) => setForm({ ...form, designationCode: e.target.value })} placeholder="QA_LEAD" className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Title</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="QA Automation Lead" className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Grade Level</label>
            <input required value={form.gradeLevel} onChange={(e) => setForm({ ...form, gradeLevel: e.target.value })} placeholder="L4" className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Min Salary</label>
              <input type="number" required value={form.minSalary} onChange={(e) => setForm({ ...form, minSalary: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Max Salary</label>
              <input type="number" required value={form.maxSalary} onChange={(e) => setForm({ ...form, maxSalary: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold">Save</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
