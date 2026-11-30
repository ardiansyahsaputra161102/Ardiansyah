import React from 'react';
import { useApp } from '../../context/AppContext';
import { ActiveTab } from '../../types';
import {
  LayoutDashboard,
  WalletCards,
  ArrowLeftRight,
  PieChart,
  Target,
  CalendarDays,
  Repeat,
  FileSpreadsheet,
  Smartphone,
  Upload,
} from 'lucide-react';

interface NavItem {
  id: ActiveTab;
  label: string;
  icon: React.FC<{ className?: string }>;
  badge?: number;
}

export const Sidebar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    recurringBills,
    transactions,
    setIsInstallModalOpen,
    setIsBankImportModalOpen,
  } = useApp();

  const today = new Date().toISOString().split('T')[0];
  const upcomingBillsCount = recurringBills.filter(b => b.isActive && b.nextDueDate <= today).length;

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Ringkasan', icon: LayoutDashboard },
    { id: 'wallets', label: 'Dompet & Rekening', icon: WalletCards },
    { id: 'transactions', label: 'Riwayat Transaksi', icon: ArrowLeftRight, badge: transactions.length },
    { id: 'budgets', label: 'Anggaran Bulanan', icon: PieChart },
    { id: 'goals', label: 'Target Tabungan', icon: Target },
    { id: 'calendar', label: 'Kalender Finansial', icon: CalendarDays },
    { id: 'recurring', label: 'Tagihan Rutin', icon: Repeat, badge: upcomingBillsCount > 0 ? upcomingBillsCount : undefined },
    { id: 'reports', label: 'Laporan & Ekspor', icon: FileSpreadsheet },
  ];

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 min-h-[calc(100vh-4rem)] p-4 transition-colors no-print">
        <div className="space-y-1">
          <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
            Menu Utama
          </p>
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Icon
                    className={`w-4 h-4 transition-colors ${
                      isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span
                    className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                      item.id === 'recurring' && item.badge > 0
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tarik Mutasi Bank Shortcut */}
        <div className="mt-3">
          <button
            onClick={() => setIsBankImportModalOpen(true)}
            className="w-full p-2.5 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 hover:bg-blue-100/80 dark:bg-blue-950/40 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-300 text-left transition flex items-center justify-between group cursor-pointer"
          >
            <div className="flex items-center space-x-2">
              <Upload className="w-4 h-4 text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-bold">Import Mutasi Bank</span>
            </div>
            <span className="text-[10px] bg-blue-600 text-white px-1.5 py-0.5 rounded-md font-semibold">
              Auto
            </span>
          </button>
        </div>

        {/* Install Android APK Banner */}
        <div className="mt-2.5">
          <button
            onClick={() => setIsInstallModalOpen(true)}
            className="w-full p-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white shadow-md shadow-emerald-900/20 text-left transition-all group cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Smartphone className="w-4 h-4 text-emerald-200" />
                <span className="text-xs font-bold">Pasang di HP / APK</span>
              </div>
              <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded font-bold">100% Offline</span>
            </div>
            <p className="text-[11px] text-emerald-100 mt-1 opacity-90 leading-tight">
              Instal instan atau build file .apk mandiri
            </p>
          </button>
        </div>

        {/* Pro Tip card at bottom */}
        <div className="mt-auto pt-6">
          <div className="p-3.5 rounded-xl bg-gradient-to-br from-emerald-500/10 to-teal-500/10 border border-emerald-500/20 text-slate-700 dark:text-slate-300 text-xs space-y-1.5">
            <div className="font-semibold text-emerald-800 dark:text-emerald-300 flex items-center">
              💡 Tips Keuangan Pro
            </div>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed text-[11px]">
              Terapkan aturan 50-30-20: 50% Kebutuhan, 30% Keinginan, dan 20% Tabungan/Investasi untuk mencapai kebebasan finansial!
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-2 py-1.5 transition-colors no-print">
        <div className="flex items-center justify-around">
          {navItems.slice(0, 5).map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center p-1.5 rounded-lg text-[10px] font-medium transition ${
                  isActive
                    ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <div className="relative">
                  <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-[1.75]'}`} />
                  {item.badge !== undefined && item.badge > 0 && item.id === 'recurring' && (
                    <span className="absolute -top-1 -right-1 w-2 h-2 bg-rose-500 rounded-full" />
                  )}
                </div>
                <span className="mt-0.5">{item.label.split(' ')[0]}</span>
              </button>
            );
          })}
          {/* Overflow Menu trigger (More) */}
          <button
            onClick={() => setActiveTab(activeTab === 'recurring' || activeTab === 'calendar' || activeTab === 'reports' ? activeTab : 'recurring')}
            className={`flex flex-col items-center justify-center p-1.5 rounded-lg text-[10px] font-medium transition ${
              ['calendar', 'recurring', 'reports'].includes(activeTab)
                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <Repeat className="w-5 h-5 stroke-[1.75]" />
            <span className="mt-0.5">Lainnya</span>
          </button>
        </div>
      </nav>
    </>
  );
};
