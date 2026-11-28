import { useEffect, useState } from 'react';
import { Landmark, Plus, Pencil, Trash2, CheckCircle2, Clock } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import Modal from '../components/Modal';
import { formatCurrency, formatMonthName } from '../utils/formatters';

export default function FinancePage() {
  const toast = useToast();
  const [summary, setSummary] = useState(null);
  const [rules, setRules] = useState([]);
  const [slabs, setSlabs] = useState([]);
  const [loading, setLoading] = useState(true);

  const [ruleModal, setRuleModal] = useState(false);
  const [editingRule, setEditingRule] = useState(null);
  const [ruleForm, setRuleForm] = useState({
    ruleCode: '',
    ruleName: '',
    ruleType: 'DEDUCTION',
    calculationMode: 'PERCENT_OF_BASIC',
    rateValue: '0',
    thresholdAmount: '0',
    isActive: 1,
    description: '',
  });

  const [slabModal, setSlabModal] = useState(false);
  const [editingSlab, setEditingSlab] = useState(null);
  const [slabForm, setSlabForm] = useState({
    slabName: '',
    minAnnualIncome: '0',
    maxAnnualIncome: '',
    taxRatePercent: '0',
    fixedSurcharge: '0',
    isActive: 1,
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [sumRes, rulesRes, slabRes] = await Promise.all([
        api.get('/finance/summary'),
        api.get('/finance/rules'),
        api.get('/finance/tax-slabs'),
      ]);
      setSummary(sumRes.data);
      setRules(rulesRes.data || []);
      setSlabs(slabRes.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handlePay = async (payrollId) => {
    try {
      await api.patch(`/payroll/${payrollId}/pay`, {
        paymentMethod: 'NEFT',
        paymentReference: `FIN-NEFT-${payrollId}-${Date.now().toString().slice(-4)}`,
      });
      toast.success('Payroll disbursed');
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const saveRule = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...ruleForm,
        rateValue: Number(ruleForm.rateValue),
        thresholdAmount: Number(ruleForm.thresholdAmount),
        isActive: Number(ruleForm.isActive),
      };
      if (editingRule) {
        await api.put(`/finance/rules/${editingRule.rule_id}`, payload);
        toast.success('Payroll rule updated');
      } else {
        await api.post('/finance/rules', payload);
        toast.success('Payroll rule created');
      }
      setRuleModal(false);
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const deleteRule = async (id) => {
    if (!window.confirm('Delete this payroll rule?')) return;
    try {
      await api.delete(`/finance/rules/${id}`);
      toast.success('Rule deleted');
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const saveSlab = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...slabForm,
        minAnnualIncome: Number(slabForm.minAnnualIncome),
        maxAnnualIncome: slabForm.maxAnnualIncome ? Number(slabForm.maxAnnualIncome) : null,
        taxRatePercent: Number(slabForm.taxRatePercent),
        fixedSurcharge: Number(slabForm.fixedSurcharge),
        isActive: Number(slabForm.isActive),
      };
      if (editingSlab) {
        await api.put(`/finance/tax-slabs/${editingSlab.slab_id}`, payload);
        toast.success('Tax slab updated');
      } else {
        await api.post('/finance/tax-slabs', payload);
        toast.success('Tax slab created');
      }
      setSlabModal(false);
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading && !summary) {
    return <div className="h-40 rounded-2xl bg-white dark:bg-slate-900 animate-pulse" />;
  }

  const totals = summary?.totals || {};

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Total Disbursed"
          value={formatCurrency(totals.total_disbursed)}
          subtitle={`${totals.paid_slips_count || 0} settled payslips`}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Pending Disbursement"
          value={formatCurrency(totals.pending_disbursement)}
          subtitle={`${totals.pending_slips_count || 0} awaiting payout`}
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Active Statutory Rules"
          value={rules.filter((r) => r.is_active).length}
          subtitle={`${slabs.filter((s) => s.is_active).length} progressive tax slabs`}
          icon={Landmark}
          accent="indigo"
        />
      </div>

      {/* Configurable Payroll Rules */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Configurable Payroll Rules</h3>
            <p className="text-xs text-slate-500">Dynamic earnings & deduction formulas read by MySQL stored procedures (no hardcoded tax rates)</p>
          </div>
          <button
            onClick={() => {
              setEditingRule(null);
              setRuleForm({ ruleCode: '', ruleName: '', ruleType: 'DEDUCTION', calculationMode: 'PERCENT_OF_BASIC', rateValue: '2', thresholdAmount: '0', isActive: 1, description: '' });
              setRuleModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> Add Rule
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 uppercase">
                <th className="py-2.5 pr-4">Code</th>
                <th className="py-2.5 pr-4">Rule Name</th>
                <th className="py-2.5 pr-4">Type</th>
                <th className="py-2.5 pr-4">Mode</th>
                <th className="py-2.5 pr-4">Rate / Fixed</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rules.map((r) => (
                <tr key={r.rule_id}>
                  <td className="py-2.5 pr-4 font-mono text-xs font-semibold">{r.rule_code}</td>
                  <td className="py-2.5 pr-4 font-medium">{r.rule_name}</td>
                  <td className="py-2.5 pr-4">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${r.rule_type === 'EARNING' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'}`}>
                      {r.rule_type}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 text-xs font-mono">{r.calculation_mode}</td>
                  <td className="py-2.5 pr-4 font-semibold">
                    {r.calculation_mode.includes('PERCENT') ? `${r.rate_value}%` : r.calculation_mode === 'FIXED' ? formatCurrency(r.rate_value) : 'Tax Slabs'}
                  </td>
                  <td className="py-2.5 pr-4 text-xs">{r.is_active ? 'Active' : 'Disabled'}</td>
                  <td className="py-2.5 flex gap-1">
                    <button
                      onClick={() => {
                        setEditingRule(r);
                        setRuleForm({
                          ruleCode: r.rule_code,
                          ruleName: r.rule_name,
                          ruleType: r.rule_type,
                          calculationMode: r.calculation_mode,
                          rateValue: r.rate_value,
                          thresholdAmount: r.threshold_amount,
                          isActive: r.is_active,
                          description: r.description || '',
                        });
                        setRuleModal(true);
                      }}
                      className="p-1.5 rounded-lg hover:bg-indigo-50 text-indigo-600"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => deleteRule(r.rule_id)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tax Slabs & Pending Payouts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Progressive Annual Tax Slabs</h3>
            <button
              onClick={() => {
                setEditingSlab(null);
                setSlabForm({ slabName: '', minAnnualIncome: '0', maxAnnualIncome: '', taxRatePercent: '10', fixedSurcharge: '0', isActive: 1 });
                setSlabModal(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold"
            >
              + Add Slab
            </button>
          </div>
          <div className="space-y-2 text-xs">
            {slabs.map((s) => (
              <div key={s.slab_id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">{s.slab_name}</div>
                  <div className="text-slate-500">
                    {formatCurrency(s.min_annual_income)} – {s.max_annual_income ? formatCurrency(s.max_annual_income) : 'Unlimited'} · Rate: <strong>{s.tax_rate_percent}%</strong>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setEditingSlab(s);
                    setSlabForm({
                      slabName: s.slab_name,
                      minAnnualIncome: s.min_annual_income,
                      maxAnnualIncome: s.max_annual_income || '',
                      taxRatePercent: s.tax_rate_percent,
                      fixedSurcharge: s.fixed_surcharge,
                      isActive: s.is_active,
                    });
                    setSlabModal(true);
                  }}
                  className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Pending Disbursement Queue</h3>
          {!summary?.pendingPayrolls?.length ? (
            <div className="py-10 text-center text-sm text-slate-500">All processed payrolls are settled.</div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
              {summary.pendingPayrolls.map((p) => (
                <div key={p.payroll_id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {p.employee_name} ({p.employee_code})
                    </div>
                    <div className="text-slate-500">
                      {formatMonthName(p.pay_year, p.pay_month)} · {p.bank_name} ({p.bank_account_no})
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold">{formatCurrency(p.net_salary)}</span>
                    <button onClick={() => handlePay(p.payroll_id)} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold">
                      Pay
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Rule Modal */}
      <Modal open={ruleModal} onClose={() => setRuleModal(false)} title={editingRule ? 'Edit Payroll Rule' : 'New Payroll Rule'} size="sm">
        <form onSubmit={saveRule} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-medium mb-1">Rule Code</label>
            <input required disabled={Boolean(editingRule)} value={ruleForm.ruleCode} onChange={(e) => setRuleForm({ ...ruleForm, ruleCode: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Rule Name</label>
            <input required value={ruleForm.ruleName} onChange={(e) => setRuleForm({ ...ruleForm, ruleName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Type</label>
              <select value={ruleForm.ruleType} onChange={(e) => setRuleForm({ ...ruleForm, ruleType: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                <option value="EARNING">EARNING</option>
                <option value="DEDUCTION">DEDUCTION</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Mode</label>
              <select value={ruleForm.calculationMode} onChange={(e) => setRuleForm({ ...ruleForm, calculationMode: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                <option value="PERCENT_OF_BASIC">PERCENT_OF_BASIC</option>
                <option value="PERCENT_OF_GROSS">PERCENT_OF_GROSS</option>
                <option value="FIXED">FIXED</option>
                <option value="PROGRESSIVE_TAX_SLAB">PROGRESSIVE_TAX_SLAB</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Rate / Amount</label>
              <input type="number" step="0.01" required value={ruleForm.rateValue} onChange={(e) => setRuleForm({ ...ruleForm, rateValue: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Active</label>
              <select value={ruleForm.isActive} onChange={(e) => setRuleForm({ ...ruleForm, isActive: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800">
                <option value={1}>Active</option>
                <option value={0}>Disabled</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setRuleModal(false)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold">Save Rule</button>
          </div>
        </form>
      </Modal>

      {/* Slab Modal */}
      <Modal open={slabModal} onClose={() => setSlabModal(false)} title={editingSlab ? 'Edit Tax Slab' : 'Add Tax Slab'} size="sm">
        <form onSubmit={saveSlab} className="space-y-3 text-sm">
          <div>
            <label className="block text-xs font-medium mb-1">Slab Name</label>
            <input required value={slabForm.slabName} onChange={(e) => setSlabForm({ ...slabForm, slabName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Min Annual Income</label>
              <input type="number" required value={slabForm.minAnnualIncome} onChange={(e) => setSlabForm({ ...slabForm, minAnnualIncome: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Max Annual Income (blank=∞)</label>
              <input type="number" value={slabForm.maxAnnualIncome} onChange={(e) => setSlabForm({ ...slabForm, maxAnnualIncome: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Tax Rate (%)</label>
              <input type="number" step="0.1" required value={slabForm.taxRatePercent} onChange={(e) => setSlabForm({ ...slabForm, taxRatePercent: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Base Surcharge</label>
              <input type="number" required value={slabForm.fixedSurcharge} onChange={(e) => setSlabForm({ ...slabForm, fixedSurcharge: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setSlabModal(false)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold">Save Slab</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
