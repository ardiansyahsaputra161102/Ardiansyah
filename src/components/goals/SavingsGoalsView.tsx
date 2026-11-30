import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { SavingsGoal } from '../../types';
import {
  Target,
  Plus,
  ArrowDownToDot,
  CheckCircle2,
  Calendar,
  Sparkles,
  Edit2,
  Trash2,
  X,
  ShieldCheck,
  Plane,
  Laptop,
  Home,
  Heart,
  TrendingUp,
} from 'lucide-react';
import {
  formatRupiah,
  formatCompactRupiah,
  formatDateIndo,
  getDaysRemaining,
} from '../../utils/formatters';
import { CategoryIcon } from '../common/CategoryIcon';

export const SavingsGoalsView: React.FC = () => {
  const {
    goals,
    wallets,
    addGoal,
    updateGoal,
    deleteGoal,
    depositToGoal,
    toggleGoalCompletion,
    openConfirmDialog,
  } = useApp();

  // Add / Edit Goal Modal State
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [gName, setGName] = useState('');
  const [gTarget, setGTarget] = useState('');
  const [gCurrent, setGCurrent] = useState('');
  const [gDeadline, setGDeadline] = useState('');
  const [gCategory, setGCategory] = useState('Tabungan');
  const [gIcon, setGIcon] = useState('Target');
  const [gColor, setGColor] = useState('#10b981');

  // Quick Deposit Modal State
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [depositGoalId, setDepositGoalId] = useState('');
  const [depositWalletId, setDepositWalletId] = useState('');
  const [depositAmount, setDepositAmount] = useState('');
  const [depositNote, setDepositNote] = useState('');
  const [depositError, setDepositError] = useState('');

  const handleOpenAddGoal = () => {
    setEditingGoal(null);
    setGName('');
    setGTarget('');
    setGCurrent('0');
    setGDeadline(new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
    setGCategory('Tabungan');
    setGIcon('Target');
    setGColor('#10b981');
    setIsGoalModalOpen(true);
  };

  const handleOpenEditGoal = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setGName(goal.name);
    setGTarget(String(goal.targetAmount));
    setGCurrent(String(goal.currentAmount));
    setGDeadline(goal.deadline);
    setGCategory(goal.category);
    setGIcon(goal.iconName);
    setGColor(goal.color);
    setIsGoalModalOpen(true);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const targetNum = parseFloat(gTarget);
    const currentNum = parseFloat(gCurrent) || 0;
    if (!targetNum || targetNum <= 0) return;

    if (editingGoal) {
      updateGoal(editingGoal.id, {
        name: gName.trim(),
        targetAmount: targetNum,
        currentAmount: currentNum,
        deadline: gDeadline,
        category: gCategory,
        iconName: gIcon,
        color: gColor,
      });
    } else {
      addGoal({
        name: gName.trim(),
        targetAmount: targetNum,
        currentAmount: currentNum,
        deadline: gDeadline,
        category: gCategory,
        iconName: gIcon,
        color: gColor,
      });
    }

    setIsGoalModalOpen(false);
    setEditingGoal(null);
  };

  const handleOpenDeposit = (goalId: string) => {
    setDepositGoalId(goalId);
    setDepositWalletId(wallets[0]?.id || '');
    setDepositAmount('');
    setDepositNote('');
    setDepositError('');
    setIsDepositModalOpen(true);
  };

  const handleExecuteDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(depositAmount);
    if (!amountNum || amountNum <= 0) {
      setDepositError('Nominal alokasi harus lebih dari 0');
      return;
    }

    const wallet = wallets.find(w => w.id === depositWalletId);
    if (!wallet) {
      setDepositError('Pilih dompet sumber');
      return;
    }

    const executeDeposit = () => {
      const ok = depositToGoal(depositGoalId, depositWalletId, amountNum, depositNote);
      if (ok) {
        setIsDepositModalOpen(false);
      } else {
        setDepositError('Gagal memproses setoran tabungan.');
      }
    };

    if (wallet.balance < amountNum) {
      openConfirmDialog({
        title: 'Saldo Dompet Kurang',
        message: `Saldo dompet (${formatRupiah(wallet.balance)}) kurang dari nominal alokasi. Tetap lanjutkan transaksi?`,
        confirmLabel: 'Lanjutkan',
        variant: 'primary',
        onConfirm: executeDeposit,
      });
      return;
    }

    executeDeposit();
  };

  // Overall Goals Stats
  const totalTargetAmount = goals.reduce((acc, g) => acc + g.targetAmount, 0);
  const totalCurrentAccumulated = goals.reduce((acc, g) => acc + g.currentAmount, 0);
  const completedCount = goals.filter(g => g.isCompleted || g.currentAmount >= g.targetAmount).length;

  const targetGoalObj = goals.find(g => g.id === depositGoalId);

  const ICON_CHOICES = [
    { name: 'Target', label: 'Target' },
    { name: 'ShieldCheck', label: 'Darurat' },
    { name: 'Laptop', label: 'Gadget' },
    { name: 'Plane', label: 'Liburan' },
    { name: 'Home', label: 'Rumah' },
    { name: 'TrendingUp', label: 'Investasi' },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Target className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">
              Target Tabungan (Savings Goals)
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Rencanakan dan pantau pencapaian impian finansial dengan alokasi saldo cepat dari dompet.
          </p>
        </div>

        <button
          onClick={handleOpenAddGoal}
          className="inline-flex items-center space-x-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs transition cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Buat Target Baru</span>
        </button>
      </div>

      {/* Summary Header Metric Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Akumulasi Terkumpul</span>
          <p className="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
            {formatRupiah(totalCurrentAccumulated)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            dari total target: {formatCompactRupiah(totalTargetAmount)}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Pencapaian Keseluruhan</span>
          <p className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white mt-1">
            {totalTargetAmount > 0 ? Math.round((totalCurrentAccumulated / totalTargetAmount) * 100) : 0}%
          </p>
          <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full"
              style={{
                width: `${totalTargetAmount > 0 ? Math.min(100, Math.round((totalCurrentAccumulated / totalTargetAmount) * 100)) : 0}%`,
              }}
            />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Status Target</span>
          <p className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white mt-1">
            {completedCount} / {goals.length}
          </p>
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-1">
            🎯 {goals.length - completedCount} Target Sedang Berjalan
          </p>
        </div>
      </div>

      {/* Savings Goals Grid */}
      {goals.length > 0 ? (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {goals.map(goal => {
          const percent = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
          const remainingAmount = Math.max(0, goal.targetAmount - goal.currentAmount);
          const rem = getDaysRemaining(goal.deadline);
          const isDone = goal.isCompleted || goal.currentAmount >= goal.targetAmount;

          return (
            <div
              key={goal.id}
              className={`relative rounded-3xl bg-white dark:bg-slate-900 border p-6 shadow-xs transition-all ${
                isDone
                  ? 'border-emerald-300 dark:border-emerald-800/80 bg-emerald-50/20 dark:bg-emerald-950/20'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {/* Header */}
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-sm"
                    style={{ backgroundColor: goal.color }}
                  >
                    <CategoryIcon name={goal.iconName} size={24} />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {goal.category}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {goal.name}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center space-x-1">
                  <button
                    onClick={() => handleOpenEditGoal(goal)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg"
                    title="Ubah Target"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      openConfirmDialog({
                        title: 'Hapus Target Tabungan',
                        message: `Hapus target "${goal.name}"?`,
                        confirmLabel: 'Ya, Hapus',
                        variant: 'danger',
                        onConfirm: () => deleteGoal(goal.id),
                      });
                    }}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                    title="Hapus Target"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Progress Bar & Percent */}
              <div className="mt-5 space-y-2">
                <div className="flex justify-between items-baseline text-xs">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Progress Tabungan</span>
                  <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400 text-sm">
                    {percent}%
                  </span>
                </div>

                <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden p-0.5">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
                    style={{ width: `${percent}%` }}
                  />
                </div>

                <div className="flex justify-between text-xs font-mono pt-1">
                  <div>
                    <p className="text-[10px] text-slate-400">Terkumpul</p>
                    <p className="font-bold text-slate-900 dark:text-white">
                      {formatRupiah(goal.currentAmount)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-slate-400">Target</p>
                    <p className="font-bold text-slate-900 dark:text-white">
                      {formatRupiah(goal.targetAmount)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Deadline & Remaining info */}
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <div className="flex items-center space-x-1.5 text-slate-500 dark:text-slate-400">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>
                    Deadline: {formatDateIndo(goal.deadline)} ({rem.label})
                  </span>
                </div>

                {isDone ? (
                  <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 text-xs font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Tercapai!</span>
                  </span>
                ) : (
                  <span className="font-mono text-slate-600 dark:text-slate-300 text-[11px]">
                    Sisa {formatCompactRupiah(remainingAmount)}
                  </span>
                )}
              </div>

              {/* Quick Deposit Action Button */}
              <div className="mt-4 flex items-center space-x-2">
                <button
                  onClick={() => handleOpenDeposit(goal.id)}
                  className="flex-1 inline-flex items-center justify-center space-x-2 py-2.5 px-4 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition cursor-pointer"
                >
                  <ArrowDownToDot className="w-4 h-4" />
                  <span>Setor Saldo ke Target</span>
                </button>

                <button
                  onClick={() => toggleGoalCompletion(goal.id)}
                  title={isDone ? 'Tandai Belum Selesai' : 'Tandai Selesai'}
                  className={`p-2.5 rounded-xl border text-xs font-semibold transition ${
                    isDone
                      ? 'border-emerald-300 bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
      ) : (
        <div className="p-10 rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <Target className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Belum Ada Target Tabungan
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              Buat target tabungan seperti Dana Darurat, Gadget, Liburan, atau DP Rumah untuk memantau progresnya.
            </p>
          </div>
          <button
            onClick={handleOpenAddGoal}
            className="inline-flex items-center space-x-1.5 px-4 py-2.5 text-xs font-semibold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs transition cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Buat Target Pertama</span>
          </button>
        </div>
      )}

      {/* Add / Edit Goal Modal */}
      {isGoalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
                {editingGoal ? 'Ubah Target Tabungan' : 'Buat Target Tabungan Baru'}
              </h2>
              <button
                onClick={() => setIsGoalModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveGoal} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Nama Target
                </label>
                <input
                  type="text"
                  value={gName}
                  onChange={e => setGName(e.target.value)}
                  placeholder="Contoh: Dana Darurat, MacBook Pro, Liburan"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    Target Nominal (Rp)
                  </label>
                  <input
                    type="number"
                    value={gTarget}
                    onChange={e => setGTarget(e.target.value)}
                    placeholder="0"
                    min="1"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-xs font-bold font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                    Saldo Awal Terkumpul (Rp)
                  </label>
                  <input
                    type="number"
                    value={gCurrent}
                    onChange={e => setGCurrent(e.target.value)}
                    placeholder="0"
                    min="0"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-xs font-bold font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Tenggat Waktu (Deadline)
                </label>
                <input
                  type="date"
                  value={gDeadline}
                  onChange={e => setGDeadline(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Ikon Target
                </label>
                <div className="grid grid-cols-6 gap-2">
                  {ICON_CHOICES.map(ic => (
                    <button
                      type="button"
                      key={ic.name}
                      onClick={() => setGIcon(ic.name)}
                      className={`p-2 rounded-xl flex flex-col items-center justify-center border transition ${
                        gIcon === ic.name
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 ring-1 ring-emerald-500'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500'
                      }`}
                    >
                      <CategoryIcon name={ic.name} size={18} />
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsGoalModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs"
                >
                  Simpan Target
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Deposit Modal */}
      {isDepositModalOpen && targetGoalObj && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-bold font-display text-slate-900 dark:text-white flex items-center">
                <ArrowDownToDot className="w-4 h-4 mr-2 text-emerald-500" />
                Setor ke: {targetGoalObj.name}
              </h2>
              <button
                onClick={() => setIsDepositModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleExecuteDeposit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Ambil dari Dompet Sumber
                </label>
                <select
                  value={depositWalletId}
                  onChange={e => setDepositWalletId(e.target.value)}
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
                  Nominal Setoran (Rupiah)
                </label>
                <input
                  type="number"
                  value={depositAmount}
                  onChange={e => {
                    setDepositAmount(e.target.value);
                    if (depositError) setDepositError('');
                  }}
                  placeholder="0"
                  min="1"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-lg font-bold font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Catatan Setoran
                </label>
                <input
                  type="text"
                  value={depositNote}
                  onChange={e => setDepositNote(e.target.value)}
                  placeholder={`Alokasi tabungan untuk ${targetGoalObj.name}`}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-xs"
                />
              </div>

              {depositError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium">
                  {depositError}
                </div>
              )}

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsDepositModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs"
                >
                  Konfirmasi Setoran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
