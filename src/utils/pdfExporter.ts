import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Transaction, Wallet, CategoryBudget, SavingsGoal, RecurringBill } from '../types';
import { formatRupiah, formatFullDateIndo, getMonthNameIndo } from './formatters';

interface GenerateMonthlyPDFOptions {
  monthYear: string; // e.g. '2026-08'
  transactions: Transaction[];
  wallets: Wallet[];
  budgets?: CategoryBudget[];
  goals?: SavingsGoal[];
  recurringBills?: RecurringBill[];
  filterWalletId?: string;
}

// Generate canvas image data URL for charts
function generatePieChartCanvas(
  categories: { name: string; value: number; color: string; percentage: number }[],
  width = 600,
  height = 340
): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  if (categories.length === 0) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Tidak ada data pengeluaran di periode ini', width / 2, height / 2);
    return canvas.toDataURL('image/png');
  }

  const total = categories.reduce((sum, c) => sum + c.value, 0);
  const centerX = 160;
  const centerY = height / 2;
  const outerRadius = 110;
  const innerRadius = 55;

  let currentAngle = -0.5 * Math.PI;

  categories.forEach((cat) => {
    const sliceAngle = (cat.value / total) * 2 * Math.PI;

    // Draw slice
    ctx.beginPath();
    ctx.arc(centerX, centerY, outerRadius, currentAngle, currentAngle + sliceAngle);
    ctx.arc(centerX, centerY, innerRadius, currentAngle + sliceAngle, currentAngle, true);
    ctx.closePath();

    ctx.fillStyle = cat.color || '#3b82f6';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    currentAngle += sliceAngle;
  });

  // Center Text in donut
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PENGELUARAN', centerX, centerY - 6);
  ctx.fillStyle = '#64748b';
  ctx.font = '10px sans-serif';
  ctx.fillText(formatRupiah(total), centerX, centerY + 12);

  // Draw Legend on the right
  const legendStartX = 320;
  let legendY = 30;
  const maxLegendItems = Math.min(categories.length, 8);

  ctx.textAlign = 'left';
  for (let i = 0; i < maxLegendItems; i++) {
    const cat = categories[i];
    // Color dot
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(legendStartX, legendY - 9, 14, 14, 4) : ctx.rect(legendStartX, legendY - 9, 14, 14);
    ctx.fillStyle = cat.color || '#3b82f6';
    ctx.fill();

    // Text Label & Percentage
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 11px sans-serif';
    const truncatedName = cat.name.length > 18 ? cat.name.slice(0, 16) + '...' : cat.name;
    ctx.fillText(`${truncatedName} (${cat.percentage}%)`, legendStartX + 22, legendY + 2);

    // Value
    ctx.fillStyle = '#64748b';
    ctx.font = '10px sans-serif';
    ctx.fillText(formatRupiah(cat.value), legendStartX + 22, legendY + 16);

    legendY += 34;
  }

  if (categories.length > 8) {
    const othersCount = categories.length - 8;
    const othersSum = categories.slice(8).reduce((sum, c) => sum + c.value, 0);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'italic 10px sans-serif';
    ctx.fillText(`+ ${othersCount} kategori lainnya (${formatRupiah(othersSum)})`, legendStartX + 22, legendY + 4);
  }

  return canvas.toDataURL('image/png');
}

// Generate Cashflow Comparison Bar Canvas
function generateCashflowBarCanvas(
  income: number,
  expense: number,
  net: number,
  width = 600,
  height = 160
): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  const maxValue = Math.max(income, expense, Math.abs(net), 1);
  const barWidth = 120;
  const maxBarHeight = 90;
  const baseY = 120;

  const items = [
    { label: 'Pemasukan', value: income, color: '#10b981', x: 80 },
    { label: 'Pengeluaran', value: expense, color: '#ef4444', x: 240 },
    { label: net >= 0 ? 'Surplus Kas' : 'Defisit Kas', value: Math.abs(net), color: net >= 0 ? '#3b82f6' : '#f59e0b', x: 400 },
  ];

  items.forEach((item) => {
    const barHeight = Math.max(4, (item.value / maxValue) * maxBarHeight);
    const y = baseY - barHeight;

    // Bar
    ctx.fillStyle = item.color;
    if (ctx.roundRect) {
      ctx.beginPath();
      ctx.roundRect(item.x, y, barWidth, barHeight, [6, 6, 0, 0]);
      ctx.fill();
    } else {
      ctx.fillRect(item.x, y, barWidth, barHeight);
    }

    // Value above bar
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(formatRupiah(item.value), item.x + barWidth / 2, y - 6);

    // Label below bar
    ctx.fillStyle = '#475569';
    ctx.font = '10px sans-serif';
    ctx.fillText(item.label, item.x + barWidth / 2, baseY + 18);
  });

  // Base line
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(40, baseY);
  ctx.lineTo(560, baseY);
  ctx.stroke();

  return canvas.toDataURL('image/png');
}

