import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { RecurringBill, RecurringFrequency } from '../../types';
import {
  Repeat,
  Plus,
  CheckCircle2,
  Calendar,
  Wallet,
  Trash2,
  Edit2,
  X,
  AlertCircle,
  Clock,
  Check,
} from 'lucide-react';
import {
  formatRupiah,
  formatDateIndo,
  getDaysRemaining,
} from '../../utils/formatters';
import { CategoryIcon } from '../common/CategoryIcon';
import { CATEGORIES } from '../../data/initialData';

export const RecurringBillsView: React.FC = () => {
  const {
    recurringBills,
    wallets,
    addRecurringBill,
    updateRecurringBill,
    deleteRecurringBill,
    payRecurringBill,
    openConfirmDialog,
  } = useApp();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<RecurringBill | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'due' | 'active'>('all');

  // Form State
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [category, setCategory] = useState(CATEGORIES.expense[0].name);
  const [walletId, setWalletId] = useState(wallets[0]?.id || '');
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [nextDueDate, setNextDueDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');

  const todayStr = new Date().toISOString().split('T')[0];

  const handleOpenAdd = () => {
    setEditingBill(null);
    setName('');
    setAmount('');
    setType('expense');
    setCategory(CATEGORIES.expense[0].name);
    setWalletId(wallets[0]?.id || '');
    setFrequency('monthly');
    setNextDueDate(new Date().toISOString().split('T')[0]);
    setNotes('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (bill: RecurringBill) => {
    setEditingBill(bill);
    setName(bill.name);
    setAmount(bill.amount.toString());
    setType(bill.type);
    setCategory(bill.category);
    setWalletId(bill.walletId);
    setFrequency(bill.frequency);
    setNextDueDate(bill.nextDueDate);
    setNotes(bill.notes || '');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (!name || isNaN(numAmount) || numAmount <= 0) return;

    if (editingBill) {
      updateRecurringBill(editingBill.id, {
        name,
        amount: numAmount,
        type,
        category,
        walletId,
        frequency,
        nextDueDate,
        notes,
      });
    } else {
      addRecurringBill({
        name,
        amount: numAmount,
        type,
        category,
        walletId,
        frequency,
        nextDueDate,
        isActive: true,
        notes,
      });
    }

    setIsModalOpen(false);
  };

  const handlePay = (billId: string, billName: string) => {
    openConfirmDialog({
      title: 'Konfirmasi Pembayaran',
      message: `Konfirmasi pembayaran "${billName}"? Transaksi akan otomatis dicatat dan tanggal jatuh tempo berikutnya diperbarui.`,
      confirmLabel: 'Bayar Sekarang',
      variant: 'primary',
      onConfirm: () => {
        payRecurringBill(billId);
      },
    });
  };

  // Filtered list
  const filteredBills = recurringBills.filter(bill => {
    if (filterType === 'due') {
      return bill.isActive && bill.nextDueDate <= todayStr;
    }
    if (filterType === 'active') {
      return bill.isActive;
    }
    return true;
  });

  const totalMonthlyCommitment = recurringBills
    .filter(b => b.isActive && b.type === 'expense')
    .reduce((sum, b) => {
      if (b.frequency === 'monthly') return sum + b.amount;
      if (b.frequency === 'weekly') return sum + b.amount * 4;
      if (b.frequency === 'daily') return sum + b.amount * 30;
      if (b.frequency === 'yearly') return sum + Math.round(b.amount / 12);
      return sum + b.amount;
    }, 0);

  const dueCount = recurringBills.filter(b => b.isActive && b.nextDueDate <= todayStr).length;

  const frequencyLabels: Record<RecurringFrequency, string> = {
    daily: 'Harian',
    weekly: 'Mingguan',
    monthly: 'Bulanan',
    yearly: 'Tahunan',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-slate-900 dark:text-white">
            Tagihan & Langganan Rutin
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Kelola tagihan berulang seperti langganan streaming, listrik, internet, cicilan, dan gaji rutin.
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center space-x-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-xl text-sm font-semibold shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Tambah Tagihan Rutin</span>
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center space-x-3 text-slate-500 dark:text-slate-400 text-xs font-medium mb-2">
            <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
              <Repeat className="w-4 h-4" />
            </div>
            <span>Estimasi Beban Bulanan</span>
          </div>
          <p className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
            {formatRupiah(totalMonthlyCommitment)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Total dari {recurringBills.filter(b => b.isActive && b.type === 'expense').length} tagihan pengeluaran aktif
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center space-x-3 text-slate-500 dark:text-slate-400 text-xs font-medium mb-2">
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <Clock className="w-4 h-4" />
            </div>
            <span>Jatuh Tempo & Tertunda</span>
          </div>
          <p className={`text-2xl font-bold font-mono ${dueCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>
            {dueCount} Tagihan
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {dueCount > 0 ? 'Segera lakukan pelunasan untuk menghindari denda' : 'Semua tagihan lunas & teratur'}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center space-x-3 text-slate-500 dark:text-slate-400 text-xs font-medium mb-2">
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <span>Total Layanan Terdaftar</span>
          </div>
          <p className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
            {recurringBills.length} Tagihan
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {recurringBills.filter(b => b.isActive).length} aktif, {recurringBills.filter(b => !b.isActive).length} nonaktif
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setFilterType('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
            filterType === 'all'
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
          }`}
        >
          Semua ({recurringBills.length})
        </button>
        <button
          onClick={() => setFilterType('due')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center space-x-1.5 ${
            filterType === 'due'
              ? 'bg-rose-600 text-white'
              : 'text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40'
          }`}
        >
          <span>Jatuh Tempo Hari Ini</span>
          {dueCount > 0 && (
            <span className="px-1.5 py-0.2 text-[10px] bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200 rounded-full font-bold">
              {dueCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setFilterType('active')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
            filterType === 'active'
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
          }`}
        >
          Hanya Aktif ({recurringBills.filter(b => b.isActive).length})
        </button>
      </div>

      {/* List of Recurring Bills */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredBills.length === 0 ? (
          <div className="col-span-full text-center py-12 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8">
            <Repeat className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
              Tidak ada tagihan rutin yang ditemukan
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1">
              Catat pengeluaran atau pemasukan berkala Anda untuk menjaga perencanaan keuangan tetap rapi.
            </p>
          </div>
        ) : (
          filteredBills.map(bill => {
            const wallet = wallets.find(w => w.id === bill.walletId);
            const remaining = getDaysRemaining(bill.nextDueDate);
            const isDueOrOverdue = bill.isActive && bill.nextDueDate <= todayStr;

            return (
              <div
                key={bill.id}
                className={`p-5 rounded-2xl bg-white dark:bg-slate-900 border transition-all ${
                  isDueOrOverdue
                    ? 'border-rose-300 dark:border-rose-900/60 shadow-sm bg-rose-50/20 dark:bg-rose-950/10'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <CategoryIcon categoryName={bill.category} size="md" />
                    <div>
                      <div className="flex items-center space-x-2">
                        <h3 className="font-semibold text-slate-900 dark:text-white text-base">
                          {bill.name}
                        </h3>
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                          {frequencyLabels[bill.frequency]}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {bill.category} • {wallet?.name || 'Dompet'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => handleOpenEdit(bill)}
                      className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                      title="Edit Tagihan"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        openConfirmDialog({
                          title: 'Hapus Tagihan Rutin',
                          message: `Hapus tagihan rutin "${bill.name}"?`,
                          confirmLabel: 'Ya, Hapus',
                          variant: 'danger',
                          onConfirm: () => deleteRecurringBill(bill.id),
                        });
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 transition"
                      title="Hapus Tagihan"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">Nominal Tagihan:</span>
                    <p className={`text-lg font-bold font-mono ${bill.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-white'}`}>
                      {bill.type === 'income' ? '+ ' : '- '}{formatRupiah(bill.amount)}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-xs text-slate-500 dark:text-slate-400">Jatuh Tempo:</span>
                    <div className="flex items-center justify-end space-x-1.5 mt-0.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {formatDateIndo(bill.nextDueDate)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Status and Action button */}
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center space-x-1.5">
                    {isDueOrOverdue ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
                        <AlertCircle className="w-3 h-3 mr-1" /> {remaining.label}
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        <Clock className="w-3 h-3 mr-1 text-slate-400" /> {remaining.label}
                      </span>
                    )}
                    {bill.lastPaidDate && (
                      <span className="text-[11px] text-slate-400 dark:text-slate-500">
                        Terakhir dibayar: {formatDateIndo(bill.lastPaidDate)}
                      </span>
                    )}
                  </div>

                  {bill.isActive && (
                    <button
                      onClick={() => handlePay(bill.id, bill.name)}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-lg text-xs font-semibold shadow-xs transition cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                      <span>Bayar Sekarang</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal Add / Edit Recurring Bill */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white">
                {editingBill ? 'Edit Tagihan Rutin' : 'Tambah Tagihan Rutin Baru'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {/* Type Switcher */}
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setType('expense');
                    setCategory(CATEGORIES.expense[0].name);
                  }}
                  className={`py-2 text-xs font-semibold rounded-lg transition ${
                    type === 'expense'
                      ? 'bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Pengeluaran Rutin
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setType('income');
                    setCategory(CATEGORIES.income[0].name);
                  }}
                  className={`py-2 text-xs font-semibold rounded-lg transition ${
                    type === 'income'
                      ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Pemasukan Rutin
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Layanan / Tagihan
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Langganan Netflix, Wifi Indihome, BPJS"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nominal (Rp)
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="0"
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Frekuensi Pengulangan
                  </label>
                  <select
                    value={frequency}
                    onChange={e => setFrequency(e.target.value as RecurringFrequency)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="daily">Harian</option>
                    <option value="weekly">Mingguan</option>
                    <option value="monthly">Bulanan</option>
                    <option value="yearly">Tahunan</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kategori
                  </label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {(type === 'income' ? CATEGORIES.income : CATEGORIES.expense).map(cat => (
                      <option key={cat.name} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Dompet / Rekening Terkait
                  </label>
                  <select
                    value={walletId}
                    onChange={e => setWalletId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {wallets.map(w => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({formatRupiah(w.balance)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tanggal Jatuh Tempo Berikutnya
                </label>
                <input
                  type="date"
                  required
                  value={nextDueDate}
                  onChange={e => setNextDueDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Catatan / Keterangan (Opsional)
                </label>
                <input
                  type="text"
                  placeholder="Nomor ID pelanggan atau catatan paket"
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="pt-4 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-xl text-sm font-semibold shadow-md shadow-emerald-600/20 transition cursor-pointer"
                >
                  {editingBill ? 'Simpan Perubahan' : 'Tambah Tagihan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
