import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Moon,
  Sun,
  Plus,
  Bell,
  Wallet,
  RotateCcw,
  Sparkles,
  Database,
  Smartphone,
  Share2,
  Save,
  Check,
} from 'lucide-react';
import { formatCompactRupiah } from '../../utils/formatters';

export const Navbar: React.FC = () => {
  const {
    isDark,
    toggleTheme,
    totalNetWorth,
    setIsTxModalOpen,
    setEditingTx,
    recurringBills,
    setActiveTab,
    resetDataToDefault,
    setIsBackupModalOpen,
    setIsInstallModalOpen,
    setIsSyncModalOpen,
    connectedDevices,
    saveNowToServer,
    isSavingToServer,
    openConfirmDialog,
  } = useApp();

  const [justSaved, setJustSaved] = useState(false);

  // Count due / overdue recurring bills
  const today = new Date().toISOString().split('T')[0];
  const upcomingBills = recurringBills.filter(b => b.isActive && b.nextDueDate <= today);

  const handleQuickAdd = () => {
    setEditingTx(null);
    setIsTxModalOpen(true);
  };

  const handleQuickSave = async () => {
    const ok = await saveNowToServer();
    if (ok) {
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2000);
    }
  };

  const handleResetConfirm = () => {
    openConfirmDialog({
      title: 'Kosongkan Semua Data',
      message: 'Semua data dompet, transaksi, target tabungan, anggaran, dan tagihan rutin akan dikosongkan ke Rp 0. Lanjutkan?',
      confirmLabel: 'Ya, Kosongkan',
      variant: 'danger',
      onConfirm: () => {
        resetDataToDefault();
      },
    });
  };

  return (
    <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center shadow-md shadow-emerald-500/20 text-white">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-bold font-display tracking-tight text-slate-900 dark:text-white">
                  SaveMoney<span className="text-emerald-500">.pro</span>
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  <Sparkles className="w-3 h-3 mr-1" /> PRO
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                Platform Manajemen Keuangan Pribadi
              </p>
            </div>
          </div>

          {/* Center / Right controls */}
          <div className="flex items-center space-x-1.5 sm:space-x-2.5">
            {/* Quick Net Worth Pill (Desktop) */}
            <div className="hidden md:flex flex-col items-end px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Total Kekayaan Bersih</span>
              <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                {formatCompactRupiah(totalNetWorth)}
              </span>
            </div>

            {/* Live Multi-Device Sync Button */}
            <button
              onClick={() => setIsSyncModalOpen(true)}
              title="Sinkronisasi Live 2 Perangkat (HP A & HP B)"
              className="inline-flex items-center space-x-1.5 px-2.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-xs font-semibold transition cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span className="hidden sm:inline">Sync HP</span>
              {connectedDevices > 1 && (
                <span className="px-1.5 py-0.2 rounded-md bg-indigo-600 text-white text-[10px] font-bold">
                  {connectedDevices}
                </span>
              )}
            </button>

            {/* Quick Save Button */}
            <button
              onClick={() => void handleQuickSave()}
              disabled={isSavingToServer}
              title="Simpan Perubahan ke Server"
              className="hidden sm:inline-flex items-center space-x-1.5 px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition cursor-pointer"
            >
              {justSaved ? (
                <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Save className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              )}
              <span>{justSaved ? 'Tersimpan' : 'Simpan'}</span>
            </button>

            {/* Upcoming Bills Notification */}
            <button
              onClick={() => setActiveTab('recurring')}
              title={upcomingBills.length > 0 ? `${upcomingBills.length} tagihan jatuh tempo` : 'Tagihan Terjadwal'}
              className="relative p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
            >
              <Bell className="w-5 h-5" />
              {upcomingBills.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-rose-500 rounded-full ring-2 ring-white dark:ring-slate-900 animate-pulse" />
              )}
            </button>

            {/* Install APK / Smartphone Button */}
            <button
              onClick={() => setIsInstallModalOpen(true)}
              title="Pasang / Build APK Android"
              className="hidden sm:flex p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition items-center space-x-1 cursor-pointer"
            >
              <Smartphone className="w-5 h-5 text-indigo-500 dark:text-indigo-400" />
            </button>

            {/* Backup & Restore Database Button */}
            <button
              onClick={() => setIsBackupModalOpen(true)}
              title="Simpan / Download & Pulihkan Database (JSON)"
              className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition flex items-center space-x-1.5 cursor-pointer"
            >
              <Database className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </button>

            {/* Reset / Empty all data button */}
            <button
              onClick={handleResetConfirm}
              title="Kosongkan Semua Data (Reset Bersih)"
              className="p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition text-xs flex items-center"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* Theme Switcher */}
            <button
              onClick={toggleTheme}
              aria-label="Toggle Theme"
              className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
            >
              {isDark ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-slate-600" />}
            </button>

            {/* Primary Action Button: Catat Transaksi */}
            <button
              onClick={handleQuickAdd}
              className="inline-flex items-center justify-center space-x-2 px-3.5 py-2 sm:px-4 sm:py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-600 rounded-xl shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span className="hidden sm:inline">Catat Transaksi</span>
              <span className="sm:hidden">Catat</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
