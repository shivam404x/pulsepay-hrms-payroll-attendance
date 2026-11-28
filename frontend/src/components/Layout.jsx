import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Sidebar from './Sidebar';
import Header from './Header';

const TITLES = {
  '/': 'Executive Overview',
  '/employees': 'Employee Directory & Profiles',
  '/departments': 'Department Management',
  '/designations': 'Designations & Salary Bands',
  '/attendance': 'Attendance & Shift Logs',
  '/leaves': 'Leave Requests & Balances',
  '/salary-structures': 'Compensation & Salary Structures',
  '/payroll': 'Automated Payroll Engine',
  '/payslips': 'Payslips & Itemized Statements',
  '/finance': 'Finance, Rules & Tax Slabs',
  '/reports': 'Analytics & DBMS Lab 4 Insights',
  '/users': 'User Accounts, RBAC & Audit Trail',
};

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const { user } = useAuth();
  const title =
    pathname === '/' && user?.role === 'EMPLOYEE'
      ? 'My Self-Service Workspace'
      : TITLES[pathname] || 'PulsePay HRMS';

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <Header title={title} onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
