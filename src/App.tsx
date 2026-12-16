import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ToastProvider } from '@/components/ui/Toast';
import { AppSettingsProvider } from '@/context/AppSettings';
import { AdminGate } from '@/components/AdminGate';
import LandingPage from '@/pages/LandingPage';
import AdminLayout from '@/pages/admin/AdminLayout';
import DashboardPage from '@/pages/admin/DashboardPage';
import ChildrenPage from '@/pages/admin/ChildrenPage';
import ChildProfilePage from '@/pages/admin/ChildProfilePage';
import GroupsPage from '@/pages/admin/GroupsPage';
import AttendancePage from '@/pages/admin/AttendancePage';
import PaymentsPage from '@/pages/admin/PaymentsPage';
import DebtorsPage from '@/pages/admin/DebtorsPage';
import CashboxPage from '@/pages/admin/CashboxPage';
import ExpensesPage from '@/pages/admin/ExpensesPage';
import AnalyticsPage from '@/pages/admin/AnalyticsPage';
import InventoryPage from '@/pages/admin/InventoryPage';
import MenuPage from '@/pages/admin/MenuPage';
import ActivitiesPage from '@/pages/admin/ActivitiesPage';
import StaffPage from '@/pages/admin/StaffPage';
import TelegramPage from '@/pages/admin/TelegramPage';

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname]);

  return null;
}

export default function App() {
  return (
    <AppSettingsProvider>
      <ToastProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/about" element={<LandingPage />} />
            <Route path="/gallery" element={<LandingPage />} />
            <Route path="/team" element={<LandingPage />} />
            <Route path="/contacts" element={<LandingPage />} />
            <Route path="/admin" element={<AdminGate><AdminLayout /></AdminGate>}>
              <Route index element={<DashboardPage />} />
              <Route path="children" element={<ChildrenPage />} />
              <Route path="children/:id" element={<ChildProfilePage />} />
              <Route path="groups" element={<GroupsPage />} />
              <Route path="attendance" element={<AttendancePage />} />
              <Route path="payments" element={<PaymentsPage />} />
              <Route path="debtors" element={<DebtorsPage />} />
              <Route path="cashbox" element={<CashboxPage />} />
              <Route path="expenses" element={<ExpensesPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="inventory" element={<InventoryPage />} />
              <Route path="menu" element={<MenuPage />} />
              <Route path="activities" element={<ActivitiesPage />} />
              <Route path="staff" element={<StaffPage />} />
              <Route path="telegram" element={<TelegramPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AppSettingsProvider>
  );
}
