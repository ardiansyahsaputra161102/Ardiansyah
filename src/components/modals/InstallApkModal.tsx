import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  X,
  Smartphone,
  Download,
  CheckCircle2,
  Terminal,
  Copy,
  Check,
  ShieldCheck,
  HardDrive,
  WifiOff,
  Layers,
  Sparkles,
} from 'lucide-react';

export const InstallApkModal: React.FC = () => {
  const {
    isInstallModalOpen,
    setIsInstallModalOpen,
    installPromptAvailable,
    promptInstallPWA,
    wallets,
    transactions,
  } = useApp();

  const [copiedTab, setCopiedTab] = useState<string | null>(null);
  const [activeGuideTab, setActiveGuideTab] = useState<'pwa' | 'capacitor'>('pwa');

  if (!isInstallModalOpen) return null;

  const capacitorCommands = `# 1. Ekspor & Unduh file ZIP project ini (Menu Settings AI Studio)
# 2. Buka terminal di folder project yang sudah di-ekstrak:
npm install

# 3. Inisialisasi Android project via Capacitor:
npx cap add android

# 4. Sinkronisasikan file web ke Android container:
npm run build && npx cap sync

# 5. Buka di Android Studio & build APK mandiri (atau run langsung):
npx cap open android
# (Di Android Studio: Menu Build > Build Bundle(s) / APK(s) > Build APK(s))`;

  const handleCopy = (text: string, tabId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedTab(tabId);
    setTimeout(() => setCopiedTab(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-900 border-b border-emerald-500/20 flex items-center justify-between text-white">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold font-display text-white flex items-center space-x-2">
                <span>Pasang / Build APK Android</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  100% Offline
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Instal langsung ke layar smartphone atau build file .apk mandiri
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsInstallModalOpen(false)}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800/80 rounded-xl transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-700 dark:text-slate-300 text-sm">
          {/* Offline verification badge */}
          <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                  Data 100% Tersimpan di HP Anda
                </p>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                  {wallets.length} Dompet • {transactions.length} Transaksi tersimpan lokal (Offline).
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-1 text-emerald-600 dark:text-emerald-400 text-xs font-bold bg-emerald-100 dark:bg-emerald-900/60 px-2.5 py-1 rounded-xl">
              <WifiOff className="w-3.5 h-3.5 mr-1" />
              <span>No Server</span>
            </div>
          </div>

          {/* Guide Selector Tabs */}
          <div className="flex bg-slate-100 dark:bg-slate-800/70 p-1 rounded-2xl">
            <button
              onClick={() => setActiveGuideTab('pwa')}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 cursor-pointer ${
                activeGuideTab === 'pwa'
                  ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              <span>Instal Instan ke HP (PWA)</span>
            </button>
            <button
              onClick={() => setActiveGuideTab('capacitor')}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 cursor-pointer ${
                activeGuideTab === 'capacitor'
                  ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Terminal className="w-4 h-4" />
              <span>Build File APK Standalone</span>
            </button>
          </div>

          {/* TAB 1: PWA Instant Install */}
          {activeGuideTab === 'pwa' && (
            <div className="space-y-4">
              {installPromptAvailable ? (
                <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white space-y-3 shadow-md">
                  <div className="flex items-center justify-between">
                    <div className="font-bold flex items-center space-x-2">
                      <Sparkles className="w-4 h-4" />
                      <span>Browser Siap Menginstal!</span>
                    </div>
                    <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full font-medium">1-Click</span>
                  </div>
                  <p className="text-xs text-emerald-100 leading-relaxed">
                    Browser Anda mendukung pemasangan langsung. Klik tombol di bawah untuk menambahkan ikon SaveMoney Pro ke layar beranda smartphone Anda.
                  </p>
                  <button
                    onClick={promptInstallPWA}
                    className="w-full py-2.5 bg-white text-emerald-800 hover:bg-emerald-50 rounded-xl font-bold text-xs shadow-md transition flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-emerald-600" />
                    <span>Pasang Aplikasi Sekarang</span>
                  </button>
                </div>
              ) : null}

              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Langkah Manual di Android (Google Chrome)
                </p>
                <div className="space-y-2.5">
                  <div className="flex items-start space-x-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                    <div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Buka aplikasi ini di browser <strong className="text-slate-900 dark:text-white">Google Chrome</strong> pada HP Android Anda.
                    </p>
                  </div>
                  <div className="flex items-start space-x-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                    <div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Ketuk menu <strong className="text-slate-900 dark:text-white">titik tiga (⋮)</strong> di sudut kanan atas browser.
                    </p>
                  </div>
                  <div className="flex items-start space-x-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                    <div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Pilih <strong className="text-slate-900 dark:text-white">"Tambahkan ke Layar Utama" (Add to Home screen)</strong> atau <strong className="text-slate-900 dark:text-white">"Instal aplikasi"</strong>.
                    </p>
                  </div>
                  <div className="flex items-start space-x-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                    <div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      4
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Aplikasi akan otomatis muncul di menu aplikasi HP Android Anda dan dapat dibuka 100% offline tanpa kuota internet.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Standalone APK Build */}
          {activeGuideTab === 'capacitor' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-slate-950 text-slate-200 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-400 flex items-center space-x-1.5">
                    <Terminal className="w-4 h-4" />
                    <span>Konfigurasi Capacitor (capacitor.config.json) Sudah Terpasang</span>
                  </span>
                  <button
                    onClick={() => handleCopy(capacitorCommands, 'cap')}
                    className="inline-flex items-center space-x-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition cursor-pointer"
                  >
                    {copiedTab === 'cap' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Salin Perintah</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="text-[11px] font-mono text-slate-300 overflow-x-auto p-2 bg-slate-900 rounded-lg border border-slate-800/80 leading-relaxed">
                  {capacitorCommands}
                </pre>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  📁 File Output APK:
                </p>
                <p className="text-[11px] leading-relaxed">
                  File APK Android Anda akan berlokasi di folder: <br />
                  <code className="bg-slate-200 dark:bg-slate-900 px-1.5 py-0.5 rounded text-emerald-600 dark:text-emerald-400 font-mono">
                    android/app/build/outputs/apk/debug/app-debug.apk
                  </code>
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            onClick={() => setIsInstallModalOpen(false)}
            className="px-5 py-2.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
