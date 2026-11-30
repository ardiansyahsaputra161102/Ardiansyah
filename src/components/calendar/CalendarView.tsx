import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRightLeft,
  TrendingUp,
  TrendingDown,
  X,
} from 'lucide-react';
import {
  formatRupiah,
  formatCompactRupiah,
  getMonthNameIndo,
  formatFullDateIndo,
} from '../../utils/formatters';

export const CalendarView: React.FC = () => {
  const { transactions, wallets, setIsTxModalOpen, setEditingTx } = useApp();

  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-indexed
  const monthName = getMonthNameIndo(month);

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Group transactions by date for the active month
  const currentMonthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  
  const dailySummary = useMemo(() => {
    const map = new Map<string, { income: number; expense: number; count: number }>();
    transactions
      .filter(t => t.date.startsWith(currentMonthPrefix))
      .forEach(t => {
        const current = map.get(t.date) || { income: 0, expense: 0, count: 0 };
        if (t.type === 'income') current.income += t.amount;
        if (t.type === 'expense') current.expense += t.amount;
        current.count += 1;
        map.set(t.date, current);
      });
    return map;
  }, [transactions, currentMonthPrefix]);

  // Calendar Grid Calculation (Monday to Sunday)
  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    // Monday-based day of week (0: Mon, 1: Tue, ... 6: Sun)
    let startDayOfWeek = firstDay.getDay() - 1;
    if (startDayOfWeek === -1) startDayOfWeek = 6;

    const daysInMonth = lastDay.getDate();
    const days: Array<{
      dateStr: string;
      dayNumber: number;
      isCurrentMonth: boolean;
      isToday: boolean;
    }> = [];

    // Previous month padding
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const pDay = prevMonthLastDay - i;
      const pMonth = month === 0 ? 12 : month;
      const pYear = month === 0 ? year - 1 : year;
      const dStr = `${pYear}-${String(pMonth).padStart(2, '0')}-${String(pDay).padStart(2, '0')}`;
      days.push({
        dateStr: dStr,
        dayNumber: pDay,
        isCurrentMonth: false,
        isToday: false,
      });
    }

    // Current month days
    const todayStr = new Date().toISOString().split('T')[0];
    for (let d = 1; d <= daysInMonth; d++) {
      const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({
        dateStr: dStr,
        dayNumber: d,
        isCurrentMonth: true,
        isToday: dStr === todayStr,
      });
    }

    // Next month padding to complete rows
    const remainingSlots = (7 - (days.length % 7)) % 7;
    for (let n = 1; n <= remainingSlots; n++) {
      const nMonth = month === 11 ? 1 : month + 2;
      const nYear = month === 11 ? year + 1 : year;
      const dStr = `${nYear}-${String(nMonth).padStart(2, '0')}-${String(n).padStart(2, '0')}`;
      days.push({
        dateStr: dStr,
        dayNumber: n,
        isCurrentMonth: false,
        isToday: false,
      });
    }

    return days;
  }, [year, month]);

  // Selected date transactions
  const selectedDateTransactions = useMemo(() => {
    return transactions.filter(t => t.date === selectedDateStr);
  }, [transactions, selectedDateStr]);

  const selectedDateIncome = selectedDateTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const selectedDateExpense = selectedDateTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const walletMap = useMemo(() => new Map(wallets.map(w => [w.id, w.name])), [wallets]);

  const DAY_HEADERS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <CalendarDays className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">
              Kalender Finansial
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Visualisasi kalender arus kas harian pemasukan dan pengeluaran.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {/* Navigation Controls */}
          <div className="flex items-center space-x-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-1 shadow-xs">
            <button
              onClick={prevMonth}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold px-3 text-slate-800 dark:text-slate-200 min-w-[120px] text-center">
              {monthName} {year}
            </span>
            <button
              onClick={nextMonth}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => {
              const now = new Date();
              setCurrentDate(now);
              setSelectedDateStr(now.toISOString().split('T')[0]);
            }}
            className="px-3 py-2 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
          >
            Hari Ini
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar Grid Section */}
        <div className="lg:col-span-2 p-4 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          {/* Day Headers (Sen - Min) */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2 text-center">
            {DAY_HEADERS.map((day, idx) => (
              <div
                key={day}
                className={`text-xs font-bold py-2 ${
                  idx >= 5 ? 'text-rose-500 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {day}
              </div>
            ))}
          </div>

          {/* Day Cells */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {calendarDays.map((cell, idx) => {
              const summary = dailySummary.get(cell.dateStr);
              const isSelected = selectedDateStr === cell.dateStr;

              return (
                <div
                  key={`${cell.dateStr}-${idx}`}
                  onClick={() => setSelectedDateStr(cell.dateStr)}
                  className={`min-h-[70px] sm:min-h-[85px] p-1.5 sm:p-2 rounded-xl border flex flex-col justify-between transition-all cursor-pointer ${
                    isSelected
                      ? 'border-emerald-500 ring-2 ring-emerald-500/30 bg-emerald-50/30 dark:bg-emerald-950/30'
                      : cell.isCurrentMonth
                      ? 'border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900/50'
                      : 'border-transparent opacity-40 bg-slate-50/50 dark:bg-slate-950/30'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-semibold w-5 h-5 flex items-center justify-center rounded-full ${
                        cell.isToday
                          ? 'bg-emerald-600 text-white font-bold'
                          : isSelected
                          ? 'text-emerald-700 dark:text-emerald-300 font-bold'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {cell.dayNumber}
                    </span>
                  </div>

                  {/* Badges for Income & Expense on this day */}
                  <div className="space-y-1 mt-1">
                    {summary && summary.income > 0 && (
                      <div className="text-[9px] sm:text-[10px] px-1 sm:px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950/90 dark:text-emerald-300 font-mono font-semibold truncate">
                        +{formatCompactRupiah(summary.income)}
                      </div>
                    )}
                    {summary && summary.expense > 0 && (
                      <div className="text-[9px] sm:text-[10px] px-1 sm:px-1.5 py-0.5 rounded-md bg-rose-100 text-rose-800 dark:bg-rose-950/90 dark:text-rose-300 font-mono font-semibold truncate">
                        -{formatCompactRupiah(summary.expense)}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Date Transaction Drawer / Inspector */}
        <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col">
          <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Detail Transaksi Tanggal
              </span>
              <h2 className="text-base font-bold font-display text-slate-900 dark:text-white mt-0.5">
                {formatFullDateIndo(selectedDateStr)}
              </h2>
            </div>
            <button
              onClick={() => {
                setEditingTx(null);
                setIsTxModalOpen(true);
              }}
              className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition"
              title="Catat Transaksi pada tanggal ini"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Day Metrics */}
          <div className="grid grid-cols-2 gap-2 my-4">
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50">
              <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-medium">Pemasukan</span>
              <p className="text-xs sm:text-sm font-bold font-mono text-emerald-700 dark:text-emerald-300 mt-0.5">
                +{formatRupiah(selectedDateIncome)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50">
              <span className="text-[10px] text-rose-700 dark:text-rose-300 font-medium">Pengeluaran</span>
              <p className="text-xs sm:text-sm font-bold font-mono text-rose-700 dark:text-rose-300 mt-0.5">
                -{formatRupiah(selectedDateExpense)}
              </p>
            </div>
          </div>

          {/* Transactions on Selected Date */}
          <div className="flex-1 overflow-y-auto space-y-2 max-h-80 pr-1">
            {selectedDateTransactions.length > 0 ? (
              selectedDateTransactions.map(tx => {
                const isIncome = tx.type === 'income';
                const isTransfer = tx.type === 'transfer';
                return (
                  <div
                    key={tx.id}
                    onClick={() => {
                      setEditingTx(tx);
                      setIsTxModalOpen(true);
                    }}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                  >
                    <div className="flex items-center space-x-2.5">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                          isIncome
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : isTransfer
                            ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                            : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                        }`}
                      >
                        {isIncome ? (
                          <ArrowDownLeft className="w-3.5 h-3.5" />
                        ) : isTransfer ? (
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        )}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">
                          {tx.category}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          {walletMap.get(tx.walletId) || 'Dompet'} {tx.notes && `• ${tx.notes}`}
                        </p>
                      </div>
                    </div>

                    <p
                      className={`text-xs font-bold font-mono ${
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
                );
              })
            ) : (
              <div className="py-8 text-center text-xs text-slate-400">
                Tidak ada transaksi pada tanggal ini.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
