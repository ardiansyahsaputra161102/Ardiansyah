import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import {
  PieChart,
  Plus,
  Copy,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Calendar,
  X,
  Trash2,
} from 'lucide-react';
import {
  formatRupiah,
  formatCompactRupiah,
  getMonthNameIndo,
} from '../../utils/formatters';
import { CATEGORIES } from '../../data/initialData';

export const BudgetsView: React.FC = () => {
  const {
    budgets,
    setBudget,
    deleteBudget,
    copyLastMonthBudgets,
    transactions,
    currentMonthYear,
    setCurrentMonthYear,
    openConfirmDialog,
  } = useApp();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(CATEGORIES.expense[0].name);
  const [limitAmount, setLimitAmount] = useState('');
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  // Parse current selected month and year
  const [currentYear, currentMonth] = currentMonthYear.split('-').map(Number);
  const currentMonthName = getMonthNameIndo(currentMonth - 1);

  // Month navigation
  const handlePrevMonth = () => {
    const d = new Date(currentYear, currentMonth - 2, 1);
    const newMY = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    setCurrentMonthYear(newMY);
  };

  const handleNextMonth = () => {
    const d = new Date(currentYear, currentMonth, 1);
    const newMY = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    setCurrentMonthYear(newMY);
  };

  // Filter budgets for the active month
  const activeBudgets = useMemo(() => {
    return budgets.filter(b => b.monthYear === currentMonthYear);
  }, [budgets, currentMonthYear]);

  // Calculate actual spending per category in this month
  const monthlyExpenses = useMemo(() => {
    const map = new Map<string, number>();
    transactions
      .filter(t => t.type === 'expense' && t.date.startsWith(currentMonthYear))
      .forEach(t => {
        map.set(t.category, (map.get(t.category) || 0) + t.amount);
      });
    return map;
  }, [transactions, currentMonthYear]);

  // Overall budget metrics
  const totalBudgetLimit = activeBudgets.reduce((sum, b) => sum + b.monthlyLimit, 0);
  const totalBudgetSpent = activeBudgets.reduce(
    (sum, b) => sum + (monthlyExpenses.get(b.category) || 0),
    0
  );
  const overallPercentage = totalBudgetLimit > 0 ? Math.round((totalBudgetSpent / totalBudgetLimit) * 100) : 0;

  const handleCopyLastMonth = () => {
    const copied = copyLastMonthBudgets(currentMonthYear);
    if (copied > 0) {
      setCopyFeedback(`Berhasil menyalin ${copied} anggaran dari bulan sebelumnya!`);
    } else {
      setCopyFeedback('Tidak ada anggaran bulan lalu yang dapat disalin.');
    }
    setTimeout(() => setCopyFeedback(null), 4000);
  };

  const handleOpenAddModal = (catName?: string, currentLim?: number) => {
    setSelectedCategory(catName || CATEGORIES.expense[0].name);
    setLimitAmount(currentLim ? String(currentLim) : '');
    setIsModalOpen(true);
  };

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(limitAmount);
    if (!num || num <= 0) return;

    const catObj = CATEGORIES.expense.find(c => c.name === selectedCategory);
    setBudget(selectedCategory, num, currentMonthYear, catObj?.color || '#f97316');
    setIsModalOpen(false);
    setLimitAmount('');
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <PieChart className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">
              Anggaran & Peringatan Dini
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Pantau limit pengeluaran bulanan per kategori dengan 3 tingkat status peringatan otomatis.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {/* Month Switcher */}
          <div className="flex items-center space-x-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-1 shadow-xs">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs"
            >
              ◀
            </button>
            <span className="text-xs font-bold px-2 text-slate-800 dark:text-slate-200">
              {currentMonthName} {currentYear}
            </span>
            <button
              onClick={handleNextMonth}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs"
            >
              ▶
            </button>
          </div>

          <button
            onClick={handleCopyLastMonth}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition cursor-pointer"
            title="Salin Anggaran Bulan Lalu"
          >
            <Copy className="w-4 h-4" />
            <span className="hidden sm:inline">Salin Bulan Lalu</span>
          </button>

          <button
            onClick={() => handleOpenAddModal()}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs transition cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Set Anggaran</span>
          </button>
        </div>
      </div>

      {copyFeedback && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold animate-in fade-in flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{copyFeedback}</span>
        </div>
      )}

      {/* Overall Monthly Budget Progress Card */}
      <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 text-white border border-slate-700/60 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Total Realisasi Anggaran • {currentMonthName} {currentYear}
            </span>
            <div className="flex items-baseline space-x-3 mt-1">
              <h2 className="text-3xl font-extrabold font-mono text-white">
                {formatRupiah(totalBudgetSpent)}
              </h2>
              <span className="text-slate-400 text-sm font-mono">
                / Limit: {formatRupiah(totalBudgetLimit)}
              </span>
            </div>
          </div>

          {/* Status badge */}
          <div className="flex items-center space-x-2">
            {overallPercentage > 100 ? (
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold">
                <AlertCircle className="w-4 h-4" />
                <span>OVERBUDGET ({overallPercentage}%)</span>
              </span>
            ) : overallPercentage >= 80 ? (
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold">
                <AlertTriangle className="w-4 h-4" />
                <span>PERINGATAN ({overallPercentage}%)</span>
              </span>
            ) : (
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>AMAN ({overallPercentage}%)</span>
              </span>
            )}
          </div>
        </div>

        {/* Master Progress Bar */}
        <div className="w-full h-3.5 bg-slate-700/80 rounded-full overflow-hidden p-0.5 border border-slate-600/50">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              overallPercentage > 100
                ? 'bg-rose-500'
                : overallPercentage >= 80
                ? 'bg-amber-400'
                : 'bg-emerald-400'
            }`}
            style={{ width: `${Math.min(100, overallPercentage)}%` }}
          />
        </div>

        <div className="flex justify-between text-xs text-slate-400 font-mono mt-2">
          <span>Terpakai {overallPercentage}%</span>
          <span>
            {totalBudgetLimit >= totalBudgetSpent
              ? `Sisa Limit: ${formatRupiah(totalBudgetLimit - totalBudgetSpent)}`
              : `Kelebihan: +${formatRupiah(totalBudgetSpent - totalBudgetLimit)}`}
          </span>
        </div>
      </div>

      {/* 3 Status Info Legend */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50 flex items-center space-x-2 text-xs">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
          <span className="text-emerald-800 dark:text-emerald-300 font-medium">
            🟢 Aman: Realisasi &lt; 80% dari limit
          </span>
        </div>
        <div className="p-3 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 flex items-center space-x-2 text-xs">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
          <span className="text-amber-800 dark:text-amber-300 font-medium">
            🟡 Peringatan: Realisasi 80% - 100%
          </span>
        </div>
        <div className="p-3 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 flex items-center space-x-2 text-xs">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
          <span className="text-rose-800 dark:text-rose-300 font-medium">
            🔴 Overbudget: Realisasi &gt; 100% (Bahaya)
          </span>
        </div>
      </div>

      {/* Budget Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {activeBudgets.map(budget => {
          const spent = monthlyExpenses.get(budget.category) || 0;
          const percent = budget.monthlyLimit > 0 ? Math.round((spent / budget.monthlyLimit) * 100) : 0;
          const remaining = budget.monthlyLimit - spent;
          const isOver = percent > 100;
          const isWarning = percent >= 80 && percent <= 100;

          return (
            <div
              key={budget.id}
              className={`relative rounded-2xl bg-white dark:bg-slate-900 border p-5 shadow-xs transition-all ${
                isOver
                  ? 'border-rose-300 dark:border-rose-800/80 ring-1 ring-rose-500/20'
                  : isWarning
                  ? 'border-amber-300 dark:border-amber-800/80 ring-1 ring-amber-500/20'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              {/* Card Header */}
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {budget.category}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Limit: <span className="font-mono font-semibold">{formatRupiah(budget.monthlyLimit)}</span>
                  </p>
                </div>

                {/* Status indicator badge */}
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    isOver
                      ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                      : isWarning
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                      : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                  }`}
                >
                  {percent}% {isOver ? '🔴' : isWarning ? '🟡' : '🟢'}
                </span>
              </div>

              {/* Progress Bar */}
              <div className="mt-4">
                <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isOver ? 'bg-rose-500' : isWarning ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, percent)}%` }}
                  />
                </div>
              </div>

              {/* Realization breakdown */}
              <div className="mt-3 flex justify-between items-center text-xs font-mono">
                <div>
                  <p className="text-[10px] text-slate-400">Realisasi</p>
                  <p className="font-bold text-slate-800 dark:text-slate-200">{formatRupiah(spent)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-slate-400">{isOver ? 'Kelebihan' : 'Sisa'}</p>
                  <p
                    className={`font-bold ${
                      isOver ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {isOver ? `+${formatRupiah(Math.abs(remaining))}` : formatRupiah(remaining)}
                  </p>
                </div>
              </div>

              {/* Actions Footer */}
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs">
                <button
                  onClick={() => handleOpenAddModal(budget.category, budget.monthlyLimit)}
                  className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  Sesuaikan Limit
                </button>
                <button
                  onClick={() => {
                    openConfirmDialog({
                      title: 'Hapus Anggaran',
                      message: `Hapus anggaran untuk kategori ${budget.category}?`,
                      confirmLabel: 'Ya, Hapus',
                      variant: 'danger',
                      onConfirm: () => deleteBudget(budget.id),
                    });
                  }}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {activeBudgets.length === 0 && (
        <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          <Calendar className="w-10 h-10 text-slate-400 mx-auto mb-2 opacity-60" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
            Belum ada anggaran untuk {currentMonthName} {currentYear}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            Atur batas pengeluaran untuk mencegah pemborosan atau salin konfigurasi dari bulan lalu.
          </p>
          <div className="mt-4 flex justify-center space-x-3">
            <button
              onClick={handleCopyLastMonth}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
            >
              Salin Bulan Lalu
            </button>
            <button
              onClick={() => handleOpenAddModal()}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-600 text-white"
            >
              + Set Anggaran Baru
            </button>
          </div>
        </div>
      )}

      {/* Set Budget Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
                Set Anggaran Kategori ({currentMonthName} {currentYear})
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBudget} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Kategori Pengeluaran
                </label>
                <select
                  value={selectedCategory}
                  onChange={e => setSelectedCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-xs"
                >
                  {CATEGORIES.expense.map(c => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Batas Maksimal Pengeluaran (Rupiah)
                </label>
                <input
                  type="number"
                  value={limitAmount}
                  onChange={e => setLimitAmount(e.target.value)}
                  placeholder="Contoh: 3000000"
                  min="1000"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-base font-bold font-mono"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs"
                >
                  Simpan Anggaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
