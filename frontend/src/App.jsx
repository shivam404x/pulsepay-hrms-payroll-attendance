import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';

import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import EmployeesPage from './pages/EmployeesPage';
import DepartmentsPage from './pages/DepartmentsPage';
import DesignationsPage from './pages/DesignationsPage';
import AttendancePage from './pages/AttendancePage';
import LeavesPage from './pages/LeavesPage';
import SalaryStructuresPage from './pages/SalaryStructuresPage';
import PayrollPage from './pages/PayrollPage';
import PayslipsPage from './pages/PayslipsPage';
import FinancePage from './pages/FinancePage';
import ReportsPage from './pages/ReportsPage';
import UsersPage from './pages/UsersPage';

function WithLayout({ children, roles }) {
  return (
    <ProtectedRoute allowedRoles={roles}>
      <Layout>{children}</Layout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/" element={<WithLayout><DashboardPage /></WithLayout>} />
              <Route path="/employees" element={<WithLayout roles={['ADMIN', 'HR_MANAGER', 'FINANCE_MANAGER']}><EmployeesPage /></WithLayout>} />
              <Route path="/departments" element={<WithLayout roles={['ADMIN', 'HR_MANAGER']}><DepartmentsPage /></WithLayout>} />
              <Route path="/designations" element={<WithLayout roles={['ADMIN', 'HR_MANAGER']}><DesignationsPage /></WithLayout>} />
              <Route path="/attendance" element={<WithLayout roles={['ADMIN', 'HR_MANAGER', 'EMPLOYEE']}><AttendancePage /></WithLayout>} />
              <Route path="/leaves" element={<WithLayout roles={['ADMIN', 'HR_MANAGER', 'EMPLOYEE']}><LeavesPage /></WithLayout>} />
              <Route path="/salary-structures" element={<WithLayout roles={['ADMIN', 'FINANCE_MANAGER']}><SalaryStructuresPage /></WithLayout>} />
              <Route path="/payroll" element={<WithLayout roles={['ADMIN', 'FINANCE_MANAGER']}><PayrollPage /></WithLayout>} />
              <Route path="/payslips" element={<WithLayout roles={['ADMIN', 'FINANCE_MANAGER', 'EMPLOYEE']}><PayslipsPage /></WithLayout>} />
              <Route path="/finance" element={<WithLayout roles={['ADMIN', 'FINANCE_MANAGER']}><FinancePage /></WithLayout>} />
              <Route path="/reports" element={<WithLayout roles={['ADMIN', 'HR_MANAGER', 'FINANCE_MANAGER']}><ReportsPage /></WithLayout>} />
              <Route path="/users" element={<WithLayout roles={['ADMIN']}><UsersPage /></WithLayout>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
