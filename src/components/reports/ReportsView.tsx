import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import {
  FileSpreadsheet,
  Download,
  Printer,
  Calendar,
  PieChart as PieChartIcon,
  TrendingUp,
  TrendingDown,
  Wallet as WalletIcon,
  Filter,
  Database,
  Upload,
  HardDrive,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  formatRupiah,
  formatDateIndo,
  getMonthNameIndo,
} from '../../utils/formatters';
import { CategoryIcon } from '../common/CategoryIcon';
import { CATEGORIES } from '../../data/initialData';

export const ReportsView: React.FC = () => {
  const {
    transactions,
    wallets,
    goals,
    budgets,
    recurringBills,
    exportToCSV,
    exportMonthlyPDF,
    setIsPdfModalOpen,
    currentMonthYear,
    setCurrentMonthYear,
    isDark,
    setIsBackupModalOpen,
    downloadJSONBackup,
  } = useApp();

  const [selectedYear, setSelectedYear] = useState<number>(() => {
    return new Date().getFullYear();
  });

  const [filterWalletId, setFilterWalletId] = useState<string>('all');

  // Filter transactions for the selected month-year
  const monthlyTransactions = useMemo(() => {
    return transactions.filter(t => {
      const matchDate = t.date.startsWith(currentMonthYear);
      const matchWallet = filterWalletId === 'all' || t.walletId === filterWalletId || t.toWalletId === filterWalletId;
      return matchDate && matchWallet;
    });
  }, [transactions, currentMonthYear, filterWalletId]);

  // Calculations for current selected month
  const totalIncome = monthlyTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = monthlyTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const netSavings = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? Math.round((netSavings / totalIncome) * 100) : 0;

  // Category expense breakdown
  const categoryExpenses = useMemo(() => {
    const map = new Map<string, number>();
    monthlyTransactions
      .filter(t => t.type === 'expense')
      .forEach(t => {
        map.set(t.category, (map.get(t.category) || 0) + t.amount);
      });

    const categoryColorMap = new Map(CATEGORIES.expense.map(c => [c.name, c.color]));

    return Array.from(map.entries())
      .map(([name, value]) => ({
        name,
        value,
        color: categoryColorMap.get(name) || '#64748b',
        percentage: totalExpense > 0 ? Math.round((value / totalExpense) * 100) : 0,
      }))
      .sort((a, b) => b.value - a.value);
  }, [monthlyTransactions, totalExpense]);

  // Annual comparison data (12 months of selected year)
  const annualMonthlyData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return months.map((monthName, idx) => {
      const mStr = `${selectedYear}-${String(idx + 1).padStart(2, '0')}`;
      const txs = transactions.filter(t => {
        const matchMonth = t.date.startsWith(mStr);
        const matchWallet = filterWalletId === 'all' || t.walletId === filterWalletId || t.toWalletId === filterWalletId;
        return matchMonth && matchWallet;
      });

      const income = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
      const expense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
      const savings = income - expense;

      return {
        month: monthName,
        Pemasukan: income,
        Pengeluaran: expense,
        Tabungan: savings,
      };
    });
  }, [transactions, selectedYear, filterWalletId]);

  const [curYear, curMonth] = currentMonthYear.split('-').map(Number);
  const formattedMonthHeader = `${getMonthNameIndo(curMonth - 1)} ${curYear}`;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header & Export Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-slate-900 dark:text-white">
            Laporan Keuangan & Ekspor
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Analisis arus kas komprehensif, distribusi pengeluaran, dan cetak pembukuan keuangan bulanan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 no-print">
          {/* Main Executive PDF Report button */}
          <button
            onClick={() => setIsPdfModalOpen(true)}
            className="inline-flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 active:from-emerald-800 active:to-teal-900 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-700/20 transition cursor-pointer"
            title="Buka Laporan PDF Lengkap dengan Diagram & Kesimpulan Finansial"
          >
            <FileText className="w-4 h-4 text-emerald-200" />
            <span>Laporan PDF & Diagram ({formattedMonthHeader})</span>
          </button>

          <button
            onClick={() =>
              exportToCSV(monthlyTransactions, {
                title: `Laporan Keuangan Periode ${formattedMonthHeader}`,
                filenamePrefix: `SaveMoney_Laporan_${currentMonthYear}`,
                includeSummarySections: true,
              })
            }
            className="inline-flex items-center space-x-2 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer"
            title="Unduh Laporan Mutasi & Ringkasan Bulan Ini (CSV)"
          >
            <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Ekspor CSV</span>
          </button>

          <button
            onClick={() => setIsBackupModalOpen(true)}
            className="inline-flex items-center space-x-2 px-3.5 py-2.5 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            <Database className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Backup Database</span>
          </button>

          <button
            onClick={handlePrint}
            className="inline-flex items-center space-x-2 px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4 no-print">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center space-x-2">
            <Calendar className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Pilih Bulan Laporan:</span>
          </div>
          <input
            type="month"
            value={currentMonthYear}
            onChange={e => setCurrentMonthYear(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />

          <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />

          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Dompet:</span>
          </div>
          <select
            value={filterWalletId}
            onChange={e => setFilterWalletId(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">Semua Dompet & Rekening</option>
            {wallets.map(w => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center space-x-2 text-xs text-slate-500 dark:text-slate-400">
          <span>Tahun Grafik:</span>
          <select
            value={selectedYear}
            onChange={e => setSelectedYear(Number(e.target.value))}
            className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold"
          >
            {[2024, 2025, 2026, 2027].map(y => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Monthly Statement Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center space-x-2 text-emerald-600 dark:text-emerald-400 text-xs font-semibold mb-2">
            <TrendingUp className="w-4 h-4" />
            <span>Pemasukan ({formattedMonthHeader})</span>
          </div>
          <p className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
            {formatRupiah(totalIncome)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {monthlyTransactions.filter(t => t.type === 'income').length} transaksi tercatat
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center space-x-2 text-rose-600 dark:text-rose-400 text-xs font-semibold mb-2">
            <TrendingDown className="w-4 h-4" />
            <span>Pengeluaran ({formattedMonthHeader})</span>
          </div>
          <p className="text-2xl font-bold font-mono text-rose-600 dark:text-rose-400">
            {formatRupiah(totalExpense)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {monthlyTransactions.filter(t => t.type === 'expense').length} transaksi tercatat
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center space-x-2 text-blue-600 dark:text-blue-400 text-xs font-semibold mb-2">
            <FileSpreadsheet className="w-4 h-4" />
            <span>Tabungan Bersih (Surplus/Defisit)</span>
          </div>
          <p className={`text-2xl font-bold font-mono ${netSavings >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-rose-600 dark:text-rose-400'}`}>
            {formatRupiah(netSavings)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {netSavings >= 0 ? 'Surplus anggaran positif' : 'Defisit anggaran - evaluasi belanja'}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center space-x-2 text-purple-600 dark:text-purple-400 text-xs font-semibold mb-2">
            <PieChartIcon className="w-4 h-4" />
            <span>Rasio Menabung</span>
          </div>
          <p className="text-2xl font-bold font-mono text-purple-600 dark:text-purple-400">
            {savingsRate}%
          </p>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full mt-2 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                savingsRate >= 20 ? 'bg-emerald-500' : savingsRate > 0 ? 'bg-amber-500' : 'bg-rose-500'
              }`}
              style={{ width: `${Math.min(Math.max(savingsRate, 0), 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Executive Financial Assessment & Monthly Insight Card */}
      <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 text-white border border-slate-800 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white font-display flex items-center space-x-2">
                <span>Kesimpulan Finansial & Evaluasi Kinerja Bulanan</span>
              </h3>
              <p className="text-xs text-slate-400">Analisis otomatis periode {formattedMonthHeader}</p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <span className={`text-xs px-3 py-1 rounded-full font-bold border ${
              netSavings >= 0
                ? savingsRate >= 20
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
            }`}>
              {netSavings >= 0
                ? savingsRate >= 20
                  ? 'Kondisi Finansial: Sangat Sehat'
                  : 'Kondisi Finansial: Cukup Stabil'
                : 'Kondisi Finansial: Defisit Kas'}
            </span>

            <button
              onClick={() => setIsPdfModalOpen(true)}
              className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Cetak Versi PDF</span>
            </button>
          </div>
        </div>

        <div className="pt-3 text-xs text-slate-300 leading-relaxed space-y-2">
          {monthlyTransactions.length === 0 ? (
            <p>Belum ada catatan mutasi transaksi pada periode {formattedMonthHeader}.</p>
          ) : (
            <>
              <p>
                {netSavings >= 0 ? (
                  <span>
                    Bulan ini Anda berhasil membukukan surplus sebesar{' '}
                    <strong className="text-emerald-400 font-mono">{formatRupiah(netSavings)}</strong> dengan rasio
                    tabungan mencapai <strong className="text-emerald-400">{savingsRate}%</strong> dari total pemasukan{' '}
                    <strong className="text-white font-mono">{formatRupiah(totalIncome)}</strong>.
                  </span>
                ) : (
                  <span>
                    Bulan ini pengeluaran Anda melebihi pendapatan sebesar{' '}
                    <strong className="text-rose-400 font-mono">{formatRupiah(Math.abs(netSavings))}</strong> (Defisit).
                  </span>
                )}
                {categoryExpenses.length > 0 && (
                  <span>
                    {' '}Pos belanja tertinggi adalah <strong>"{categoryExpenses[0].name}"</strong> senilai{' '}
                    <strong className="text-rose-400 font-mono">{formatRupiah(categoryExpenses[0].value)}</strong> (
                    {categoryExpenses[0].percentage}% dari seluruh pengeluaran).
                  </span>
                )}
              </p>

              {categoryExpenses.length > 0 && (
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <span className="text-[11px] text-slate-400">Top 3 Pos Pengeluaran:</span>
                  {categoryExpenses.slice(0, 3).map(cat => (
                    <div key={cat.name} className="flex items-center space-x-1.5 text-xs bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: cat.color }} />
                      <span className="text-slate-200">{cat.name}:</span>
                      <span className="font-bold text-white font-mono">{formatRupiah(cat.value)}</span>
                      <span className="text-slate-400 text-[10px]">({cat.percentage}%)</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* 12-Month Annual Cashflow Chart */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold font-display text-slate-900 dark:text-white">
              Tren Arus Kas Tahunan {selectedYear}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Perbandingan pendapatan dan belanja dari bulan Januari hingga Desember
            </p>
          </div>
        </div>

        <div className="h-72 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={annualMonthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: isDark ? '#94a3b8' : '#64748b' }} />
              <YAxis
                tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#64748b' }}
                tickFormatter={val => `${(val / 1000000).toFixed(0)}Jt`}
              />
              <Tooltip
                formatter={(val: number) => [formatRupiah(val), '']}
                contentStyle={{
                  backgroundColor: isDark ? '#0f172a' : '#ffffff',
                  borderColor: isDark ? '#334155' : '#e2e8f0',
                  borderRadius: '12px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                }}
              />
              <Legend />
              <Bar dataKey="Pemasukan" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Pengeluaran" fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Category Expenses & Wallet Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Breakdown */}
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold font-display text-slate-900 dark:text-white">
              Distribusi Pengeluaran ({formattedMonthHeader})
            </h3>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Total: {formatRupiah(totalExpense)}
            </span>
          </div>

          {categoryExpenses.length === 0 ? (
            <p className="text-center py-8 text-xs text-slate-400">Belum ada catatan pengeluaran pada bulan ini.</p>
          ) : (
            <>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryExpenses}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      innerRadius={45}
                      paddingAngle={3}
                    >
                      {categoryExpenses.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: number) => [formatRupiah(val), '']}
                      contentStyle={{
                        backgroundColor: isDark ? '#0f172a' : '#ffffff',
                        borderColor: isDark ? '#334155' : '#e2e8f0',
                        borderRadius: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {categoryExpenses.map(cat => (
                  <div key={cat.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                      <span className="font-medium text-slate-700 dark:text-slate-300">{cat.name}</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <span className="font-semibold text-slate-900 dark:text-white font-mono">
                        {formatRupiah(cat.value)}
                      </span>
                      <span className="text-slate-400 w-10 text-right">{cat.percentage}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Wallets Overview */}
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold font-display text-slate-900 dark:text-white">
              Status Saldo Dompet & Rekening
            </h3>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 font-mono">
              {formatRupiah(wallets.reduce((s, w) => s + w.balance, 0))}
            </span>
          </div>

          <div className="space-y-3">
            {wallets.map(w => {
              const totalVal = wallets.reduce((s, x) => s + x.balance, 0);
              const share = totalVal > 0 ? Math.round((w.balance / totalVal) * 100) : 0;
              return (
                <div key={w.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center space-x-2.5">
                      <WalletIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{w.name}</span>
                    </div>
                    <span className="text-xs font-bold font-mono text-slate-900 dark:text-white">
                      {formatRupiah(w.balance)}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="flex-1 bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${Math.max(share, 0)}%` }} />
                    </div>
                    <span className="text-[10px] text-slate-400 font-medium w-8 text-right">{share}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Offline JSON Database Backup & Restore Banner Card */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-slate-900 to-slate-900 border border-emerald-500/20 text-white shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-5 no-print">
        <div className="flex items-start space-x-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
            <HardDrive className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <h3 className="text-base font-bold font-display text-white">
                Pencadangan & Pemulihan Database Offline (JSON)
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                100% Offline
              </span>
            </div>
            <p className="text-xs text-slate-400 max-w-xl leading-relaxed">
              Ekspor seluruh basis data ({wallets.length} dompet, {transactions.length} transaksi, {goals.length} target, {budgets.length} anggaran, {recurringBills.length} tagihan) ke dalam satu berkas JSON atau pulihkan data dari perangkat lain.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0 w-full md:w-auto">
          <button
            onClick={downloadJSONBackup}
            className="flex-1 md:flex-initial inline-flex items-center justify-center space-x-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-md transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Unduh Backup (.json)</span>
          </button>
          <button
            onClick={() => setIsBackupModalOpen(true)}
            className="flex-1 md:flex-initial inline-flex items-center justify-center space-x-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            <Upload className="w-4 h-4 text-emerald-400" />
            <span>Kelola / Pulihkan</span>
          </button>
        </div>
      </div>

      {/* Transaction Table for the month (Printable format) */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold font-display text-slate-900 dark:text-white">
            Daftar Transaksi Lengkap ({formattedMonthHeader})
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {monthlyTransactions.length} Transaksi
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase font-semibold">
                <th className="pb-3 font-medium">Tanggal</th>
                <th className="pb-3 font-medium">Kategori</th>
                <th className="pb-3 font-medium">Dompet</th>
                <th className="pb-3 font-medium">Keterangan</th>
                <th className="pb-3 font-medium text-right">Nominal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {monthlyTransactions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-400">
                    Tidak ada transaksi untuk periode ini.
                  </td>
                </tr>
              ) : (
                monthlyTransactions.map(t => {
                  const wallet = wallets.find(w => w.id === t.walletId);
                  const isIncome = t.type === 'income';
                  const isExpense = t.type === 'expense';
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                      <td className="py-3 text-slate-600 dark:text-slate-400 font-medium whitespace-nowrap">
                        {formatDateIndo(t.date)}
                      </td>
                      <td className="py-3">
                        <div className="flex items-center space-x-2">
                          <CategoryIcon categoryName={t.category} size="sm" />
                          <span className="font-semibold text-slate-800 dark:text-slate-200">{t.category}</span>
                        </div>
                      </td>
                      <td className="py-3 text-slate-600 dark:text-slate-400">{wallet?.name || t.walletId}</td>
                      <td className="py-3 text-slate-500 dark:text-slate-400 max-w-xs truncate">{t.notes || '-'}</td>
                      <td className={`py-3 text-right font-mono font-bold whitespace-nowrap ${
                        isIncome ? 'text-emerald-600 dark:text-emerald-400' : isExpense ? 'text-rose-600 dark:text-rose-400' : 'text-blue-600 dark:text-blue-400'
                      }`}>
                        {isIncome ? '+ ' : isExpense ? '- ' : ''}{formatRupiah(t.amount)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
