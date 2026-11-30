import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { DashboardView } from './components/dashboard/DashboardView';
import { WalletsView } from './components/wallets/WalletsView';
import { TransactionsView } from './components/transactions/TransactionsView';
import { BudgetsView } from './components/budgets/BudgetsView';
import { SavingsGoalsView } from './components/goals/SavingsGoalsView';
import { CalendarView } from './components/calendar/CalendarView';
import { RecurringBillsView } from './components/recurring/RecurringBillsView';
import { ReportsView } from './components/reports/ReportsView';
import { TransactionModal } from './components/modals/TransactionModal';
import { BackupRestoreModal } from './components/modals/BackupRestoreModal';
import { InstallApkModal } from './components/modals/InstallApkModal';
import { MonthlyPdfReportModal } from './components/modals/MonthlyPdfReportModal';
import { BankStatementImportModal } from './components/modals/BankStatementImportModal';
import { ConfirmModal } from './components/modals/ConfirmModal';
import { SyncModal } from './components/modals/SyncModal';

const MainContent: React.FC = () => {
  const { activeTab } = useApp();

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-8">
      {activeTab === 'dashboard' && <DashboardView />}
      {activeTab === 'wallets' && <WalletsView />}
      {activeTab === 'transactions' && <TransactionsView />}
      {activeTab === 'budgets' && <BudgetsView />}
      {activeTab === 'goals' && <SavingsGoalsView />}
      {activeTab === 'calendar' && <CalendarView />}
      {activeTab === 'recurring' && <RecurringBillsView />}
      {activeTab === 'reports' && <ReportsView />}
    </main>
  );
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
        <Navbar />
        <div className="flex-1 flex flex-row">
          <Sidebar />
          <MainContent />
        </div>
        <TransactionModal />
        <BackupRestoreModal />
        <InstallApkModal />
        <MonthlyPdfReportModal />
        <BankStatementImportModal />
        <SyncModal />
        <ConfirmModal />
      </div>
    </AppProvider>
  );
};

export default App;
