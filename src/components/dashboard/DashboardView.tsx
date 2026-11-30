import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowRightLeft,
  Plus,
  Target,
  Repeat,
  Sparkles,
  ChevronRight,
  PieChart as PieIcon,
  BarChart3,
  Save,
  Download,
  FileText,
  FileSpreadsheet,
  Share2,
  Check,
  Database,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  formatRupiah,
  formatCompactRupiah,
  formatDateIndo,
  getDaysRemaining,
} from '../../utils/formatters';
import { CategoryIcon } from '../common/CategoryIcon';
import { CATEGORIES } from '../../data/initialData';

export const DashboardView: React.FC = () => {
  const {
    wallets,
    totalNetWorth,
    transactions,
    goals,
    recurringBills,
    setActiveTab,
    setIsTxModalOpen,
    setEditingTx,
    isDark,
    saveNowToServer,
    isSavingToServer,
    lastSavedAt,
    connectedDevices,
    syncRoomId,
    setIsSyncModalOpen,
    setIsPdfModalOpen,
    exportToCSV,
    downloadServerBackup,
    setIsBackupModalOpen,
  } = useApp();

  const [savedConfirm, setSavedConfirm] = useState(false);

  const handleSaveLive = async () => {
    const ok = await saveNowToServer();
    if (ok) {
      setSavedConfirm(true);
      setTimeout(() => setSavedConfirm(false), 2500);
    }
  };

  // Current month transactions analysis
  const currentMonthStr = new Date().toISOString().substring(0, 7); // YYYY-MM
  const monthTransactions = transactions.filter(t => t.date.startsWith(currentMonthStr));

  const totalMonthlyIncome = monthTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalMonthlyExpense = monthTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const netSavings = totalMonthlyIncome - totalMonthlyExpense;
  const savingsRate = totalMonthlyIncome > 0 ? Math.round((netSavings / totalMonthlyIncome) * 100) : 0;

  // 6-Month Cashflow trend data preparation
  const monthlyTrendData = React.useMemo(() => {
    const data: Array<{ month: string; Pemasukan: number; Pengeluaran: number }> = [];
    const now = new Date();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = `${months[d.getMonth()]} ${d.getFullYear().toString().substring(2)}`;

      const txs = transactions.filter(t => t.date.startsWith(mStr));
      const income = txs.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
      const expense = txs.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);

      data.push({
        month: label,
        Pemasukan: income,
        Pengeluaran: expense,
      });
    }
    return data;
  }, [transactions]);

  // Category expense breakdown data
  const categoryExpenseData = React.useMemo(() => {
    const map = new Map<string, number>();
    monthTransactions
      .filter(t => t.type === 'expense')
      .forEach(t => {
        map.set(t.category, (map.get(t.category) || 0) + t.amount);
      });

    const categoryColorMap = new Map(CATEGORIES.expense.map(c => [c.name, c.color]));

    const result = Array.from(map.entries()).map(([name, value]) => ({
      name,
      value,
      color: categoryColorMap.get(name) || '#94a3b8',
    }));

    result.sort((a, b) => b.value - a.value);
    return result;
  }, [monthTransactions]);

  // Wallet asset share breakdown
  const walletAssetData = React.useMemo(() => {
    const COLORS = ['#2563eb', '#0284c7', '#10b981', '#8b5cf6', '#f59e0b', '#475569'];
    return wallets.map((w, idx) => ({
      name: w.name,
      value: Math.max(0, w.balance),
      color: COLORS[idx % COLORS.length],
    }));
  }, [wallets]);

  // Upcoming recurring bills (within 7 days or overdue)
  const todayStr = new Date().toISOString().split('T')[0];
  const upcomingBills = recurringBills
    .filter(b => b.isActive)
    .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate))
    .slice(0, 3);

  // Recent 5 transactions
  const recentTransactions = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  const walletMap = new Map(wallets.map(w => [w.id, w.name]));

  return (
    <div className="space-y-6 pb-12">
      {/* 0. Preview Live Action Bar: Edit, Sync 2 Perangkat, Simpan & Download */}
      <div className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setEditingTx(null);
              setIsTxModalOpen(true);
            }}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Pemasukan / Pengeluaran</span>
          </button>

          <button
            onClick={() => setIsSyncModalOpen(true)}
            className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-xs font-semibold transition cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>
              Sync 2 HP ({syncRoomId} • {connectedDevices} aktif)
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => void handleSaveLive()}
            disabled={isSavingToServer}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-500/20 dark:hover:bg-emerald-500/30 dark:text-emerald-300 dark:border dark:border-emerald-500/40 text-white text-xs font-semibold transition cursor-pointer"
            title={
              lastSavedAt
                ? `Terakhir disimpan ${new Date(lastSavedAt).toLocaleTimeString('id-ID')}`
                : 'Simpan ke database live'
            }
          >
            {savedConfirm ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>
              {isSavingToServer ? 'Menyimpan...' : savedConfirm ? 'Tersimpan!' : 'Simpan Data'}
            </span>
          </button>

          <button
            onClick={() => setIsPdfModalOpen(true)}
            className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition cursor-pointer"
            title="Download Laporan PDF"
          >
            <FileText className="w-3.5 h-3.5 text-rose-500" />
            <span>Download PDF</span>
          </button>

          <button
            onClick={() => exportToCSV()}
            className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition cursor-pointer"
            title="Download Excel / CSV"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>CSV</span>
          </button>

          <button
            onClick={() => void downloadServerBackup()}
            className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition cursor-pointer"
            title="Download Backup Database JSON"
          >
            <Download className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>JSON</span>
          </button>

          <button
            onClick={() => setIsBackupModalOpen(true)}
            className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition cursor-pointer"
            title="Unggah / Pulihkan Data JSON"
          >
            <Database className="w-3.5 h-3.5 text-slate-500" />
            <span>Pulihkan</span>
          </button>
        </div>
      </div>

      {/* 1. Net Worth Master Hero Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 text-white p-6 sm:p-8 shadow-xl border border-slate-700/50">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-16 w-48 h-48 bg-teal-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Net Worth Master Dashboard</span>
            </div>
            <p className="text-slate-400 text-xs sm:text-sm font-medium">Total Akumulasi Kekayaan Bersih</p>
            <h1 className="text-3xl sm:text-5xl font-extrabold font-display tracking-tight mt-1 text-white">
              {formatRupiah(totalNetWorth)}
            </h1>
            <p className="text-xs text-slate-400 mt-2 flex items-center space-x-2">
              <span>{wallets.length} Dompet & Akun Terdaftar</span>
              <span>•</span>
              <span className={netSavings >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                Cashflow Bulan Ini: {formatRupiah(netSavings)}
              </span>
            </p>
          </div>

          {/* Monthly In/Out Mini Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {/* Income */}
            <div className="p-3.5 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10">
              <div className="flex items-center space-x-1.5 text-emerald-400 text-xs font-medium mb-1">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Pemasukan Bulan Ini</span>
              </div>
              <p className="text-base sm:text-lg font-bold font-mono text-white">
                {formatCompactRupiah(totalMonthlyIncome)}
              </p>
            </div>

            {/* Expense */}
            <div className="p-3.5 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10">
              <div className="flex items-center space-x-1.5 text-rose-400 text-xs font-medium mb-1">
                <TrendingDown className="w-3.5 h-3.5" />
                <span>Pengeluaran Bulan Ini</span>
              </div>
              <p className="text-base sm:text-lg font-bold font-mono text-white">
                {formatCompactRupiah(totalMonthlyExpense)}
              </p>
            </div>

            {/* Savings Rate */}
            <div className="p-3.5 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 col-span-2 sm:col-span-1">
              <div className="flex items-center space-x-1.5 text-sky-400 text-xs font-medium mb-1">
                <Target className="w-3.5 h-3.5" />
                <span>Rasio Tabungan</span>
              </div>
              <p className="text-base sm:text-lg font-bold font-mono text-white">
                {savingsRate}%
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Interactive Wallet Cards Overview */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <Wallet className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">
              Dompet & Rekening Aktif
            </h2>
          </div>
          <button
            onClick={() => setActiveTab('wallets')}
            className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center"
          >
            Lihat Semua ({wallets.length}) <ChevronRight className="w-4 h-4 ml-0.5" />
          </button>
        </div>

        {wallets.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {wallets.slice(0, 3).map(wallet => (
              <div
                key={wallet.id}
                className="relative p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md transition-all group overflow-hidden"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      {wallet.type.toUpperCase()}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                      {wallet.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                      {wallet.accountNumber}
                    </p>
                  </div>
                  <div
                    className={`w-10 h-10 rounded-xl bg-gradient-to-br ${wallet.color} flex items-center justify-center text-white shadow-xs`}
                  >
                    <CategoryIcon name={wallet.iconName} size={20} />
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-end justify-between">
                  <div>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500">Saldo Rekening</p>
                    <p className="text-lg font-extrabold font-mono text-slate-900 dark:text-white">
                      {formatRupiah(wallet.balance)}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setEditingTx(null);
                      setIsTxModalOpen(true);
                    }}
                    className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-emerald-500 hover:text-white transition text-xs"
                    title="Transaksi Cepat"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                Belum ada dompet atau rekening terdaftar
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Mulai dengan menambahkan rekening bank, e-wallet, atau dompet tunai Anda.
              </p>
            </div>
            <button
              onClick={() => setActiveTab('wallets')}
              className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Dompet Pertama</span>
            </button>
          </div>
        )}
      </div>

      {/* 3. Interactive Charts Grid (Chart.js / Recharts) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cashflow Trend 6 Months */}
        <div className="lg:col-span-2 p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <BarChart3 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
                Tren Arus Kas (6 Bulan Terakhir)
              </h2>
            </div>
            <span className="text-xs text-slate-400">Pemasukan vs Pengeluaran</span>
          </div>

          <div className="h-64 sm:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis
                  dataKey="month"
                  stroke={isDark ? '#64748b' : '#94a3b8'}
                  fontSize={12}
                  tickLine={false}
                />
                <YAxis
                  stroke={isDark ? '#64748b' : '#94a3b8'}
                  fontSize={11}
                  tickFormatter={val => formatCompactRupiah(val)}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  formatter={(value: number) => [formatRupiah(value), '']}
                  contentStyle={{
                    backgroundColor: isDark ? '#0f172a' : '#ffffff',
                    borderColor: isDark ? '#334155' : '#e2e8f0',
                    borderRadius: '12px',
                    color: isDark ? '#f8fafc' : '#0f172a',
                    fontSize: '12px',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
                  iconType="circle"
                />
                <Bar dataKey="Pemasukan" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar dataKey="Pengeluaran" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expense Category Donut */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <PieIcon className="w-5 h-5 text-rose-500" />
              <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
                Distribusi Kategori
              </h2>
            </div>
            <span className="text-xs text-slate-400">Bulan Berjalan</span>
          </div>

          {categoryExpenseData.length > 0 ? (
            <>
              <div className="h-44 w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryExpenseData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={70}
                      paddingAngle={3}
                    >
                      {categoryExpenseData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: number) => [formatRupiah(val), '']}
                      contentStyle={{
                        backgroundColor: isDark ? '#0f172a' : '#ffffff',
                        borderColor: isDark ? '#334155' : '#e2e8f0',
                        borderRadius: '10px',
                        fontSize: '11px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Legend List */}
              <div className="mt-2 space-y-1.5 overflow-y-auto max-h-32 pr-1 text-xs">
                {categoryExpenseData.slice(0, 4).map(item => (
                  <div key={item.name} className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-slate-600 dark:text-slate-300 truncate max-w-[120px]">
                        {item.name}
                      </span>
                    </div>
                    <span className="font-mono font-medium text-slate-900 dark:text-white">
                      {formatCompactRupiah(item.value)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
              <p className="text-xs text-slate-400">Belum ada data pengeluaran bulan ini.</p>
            </div>
          )}
        </div>
      </div>

      {/* 4. Bottom Grid: Recent Transactions + Savings Goals & Upcoming Bills */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Transactions List */}
        <div className="lg:col-span-2 p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <ArrowRightLeft className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
                Transaksi Terkini
              </h2>
            </div>
            <button
              onClick={() => setActiveTab('transactions')}
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center"
            >
              Lihat Riwayat <ChevronRight className="w-4 h-4 ml-0.5" />
            </button>
          </div>

          {recentTransactions.length > 0 ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentTransactions.map(tx => {
                const isIncome = tx.type === 'income';
                const isTransfer = tx.type === 'transfer';
                return (
                  <div
                    key={tx.id}
                    onClick={() => {
                      setEditingTx(tx);
                      setIsTxModalOpen(true);
                    }}
                    className="py-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 px-2 rounded-xl transition cursor-pointer"
                  >
                    <div className="flex items-center space-x-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isIncome
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : isTransfer
                            ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                            : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                        }`}
                      >
                        {isIncome ? (
                          <ArrowDownLeft className="w-4 h-4" />
                        ) : isTransfer ? (
                          <ArrowRightLeft className="w-4 h-4" />
                        ) : (
                          <ArrowUpRight className="w-4 h-4" />
                        )}
                      </div>
                      <div>
                        <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                          {tx.category}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {walletMap.get(tx.walletId) || 'Dompet'} • {formatDateIndo(tx.date)}
                          {tx.notes && ` • ${tx.notes}`}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p
                        className={`text-xs sm:text-sm font-bold font-mono ${
                          isIncome
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : isTransfer
                            ? 'text-blue-600 dark:text-blue-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isIncome ? '+' : isTransfer ? '' : '-'}
                        {formatRupiah(tx.amount)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-10 text-center space-y-2.5">
              <p className="text-xs font-medium text-slate-400">
                Belum ada transaksi yang dicatat.
              </p>
              <button
                onClick={() => {
                  setEditingTx(null);
                  setIsTxModalOpen(true);
                }}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold hover:bg-emerald-100 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Catat Transaksi Pertama</span>
              </button>
            </div>
          )}
        </div>

        {/* Goals & Bills Sidebar widgets */}
        <div className="space-y-6">
          {/* Target Tabungan Preview */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2">
                <Target className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-sm font-bold font-display text-slate-900 dark:text-white">
                  Target Tabungan
                </h3>
              </div>
              <button
                onClick={() => setActiveTab('goals')}
                className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
              >
                Semua
              </button>
            </div>

            {goals.length > 0 ? (
              <div className="space-y-3">
                {goals.slice(0, 2).map(goal => {
                  const percent = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
                  return (
                    <div key={goal.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
                      <div className="flex justify-between items-start text-xs font-semibold text-slate-800 dark:text-slate-200">
                        <span className="truncate max-w-[140px]">{goal.name}</span>
                        <span className="font-mono text-emerald-600 dark:text-emerald-400">{percent}%</span>
                      </div>
                      {/* Progress Bar */}
                      <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full mt-2 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-500 dark:text-slate-400 mt-1 font-mono">
                        <span>{formatCompactRupiah(goal.currentAmount)}</span>
                        <span>Target: {formatCompactRupiah(goal.targetAmount)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-400 text-center py-4">Belum ada target tabungan.</p>
            )}
          </div>

          {/* Upcoming Bills Preview */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2">
                <Repeat className="w-4 h-4 text-rose-500" />
                <h3 className="text-sm font-bold font-display text-slate-900 dark:text-white">
                  Tagihan Mendatang
                </h3>
              </div>
              <button
                onClick={() => setActiveTab('recurring')}
                className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
              >
                Semua
              </button>
            </div>

            {upcomingBills.length > 0 ? (
              <div className="space-y-2">
                {upcomingBills.map(bill => {
                  const rem = getDaysRemaining(bill.nextDueDate);
                  return (
                    <div
                      key={bill.id}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[130px]">
                          {bill.name}
                        </p>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                            rem.isOverdue
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          }`}
                        >
                          {rem.label}
                        </span>
                      </div>
                      <span className="text-xs font-bold font-mono text-slate-900 dark:text-white">
                        {formatCompactRupiah(bill.amount)}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-400 text-center py-4">Belum ada tagihan rutin.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
