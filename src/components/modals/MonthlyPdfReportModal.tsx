import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import {
  X,
  FileText,
  Download,
  Printer,
  Calendar,
  PieChart as PieChartIcon,
  TrendingUp,
  TrendingDown,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Layers,
  FileSpreadsheet,
} from 'lucide-react';
import {
  formatRupiah,
  getMonthNameIndo,
  formatDateIndo,
} from '../../utils/formatters';
import { CATEGORIES } from '../../data/initialData';

export const MonthlyPdfReportModal: React.FC = () => {
  const {
    isPdfModalOpen,
    setIsPdfModalOpen,
    transactions,
    wallets,
    budgets,
    goals,
    recurringBills,
    currentMonthYear,
    exportMonthlyPDF,
    exportToCSV,
  } = useApp();

  const [selectedMonthYear, setSelectedMonthYear] = useState<string>(() => currentMonthYear);
  const [filterWalletId, setFilterWalletId] = useState<string>('all');
  const [isGenerating, setIsGenerating] = useState(false);

  // Parse Year and Month
  const [yearStr, monthStr] = selectedMonthYear.split('-');
  const selectedYear = parseInt(yearStr, 10) || new Date().getFullYear();
  const selectedMonth = parseInt(monthStr, 10) || (new Date().getMonth() + 1);
  const formattedPeriode = `${getMonthNameIndo(selectedMonth - 1)} ${selectedYear}`;

  // Filter transactions for this modal's selected month & wallet
  const filteredTxs = useMemo(() => {
    return transactions.filter((t) => {
      const matchMonth = t.date.startsWith(selectedMonthYear);
      const matchWallet =
        filterWalletId === 'all' ||
        t.walletId === filterWalletId ||
        t.toWalletId === filterWalletId;
      return matchMonth && matchWallet;
    });
  }, [transactions, selectedMonthYear, filterWalletId]);

  const incomeTxs = filteredTxs.filter((t) => t.type === 'income');
  const expenseTxs = filteredTxs.filter((t) => t.type === 'expense');

  const totalIncome = incomeTxs.reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = expenseTxs.reduce((sum, t) => sum + t.amount, 0);
  const netCashflow = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? Math.round((netCashflow / totalIncome) * 100) : 0;

  // Category breakdown
  const categoryExpenses = useMemo(() => {
    const map = new Map<string, number>();
    expenseTxs.forEach((t) => {
      map.set(t.category, (map.get(t.category) || 0) + t.amount);
    });

    const categoryColorMap = new Map(CATEGORIES.expense.map((c) => [c.name, c.color]));

    return Array.from(map.entries())
      .map(([name, value]) => ({
        name,
        value,
        color: categoryColorMap.get(name) || '#64748b',
        percentage: totalExpense > 0 ? Math.round((value / totalExpense) * 100) : 0,
      }))
      .sort((a, b) => b.value - a.value);
  }, [expenseTxs, totalExpense]);

  if (!isPdfModalOpen) return null;

  const handleDownloadPDF = () => {
    setIsGenerating(true);
    setTimeout(() => {
      try {
        exportMonthlyPDF(selectedMonthYear, filterWalletId);
      } catch (err) {
        console.error('PDF Generation error:', err);
      } finally {
        setIsGenerating(false);
      }
    }, 150);
  };

  // Generate Year / Month options
  const currentActualYear = new Date().getFullYear();
  const availableYears = [currentActualYear - 1, currentActualYear, currentActualYear + 1];
  const months = Array.from({ length: 12 }, (_, i) => ({
    num: String(i + 1).padStart(2, '0'),
    name: getMonthNameIndo(i),
  }));

  // Intelligent Financial Assessment
  const isSurplus = netCashflow >= 0;
  const isHealthySavings = savingsRate >= 20;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-slate-900 via-slate-900 to-emerald-950/80 border-b border-slate-800 flex items-center justify-between text-white">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold font-display text-white flex items-center space-x-2">
                <span>Laporan Eksekutif PDF & Diagram Bulanan</span>
              </h2>
              <p className="text-xs text-slate-400">
                Dokumen resmi dengan ringkasan kesimpulan, grafik distribusi, dan rincian transaksi
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsPdfModalOpen(false)}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800/80 rounded-xl transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1 text-slate-700 dark:text-slate-300 text-sm">
          {/* Controls: Month & Wallet Picker */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center space-x-1.5">
                <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Pilih Bulan & Tahun</span>
              </label>
              <input
                type="month"
                value={selectedMonthYear}
                onChange={(e) => setSelectedMonthYear(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center space-x-1.5">
                <Layers className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Filter Dompet / Rekening</span>
              </label>
              <select
                value={filterWalletId}
                onChange={(e) => setFilterWalletId(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              >
                <option value="all">Semua Dompet & Rekening</option>
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({formatRupiah(w.balance)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick Metrics Preview */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60">
              <span className="text-[10px] uppercase font-bold text-emerald-700 dark:text-emerald-300">Pemasukan</span>
              <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">{formatRupiah(totalIncome)}</p>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">{incomeTxs.length} transaksi</span>
            </div>

            <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60">
              <span className="text-[10px] uppercase font-bold text-rose-700 dark:text-rose-300">Pengeluaran</span>
              <p className="text-sm font-bold text-rose-600 dark:text-rose-400 mt-0.5">{formatRupiah(totalExpense)}</p>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">{expenseTxs.length} transaksi</span>
            </div>

            <div className={`p-3 rounded-2xl border ${isSurplus ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800/60' : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60'}`}>
              <span className={`text-[10px] uppercase font-bold ${isSurplus ? 'text-blue-700 dark:text-blue-300' : 'text-amber-700 dark:text-amber-300'}`}>
                {isSurplus ? 'Surplus Bersih' : 'Defisit Kas'}
              </span>
              <p className={`text-sm font-bold mt-0.5 ${isSurplus ? 'text-blue-600 dark:text-blue-400' : 'text-amber-600 dark:text-amber-400'}`}>
                {formatRupiah(netCashflow)}
              </p>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">Rate: {savingsRate}%</span>
            </div>

            <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <span className="text-[10px] uppercase font-bold text-slate-600 dark:text-slate-300">Total Transaksi</span>
              <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{filteredTxs.length} Catatan</p>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">Siap Cetak PDF</span>
            </div>
          </div>

          {/* Section Kesimpulan Cerdas / Financial Assessment Included */}
          <div className="p-4 rounded-2xl bg-slate-950 text-slate-200 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-emerald-400 font-bold text-xs">
                <Sparkles className="w-4 h-4" />
                <span>Kesimpulan Finansial Otomatis (Termasuk dalam PDF)</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                {isSurplus ? (isHealthySavings ? 'Sangat Sehat' : 'Cukup Baik') : 'Perlu Evaluasi'}
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {filteredTxs.length === 0 ? (
                'Belum ada mutasi transaksi pada periode ini.'
              ) : isSurplus ? (
                `Periode ${formattedPeriode} mencatatkan surplus kas sebesar ${formatRupiah(netCashflow)} (${savingsRate}% dari pemasukan). ${
                  categoryExpenses.length > 0
                    ? `Kategori pengeluaran terbesar adalah "${categoryExpenses[0].name}" (${formatRupiah(categoryExpenses[0].value)}).`
                    : ''
                }`
              ) : (
                `Periode ${formattedPeriode} mengalami defisit sebesar ${formatRupiah(Math.abs(netCashflow))}. Disarankan untuk mengevaluasi pos belanja terbesar Anda.`
              )}
            </p>

            {categoryExpenses.length > 0 && (
              <div className="pt-2 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-3 gap-2">
                {categoryExpenses.slice(0, 3).map((cat) => (
                  <div key={cat.name} className="flex items-center space-x-1.5 text-[11px]">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                    <span className="text-slate-300 truncate">{cat.name}:</span>
                    <span className="font-bold text-white">{cat.percentage}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* PDF Preview Notice */}
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 flex items-start space-x-2.5 text-xs text-emerald-900 dark:text-emerald-300">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">Struktur Berkas PDF yang Akan Diunduh:</p>
              <ul className="list-disc list-inside space-y-0.5 text-[11px] text-emerald-800 dark:text-emerald-400">
                <li>Header resmi berkas SaveMoney Pro & metadata tanggal cetak</li>
                <li>4 Kartu metrik arus kas (Pemasukan, Belanja, Surplus, Saldo)</li>
                <li>Paragraf kesimpulan cerdas dan evaluasi rasio tabungan</li>
                <li><strong>Diagram Donut Distribusi Kategori</strong> & <strong>Diagram Batang Komposisi Arus Kas</strong></li>
                <li>Tabel riwayat seluruh mutasi transaksi lengkap dengan format rapi dan nomor urut</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() =>
              exportToCSV(filteredTxs, {
                title: `Laporan Keuangan ${formattedPeriode}`,
                filenamePrefix: `SaveMoney_Laporan_${selectedMonthYear}`,
                includeSummarySections: true,
              })
            }
            className="inline-flex items-center space-x-2 px-3.5 py-2.5 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Versi CSV / Excel</span>
          </button>

          <div className="flex items-center space-x-2 ml-auto">
            <button
              onClick={() => setIsPdfModalOpen(false)}
              className="px-4 py-2.5 bg-transparent hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              Batal
            </button>

            <button
              onClick={handleDownloadPDF}
              disabled={isGenerating}
              className="inline-flex items-center space-x-2 px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 active:from-emerald-800 active:to-teal-900 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-700/20 transition cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>{isGenerating ? 'Menyiapkan PDF...' : `Unduh PDF (${formattedPeriode})`}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
