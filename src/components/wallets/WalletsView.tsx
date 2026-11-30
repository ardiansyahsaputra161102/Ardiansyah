import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Wallet, WalletType } from '../../types';
import {
  WalletCards,
  Plus,
  ArrowRightLeft,
  Edit2,
  Trash2,
  Building2,
  Smartphone,
  CreditCard,
  Wallet as CashIcon,
  TrendingUp,
  X,
  Check,
  ArrowDownLeft,
  ArrowUpRight,
  Upload,
} from 'lucide-react';
import { formatRupiah, formatCompactRupiah, formatDateIndo } from '../../utils/formatters';
import { CategoryIcon } from '../common/CategoryIcon';

export const WalletsView: React.FC = () => {
  const {
    wallets,
    totalNetWorth,
    addWallet,
    updateWallet,
    deleteWallet,
    transactions,
    addTransaction,
    setEditingTx,
    setIsTxModalOpen,
    setIsBankImportModalOpen,
    setBankImportTargetWalletId,
    openConfirmDialog,
  } = useApp();

  const [selectedWalletId, setSelectedWalletId] = useState<string | null>(null);

  // Add/Edit Wallet Modal State
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [wName, setWName] = useState('');
  const [wAccNumber, setWAccNumber] = useState('');
  const [wType, setWType] = useState<WalletType>('bank');
  const [wBalance, setWBalance] = useState('');
  const [wColor, setWColor] = useState('from-blue-600 to-indigo-700');
  const [wIcon, setWIcon] = useState('Building2');

  // Quick Transfer Modal State
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [fromWalletId, setFromWalletId] = useState('');
  const [toWalletId, setToWalletId] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferNote, setTransferNote] = useState('');
  const [transferError, setTransferError] = useState('');

  const handleOpenAddWallet = () => {
    setEditingWallet(null);
    setWName('');
    setWAccNumber('');
    setWType('bank');
    setWBalance('');
    setWColor('from-blue-600 to-indigo-700');
    setWIcon('Building2');
    setIsWalletModalOpen(true);
  };

  const handleOpenEditWallet = (wallet: Wallet) => {
    setEditingWallet(wallet);
    setWName(wallet.name);
    setWAccNumber(wallet.accountNumber);
    setWType(wallet.type);
    setWBalance(String(wallet.balance));
    setWColor(wallet.color);
    setWIcon(wallet.iconName);
    setIsWalletModalOpen(true);
  };

  const handleSaveWallet = (e: React.FormEvent) => {
    e.preventDefault();
    const balanceNum = parseFloat(wBalance) || 0;

    if (editingWallet) {
      updateWallet(editingWallet.id, {
        name: wName.trim(),
        accountNumber: wAccNumber.trim(),
        type: wType,
        balance: balanceNum,
        color: wColor,
        iconName: wIcon,
      });
    } else {
      addWallet({
        name: wName.trim(),
        accountNumber: wAccNumber.trim() || 'Akun Baru',
        type: wType,
        balance: balanceNum,
        color: wColor,
        iconName: wIcon,
      });
    }

    setIsWalletModalOpen(false);
    setEditingWallet(null);
  };

  const handleDeleteWallet = (wallet: Wallet) => {
    openConfirmDialog({
      title: 'Hapus Dompet / Rekening',
      message: `Hapus dompet "${wallet.name}"? Riwayat transaksi yang terkait tetap tersimpan.`,
      confirmLabel: 'Ya, Hapus',
      variant: 'danger',
      onConfirm: () => {
        deleteWallet(wallet.id);
        if (selectedWalletId === wallet.id) setSelectedWalletId(null);
      },
    });
  };

  const handleOpenQuickTransfer = (sourceId?: string) => {
    setFromWalletId(sourceId || wallets[0]?.id || '');
    const defaultTo = wallets.find(w => w.id !== (sourceId || wallets[0]?.id))?.id || '';
    setToWalletId(defaultTo);
    setTransferAmount('');
    setTransferNote('');
    setTransferError('');
    setIsTransferModalOpen(true);
  };

  const handleExecuteTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(transferAmount);
    if (!amountNum || amountNum <= 0) {
      setTransferError('Nominal transfer harus lebih dari 0');
      return;
    }
    if (fromWalletId === toWalletId) {
      setTransferError('Dompet sumber dan tujuan tidak boleh sama');
      return;
    }

    const sourceWallet = wallets.find(w => w.id === fromWalletId);
    if (!sourceWallet) return;

    addTransaction({
      type: 'transfer',
      amount: amountNum,
      date: new Date().toISOString().split('T')[0],
      category: 'Transfer Antar Dompet',
      walletId: fromWalletId,
      toWalletId,
      notes: transferNote.trim() || 'Transfer instan antar dompet',
    });

    setIsTransferModalOpen(false);
  };

  // Selected wallet mutations
  const activeWallet = wallets.find(w => w.id === selectedWalletId);
  const walletTransactions = selectedWalletId
    ? transactions.filter(t => t.walletId === selectedWalletId || t.toWalletId === selectedWalletId)
    : [];

  const COLOR_OPTIONS = [
    { label: 'Blue Navy', val: 'from-blue-600 to-indigo-700' },
    { label: 'Cyan Sky', val: 'from-sky-600 to-blue-800' },
    { label: 'Emerald Green', val: 'from-emerald-500 to-teal-700' },
    { label: 'Purple Violet', val: 'from-purple-600 to-indigo-800' },
    { label: 'Amber Orange', val: 'from-amber-500 to-orange-700' },
    { label: 'Dark Slate', val: 'from-zinc-700 to-neutral-900' },
    { label: 'Rose Pink', val: 'from-rose-500 to-pink-700' },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <WalletCards className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">
              Dompet & Rekening
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Kelola multi-wallet, bank, e-wallet, aset investasi, dan mutasi saldo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setBankImportTargetWalletId(null);
              setIsBankImportModalOpen(true);
            }}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-700 shadow-xs transition cursor-pointer"
          >
            <Upload className="w-4 h-4 stroke-[2.5]" />
            <span>Tarik Mutasi Bank</span>
          </button>

          <button
            onClick={() => handleOpenQuickTransfer()}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 transition cursor-pointer"
          >
            <ArrowRightLeft className="w-4 h-4" />
            <span>Transfer Saldo</span>
          </button>

          <button
            onClick={handleOpenAddWallet}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white shadow-xs transition cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Tambah Dompet</span>
          </button>
        </div>
      </div>

      {/* Total Net Worth summary mini banner */}
      <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Akumulasi Saldo Seluruh Dompet</p>
            <p className="text-xl font-bold font-mono text-slate-900 dark:text-white">
              {formatRupiah(totalNetWorth)}
            </p>
          </div>
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Terdiri dari <span className="font-semibold text-slate-700 dark:text-slate-300">{wallets.length} Akun Aktif</span>
        </div>
      </div>

      {/* Grid of Interactive Wallets */}
      {wallets.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {wallets.map(wallet => {
            const isSelected = selectedWalletId === wallet.id;
            return (
              <div
                key={wallet.id}
                className={`relative rounded-2xl bg-white dark:bg-slate-900 border p-5 shadow-xs transition-all ${
                  isSelected
                    ? 'border-emerald-500 ring-2 ring-emerald-500/30'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {/* Card Top */}
                <div className="flex items-start justify-between">
                  <div>
                    <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                      {wallet.type}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1.5">
                      {wallet.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                      {wallet.accountNumber}
                    </p>
                  </div>
                  <div
                    className={`w-11 h-11 rounded-xl bg-gradient-to-br ${wallet.color} flex items-center justify-center text-white shadow-md`}
                  >
                    <CategoryIcon name={wallet.iconName} size={22} />
                  </div>
                </div>

                {/* Balance */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">Saldo Rekening</p>
                  <p className="text-xl font-extrabold font-mono text-slate-900 dark:text-white">
                    {formatRupiah(wallet.balance)}
                  </p>
                </div>

                {/* Actions Footer */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <button
                    onClick={() => setSelectedWalletId(isSelected ? null : wallet.id)}
                    className={`font-semibold transition ${
                      isSelected
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    {isSelected ? 'Tutup Mutasi' : 'Lihat Mutasi'}
                  </button>

                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => {
                        setBankImportTargetWalletId(wallet.id);
                        setIsBankImportModalOpen(true);
                      }}
                      title="Tarik / Import mutasi untuk rekening ini"
                      className="p-1.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-lg transition"
                    >
                      <Upload className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleOpenQuickTransfer(wallet.id)}
                      title="Transfer dari dompet ini"
                      className="p-1.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 rounded-lg transition"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleOpenEditWallet(wallet)}
                      title="Ubah Dompet"
                      className="p-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteWallet(wallet)}
                      title="Hapus Dompet"
                      className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-10 rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <WalletCards className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Belum Ada Dompet atau Rekening
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              Tambahkan rekening bank, e-wallet, dompet tunai, atau akun investasi pribadi Anda untuk mulai mencatat keuangan.
            </p>
          </div>
          <button
            onClick={handleOpenAddWallet}
            className="inline-flex items-center space-x-1.5 px-4 py-2.5 text-xs font-semibold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs transition cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Tambah Dompet Pertama</span>
          </button>
        </div>
      )}

      {/* Per-Wallet Mutation History Drawer */}
      {selectedWalletId && activeWallet && (
        <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs animate-in fade-in duration-150">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
                Riwayat Mutasi: {activeWallet.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Menampilkan seluruh transaksi masuk, keluar, dan transfer pada dompet ini.
              </p>
            </div>
            <button
              onClick={() => setSelectedWalletId(null)}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {walletTransactions.length > 0 ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
              {walletTransactions.map(tx => {
                const isIncomingTransfer = tx.type === 'transfer' && tx.toWalletId === selectedWalletId;
                const isIncome = tx.type === 'income' || isIncomingTransfer;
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
                        className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          isIncome
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                        }`}
                      >
                        {isIncome ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                      </div>
                      <div>
                        <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                          {tx.category} {isIncomingTransfer && '(Transfer Masuk)'}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {formatDateIndo(tx.date)} {tx.notes && `• ${tx.notes}`}
                        </p>
                      </div>
                    </div>

                    <p
                      className={`text-xs sm:text-sm font-bold font-mono ${
                        isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {isIncome ? '+' : '-'}
                      {formatRupiah(tx.amount)}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-400 text-center py-6">Belum ada mutasi untuk dompet ini.</p>
          )}
        </div>
      )}

      {/* Add / Edit Wallet Modal */}
      {isWalletModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
                {editingWallet ? 'Ubah Dompet' : 'Tambah Dompet Baru'}
              </h2>
              <button
                onClick={() => setIsWalletModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveWallet} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Nama Dompet / Rekening
                </label>
                <input
                  type="text"
                  value={wName}
                  onChange={e => setWName(e.target.value)}
                  placeholder="Contoh: BCA Utama, GoPay, Mandiri"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    Tipe Akun
                  </label>
                  <select
                    value={wType}
                    onChange={e => {
                      const t = e.target.value as WalletType;
                      setWType(t);
                      if (t === 'bank') setWIcon('Building2');
                      else if (t === 'ewallet') setWIcon('Smartphone');
                      else if (t === 'investment') setWIcon('TrendingUp');
                      else setWIcon('Wallet');
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-xs"
                  >
                    <option value="bank">Bank</option>
                    <option value="ewallet">E-Wallet</option>
                    <option value="cash">Tunai / Cash</option>
                    <option value="investment">Investasi</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    Nomor Akun / Kartu
                  </label>
                  <input
                    type="text"
                    value={wAccNumber}
                    onChange={e => setWAccNumber(e.target.value)}
                    placeholder="Contoh: 8220192847"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Saldo Awal (Rupiah)
                </label>
                <input
                  type="number"
                  value={wBalance}
                  onChange={e => setWBalance(e.target.value)}
                  placeholder="0"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-sm font-bold font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Warna Tema Kartu
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {COLOR_OPTIONS.map(c => (
                    <button
                      type="button"
                      key={c.val}
                      onClick={() => setWColor(c.val)}
                      className={`h-8 rounded-lg bg-gradient-to-r ${c.val} border-2 transition ${
                        wColor === c.val ? 'border-emerald-500 scale-105' : 'border-transparent opacity-80'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsWalletModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs"
                >
                  Simpan Dompet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Transfer Modal */}
      {isTransferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-bold font-display text-slate-900 dark:text-white flex items-center">
                <ArrowRightLeft className="w-4 h-4 mr-2 text-blue-500" />
                Transfer Antar Dompet
              </h2>
              <button
                onClick={() => setIsTransferModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleExecuteTransfer} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Dompet Sumber
                </label>
                <select
                  value={fromWalletId}
                  onChange={e => setFromWalletId(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-xs"
                >
                  {wallets.map(w => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({formatRupiah(w.balance)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Ke Dompet Tujuan
                </label>
                <select
                  value={toWalletId}
                  onChange={e => setToWalletId(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-xs"
                >
                  {wallets
                    .filter(w => w.id !== fromWalletId)
                    .map(w => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({formatRupiah(w.balance)})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Nominal Transfer (Rupiah)
                </label>
                <input
                  type="number"
                  value={transferAmount}
                  onChange={e => {
                    setTransferAmount(e.target.value);
                    if (transferError) setTransferError('');
                  }}
                  placeholder="0"
                  min="1"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-lg font-bold font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Catatan (Opsional)
                </label>
                <input
                  type="text"
                  value={transferNote}
                  onChange={e => setTransferNote(e.target.value)}
                  placeholder="Contoh: Topup GoPay atau Pindah Saldo"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-xs"
                />
              </div>

              {transferError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium">
                  {transferError}
                </div>
              )}

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsTransferModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs"
                >
                  Proses Transfer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
