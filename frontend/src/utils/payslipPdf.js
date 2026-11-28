import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatMonthName } from './formatters';

function pdfCurrency(val) {
  return `INR ${Number(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function downloadPayslipPdf(payslip) {
  const doc = new jsPDF();
  const periodLabel = formatMonthName(payslip.pay_year, payslip.pay_month);

  // Header Banner
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text('PulsePay Technologies Pvt. Ltd.', 14, 15);
  doc.setFontSize(10);
  doc.text(`Official Salary Payslip  |  Pay Period: ${periodLabel}`, 14, 23);

  // Employee Metadata Box
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(10);
  const metaRows = [
    ['Employee Name', payslip.employee_name, 'Employee Code', payslip.employee_code],
    ['Department', payslip.department_name, 'Designation', payslip.designation_title],
    ['Bank Name', payslip.bank_name, 'Bank A/C No', payslip.bank_account_no],
    ['Tax ID (PAN)', payslip.tax_identifier, 'Payroll Status', payslip.payroll_status],
    ['Working / Present Days', `${payslip.working_days} / ${payslip.present_days}`, 'Paid / Unpaid Leaves', `${payslip.paid_leave_days} / ${payslip.unpaid_leave_days}`],
  ];

  autoTable(doc, {
    startY: 38,
    body: metaRows,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 2.5 },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 42 },
      1: { cellWidth: 50 },
      2: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 40 },
      3: { cellWidth: 50 },
    },
  });

  const earningsRows = (payslip.earnings || []).map((e) => [
    e.component_name,
    e.calculation_basis,
    pdfCurrency(e.amount),
  ]);

  const deductionRows = (payslip.deductions || []).map((d) => [
    d.component_name,
    d.calculation_basis,
    pdfCurrency(d.amount),
  ]);

  const afterMetaY = doc.lastAutoTable.finalY + 8;

  autoTable(doc, {
    startY: afterMetaY,
    head: [['Earnings Component', 'Basis', 'Amount']],
    body: earningsRows.length ? earningsRows : [['Basic & Allowances', 'Standard', pdfCurrency(payslip.gross_salary)]],
    theme: 'striped',
    headStyles: { fillColor: [16, 185, 129] },
    styles: { fontSize: 9 },
  });

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 6,
    head: [['Deductions Component', 'Basis', 'Amount']],
    body: deductionRows.length ? deductionRows : [['No Deductions', '-', 'INR 0.00']],
    theme: 'striped',
    headStyles: { fillColor: [225, 29, 72] },
    styles: { fontSize: 9 },
  });

  const summaryY = doc.lastAutoTable.finalY + 10;
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(14, summaryY, 182, 24, 2, 2, 'F');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  doc.text(`Gross Earnings: ${pdfCurrency(payslip.gross_salary)}`, 20, summaryY + 9);
  doc.text(
    `Total Deductions: ${pdfCurrency(Number(payslip.total_deductions) + Number(payslip.unpaid_leave_deduction))}`,
    20,
    summaryY + 17
  );
  doc.setFontSize(12);
  doc.setTextColor(79, 70, 229);
  doc.text(`NET PAY: ${pdfCurrency(payslip.net_salary)}`, 132, summaryY + 14);

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Payment Reference: ${payslip.payment_reference || 'Pending Disbursement'}   |   Generated via PulsePay HRMS`,
    14,
    285
  );

  doc.save(`Payslip_${payslip.employee_code}_${payslip.pay_year}_${String(payslip.pay_month).padStart(2, '0')}.pdf`);
}
