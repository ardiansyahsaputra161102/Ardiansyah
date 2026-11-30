import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  X,
  RefreshCw,
  Copy,
  Check,
  Smartphone,
  Lock,
  Unlock,
  Save,
  Download,
  KeyRound,
  AlertCircle,
  CheckCircle2,
  Share2,
} from 'lucide-react';
import { motion } from 'motion/react';

export const SyncModal: React.FC = () => {
  const {
    isSyncModalOpen,
    setIsSyncModalOpen,
    syncRoomId,
    setSyncRoomId,
    connectedDevices,
    isSavingToServer,
    lastSavedAt,
    syncError,
    requiresPin,
    isPinLocked,
    saveNowToServer,
    unlockSyncRoom,
    updateSyncRoomPin,
    downloadServerBackup,
    exportToCSV,
    setIsPdfModalOpen,
  } = useApp();

  const [roomInput, setRoomInput] = useState(syncRoomId);
  const [copiedLink, setCopiedLink] = useState(false);
  const [pinUnlockInput, setPinUnlockInput] = useState('');
  const [pinManageInput, setPinManageInput] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setRoomInput(syncRoomId);
  }, [syncRoomId, isSyncModalOpen]);

  if (!isSyncModalOpen && !isPinLocked) return null;

  const shareUrl =
    typeof window !== 'undefined'
      ? syncRoomId === 'default'
        ? window.location.origin
        : `${window.location.origin}/?sync=${encodeURIComponent(syncRoomId)}`
      : '';

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setFeedback({ type: 'error', text: 'Gagal menyalin link. Salin manual dari kolom di atas.' });
    }
  };

  const handleSwitchRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = roomInput.trim() || 'default';
    if (!/^[a-zA-Z0-9_-]{2,48}$/.test(trimmed)) {
      setFeedback({
        type: 'error',
        text: 'Kode ruang hanya boleh berisi huruf, angka, tanda hubung (-), atau garis bawah (_) minimal 2 karakter.',
      });
      return;
    }
    setFeedback(null);
    setSyncRoomId(trimmed);
    setFeedback({ type: 'success', text: `Berhasil berpindah ke ruang sync "${trimmed}".` });
  };

  const handleGenerateRandomRoom = () => {
    const code = `kas-${Math.random().toString(36).substring(2, 8)}`;
    setRoomInput(code);
    setSyncRoomId(code);
    setFeedback({ type: 'success', text: `Ruang sync pribadi "${code}" dibuat. Bagikan link-nya ke HP lain Anda.` });
  };

  const handleSaveNow = async () => {
    setFeedback(null);
    const ok = await saveNowToServer();
    if (ok) {
      setFeedback({ type: 'success', text: 'Seluruh data tersimpan & langsung tampil di semua perangkat.' });
    } else {
      setFeedback({ type: 'error', text: 'Gagal menyimpan data ke server.' });
    }
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinUnlockInput.trim()) return;
    setIsSubmitting(true);
    setFeedback(null);
    const res = await unlockSyncRoom(pinUnlockInput.trim());
    setIsSubmitting(false);
    if (res.ok) {
      setPinUnlockInput('');
      setFeedback({ type: 'success', text: 'Ruang sync berhasil dibuka dan disinkronkan!' });
    } else {
      setFeedback({ type: 'error', text: res.error || 'PIN salah.' });
    }
  };

  const handleUpdatePin = async (newPinValue: string) => {
    setIsSubmitting(true);
    setFeedback(null);
    const res = await updateSyncRoomPin(newPinValue);
    setIsSubmitting(false);
    if (res.ok) {
      setPinManageInput('');
      setFeedback({
        type: 'success',
        text: newPinValue
          ? 'PIN keamanan ruang sync berhasil diaktifkan.'
          : 'PIN ruang sync berhasil dihapus.',
      });
    } else {
      setFeedback({ type: 'error', text: res.error || 'Gagal mengubah PIN.' });
    }
  };

  const formattedSavedTime = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4 no-print">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-200 dark:border-emerald-800">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold font-display text-slate-900 dark:text-white">
                Sinkronisasi Live 2 Perangkat
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Edit di HP A, HP B, atau Preview — tersimpan otomatis secara bersamaan
              </p>
            </div>
          </div>
          {!isPinLocked && (
            <button
              onClick={() => setIsSyncModalOpen(false)}
              className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {(syncError || feedback) && (
            <div
              className={`p-3 rounded-xl text-xs font-medium flex items-start space-x-2 border ${
                feedback?.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                  : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300'
              }`}
            >
              {feedback?.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{feedback?.text || syncError}</span>
            </div>
          )}

          {isPinLocked ? (
            /* Locked Room Form */
            <form onSubmit={handleUnlock} className="space-y-4">
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs flex items-start space-x-2.5">
                <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Ruang Sync "{syncRoomId}" Dilindungi PIN</p>
                  <p className="mt-0.5 opacity-90">
                    Masukkan PIN untuk membuka data keuangan dan mengaktifkan sinkronisasi langsung.
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Masukkan PIN Ruang
                </label>
                <input
                  type="password"
                  value={pinUnlockInput}
                  onChange={e => setPinUnlockInput(e.target.value)}
                  placeholder="Masukkan PIN..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  autoFocus
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={isSubmitting || !pinUnlockInput.trim()}
                  className="flex-1 inline-flex items-center justify-center space-x-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-sm font-semibold transition cursor-pointer"
                >
                  <Unlock className="w-4 h-4" />
                  <span>{isSubmitting ? 'Membuka...' : 'Buka Kunci'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSyncRoomId('default')}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
                >
                  Pakai Ruang Default
                </button>
              </div>
            </form>
          ) : (
            <>
              {/* Active Sync Summary */}
              <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                    Ruang Aktif: <span className="font-mono">{syncRoomId}</span>
                  </div>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                    {connectedDevices} perangkat aktif di ruang ini
                    {formattedSavedTime ? ` • Terakhir disimpan ${formattedSavedTime}` : ''}
                  </p>
                </div>
                <button
                  onClick={handleSaveNow}
                  disabled={isSavingToServer}
                  className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition cursor-pointer shrink-0"
                >
                  {isSavingToServer ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>{isSavingToServer ? 'Menyimpan...' : 'Simpan Live'}</span>
                </button>
              </div>

              {/* Share Link for HP B */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center space-x-1.5">
                  <Share2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Buka Link Ini di HP A & HP B</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={shareUrl}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono text-slate-700 dark:text-slate-300 select-all"
                  />
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer shrink-0"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedLink ? 'Disalin' : 'Salin Link'}</span>
                  </button>
                </div>
              </div>

              {/* Switch Room Code */}
              <form onSubmit={handleSwitchRoom} className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Kode Ruang Sinkronisasi
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateRandomRoom}
                    className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    + Buat Kode Acak Pribadi
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={roomInput}
                    onChange={e => setRoomInput(e.target.value)}
                    placeholder="Contoh: keuangan-pribadi"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition cursor-pointer"
                  >
                    Pakai Kode
                  </button>
                </div>
              </form>

              {/* Download Directly */}
              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Simpan & Download File Data
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsSyncModalOpen(false);
                      setIsPdfModalOpen(true);
                    }}
                    className="inline-flex items-center justify-center space-x-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Laporan PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => exportToCSV()}
                    className="inline-flex items-center justify-center space-x-1.5 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Excel / CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void downloadServerBackup()}
                    className="inline-flex items-center justify-center space-x-1.5 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-blue-600" />
                    <span>Backup JSON</span>
                  </button>
                </div>
              </div>

              {/* Optional PIN Security */}
              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center space-x-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-amber-500" />
                  <span>PIN Keamanan Ruang (Opsional)</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="password"
                    value={pinManageInput}
                    onChange={e => setPinManageInput(e.target.value)}
                    placeholder={requiresPin ? 'Ubah PIN baru (4-32 karakter)...' : 'Atur PIN ruang (4-32 karakter)...'}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="button"
                    disabled={isSubmitting || pinManageInput.trim().length < 4}
                    onClick={() => void handleUpdatePin(pinManageInput.trim())}
                    className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer"
                  >
                    {requiresPin ? 'Ubah PIN' : 'Pasang PIN'}
                  </button>
                  {requiresPin && (
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => void handleUpdatePin('')}
                      className="px-3 py-2 rounded-xl bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-semibold transition cursor-pointer"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
};
