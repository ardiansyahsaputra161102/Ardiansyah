import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { TransactionType } from '../../types';
import { CATEGORIES } from '../../data/initialData';
import {
  X,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRightLeft,
  Calendar,
  Wallet,
  Tag,
  FileText,
  Trash2,
  Check,
} from 'lucide-react';
import { CategoryIcon } from '../common/CategoryIcon';
import { formatRupiah } from '../../utils/formatters';

export const TransactionModal: React.FC = () => {
  const {
    isTxModalOpen,
    setIsTxModalOpen,
    editingTx,
    setEditingTx,
    wallets,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    setActiveTab,
    openConfirmDialog,
  } = useApp();

  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState<string>('');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [category, setCategory] = useState<string>('Makanan & Minuman');
  const [walletId, setWalletId] = useState<string>('');
  const [toWalletId, setToWalletId] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (!isTxModalOpen) return;

    if (editingTx) {
      setType(editingTx.type);
      setAmount(String(editingTx.amount));
      setDate(editingTx.date);
      setCategory(editingTx.category);
      setWalletId(editingTx.walletId);
      setToWalletId(editingTx.toWalletId || (wallets.find(w => w.id !== editingTx.walletId)?.id || ''));
      setNotes(editingTx.notes);
      setError('');
    } else {
      setType('expense');
      setAmount('');
      setDate(new Date().toISOString().split('T')[0]);
      setCategory('Makanan & Minuman');
      setWalletId(wallets[0]?.id || '');
      setToWalletId(wallets[1]?.id || '');
      setNotes('');
      setError('');
    }
    // Only re-initialize when opening modal or switching edited item
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingTx, isTxModalOpen]);

  if (!isTxModalOpen) return null;

  const handleTypeChange = (newType: TransactionType) => {
    setType(newType);
    if (newType === 'expense') {
      setCategory('Makanan & Minuman');
    } else if (newType === 'income') {
      setCategory('Gaji Pokok');
    } else {
      setCategory('Transfer Antar Dompet');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount.replace(/[^0-9]/g, ''));
    if (!numAmount || numAmount <= 0) {
      setError('Nominal harus lebih dari 0');
      return;
    }

    if (!walletId) {
      setError('Pilih dompet sumber');
      return;
    }

    if (type === 'transfer') {
      if (!toWalletId || toWalletId === walletId) {
        setError('Pilih dompet tujuan yang berbeda');
        return;
      }
    }

    if (editingTx) {
      updateTransaction(editingTx.id, {
        type,
        amount: numAmount,
        date,
        category: type === 'transfer' ? 'Transfer Antar Dompet' : category,
        walletId,
        toWalletId: type === 'transfer' ? toWalletId : undefined,
        notes: notes.trim(),
      });
    } else {
      addTransaction({
        type,
        amount: numAmount,
        date,
        category: type === 'transfer' ? 'Transfer Antar Dompet' : category,
        walletId,
        toWalletId: type === 'transfer' ? toWalletId : undefined,
        notes: notes.trim(),
      });
    }

    setIsTxModalOpen(false);
    setEditingTx(null);
  };

  const handleDelete = () => {
    if (editingTx) {
      const txId = editingTx.id;
      openConfirmDialog({
        title: 'Hapus Transaksi',
        message: 'Apakah Anda yakin ingin menghapus transaksi ini? Saldo dompet terkait akan otomatis disesuaikan kembali.',
        confirmLabel: 'Ya, Hapus',
        variant: 'danger',
        onConfirm: () => {
          deleteTransaction(txId);
          setIsTxModalOpen(false);
          setEditingTx(null);
        },
      });
    }
  };

  const currentCategories = type === 'income' ? CATEGORIES.income : CATEGORIES.expense;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">
            {editingTx ? 'Ubah Transaksi' : 'Catat Transaksi Baru'}
          </h2>
          <button
            onClick={() => {
              setIsTxModalOpen(false);
              setEditingTx(null);
            }}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        {wallets.length === 0 && !editingTx ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Belum Ada Dompet / Rekening
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Buat minimal 1 dompet atau rekening bank terlebih dahulu sebelum mencatat transaksi.
              </p>
            </div>
            <div className="flex justify-center space-x-2 pt-1">
              <button
                type="button"
                onClick={() => setIsTxModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsTxModalOpen(false);
                  setActiveTab('wallets');
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition cursor-pointer"
              >
                Buat Dompet Sekarang
              </button>
            </div>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          {/* Transaction Type Segmented Toggle */}
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`flex items-center justify-center space-x-1.5 py-2 rounded-lg text-xs font-semibold transition ${
                type === 'expense'
                  ? 'bg-rose-500 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" />
              <span>Pengeluaran</span>
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`flex items-center justify-center space-x-1.5 py-2 rounded-lg text-xs font-semibold transition ${
                type === 'income'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ArrowDownLeft className="w-4 h-4" />
              <span>Pemasukan</span>
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('transfer')}
              className={`flex items-center justify-center space-x-1.5 py-2 rounded-lg text-xs font-semibold transition ${
                type === 'transfer'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ArrowRightLeft className="w-4 h-4" />
              <span>Transfer</span>
            </button>
          </div>

          {/* Amount Input */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Nominal (Rupiah)
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-base font-bold text-slate-400 dark:text-slate-500">
                Rp
              </span>
              <input
                type="number"
                value={amount}
                onChange={e => {
                  setAmount(e.target.value);
                  if (error) setError('');
                }}
                placeholder="0"
                min="1"
                step="1"
                required
                className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-xl font-bold font-mono focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:bg-white dark:focus:bg-slate-900 transition"
              />
            </div>
            {amount && !isNaN(Number(amount)) && (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono">
                {formatRupiah(Number(amount))}
              </p>
            )}
          </div>

          {/* Date & Wallet Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                <Calendar className="w-3.5 h-3.5 mr-1" /> Tanggal
              </label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-sm font-medium focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:bg-white dark:focus:bg-slate-900"
              />
            </div>

            <div>
              <label className="flex items-center text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                <Wallet className="w-3.5 h-3.5 mr-1" />
                {type === 'transfer' ? 'Dari Dompet' : 'Dompet / Rekening'}
              </label>
              <select
                value={walletId}
                onChange={e => setWalletId(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-sm font-medium focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:bg-white dark:focus:bg-slate-900"
              >
                {wallets.map(w => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({formatRupiah(w.balance)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Destination Wallet for Transfer */}
          {type === 'transfer' && (
            <div>
              <label className="flex items-center text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                <ArrowRightLeft className="w-3.5 h-3.5 mr-1 text-blue-500" /> Ke Dompet Tujuan
              </label>
              <select
                value={toWalletId}
                onChange={e => setToWalletId(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-sm font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-slate-900"
              >
                {wallets
                  .filter(w => w.id !== walletId)
                  .map(w => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({formatRupiah(w.balance)})
                    </option>
                  ))}
              </select>
            </div>
          )}

          {/* Category Picker (only for Income & Expense) */}
          {type !== 'transfer' && (
            <div>
              <label className="flex items-center text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                <Tag className="w-3.5 h-3.5 mr-1" /> Kategori
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-40 overflow-y-auto p-1">
                {currentCategories.map(cat => {
                  const isSelected = category === cat.name;
                  return (
                    <button
                      type="button"
                      key={cat.name}
                      onClick={() => setCategory(cat.name)}
                      className={`flex items-center space-x-2 px-3 py-2 rounded-xl text-xs font-medium border text-left transition ${
                        isSelected
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700 font-semibold ring-1 ring-emerald-500'
                          : 'border-slate-200 dark:border-slate-700/80 bg-slate-50/50 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div
                        className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
                      >
                        <CategoryIcon name={cat.icon} size={14} />
                      </div>
                      <span className="truncate">{cat.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="flex items-center text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              <FileText className="w-3.5 h-3.5 mr-1" /> Catatan / Keterangan (Opsional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Contoh: Makan siang di RM Sederhana"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-sm focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:bg-white dark:focus:bg-slate-900"
            />
          </div>

          {/* Error display */}
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium">
              {error}
            </div>
          )}

          {/* Action buttons */}
          <div className="pt-2 flex items-center justify-between space-x-3">
            {editingTx ? (
              <button
                type="button"
                onClick={handleDelete}
                className="flex items-center space-x-1.5 px-4 py-2.5 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Hapus</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => {
                  setIsTxModalOpen(false);
                  setEditingTx(null);
                }}
                className="px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="flex items-center space-x-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-600 rounded-xl shadow-md shadow-emerald-600/20 transition cursor-pointer"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>{editingTx ? 'Simpan Perubahan' : 'Simpan Transaksi'}</span>
              </button>
            </div>
          </div>
        </form>
        )}
      </div>
    </div>
  );
};
