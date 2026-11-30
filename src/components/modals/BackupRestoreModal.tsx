import React, { useState, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import {
  X,
  Download,
  Upload,
  Database,
  CheckCircle2,
  AlertTriangle,
  FileJson,
  Copy,
  Check,
  HardDrive,
  RefreshCw,
  Eye,
  EyeOff,
  WalletCards,
  ArrowLeftRight,
  Target,
  PieChart,
  Repeat,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatRupiah } from '../../utils/formatters';

export const BackupRestoreModal: React.FC = () => {
  const {
    isBackupModalOpen,
    setIsBackupModalOpen,
    wallets,
    transactions,
    goals,
    budgets,
    recurringBills,
    totalNetWorth,
    exportDatabaseToJSON,
    downloadJSONBackup,
    importDatabaseFromJSON,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'backup' | 'restore'>('backup');
  const [copied, setCopied] = useState(false);
  const [showJsonPreview, setShowJsonPreview] = useState(false);

  // Restore State
  const [jsonInput, setJsonInput] = useState('');
  const [parsedPreview, setParsedPreview] = useState<{
    valid: boolean;
    appName?: string;
    exportedAt?: string;
    walletsCount?: number;
    transactionsCount?: number;
    goalsCount?: number;
    budgetsCount?: number;
    recurringCount?: number;
    error?: string;
  } | null>(null);
  const [restoreStatus, setRestoreStatus] = useState<{
    type: 'idle' | 'success' | 'error';
    message: string;
  }>({ type: 'idle', message: '' });

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isBackupModalOpen) return null;

  const currentBackup = exportDatabaseToJSON();
  const jsonPreviewString = JSON.stringify(currentBackup, null, 2);

  const handleCopy = () => {
    navigator.clipboard.writeText(jsonPreviewString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setJsonInput(content);
      validateJsonString(content);
    };
    reader.readAsText(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        setJsonInput(content);
        validateJsonString(content);
      };
      reader.readAsText(file);
    }
  };

  const handleTextareaChange = (text: string) => {
    setJsonInput(text);
    validateJsonString(text);
  };

  const validateJsonString = (text: string) => {
    setRestoreStatus({ type: 'idle', message: '' });
    if (!text.trim()) {
      setParsedPreview(null);
      return;
    }

    try {
      const parsed = JSON.parse(text);
      const source = parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;

      const wCount = Array.isArray(source.wallets) ? source.wallets.length : 0;
      const tCount = Array.isArray(source.transactions) ? source.transactions.length : 0;
      const gCount = Array.isArray(source.goals) ? source.goals.length : 0;
      const bCount = Array.isArray(source.budgets) ? source.budgets.length : 0;
      const rCount = Array.isArray(source.recurringBills)
        ? source.recurringBills.length
        : Array.isArray(source.recurring)
        ? source.recurring.length
        : 0;

      if (wCount === 0 && tCount === 0 && gCount === 0 && bCount === 0 && rCount === 0) {
        setParsedPreview({
          valid: false,
          error: 'Format JSON valid, namun tidak ditemukan data keuangan (Dompet, Transaksi, Target, Anggaran).',
        });
      } else {
        setParsedPreview({
          valid: true,
          appName: parsed.appName || 'SaveMoney Backup',
          exportedAt: parsed.exportedAt,
          walletsCount: wCount,
          transactionsCount: tCount,
          goalsCount: gCount,
          budgetsCount: bCount,
          recurringCount: rCount,
        });
      }
    } catch (err: any) {
      setParsedPreview({
        valid: false,
        error: 'JSON tidak valid: Pastikan sintaks kurung dan tanda kutip benar.',
      });
    }
  };

  const handleExecuteRestore = () => {
    if (!jsonInput.trim()) return;

    const result = importDatabaseFromJSON(jsonInput);
    if (result.success) {
      setRestoreStatus({
        type: 'success',
        message: result.message,
      });
      setTimeout(() => {
        setIsBackupModalOpen(false);
      }, 1500);
    } else {
      setRestoreStatus({
        type: 'error',
        message: result.message || 'Gagal memulihkan database.',
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 no-print">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-200 dark:border-emerald-800">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold font-display text-slate-900 dark:text-white">
                Pencadangan & Pemulihan Database (JSON)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Simpan dan pulihkan seluruh data finansial offline Anda kapan saja.
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsBackupModalOpen(false)}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 px-6 pt-3 gap-2">
          <button
            onClick={() => {
              setActiveTab('backup');
              setRestoreStatus({ type: 'idle', message: '' });
            }}
            className={`flex items-center space-x-2 py-2.5 px-4 rounded-t-xl text-sm font-semibold border-b-2 transition ${
              activeTab === 'backup'
                ? 'border-emerald-600 text-emerald-600 dark:border-emerald-400 dark:text-emerald-400 bg-white dark:bg-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>Cadangkan Data (Backup)</span>
          </button>
          <button
            onClick={() => {
              setActiveTab('restore');
              setRestoreStatus({ type: 'idle', message: '' });
            }}
            className={`flex items-center space-x-2 py-2.5 px-4 rounded-t-xl text-sm font-semibold border-b-2 transition ${
              activeTab === 'restore'
                ? 'border-emerald-600 text-emerald-600 dark:border-emerald-400 dark:text-emerald-400 bg-white dark:bg-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>Pulihkan Data (Restore)</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {activeTab === 'backup' ? (
            /* ================= BACKUP TAB ================= */
            <div className="space-y-6">
              {/* Summary Stats Card */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Koleksi Data yang Disertakan
                  </span>
                  <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                    Total: {formatRupiah(totalNetWorth)}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="flex items-center space-x-2.5 p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                    <WalletCards className="w-4 h-4 text-indigo-500" />
                    <div>
                      <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
                        {wallets.length}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Dompet/Akun</div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2.5 p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                    <ArrowLeftRight className="w-4 h-4 text-emerald-500" />
                    <div>
                      <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
                        {transactions.length}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Transaksi</div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2.5 p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                    <Target className="w-4 h-4 text-amber-500" />
                    <div>
                      <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
                        {goals.length}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Target Impian</div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2.5 p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                    <PieChart className="w-4 h-4 text-rose-500" />
                    <div>
                      <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
                        {budgets.length}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Anggaran</div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2.5 p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 col-span-2 sm:col-span-2">
                    <Repeat className="w-4 h-4 text-sky-500" />
                    <div>
                      <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
                        {recurringBills.length}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Tagihan Rutin</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={downloadJSONBackup}
                  className="flex-1 inline-flex items-center justify-center space-x-2 px-5 py-3 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-xl font-semibold shadow-lg shadow-emerald-600/25 transition cursor-pointer"
                >
                  <Download className="w-5 h-5" />
                  <span>Unduh File Cadangan JSON (.json)</span>
                </button>

                <button
                  onClick={handleCopy}
                  className="inline-flex items-center justify-center space-x-2 px-4 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-medium transition cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'Tersalin!' : 'Salin JSON'}</span>
                </button>
              </div>

              {/* Collapsible JSON Preview */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <button
                  onClick={() => setShowJsonPreview(!showJsonPreview)}
                  className="w-full flex items-center justify-between px-4 py-2.5 bg-slate-50 dark:bg-slate-800/40 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  <span className="flex items-center space-x-1.5">
                    <FileJson className="w-4 h-4 text-emerald-500" />
                    <span>Pratinjau Struktur Berkas JSON</span>
                  </span>
                  <span className="flex items-center space-x-1">
                    {showJsonPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showJsonPreview ? 'Tutup' : 'Lihat'}</span>
                  </span>
                </button>

                {showJsonPreview && (
                  <pre className="p-4 bg-slate-900 text-emerald-400 font-mono text-xs max-h-48 overflow-y-auto leading-relaxed selection:bg-emerald-800">
                    {jsonPreviewString}
                  </pre>
                )}
              </div>
            </div>
          ) : (
            /* ================= RESTORE TAB ================= */
            <div className="space-y-5">
              {/* File Upload Zone */}
              <div
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-400 rounded-2xl p-6 text-center cursor-pointer transition bg-slate-50/50 dark:bg-slate-800/30 hover:bg-emerald-50/20 dark:hover:bg-emerald-950/20"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".json,application/json"
                  className="hidden"
                />
                <div className="w-12 h-12 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
                  <Upload className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Klik untuk memilih file <span className="text-emerald-600 font-mono">.json</span> atau seret ke sini
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Berkas cadangan yang sebelumnya diunduh dari SaveMoney App Pro
                </p>
              </div>

              {/* Or Direct Paste */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Atau Tempel Teks JSON Cadangan:
                </label>
                <textarea
                  rows={4}
                  value={jsonInput}
                  onChange={(e) => handleTextareaChange(e.target.value)}
                  placeholder='{"version":"1.0.0", "data": { "wallets": [...], "transactions": [...] }}'
                  className="w-full p-3 font-mono text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Validation Status Indicator */}
              {parsedPreview && (
                <div
                  className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                    parsedPreview.valid
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                      : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300'
                  }`}
                >
                  <div className="flex items-center space-x-2 font-semibold">
                    {parsedPreview.valid ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                    )}
                    <span>
                      {parsedPreview.valid
                        ? 'Berkas cadangan valid dan siap dipulihkan'
                        : parsedPreview.error}
                    </span>
                  </div>

                  {parsedPreview.valid && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 border-t border-emerald-200/60 dark:border-emerald-800/60">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Dompet:</span>
                        <span className="font-bold font-mono">{parsedPreview.walletsCount}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Transaksi:</span>
                        <span className="font-bold font-mono">{parsedPreview.transactionsCount}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Target:</span>
                        <span className="font-bold font-mono">{parsedPreview.goalsCount}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block text-[10px]">Anggaran:</span>
                        <span className="font-bold font-mono">{parsedPreview.budgetsCount}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Warning box */}
              <div className="flex items-start space-x-3 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <p>
                  <strong>Perhatian:</strong> Pemulihan database akan menimpa seluruh dompet, transaksi, target, dan anggaran yang ada di peramban saat ini dengan data dari file cadangan.
                </p>
              </div>

              {/* Result Status Message */}
              {restoreStatus.type !== 'idle' && (
                <div
                  className={`p-3.5 rounded-xl text-xs font-medium ${
                    restoreStatus.type === 'success'
                      ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200'
                      : 'bg-rose-100 text-rose-900 dark:bg-rose-900/60 dark:text-rose-200'
                  }`}
                >
                  {restoreStatus.message}
                </div>
              )}

              {/* Submit Restore button */}
              <button
                onClick={handleExecuteRestore}
                disabled={!parsedPreview || !parsedPreview.valid}
                className="w-full inline-flex items-center justify-center space-x-2 px-5 py-3 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 disabled:bg-slate-300 disabled:dark:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white rounded-xl font-semibold shadow-md transition cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Terapkan & Pulihkan Database Sekarang</span>
              </button>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="flex items-center space-x-1.5">
            <HardDrive className="w-3.5 h-3.5 text-emerald-500" />
            <span>Penyimpanan Lokal Offline 100% Aman</span>
          </span>
          <button
            onClick={() => setIsBackupModalOpen(false)}
            className="px-3 py-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg font-medium transition"
          >
            Tutup
          </button>
        </div>
      </motion.div>
    </div>
  );
};
