import { Transaction, Wallet, CategoryBudget, SavingsGoal, RecurringBill } from '../types';
import { formatRupiah, formatFullDateIndo } from './formatters';

interface ExportCSVOptions {
  transactions: Transaction[];
  wallets: Wallet[];
  goals?: SavingsGoal[];
  budgets?: CategoryBudget[];
  recurringBills?: RecurringBill[];
  title?: string;
  filenamePrefix?: string;
  includeSummarySections?: boolean;
}

const escapeCSV = (value: string | number | null | undefined): string => {
  if (value === null || value === undefined) return '""';
  const str = String(value);
  // Double escape any inner double quotes and wrap in quotes
  return `"${str.replace(/"/g, '""')}"`;
};

const formatWalletType = (type: string): string => {
  switch (type) {
    case 'bank': return 'Bank';
    case 'cash': return 'Uang Tunai (Cash)';
    case 'ewallet': return 'E-Wallet / Dompet Digital';
    case 'investment': return 'Investasi / Saham / Reksadana';
    default: return type;
  }
};

const formatTxType = (type: string): string => {
  switch (type) {
    case 'income': return 'PEMASUKAN';
    case 'expense': return 'PENGELUARAN';
    case 'transfer': return 'TRANSFER ANTAR DOMPET';
    default: return type.toUpperCase();
  }
};

