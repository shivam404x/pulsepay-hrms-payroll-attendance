import { useEffect, useState } from 'react';
import { Plus, Search, Eye, Pencil, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { formatCurrency, formatDate } from '../utils/formatters';

const EMPTY_FORM = {
  employeeCode: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '+91-98450-',
  hireDate: '2026-11-01',
  employmentStatus: 'ACTIVE',
  employmentType: 'FULL_TIME',
  departmentId: '',
  designationId: '',
  managerId: '',
  bankAccountNo: '',
  bankName: 'HDFC Bank',
  ifscOrRouting: 'HDFC0000240',
  taxIdentifier: '',
  basicSalary: '55000',
};

export default function EmployeesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const canEdit = ['ADMIN', 'HR_MANAGER'].includes(user?.role);
  const canDelete = user?.role === 'ADMIN';

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [detailEmp, setDetailEmp] = useState(null);

  const loadMeta = async () => {
    const [dRes, desRes] = await Promise.all([api.get('/departments'), api.get('/designations')]);
    setDepartments(dRes.data || []);
    setDesignations(desRes.data || []);
  };

  const loadEmployees = async (targetPage = page) => {
    setLoading(true);
    try {
      const res = await api.get('/employees', { q, departmentId, status, page: targetPage, limit: 10 });
      setRows(res.data || []);
      setMeta(res.meta);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMeta().catch(() => {});
  }, []);

  useEffect(() => {
    loadEmployees(page);
  }, [page, departmentId, status]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    loadEmployees(1);
  };

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      departmentId: departments[0]?.department_id || '',
      designationId: designations[0]?.designation_id || '',
    });
    setModalOpen(true);
  };

  const openEdit = (emp) => {
    setEditing(emp);
    setForm({
      employeeCode: emp.employee_code,
      firstName: emp.first_name,
      lastName: emp.last_name,
      email: emp.email,
      phone: emp.phone,
      hireDate: String(emp.hire_date).slice(0, 10),
      employmentStatus: emp.employment_status,
      employmentType: emp.employment_type,
      departmentId: emp.department_id,
      designationId: emp.designation_id,
      managerId: emp.manager_id || '',
      bankAccountNo: emp.bank_account_no,
      bankName: emp.bank_name,
      ifscOrRouting: emp.ifsc_or_routing,
      taxIdentifier: emp.tax_identifier,
      basicSalary: emp.basic_salary || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        departmentId: Number(form.departmentId),
        designationId: Number(form.designationId),
        managerId: form.managerId ? Number(form.managerId) : null,
        basicSalary: form.basicSalary ? Number(form.basicSalary) : undefined,
      };
      if (editing) {
        delete payload.basicSalary;
        await api.put(`/employees/${editing.employee_id}`, payload);
        toast.success('Employee updated');
      } else {
        await api.post('/employees', payload);
        toast.success('Employee added with leave balances & salary structure');
      }
      setModalOpen(false);
      loadEmployees(page);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (emp) => {
    if (!window.confirm(`Remove or terminate ${emp.first_name} ${emp.last_name}?`)) return;
    try {
      const res = await api.delete(`/employees/${emp.employee_id}`);
      toast.success(res.message);
      loadEmployees(page);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const viewDetail = async (id) => {
    try {
      const res = await api.get(`/employees/${id}`);
      setDetailEmp(res.data);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const columns = [
    { key: 'employee_code', label: 'Code', render: (r) => <span className="font-mono text-xs font-semibold">{r.employee_code}</span> },
    {
      key: 'name',
      label: 'Employee',
      render: (r) => (
        <div>
          <div className="font-medium text-slate-900 dark:text-white">{r.first_name} {r.last_name}</div>
          <div className="text-xs text-slate-500">{r.email}</div>
        </div>
      ),
    },
    { key: 'department_name', label: 'Department' },
    { key: 'designation_title', label: 'Designation' },
    { key: 'basic_salary', label: 'Basic Salary', render: (r) => formatCurrency(r.basic_salary) },
    { key: 'employment_status', label: 'Status', render: (r) => <StatusBadge status={r.employment_status} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button onClick={() => viewDetail(r.employee_id)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500" title="View Profile">
            <Eye className="w-4 h-4" />
          </button>
          {canEdit && (
            <button onClick={() => openEdit(r)} className="p-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-500/15 text-indigo-600" title="Edit">
              <Pencil className="w-4 h-4" />
            </button>
          )}
          {canDelete && (
            <button onClick={() => handleDelete(r)} className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/15 text-rose-600" title="Terminate/Delete">
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative min-w-[220px] flex-1 max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search code, name, email..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
          </div>
          <select
            value={departmentId}
            onChange={(e) => { setDepartmentId(e.target.value); setPage(1); }}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.department_id} value={d.department_id}>{d.department_name}</option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PROBATION">Probation</option>
            <option value="ON_LEAVE">On Leave</option>
            <option value="TERMINATED">Terminated</option>
          </select>
          <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-sm font-medium">
            Search
          </button>
        </form>

        {canEdit && (
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> Add Employee
          </button>
        )}
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        meta={meta}
        onPageChange={setPage}
        keyField="employee_id"
      />

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.first_name} ${editing.last_name}` : 'Add New Employee'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block text-xs font-medium mb-1">Employee Code</label>
            <input required value={form.employeeCode} onChange={(e) => setForm({ ...form, employeeCode: e.target.value })} placeholder="EMP033" className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Hire Date</label>
            <input type="date" required value={form.hireDate} onChange={(e) => setForm({ ...form, hireDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">First Name</label>
            <input required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Last Name</label>
            <input required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Corporate Email</label>
            <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Phone</label>
            <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Department</label>
            <select required value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
              {departments.map((d) => <option key={d.department_id} value={d.department_id}>{d.department_name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Designation</label>
            <select required value={form.designationId} onChange={(e) => setForm({ ...form, designationId: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
              {designations.map((des) => <option key={des.designation_id} value={des.designation_id}>{des.title} ({des.grade_level})</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Employment Status</label>
            <select value={form.employmentStatus} onChange={(e) => setForm({ ...form, employmentStatus: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
              <option value="ACTIVE">ACTIVE</option>
              <option value="PROBATION">PROBATION</option>
              <option value="ON_LEAVE">ON_LEAVE</option>
              <option value="TERMINATED">TERMINATED</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Employment Type</label>
            <select value={form.employmentType} onChange={(e) => setForm({ ...form, employmentType: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
              <option value="FULL_TIME">FULL_TIME</option>
              <option value="CONTRACT">CONTRACT</option>
              <option value="INTERN">INTERN</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Bank Name</label>
            <input required value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Bank Account No</label>
            <input required value={form.bankAccountNo} onChange={(e) => setForm({ ...form, bankAccountNo: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">IFSC / Routing</label>
            <input required value={form.ifscOrRouting} onChange={(e) => setForm({ ...form, ifscOrRouting: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Tax Identifier (PAN)</label>
            <input required value={form.taxIdentifier} onChange={(e) => setForm({ ...form, taxIdentifier: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          {!editing && (
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Initial Monthly Basic Salary (INR)</label>
              <input type="number" min="1000" value={form.basicSalary} onChange={(e) => setForm({ ...form, basicSalary: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
          )}

          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700">Cancel</button>
            <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50">
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Employee'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Employee 360 Detail Modal */}
      <Modal
        open={Boolean(detailEmp)}
        onClose={() => setDetailEmp(null)}
        title={detailEmp ? `${detailEmp.first_name} ${detailEmp.last_name} (${detailEmp.employee_code})` : ''}
        size="lg"
      >
        {detailEmp && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div className="text-xs text-slate-500">Department</div>
                <div className="font-semibold mt-0.5">{detailEmp.department_name}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div className="text-xs text-slate-500">Designation</div>
                <div className="font-semibold mt-0.5">{detailEmp.designation_title} ({detailEmp.grade_level})</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div className="text-xs text-slate-500">Hire Date</div>
                <div className="font-semibold mt-0.5">{formatDate(detailEmp.hire_date)}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div className="text-xs text-slate-500">Bank Details</div>
                <div className="font-semibold mt-0.5">{detailEmp.bank_name} · {detailEmp.bank_account_no}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div className="text-xs text-slate-500">Tax ID</div>
                <div className="font-semibold mt-0.5 font-mono">{detailEmp.tax_identifier}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                <div className="text-xs text-slate-500">Status</div>
                <div className="mt-1"><StatusBadge status={detailEmp.employment_status} /></div>
              </div>
            </div>

            {detailEmp.activeSalaryStructure && (
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="text-xs font-semibold uppercase text-slate-500 mb-2">Active Compensation Structure</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <div>Basic: <strong>{formatCurrency(detailEmp.activeSalaryStructure.basic_salary)}</strong></div>
                  <div>HRA: <strong>{detailEmp.activeSalaryStructure.hra_percent}%</strong></div>
                  <div>Transport: <strong>{formatCurrency(detailEmp.activeSalaryStructure.transport_allowance)}</strong></div>
                  <div>Medical: <strong>{formatCurrency(detailEmp.activeSalaryStructure.medical_allowance)}</strong></div>
                  <div>Special: <strong>{formatCurrency(detailEmp.activeSalaryStructure.special_allowance)}</strong></div>
                  <div>OT Rate: <strong>{formatCurrency(detailEmp.activeSalaryStructure.overtime_hourly_rate)}/hr</strong></div>
                </div>
              </div>
            )}

            {detailEmp.leaveBalances?.length > 0 && (
              <div>
                <div className="text-xs font-semibold uppercase text-slate-500 mb-2">Current Year Leave Balances</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {detailEmp.leaveBalances.map((lb) => (
                    <div key={lb.leave_code} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs">
                      <div className="font-semibold">{lb.leave_name}</div>
                      <div className="text-slate-500 mt-0.5">{lb.remaining_days} / {lb.allocated_days} left</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
