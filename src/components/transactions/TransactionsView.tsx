import React, { useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import {
  ArrowLeftRight,
  ArrowRightLeft,
  Plus,
  Search,
  Download,
  Filter,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  TrendingDown,
  Calendar,
  X,
  FileText,
  Upload,
} from 'lucide-react';
import { formatRupiah, formatDateIndo } from '../../utils/formatters';
import { CATEGORIES } from '../../data/initialData';

export const TransactionsView: React.FC = () => {
  const {
    transactions,
    wallets,
    filters,
    setFilters,
    setIsTxModalOpen,
    setEditingTx,
    exportToCSV,
    setIsPdfModalOpen,
    setIsBankImportModalOpen,
    setBankImportTargetWalletId,
  } = useApp();

  const walletMap = useMemo(() => new Map(wallets.map(w => [w.id, w.name])), [wallets]);

  // All unique categories
  const allCategories = useMemo(() => {
    const set = new Set<string>();
    CATEGORIES.income.forEach(c => set.add(c.name));
    CATEGORIES.expense.forEach(c => set.add(c.name));
    set.add('Transfer Antar Dompet');
    return Array.from(set);
  }, []);

  // Filtered transactions
  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      // Search
      if (filters.search) {
        const query = filters.search.toLowerCase();
        const matchCategory = t.category.toLowerCase().includes(query);
        const matchNotes = (t.notes || '').toLowerCase().includes(query);
        const matchAmount = String(t.amount).includes(query);
        if (!matchCategory && !matchNotes && !matchAmount) return false;
      }

      // Type
      if (filters.type !== 'all' && t.type !== filters.type) {
        return false;
      }

      // Wallet
      if (filters.walletId !== 'all') {
        if (t.walletId !== filters.walletId && t.toWalletId !== filters.walletId) {
          return false;
        }
      }

      // Category
      if (filters.category !== 'all' && t.category !== filters.category) {
        return false;
      }

      // Start Date
      if (filters.startDate && t.date < filters.startDate) {
        return false;
      }

      // End Date
      if (filters.endDate && t.date > filters.endDate) {
        return false;
      }

      return true;
    }).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [transactions, filters]);

  // Filtered totals
  const totalFilteredIncome = filteredTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalFilteredExpense = filteredTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const netFiltered = totalFilteredIncome - totalFilteredExpense;

  const handleResetFilters = () => {
    setFilters({
      search: '',
      type: 'all',
      walletId: 'all',
      category: 'all',
      startDate: '',
      endDate: '',
    });
  };

  const hasActiveFilters =
    filters.search ||
    filters.type !== 'all' ||
    filters.walletId !== 'all' ||
    filters.category !== 'all' ||
    filters.startDate ||
    filters.endDate;

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <ArrowLeftRight className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">
              Riwayat Transaksi
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Daftar lengkap seluruh mutasi pemasukan, pengeluaran, dan transfer antar dompet.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setBankImportTargetWalletId(null);
              setIsBankImportModalOpen(true);
            }}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/80 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 transition cursor-pointer"
            title="Import Mutasi Rekening Bank (BCA, Mandiri, BRI, dll.)"
          >
            <Upload className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>Tarik Mutasi Bank</span>
          </button>

          <button
            onClick={() => setIsPdfModalOpen(true)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 transition cursor-pointer"
            title="Buka Generator Laporan PDF & Diagram Finansial Bulanan"
          >
            <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Laporan PDF</span>
          </button>

          <button
            onClick={() =>
              exportToCSV(filteredTransactions, {
                title: `Laporan Riwayat Transaksi (${filteredTransactions.length} Transaksi Terpilih)`,
                filenamePrefix: 'SaveMoney_Laporan_Transaksi_Tersaring',
                includeSummarySections: true,
              })
            }
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition cursor-pointer"
            title="Ekspor Seluruh Data Transaksi Terpilih ke Format CSV / Excel yang Rapi"
          >
            <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Ekspor CSV ({filteredTransactions.length})</span>
          </button>

          <button
            onClick={() => {
              setEditingTx(null);
              setIsTxModalOpen(true);
            }}
            className="inline-flex items-center space-x-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs transition cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Catat Transaksi</span>
          </button>
        </div>
      </div>

      {/* Filtered Metrics Mini Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center space-x-2 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
            <TrendingUp className="w-4 h-4" />
            <span>Total Pemasukan (Terfilter)</span>
          </div>
          <p className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
            +{formatRupiah(totalFilteredIncome)}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center space-x-2 text-rose-600 dark:text-rose-400 text-xs font-semibold">
            <TrendingDown className="w-4 h-4" />
            <span>Total Pengeluaran (Terfilter)</span>
          </div>
          <p className="text-xl font-bold font-mono text-rose-600 dark:text-rose-400 mt-1">
            -{formatRupiah(totalFilteredExpense)}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center space-x-2 text-slate-600 dark:text-slate-400 text-xs font-semibold">
            <Calendar className="w-4 h-4" />
            <span>Selisih Bersih (Net Cashflow)</span>
          </div>
          <p
            className={`text-xl font-bold font-mono mt-1 ${
              netFiltered >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {netFiltered >= 0 ? '+' : ''}
            {formatRupiah(netFiltered)}
          </p>
        </div>
      </div>

      {/* Advanced Filter Box */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Filter className="w-3.5 h-3.5" />
            <span>Filter & Pencarian</span>
          </div>
          {hasActiveFilters && (
            <button
              onClick={handleResetFilters}
              className="text-xs text-rose-600 dark:text-rose-400 font-semibold hover:underline flex items-center"
            >
              <X className="w-3.5 h-3.5 mr-0.5" /> Reset Filter
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search bar */}
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Cari kategori, catatan, nominal..."
              value={filters.search}
              onChange={e => setFilters(prev => ({ ...prev, search: e.target.value }))}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white"
            />
          </div>

          {/* Type dropdown */}
          <div>
            <select
              value={filters.type}
              onChange={e => setFilters(prev => ({ ...prev, type: e.target.value as any }))}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white"
            >
              <option value="all">Semua Tipe</option>
              <option value="income">Pemasukan</option>
              <option value="expense">Pengeluaran</option>
              <option value="transfer">Transfer</option>
            </select>
          </div>

          {/* Wallet dropdown */}
          <div>
            <select
              value={filters.walletId}
              onChange={e => setFilters(prev => ({ ...prev, walletId: e.target.value }))}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white"
            >
              <option value="all">Semua Dompet</option>
              {wallets.map(w => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          {/* Category dropdown */}
          <div>
            <select
              value={filters.category}
              onChange={e => setFilters(prev => ({ ...prev, category: e.target.value }))}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white"
            >
              <option value="all">Semua Kategori</option>
              {allCategories.map(cat => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Date Range Row */}
        <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-slate-100 dark:border-slate-800 text-xs">
          <span className="text-slate-500 dark:text-slate-400 font-medium">Rentang Tanggal:</span>
          <div className="flex items-center space-x-2">
            <input
              type="date"
              value={filters.startDate}
              onChange={e => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white"
            />
            <span className="text-slate-400">s/d</span>
            <input
              type="date"
              value={filters.endDate}
              onChange={e => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Transaction List */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
            Daftar Transaksi ({filteredTransactions.length})
          </h2>
          <span className="text-xs text-slate-400">Klik item untuk ubah / hapus</span>
        </div>

        {filteredTransactions.length > 0 ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredTransactions.map(tx => {
              const isIncome = tx.type === 'income';
              const isTransfer = tx.type === 'transfer';
              return (
                <div
                  key={tx.id}
                  onClick={() => {
                    setEditingTx(tx);
                    setIsTxModalOpen(true);
                  }}
                  className="py-3.5 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 px-3 rounded-xl transition cursor-pointer"
                >
                  <div className="flex items-center space-x-3.5">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isIncome
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          : isTransfer
                          ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                          : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                      }`}
                    >
                      {isIncome ? (
                        <ArrowDownLeft className="w-5 h-5" />
                      ) : isTransfer ? (
                        <ArrowRightLeft className="w-5 h-5" />
                      ) : (
                        <ArrowUpRight className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {tx.category}
                        </p>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                            isIncome
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : isTransfer
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                              : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                          }`}
                        >
                          {tx.type}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {isTransfer ? (
                          <>
                            {walletMap.get(tx.walletId)} → {walletMap.get(tx.toWalletId || '')}
                          </>
                        ) : (
                          walletMap.get(tx.walletId) || 'Dompet'
                        )}
                        {' • '}
                        {formatDateIndo(tx.date)}
                        {tx.notes && ` • "${tx.notes}"`}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p
                      className={`text-sm sm:text-base font-bold font-mono ${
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
          <div className="text-center py-12">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Tidak ada transaksi yang cocok dengan filter.
            </p>
            <button
              onClick={handleResetFilters}
              className="mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              Reset semua filter
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