export const generateMonthlyPDF = ({
  monthYear,
  transactions,
  wallets,
  budgets = [],
  goals = [],
  recurringBills = [],
  filterWalletId = 'all',
}: GenerateMonthlyPDFOptions): jsPDF => {
  const [yearStr, monthStr] = monthYear.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);
  const monthName = getMonthNameIndo(month - 1);
  const periodeName = `${monthName} ${year}`;

  const walletMap = new Map(wallets.map((w) => [w.id, w]));

  // Filter transactions for the requested month
  const monthlyTxs = transactions.filter((t) => {
    const matchMonth = t.date.startsWith(monthYear);
    const matchWallet = filterWalletId === 'all' || t.walletId === filterWalletId || t.toWalletId === filterWalletId;
    return matchMonth && matchWallet;
  });

  // Calculations
  const incomeTxs = monthlyTxs.filter((t) => t.type === 'income');
  const expenseTxs = monthlyTxs.filter((t) => t.type === 'expense');
  const transferTxs = monthlyTxs.filter((t) => t.type === 'transfer');

  const totalIncome = incomeTxs.reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = expenseTxs.reduce((sum, t) => sum + t.amount, 0);
  const totalTransfer = transferTxs.reduce((sum, t) => sum + t.amount, 0);
  const netCashflow = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? Math.round((netCashflow / totalIncome) * 100) : 0;
  const currentTotalNetWorth = wallets.reduce((sum, w) => sum + w.balance, 0);

  // Category expense breakdown
  const categoryMap = new Map<string, number>();
  expenseTxs.forEach((t) => {
    categoryMap.set(t.category, (categoryMap.get(t.category) || 0) + t.amount);
  });

  const categoryColors = [
    '#ef4444', '#f97316', '#f59e0b', '#10b981', '#06b6d4',
    '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#64748b'
  ];

  const categoryBreakdown = Array.from(categoryMap.entries())
    .map(([name, value], idx) => ({
      name,
      value,
      color: categoryColors[idx % categoryColors.length],
      percentage: totalExpense > 0 ? Math.round((value / totalExpense) * 100) : 0,
    }))
    .sort((a, b) => b.value - a.value);

  // Create jsPDF instance
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  let currentY = 14;

  // --- 1. HEADER DOKUMEN ELEGAN ---
  // Top Banner background
  doc.setFillColor(15, 23, 42); // #0f172a Slate 900
  doc.roundedRect(margin, currentY, pageWidth - margin * 2, 28, 4, 4, 'F');

  // Emerald accent bar
  doc.setFillColor(16, 185, 129); // #10b981 Emerald 500
  doc.rect(margin, currentY, 4, 28, 'F');

  // Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('SAVEMONEY PRO — LAPORAN KEUANGAN BULANAN', margin + 8, currentY + 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184); // Slate 400
  const walletLabel = filterWalletId === 'all' ? 'Seluruh Dompet & Rekening' : (walletMap.get(filterWalletId)?.name || filterWalletId);
  doc.text(`Periode: ${periodeName}   |   Akun: ${walletLabel}   |   Mode: 100% Offline Database`, margin + 8, currentY + 18);

  const nowFormatted = new Date().toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Jakarta',
  });
  doc.text(`Dicetak pada: ${nowFormatted} WIB`, margin + 8, currentY + 23);

  currentY += 34;

  // --- 2. KARTU STATISTIK UTAMA (4 METRICS TILES) ---
  const tileWidth = (pageWidth - margin * 2 - 9) / 4;
  const tileHeight = 20;

  // Tile 1: Pemasukan
  doc.setFillColor(240, 253, 244); // Green 50
  doc.setDrawColor(187, 247, 208); // Green 200
  doc.roundedRect(margin, currentY, tileWidth, tileHeight, 3, 3, 'FD');
  doc.setTextColor(22, 101, 52); // Green 800
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('TOTAL PEMASUKAN', margin + 3, currentY + 6);
  doc.setFontSize(9.5);
  doc.text(formatRupiah(totalIncome), margin + 3, currentY + 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`${incomeTxs.length} transaksi`, margin + 3, currentY + 17);

  // Tile 2: Pengeluaran
  const tile2X = margin + tileWidth + 3;
  doc.setFillColor(254, 242, 242); // Red 50
  doc.setDrawColor(254, 202, 202); // Red 200
  doc.roundedRect(tile2X, currentY, tileWidth, tileHeight, 3, 3, 'FD');
  doc.setTextColor(153, 27, 27); // Red 800
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('TOTAL PENGELUARAN', tile2X + 3, currentY + 6);
  doc.setFontSize(9.5);
  doc.text(formatRupiah(totalExpense), tile2X + 3, currentY + 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`${expenseTxs.length} transaksi`, tile2X + 3, currentY + 17);

  // Tile 3: Net Cashflow / Tabungan
  const tile3X = tile2X + tileWidth + 3;
  const isSurplus = netCashflow >= 0;
  doc.setFillColor(isSurplus ? 239 : 255, isSurplus ? 246 : 251, isSurplus ? 255 : 235);
  doc.setDrawColor(isSurplus ? 191 : 253, isSurplus ? 219 : 230, isSurplus ? 254 : 138);
  doc.roundedRect(tile3X, currentY, tileWidth, tileHeight, 3, 3, 'FD');
  doc.setTextColor(isSurplus ? 30 : 180, isSurplus ? 64 : 83, isSurplus ? 175 : 9);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text(isSurplus ? 'SURPLUS KAS BERSIH' : 'DEFISIT KAS BULANAN', tile3X + 3, currentY + 6);
  doc.setFontSize(9.5);
  doc.text(formatRupiah(netCashflow), tile3X + 3, currentY + 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Savings rate: ${savingsRate}%`, tile3X + 3, currentY + 17);

  // Tile 4: Total Saldo Dompet
  const tile4X = tile3X + tileWidth + 3;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(tile4X, currentY, tileWidth, tileHeight, 3, 3, 'FD');
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('TOTAL SALDO DOMPET', tile4X + 3, currentY + 6);
  doc.setFontSize(9.5);
  doc.text(formatRupiah(currentTotalNetWorth), tile4X + 3, currentY + 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`${wallets.length} rekening aktif`, tile4X + 3, currentY + 17);

  currentY += tileHeight + 6;

  // --- 3. KESIMPULAN & REKOMENDASI FINANSIAL (EXECUTIVE SUMMARY & INSIGHTS) ---
  doc.setFillColor(241, 245, 249); // Slate 100
  doc.setDrawColor(203, 213, 225); // Slate 300
  doc.roundedRect(margin, currentY, pageWidth - margin * 2, 28, 3, 3, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('📌 Kesimpulan Finansial & Evaluasi Kinerja Keuangan Bulan Ini:', margin + 4, currentY + 6);

  // Build intelligent financial conclusion text
  let healthScore = '';
  let healthDesc = '';
  if (totalIncome === 0 && totalExpense === 0) {
    healthScore = 'Belum Ada Aktivitas';
    healthDesc = 'Belum ada catatan mutasi transaksi pada periode bulan ini.';
  } else if (netCashflow > 0 && savingsRate >= 20) {
    healthScore = 'Sangat Sehat (Optimal)';
    healthDesc = `Kondisi keuangan surplus ${formatRupiah(netCashflow)} dengan tingkat tabungan prima (${savingsRate}% dari total pemasukan). Anda berhasil menyisihkan dana di atas target ideal 20%.`;
  } else if (netCashflow > 0 && savingsRate < 20) {
    healthScore = 'Cukup Baik (Moderat)';
    healthDesc = `Keuangan mengalami surplus ${formatRupiah(netCashflow)} (tingkat tabungan ${savingsRate}%). Disarankan menekan pos pengeluaran sekunder agar tingkat tabungan mencapai minimal 20%.`;
  } else {
    healthScore = 'Waspada (Defisit Pengeluaran)';
    healthDesc = `Pengeluaran melebihi pemasukan sebesar ${formatRupiah(Math.abs(netCashflow))}. Evaluasi segera pos pengeluaran terbesar Anda untuk menghindari penurunan saldo simpanan pokok.`;
  }

  const topCategory = categoryBreakdown.length > 0 ? categoryBreakdown[0] : null;
  const topCategoryText = topCategory
    ? `Pos pengeluaran terbesar didominasi oleh kategori "${topCategory.name}" sebesar ${formatRupiah(topCategory.value)} (${topCategory.percentage}% dari total belanja).`
    : 'Tidak ada pos pengeluaran yang tercatat.';

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text(`• Status Kesehatan: `, margin + 4, currentY + 12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(netCashflow >= 0 ? 16 : 220, netCashflow >= 0 ? 185 : 38, netCashflow >= 0 ? 129 : 38);
  doc.text(healthScore, margin + 35, currentY + 12);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  doc.text(`• ${healthDesc}`, margin + 4, currentY + 17, { maxWidth: pageWidth - margin * 2 - 8 });
  doc.text(`• ${topCategoryText}`, margin + 4, currentY + 23, { maxWidth: pageWidth - margin * 2 - 8 });

  currentY += 34;

  // --- 4. DIAGRAM VISUAL DETAIL (PIE & CASHFLOW BAR CHART) ---
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('📊 Diagram Visualisasi Distribusi & Arus Kas', margin, currentY);
  currentY += 4;

  // Generate pie chart image
  const pieImg = generatePieChartCanvas(categoryBreakdown, 540, 260);
  if (pieImg) {
    doc.addImage(pieImg, 'PNG', margin, currentY, (pageWidth - margin * 2) * 0.58, 48);
  }

  // Generate cashflow bar image
  const barImg = generateCashflowBarCanvas(totalIncome, totalExpense, netCashflow, 360, 260);
  if (barImg) {
    const barX = margin + (pageWidth - margin * 2) * 0.60;
    doc.addImage(barImg, 'PNG', barX, currentY, (pageWidth - margin * 2) * 0.40, 48);
  }

  currentY += 52;

  // --- 5. TABEL RINCIAN TRANSAKSI BULAN TERSEBUT (AUTOTABLE) ---
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`📝 Riwayat Transaksi Rinci (${monthlyTxs.length} Catatan)`, margin, currentY);
  currentY += 3;

  const tableRows = monthlyTxs.map((t, idx) => {
    const sourceW = walletMap.get(t.walletId)?.name || t.walletId;
    const destW = t.toWalletId ? (walletMap.get(t.toWalletId)?.name || t.toWalletId) : '-';
    const typeLabel = t.type === 'income' ? 'Pemasukan' : t.type === 'expense' ? 'Pengeluaran' : 'Transfer';
    const amountPrefix = t.type === 'income' ? '+' : t.type === 'expense' ? '-' : '';

    return [
      (idx + 1).toString(),
      t.date,
      typeLabel,
      t.category,
      t.type === 'transfer' ? `${sourceW} -> ${destW}` : sourceW,
      `${amountPrefix} ${formatRupiah(t.amount)}`,
      t.notes || '-',
    ];
  });

  autoTable(doc, {
    startY: currentY,
    head: [['No.', 'Tanggal', 'Tipe', 'Kategori', 'Dompet / Rekening', 'Nominal', 'Catatan']],
    body: tableRows.length > 0 ? tableRows : [['-', '-', '-', 'Tidak ada data transaksi', '-', '-', '-']],
    theme: 'striped',
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'left',
    },
    styles: {
      fontSize: 7.5,
      cellPadding: 2.2,
      overflow: 'linebreak',
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 20 },
      2: { cellWidth: 20 },
      3: { cellWidth: 28 },
      4: { cellWidth: 32 },
      5: { cellWidth: 26, halign: 'right', fontStyle: 'bold' },
      6: { cellWidth: 'auto' },
    },
    didDrawPage: (data) => {
      // Footer page numbering
      const str = `Halaman ${data.pageNumber} | Dokumen Resmi SaveMoney Pro`;
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text(str, pageWidth - margin - 50, doc.internal.pageSize.getHeight() - 8);
    },
  });

  return doc;
};
