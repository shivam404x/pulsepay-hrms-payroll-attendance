import { Download, Printer } from 'lucide-react';
import Modal from './Modal';
import StatusBadge from './StatusBadge';
import { formatCurrency, formatMonthName } from '../utils/formatters';
import { downloadPayslipPdf } from '../utils/payslipPdf';

export default function PayslipModal({ open, onClose, payslip }) {
  if (!payslip) return null;

  const totalDeductionsAll = Number(payslip.total_deductions || 0) + Number(payslip.unpaid_leave_deduction || 0);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Salary Payslip — ${formatMonthName(payslip.pay_year, payslip.pay_month)}`}
      size="lg"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white">
          <div>
            <div className="text-xs uppercase tracking-wider opacity-85">PulsePay Technologies Pvt. Ltd.</div>
            <div className="text-lg font-bold mt-0.5">{payslip.employee_name}</div>
            <div className="text-xs opacity-90">
              {payslip.employee_code} · {payslip.designation_title} · {payslip.department_name}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs opacity-85">Net Take-Home Pay</div>
            <div className="text-2xl font-bold">{formatCurrency(payslip.net_salary)}</div>
            <div className="mt-1">
              <StatusBadge status={payslip.payroll_status} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <div className="text-slate-500">Working / Present</div>
            <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
              {payslip.working_days} / {payslip.present_days} days
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <div className="text-slate-500">Paid / Unpaid Leave</div>
            <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
              {payslip.paid_leave_days} / {payslip.unpaid_leave_days} days
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <div className="text-slate-500">Overtime Logged</div>
            <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
              {payslip.overtime_hours} hrs
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <div className="text-slate-500">Bank Account</div>
            <div className="font-semibold text-slate-900 dark:text-white mt-0.5 truncate">
              {payslip.bank_name} · {payslip.bank_account_no}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-2.5 bg-emerald-50 dark:bg-emerald-950/40 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-emerald-800 dark:text-emerald-300 uppercase">
              Earnings
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {(payslip.earnings || []).map((item) => (
                <div key={item.detail_id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-medium text-slate-800 dark:text-slate-100">{item.component_name}</div>
                    <div className="text-[11px] text-slate-500">{item.calculation_basis}</div>
                  </div>
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {formatCurrency(item.amount)}
                  </div>
                </div>
              ))}
              <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/60 flex justify-between font-bold text-slate-900 dark:text-white">
                <span>Total Gross Earnings</span>
                <span>{formatCurrency(payslip.gross_salary)}</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-2.5 bg-rose-50 dark:bg-rose-950/40 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-rose-800 dark:text-rose-300 uppercase">
              Deductions
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {(payslip.deductions || []).map((item) => (
                <div key={item.detail_id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-medium text-slate-800 dark:text-slate-100">{item.component_name}</div>
                    <div className="text-[11px] text-slate-500">{item.calculation_basis}</div>
                  </div>
                  <div className="font-semibold text-rose-600 dark:text-rose-400">
                    -{formatCurrency(item.amount)}
                  </div>
                </div>
              ))}
              <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/60 flex justify-between font-bold text-slate-900 dark:text-white">
                <span>Total Deductions</span>
                <span className="text-rose-600 dark:text-rose-400">-{formatCurrency(totalDeductionsAll)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500">
            Payment Ref: <span className="font-mono">{payslip.payment_reference || 'Pending Disbursement'}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
            <button
              onClick={() => downloadPayslipPdf(payslip)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
            >
              <Download className="w-3.5 h-3.5" /> Download PDF
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
