import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  X,
  Upload,
  FileText,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Building2,
  Sparkles,
  ArrowRight,
  RefreshCw,
  SlidersHorizontal,
  Check,
  Trash2,
  HelpCircle,
  TrendingUp,
  TrendingDown,
  Info,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { formatRupiah, formatDateIndo } from '../../utils/formatters';
import {
  parseBankStatementText,
  ParsedBankItem,
  SAMPLE_STATEMENTS,
} from '../../utils/bankStatementParser';
import { CATEGORIES } from '../../data/initialData';
import { TransactionType } from '../../types';

export const BankStatementImportModal: React.FC = () => {
  const {
    wallets,
    transactions,
    isBankImportModalOpen,
    setIsBankImportModalOpen,
    bankImportTargetWalletId,
    setBankImportTargetWalletId,
    batchImportTransactions,
    setActiveTab,
  } = useApp();

  // State
  const [targetWalletId, setTargetWalletId] = useState<string>('');
  const [activeInputTab, setActiveInputTab] = useState<'paste' | 'file'>('paste');
  const [rawText, setRawText] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [parsedItems, setParsedItems] = useState<ParsedBankItem[]>([]);
  const [hasParsed, setHasParsed] = useState<boolean>(false);
  const [autoUpdateBalance, setAutoUpdateBalance] = useState<boolean>(true);
  const [successCount, setSuccessCount] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Sync selected wallet from props/state
  useEffect(() => {
    if (bankImportTargetWalletId) {
      setTargetWalletId(bankImportTargetWalletId);
    } else if (wallets.length > 0 && !targetWalletId) {
      // Prefer a bank type wallet if available
      const bankWallet = wallets.find(w => w.type === 'bank') || wallets[0];
      setTargetWalletId(bankWallet.id);
    }
  }, [bankImportTargetWalletId, wallets, isBankImportModalOpen]);

  // Reset when opening
  useEffect(() => {
    if (isBankImportModalOpen) {
      setSuccessCount(null);
    }
  }, [isBankImportModalOpen]);

  const targetWallet = useMemo(() => {
    return wallets.find(w => w.id === targetWalletId) || wallets[0];
  }, [wallets, targetWalletId]);

  // Categories list
  const incomeCategoryNames = useMemo(() => CATEGORIES.income.map(c => c.name), []);
  const expenseCategoryNames = useMemo(() => CATEGORIES.expense.map(c => c.name), []);

  // Handle parsing action
  const handleParse = (textToParse?: string) => {
    setErrorMsg('');
    const text = textToParse !== undefined ? textToParse : rawText;
    if (!text.trim()) {
      setErrorMsg('Silakan tempel teks mutasi atau unggah file terlebih dahulu.');
      return;
    }

    const items = parseBankStatementText(text, transactions);
    setParsedItems(items);
    setHasParsed(true);
    setSuccessCount(null);
  };

  // Handle File Upload (CSV, TXT)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = event => {
      const content = event.target?.result as string;
      setRawText(content);
      handleParse(content);
    };
    reader.readAsText(file);
  };

  // Sample data quick insert
  const handleLoadSample = (bank: 'BCA' | 'MANDIRI' | 'BRI') => {
    const sample = SAMPLE_STATEMENTS[bank];
    setRawText(sample);
    setFileName(`Contoh_Mutasi_${bank}.txt`);
    handleParse(sample);
  };

  // Table item interactions
  const handleToggleSelect = (id: string) => {
    setParsedItems(prev =>
      prev.map(item => (item.id === id ? { ...item, selected: !item.selected } : item))
    );
  };

  const handleSelectAll = (select: boolean) => {
    setParsedItems(prev => prev.map(item => ({ ...item, selected: select })));
  };

  const handleSelectNonDuplicates = () => {
    setParsedItems(prev =>
      prev.map(item => ({ ...item, selected: !item.isDuplicate }))
    );
  };

  const handleUpdateItem = (id: string, updates: Partial<ParsedBankItem>) => {
    setParsedItems(prev =>
      prev.map(item => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const handleDeleteItem = (id: string) => {
    setParsedItems(prev => prev.filter(item => item.id !== id));
  };

  // Summary of selected items
  const selectedItems = useMemo(() => parsedItems.filter(i => i.selected), [parsedItems]);
  const duplicateCount = useMemo(() => parsedItems.filter(i => i.isDuplicate).length, [parsedItems]);

  const selectedIncomeTotal = useMemo(
    () => selectedItems.filter(i => i.type === 'income').reduce((sum, i) => sum + i.amount, 0),
    [selectedItems]
  );

  const selectedExpenseTotal = useMemo(
    () => selectedItems.filter(i => i.type === 'expense').reduce((sum, i) => sum + i.amount, 0),
    [selectedItems]
  );

  const netImpact = selectedIncomeTotal - selectedExpenseTotal;

  // Execute Import
  const handleExecuteImport = () => {
    setErrorMsg('');
    if (selectedItems.length === 0) {
      setErrorMsg('Pilih setidaknya satu transaksi untuk diimpor.');
      return;
    }

    if (!targetWallet) {
      setErrorMsg('Buat atau pilih dompet/rekening tujuan terlebih dahulu di menu Dompet & Rekening.');
      return;
    }

    const payload = selectedItems.map(item => ({
      type: item.type,
      amount: item.amount,
      date: item.date,
      category: item.category,
      walletId: targetWallet.id,
      notes: `${item.description} (Import Rekening)`,
    }));

    const count = batchImportTransactions(payload, autoUpdateBalance);
    setSuccessCount(count);
  };

  const handleClose = () => {
    setIsBankImportModalOpen(false);
    setBankImportTargetWalletId(null);
    setHasParsed(false);
    setParsedItems([]);
    setRawText('');
    setFileName('');
    setSuccessCount(null);
  };

  const handleFinishAndViewTransactions = () => {
    handleClose();
    setActiveTab('transactions');
  };

  if (!isBankImportModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-900/80">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Tarik / Import Mutasi Rekening Bank
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                  Auto-Detect
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Baca e-Statement mutasi m-banking otomatis ke riwayat transaksi tanpa input manual.
              </p>
            </div>
          </div>

          <button
            onClick={handleClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Success screen state */}
          {successCount !== null ? (
            <div className="py-10 text-center space-y-5 animate-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div>
                <h4 className="text-2xl font-bold text-slate-900 dark:text-white">
                  Berhasil Mengimpor {successCount} Transaksi!
                </h4>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                  Semua mutasi telah otomatis dicatat ke rekening{' '}
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {targetWallet?.name}
                  </span>
                  {autoUpdateBalance ? ' dan saldo rekening telah disinkronkan otomatis.' : '.'}
                </p>
              </div>

              {/* Quick Summary Pill */}
              <div className="inline-flex flex-wrap justify-center items-center gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs font-mono">
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  + {formatRupiah(selectedIncomeTotal)} Masuk
                </span>
                <span className="text-slate-300 dark:text-slate-600">|</span>
                <span className="text-rose-600 dark:text-rose-400 font-semibold">
                  - {formatRupiah(selectedExpenseTotal)} Keluar
                </span>
                <span className="text-slate-300 dark:text-slate-600">|</span>
                <span className="text-slate-700 dark:text-slate-300 font-semibold">
                  Net: {formatRupiah(netImpact)}
                </span>
              </div>

              <div className="flex justify-center space-x-3 pt-3">
                <button
                  onClick={() => {
                    setSuccessCount(null);
                    setHasParsed(false);
                    setRawText('');
                    setParsedItems([]);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                >
                  Impor Rekening Lain
                </button>
                <button
                  onClick={handleFinishAndViewTransactions}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition"
                >
                  Lihat Riwayat Transaksi
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Target Wallet Selection & Security Banner */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2 space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center space-x-1.5">
                    <Building2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Pilih Rekening Tujuan di SaveMoney:</span>
                  </label>
                  <select
                    value={targetWalletId}
                    onChange={e => setTargetWalletId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                  >
                    {wallets.length === 0 ? (
                      <option value="">Belum ada dompet — buat dompet dulu di menu Dompet &amp; Rekening</option>
                    ) : (
                      wallets.map(w => (
                        <option key={w.id} value={w.id}>
                          {w.name} ({w.accountNumber}) — Saldo Saat Ini: {formatRupiah(w.balance)}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="p-3 rounded-2xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 flex items-start space-x-2.5">
                  <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                  <div className="text-[11px] text-blue-800 dark:text-blue-300 leading-relaxed">
                    <span className="font-semibold block">100% Aman & Privat</span>
                    Semua proses parsing dilakukan di browser lokal Anda tanpa dikirim ke server luar.
                  </div>
                </div>
              </div>

              {/* Input Tabs (Paste vs Upload) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
                  <div className="flex space-x-2">
                    <button
                      type="button"
                      onClick={() => setActiveInputTab('paste')}
                      className={`pb-2.5 px-3 text-xs font-semibold transition border-b-2 flex items-center space-x-2 ${
                        activeInputTab === 'paste'
                          ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                          : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                      }`}
                    >
                      <FileText className="w-4 h-4" />
                      <span>Salin & Tempel Teks (m-Banking / SMS)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveInputTab('file')}
                      className={`pb-2.5 px-3 text-xs font-semibold transition border-b-2 flex items-center space-x-2 ${
                        activeInputTab === 'file'
                          ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                          : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                      }`}
                    >
                      <Upload className="w-4 h-4" />
                      <span>Unggah File (CSV / TXT)</span>
                    </button>
                  </div>

                  {/* Sample Data Quick Buttons */}
                  <div className="hidden sm:flex items-center space-x-1.5 pb-2">
                    <span className="text-[11px] text-slate-400 flex items-center space-x-1 mr-1">
                      <Sparkles className="w-3 h-3 text-amber-500" />
                      <span>Coba contoh:</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleLoadSample('BCA')}
                      className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 hover:bg-blue-200 transition"
                    >
                      BCA
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLoadSample('MANDIRI')}
                      className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-sky-100 dark:bg-sky-900/60 text-sky-700 dark:text-sky-300 hover:bg-sky-200 transition"
                    >
                      Mandiri
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLoadSample('BRI')}
                      className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-200 transition"
                    >
                      BRI
                    </button>
                  </div>
                </div>

                {activeInputTab === 'paste' ? (
                  <div className="space-y-2">
                    <textarea
                      rows={5}
                      value={rawText}
                      onChange={e => setRawText(e.target.value)}
                      placeholder={`Tempel baris mutasi bank Anda di sini. Contoh format KlikBCA / Livin / BRImo:
02/10 TRSF E-BANKING CR 500,000.00 CR 1,500,000.00
03/10 QRIS INDOMARET JAKARTA 45,500.00 DB 1,454,500.00
05/10 BIAYA ADM 15,000.00 DB 1,439,500.00`}
                      className="w-full p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-xs font-mono text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                      <span>Mendukung format BCA (DB/CR), Mandiri (Debet/Kredit), BRI, Jago, SeaBank, dll.</span>
                      {rawText && (
                        <button
                          type="button"
                          onClick={() => {
                            setRawText('');
                            setParsedItems([]);
                            setHasParsed(false);
                          }}
                          className="text-rose-500 hover:underline"
                        >
                          Bersihkan Teks
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 text-center hover:border-blue-500 dark:hover:border-blue-400 transition bg-slate-50/50 dark:bg-slate-800/30">
                    <FileSpreadsheet className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {fileName ? fileName : 'Pilih file e-Statement (.csv / .txt)'}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Unduh mutasi rekening dari internet banking BCA, Mandiri, BRI, dll. lalu unggah ke sini
                    </p>
                    <label className="inline-flex items-center space-x-1.5 mt-3 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Pilih Berkas Komputer / HP</span>
                      <input
                        type="file"
                        accept=".csv,.txt,.tsv"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                )}

                {errorMsg && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-center space-x-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Parse action button */}
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => handleParse()}
                    className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Analisis & Ekstrak Mutasi</span>
                  </button>
                </div>
              </div>

              {/* Parsed Results Section */}
              {hasParsed && (
                <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                  {/* Results Header & Summary Stats */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                        <span>Hasil Deteksi: {parsedItems.length} Mutasi Ditemukan</span>
                        {duplicateCount > 0 && (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                            <AlertTriangle className="w-3 h-3" />
                            <span>{duplicateCount} Kemungkinan Duplikat</span>
                          </span>
                        )}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Periksa, sesuaikan kategori, atau batalkan centang transaksi yang tidak ingin dimasukkan.
                      </p>
                    </div>

                    {/* Batch Select Controls */}
                    <div className="flex items-center space-x-2 text-xs">
                      <button
                        type="button"
                        onClick={() => handleSelectAll(true)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition font-medium"
                      >
                        Pilih Semua
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectAll(false)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition font-medium"
                      >
                        Batalkan Semua
                      </button>
                      {duplicateCount > 0 && (
                        <button
                          type="button"
                          onClick={handleSelectNonDuplicates}
                          className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 transition font-medium"
                        >
                          Hanya Yang Baru
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Summary Metric Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <p className="text-[11px] text-slate-400">Dipilih untuk Diimpor</p>
                      <p className="text-base font-bold font-mono text-slate-900 dark:text-white">
                        {selectedItems.length} dari {parsedItems.length}
                      </p>
                    </div>

                    <div className="p-3 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60">
                      <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center space-x-1">
                        <TrendingUp className="w-3 h-3" />
                        <span>Total Pemasukan</span>
                      </p>
                      <p className="text-sm font-bold font-mono text-emerald-700 dark:text-emerald-300 truncate">
                        +{formatRupiah(selectedIncomeTotal)}
                      </p>
                    </div>

                    <div className="p-3 rounded-2xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60">
                      <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium flex items-center space-x-1">
                        <TrendingDown className="w-3 h-3" />
                        <span>Total Pengeluaran</span>
                      </p>
                      <p className="text-sm font-bold font-mono text-rose-700 dark:text-rose-300 truncate">
                        -{formatRupiah(selectedExpenseTotal)}
                      </p>
                    </div>

                    <div className="p-3 rounded-2xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60">
                      <p className="text-[11px] text-blue-600 dark:text-blue-400 font-medium">
                        Dampak Bersih Saldo
                      </p>
                      <p
                        className={`text-sm font-bold font-mono truncate ${
                          netImpact >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {netImpact >= 0 ? '+' : ''}
                        {formatRupiah(netImpact)}
                      </p>
                    </div>
                  </div>

                  {/* Table of Parsed Items */}
                  {parsedItems.length === 0 ? (
                    <div className="p-8 text-center bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs text-slate-500">
                      Tidak ada mutasi yang berhasil diekstrak. Pastikan teks mutasi memiliki tanggal dan nominal yang jelas.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 max-h-72">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-100 dark:bg-slate-800/80 sticky top-0 z-10 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700">
                          <tr>
                            <th className="p-3 w-10 text-center">
                              <input
                                type="checkbox"
                                checked={selectedItems.length === parsedItems.length && parsedItems.length > 0}
                                onChange={e => handleSelectAll(e.target.checked)}
                                className="rounded-sm text-blue-600 focus:ring-blue-500"
                              />
                            </th>
                            <th className="p-3 w-28">Tanggal</th>
                            <th className="p-3 w-24">Tipe</th>
                            <th className="p-3">Keterangan Mutasi</th>
                            <th className="p-3 w-36">Kategori</th>
                            <th className="p-3 w-32 text-right">Nominal</th>
                            <th className="p-3 w-10 text-center"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900">
                          {parsedItems.map(item => (
                            <tr
                              key={item.id}
                              className={`transition hover:bg-slate-50/80 dark:hover:bg-slate-800/50 ${
                                item.isDuplicate
                                  ? 'bg-amber-50/30 dark:bg-amber-950/20'
                                  : item.selected
                                  ? ''
                                  : 'opacity-50'
                              }`}
                            >
                              <td className="p-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={item.selected}
                                  onChange={() => handleToggleSelect(item.id)}
                                  className="rounded-sm text-blue-600 focus:ring-blue-500"
                                />
                              </td>
                              <td className="p-3 whitespace-nowrap">
                                <input
                                  type="date"
                                  value={item.date}
                                  onChange={e =>
                                    handleUpdateItem(item.id, { date: e.target.value })
                                  }
                                  className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-mono"
                                />
                              </td>
                              <td className="p-3 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextType: TransactionType =
                                      item.type === 'expense' ? 'income' : 'expense';
                                    const nextCat =
                                      nextType === 'income'
                                        ? 'Lainnya (Pemasukan)'
                                        : 'Belanja & Kebutuhan';
                                    handleUpdateItem(item.id, {
                                      type: nextType,
                                      category: nextCat,
                                    });
                                  }}
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase transition ${
                                    item.type === 'income'
                                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                                      : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                                  }`}
                                >
                                  {item.type === 'income' ? 'Masuk' : 'Keluar'}
                                </button>
                              </td>
                              <td className="p-3">
                                <div className="space-y-1">
                                  <input
                                    type="text"
                                    value={item.description}
                                    onChange={e =>
                                      handleUpdateItem(item.id, { description: e.target.value })
                                    }
                                    className="w-full px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                                  />
                                  {item.isDuplicate && (
                                    <span className="inline-flex items-center space-x-1 text-[10px] text-amber-600 dark:text-amber-400">
                                      <AlertTriangle className="w-3 h-3" />
                                      <span>Kemungkinan transaksi serupa sudah ada di database</span>
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="p-3 whitespace-nowrap">
                                <select
                                  value={item.category}
                                  onChange={e =>
                                    handleUpdateItem(item.id, { category: e.target.value })
                                  }
                                  className="w-full px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                                >
                                  {item.type === 'income' ? (
                                    <>
                                      {incomeCategoryNames.map(c => (
                                        <option key={c} value={c}>
                                          {c}
                                        </option>
                                      ))}
                                    </>
                                  ) : (
                                    <>
                                      {expenseCategoryNames.map(c => (
                                        <option key={c} value={c}>
                                          {c}
                                        </option>
                                      ))}
                                    </>
                                  )}
                                </select>
                              </td>
                              <td className="p-3 text-right whitespace-nowrap">
                                <span
                                  className={`font-mono font-bold ${
                                    item.type === 'income'
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-slate-900 dark:text-slate-100'
                                  }`}
                                >
                                  {item.type === 'income' ? '+' : '-'}
                                  {formatRupiah(item.amount)}
                                </span>
                              </td>
                              <td className="p-3 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteItem(item.id)}
                                  className="text-slate-400 hover:text-rose-500 transition p-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Auto-update balance switch */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                    <div className="flex items-start space-x-2.5">
                      <input
                        type="checkbox"
                        id="autoBalanceToggle"
                        checked={autoUpdateBalance}
                        onChange={e => setAutoUpdateBalance(e.target.checked)}
                        className="mt-0.5 rounded-sm text-blue-600 focus:ring-blue-500 w-4 h-4"
                      />
                      <label htmlFor="autoBalanceToggle" className="cursor-pointer">
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                          Sesuaikan saldo rekening {targetWallet?.name} otomatis
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                          Saldo dompet akan disesuaikan sebesar {formatRupiah(netImpact)} sesuai mutasi yang diimpor.
                          (Hilangkan centang jika saldo rekening Anda di aplikasi sudah cocok dengan saldo akhir mutasi bank).
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal Footer */}
        {successCount === null && (
          <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-xs text-slate-500">
              {hasParsed ? (
                <span>
                  <strong className="text-slate-900 dark:text-white">{selectedItems.length}</strong> transaksi terpilih siap diimpor ke{' '}
                  <strong className="text-blue-600 dark:text-blue-400">{targetWallet?.name}</strong>.
                </span>
              ) : (
                <span>Tempel mutasi lalu klik &quot;Analisis &amp; Ekstrak Mutasi&quot;.</span>
              )}
            </div>

            <div className="flex items-center space-x-2.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleClose}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Tutup
              </button>

              {hasParsed && (
                <button
                  type="button"
                  onClick={handleExecuteImport}
                  disabled={selectedItems.length === 0}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center space-x-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold shadow-xs transition"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>Impor {selectedItems.length} Transaksi Sekarang</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