export const generateCleanCSV = ({
  transactions,
  wallets,
  goals = [],
  budgets = [],
  recurringBills = [],
  title = 'Laporan Mutasi Keuangan Pribadi',
  includeSummarySections = true,
}: ExportCSVOptions): string => {
  const walletMap = new Map(wallets.map(w => [w.id, w]));

  const now = new Date();
  const exportTimestamp = now.toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    dateStyle: 'full',
    timeStyle: 'medium',
  });

  // Calculate statistics
  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalTransfers = transactions
    .filter(t => t.type === 'transfer')
    .reduce((sum, t) => sum + t.amount, 0);

  const netCashflow = totalIncome - totalExpense;
  const currentTotalNetWorth = wallets.reduce((sum, w) => sum + w.balance, 0);

  const lines: string[] = [];

  // ==========================================
  // 1. HEADER & RINGKASAN METADATA LAPORAN
  // ==========================================
  lines.push(escapeCSV('===================================================================================================='));
  lines.push(escapeCSV(`LAPORAN KEUANGAN PRIBADI - SAVEMONEY PRO (OFFLINE)`));
  lines.push(escapeCSV(title));
  lines.push(escapeCSV('===================================================================================================='));
  lines.push([escapeCSV('Waktu Ekspor'), escapeCSV(exportTimestamp)].join(','));
  lines.push([escapeCSV('Total Transaksi Diekspor'), escapeCSV(`${transactions.length} Transaksi`)].join(','));
  lines.push([escapeCSV('Total Pemasukan (IDR)'), totalIncome, escapeCSV(formatRupiah(totalIncome))].join(','));
  lines.push([escapeCSV('Total Pengeluaran (IDR)'), totalExpense, escapeCSV(formatRupiah(totalExpense))].join(','));
  lines.push([escapeCSV('Surplus / Defisit Kas (IDR)'), netCashflow, escapeCSV(formatRupiah(netCashflow))].join(','));
  lines.push([escapeCSV('Total Volume Transfer (IDR)'), totalTransfers, escapeCSV(formatRupiah(totalTransfers))].join(','));
  lines.push([escapeCSV('Total Saldo Seluruh Dompet Saat Ini (IDR)'), currentTotalNetWorth, escapeCSV(formatRupiah(currentTotalNetWorth))].join(','));
  lines.push(escapeCSV('')); // Blank row separator

  // ==========================================
  // 2. TABEL UTAMA RIWAYAT TRANSAKSI
  // ==========================================
  lines.push(escapeCSV('--- DAFTAR DETAIL TRANSAKSI LENGKAP ---'));

  const tableHeaders = [
    'No.',
    'ID Transaksi',
    'Tanggal (YYYY-MM-DD)',
    'Hari / Tanggal Lengkap',
    'Tipe Transaksi',
    'Kategori',
    'Nominal Angka (IDR)',
    'Format Nominal',
    'Arus Kas (+/- IDR)',
    'Dompet / Rekening Asal',
    'Jenis Akun Asal',
    'Nomor Rekening Asal',
    'Dompet Tujuan (Transfer)',
    'Catatan / Keterangan Transaksi',
    'Waktu Input Sistem',
  ];

  lines.push(tableHeaders.map(h => escapeCSV(h)).join(','));

  transactions.forEach((t, index) => {
    const sourceWallet = walletMap.get(t.walletId);
    const destWallet = t.toWalletId ? walletMap.get(t.toWalletId) : null;

    const sourceWalletName = sourceWallet ? sourceWallet.name : t.walletId;
    const sourceWalletType = sourceWallet ? formatWalletType(sourceWallet.type) : '-';
    const sourceWalletAccountNo = sourceWallet?.accountNumber ? sourceWallet.accountNumber : '-';

    const destWalletName = destWallet ? destWallet.name : (t.toWalletId ? t.toWalletId : '-');

    const signedAmount = t.type === 'income' ? t.amount : t.type === 'expense' ? -t.amount : 0;
    const signedFormat = t.type === 'income'
      ? `+${formatRupiah(t.amount)}`
      : t.type === 'expense'
      ? `-${formatRupiah(t.amount)}`
      : formatRupiah(t.amount);

    const row = [
      index + 1, // No
      escapeCSV(t.id), // ID
      escapeCSV(t.date), // Tanggal
      escapeCSV(formatFullDateIndo(t.date)), // Hari & Tanggal Lengkap
      escapeCSV(formatTxType(t.type)), // Tipe Transaksi
      escapeCSV(t.category), // Kategori
      t.amount, // Nominal Angka Murni (Numerik untuk rumus Excel)
      escapeCSV(signedFormat), // Format Rupiah
      signedAmount, // Arus Kas Bersih (+ / -)
      escapeCSV(sourceWalletName), // Dompet Asal
      escapeCSV(sourceWalletType), // Jenis Akun Asal
      escapeCSV(sourceWalletAccountNo), // No Rekening
      escapeCSV(destWalletName), // Dompet Tujuan
      escapeCSV(t.notes ? t.notes.trim() : '-'), // Catatan
      escapeCSV(t.createdAt || t.date), // Timestamp
    ];

    lines.push(row.join(','));
  });

  // ==========================================
  // 3. SECTION TAMBAHAN (RINGKASAN DOMPET & KEUANGAN)
  // ==========================================
  if (includeSummarySections && wallets.length > 0) {
    lines.push(escapeCSV(''));
    lines.push(escapeCSV(''));
    lines.push(escapeCSV('--- RINGKASAN SALDO DOMPET & REKENING SAAT INI ---'));

    const walletHeaders = [
      'No.',
      'Nama Dompet / Rekening',
      'Tipe Akun',
      'Nomor Rekening / Akun',
      'Saldo Saat Ini (Angka IDR)',
      'Saldo Format Rupiah',
    ];
    lines.push(walletHeaders.map(h => escapeCSV(h)).join(','));

    wallets.forEach((w, idx) => {
      lines.push([
        idx + 1,
        escapeCSV(w.name),
        escapeCSV(formatWalletType(w.type)),
        escapeCSV(w.accountNumber || '-'),
        w.balance,
        escapeCSV(formatRupiah(w.balance)),
      ].join(','));
    });

    // Goals summary if available
    if (goals.length > 0) {
      lines.push(escapeCSV(''));
      lines.push(escapeCSV('--- RINGKASAN TARGET TABUNGAN (SAVINGS GOALS) ---'));
      const goalHeaders = [
        'No.',
        'Nama Target Tabungan',
        'Terkumpul (IDR)',
        'Target Total (IDR)',
        'Persentase Capaian (%)',
        'Tenggat Waktu',
        'Status Target',
      ];
      lines.push(goalHeaders.map(h => escapeCSV(h)).join(','));

      goals.forEach((g, idx) => {
        const pct = g.targetAmount > 0 ? Math.round((g.currentAmount / g.targetAmount) * 100) : 0;
        lines.push([
          idx + 1,
          escapeCSV(g.name),
          g.currentAmount,
          g.targetAmount,
          `${pct}%`,
          escapeCSV(g.deadline || '-'),
          escapeCSV(g.isCompleted || g.currentAmount >= g.targetAmount ? 'Tercapai (Selesai)' : 'Dalam Proses'),
        ].join(','));
      });
    }

    // Budgets summary if available
    if (budgets.length > 0) {
      lines.push(escapeCSV(''));
      lines.push(escapeCSV('--- RINGKASAN ANGGARAN KATEGORI (BUDGETS) ---'));
      const budgetHeaders = [
        'No.',
        'Kategori Anggaran',
        'Bulan / Periode',
        'Batas Anggaran (IDR)',
        'Format Rupiah',
      ];
      lines.push(budgetHeaders.map(h => escapeCSV(h)).join(','));

      budgets.forEach((b, idx) => {
        lines.push([
          idx + 1,
          escapeCSV(b.category),
          escapeCSV(b.monthYear),
          b.monthlyLimit,
          escapeCSV(formatRupiah(b.monthlyLimit)),
        ].join(','));
      });
    }

    // Recurring bills if available
    if (recurringBills.length > 0) {
      lines.push(escapeCSV(''));
      lines.push(escapeCSV('--- DAFTAR TAGIHAN & PEMASUKAN RUTIN ---'));
      const recurringHeaders = [
        'No.',
        'Nama Tagihan / Rutinitas',
        'Tipe',
        'Frekuensi',
        'Nominal (IDR)',
        'Jatuh Tempo Berikutnya',
        'Status',
      ];
      lines.push(recurringHeaders.map(h => escapeCSV(h)).join(','));

      recurringBills.forEach((r, idx) => {
        lines.push([
          idx + 1,
          escapeCSV(r.name),
          escapeCSV(r.type === 'income' ? 'Pemasukan Rutin' : 'Tagihan / Pengeluaran Rutin'),
          escapeCSV(r.frequency),
          r.amount,
          escapeCSV(r.nextDueDate),
          escapeCSV(r.isActive ? 'Aktif' : 'Nonaktif'),
        ].join(','));
      });
    }
  }

  // UTF-8 Byte Order Mark for flawless Excel / Google Sheets character & currency parsing
  return '\uFEFF' + lines.join('\r\n');
};

export const downloadCSVFile = (csvContent: string, fileName: string) => {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
