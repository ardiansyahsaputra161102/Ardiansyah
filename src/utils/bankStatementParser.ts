import { TransactionType } from '../types';

export interface ParsedBankItem {
  id: string;
  date: string; // YYYY-MM-DD
  rawDate: string;
  description: string;
  amount: number;
  type: TransactionType;
  category: string;
  isDuplicate?: boolean;
  selected: boolean;
}

// Indonesian transaction category dictionary
const CATEGORY_RULES: Array<{
  keywords: string[];
  category: string;
  preferredType?: TransactionType;
}> = [
  // Income
  {
    keywords: ['gaji', 'payroll', 'salary', 'upah', 'remunerasi', 'thr', 'bonus'],
    category: 'Gaji Pokok',
    preferredType: 'income',
  },
  {
    keywords: ['dividen', 'bunga', 'interest', 'kupon sbn', 'reksadana', 'profit', 'yield'],
    category: 'Investasi & Dividen',
    preferredType: 'income',
  },
  {
    keywords: ['freelance', 'honor', 'proyek', 'jasa', 'client', 'payment received'],
    category: 'Freelance & Side Job',
    preferredType: 'income',
  },
  {
    keywords: ['cashback', 'hadiah', 'reward', 'loyalty', 'promo', 'refund', 'pengembalian'],
    category: 'Cashback & Hadiah',
    preferredType: 'income',
  },

  // Food & Beverage
  {
    keywords: [
      'gofood', 'grabfood', 'shopeefood', 'kopi', 'coffee', 'starbucks', 'kenangan',
      'fore', 'janji jiwa', 'resto', 'cafe', 'mcd', 'mcdonald', 'kfc', 'hokben',
      'mie gacoan', 'bakso', 'warteg', 'padang', 'sate', 'nasi goreng', 'burger',
      'pizza', 'dunkin', 'rotio', 'breadtalk', 'makan', 'kuliner', 'haus', 'chatime',
    ],
    category: 'Makanan & Minuman',
    preferredType: 'expense',
  },

  // Bills & Utilities
  {
    keywords: [
      'pln', 'listrik', 'token', 'pdam', 'air', 'indihome', 'biznet', 'myrepublic',
      'first media', 'wifi', 'internet', 'pulsa', 'paket data', 'telkomsel', 'by.u',
      'indosat', 'xl', 'tri', 'smartfren', 'bpjs', 'pajak', 'pbb', 'ipl', 'samsat',
    ],
    category: 'Tagihan & Utilitas',
    preferredType: 'expense',
  },

  // Shopping & Groceries
  {
    keywords: [
      'indomaret', 'alfamart', 'alfamidi', 'superindo', 'hypermart', 'transmart',
      'sayurbox', 'segari', 'shopee', 'tokopedia', 'tiktok shop', 'lazada', 'blibli',
      'zalora', 'uniqlo', 'h&m', 'zara', 'miniso', 'mr diy', 'ikea', 'ace hardware',
      'pasar', 'belanja', 'swalayan', 'sembako',
    ],
    category: 'Belanja & Kebutuhan',
    preferredType: 'expense',
  },

  // Transportation
  {
    keywords: [
      'goride', 'gocar', 'grabride', 'grabcar', 'maxim', 'indrive', 'spbu', 'pertamina',
      'shell', 'bensin', 'pertalite', 'pertamax', 'solar', 'parkir', 'parking', 'tol',
      'etoll', 'e-toll', 'kai', 'kereta', 'mrt', 'lrt', 'transjakarta', 'tj', 'garuda',
      'citilink', 'lion air', 'tiket.com', 'traveloka', 'bengkel', 'cuci motor', 'cuci mobil',
    ],
    category: 'Transportasi',
    preferredType: 'expense',
  },

  // Entertainment & Subscription
  {
    keywords: [
      'cinema', 'xxi', 'cgv', 'bioskop', 'netflix', 'spotify', 'youtube', 'apple.com',
      'google play', 'steam', 'playstation', 'game', 'top up ml', 'top up ff', 'valorant',
      'disney', 'prime video', 'vidio', 'hotstar',
    ],
    category: 'Hiburan & Rekreasi',
    preferredType: 'expense',
  },

  // Health
  {
    keywords: [
      'apotek', 'apotik', 'k24', 'kimia farma', 'century', 'guardian', 'watsons',
      'dokter', 'klinik', 'rs', 'rumah sakit', 'halodoc', 'alodokter', 'lab', 'pramita',
      'prodia', 'obat', 'vitamin', 'optik', 'dental', 'gigi',
    ],
    category: 'Kesehatan & Medis',
    preferredType: 'expense',
  },

  // Education
  {
    keywords: [
      'kursus', 'kuliah', 'spp', 'sekolah', 'kampus', 'udemy', 'coursera', 'gramedia',
      'buku', 'bimbel', 'ruangguru', 'les', 'toefl', 'ielts',
    ],
    category: 'Pendidikan & Kursus',
    preferredType: 'expense',
  },

  // Donation
  {
    keywords: [
      'donasi', 'zakat', 'infaq', 'sedekah', 'kitabisa', 'baznas', 'masjid', 'gereja',
      'panti', 'wakaf', 'amal',
    ],
    category: 'Donasi & Sosial',
    preferredType: 'expense',
  },
];

/**
 * Predicts category from mutation description and transaction type
 */
export function predictCategory(description: string, type: TransactionType): string {
  const descLower = description.toLowerCase();

  // Find matching rule
  for (const rule of CATEGORY_RULES) {
    if (rule.preferredType && rule.preferredType !== type) {
      continue;
    }
    for (const kw of rule.keywords) {
      if (descLower.includes(kw)) {
        return rule.category;
      }
    }
  }

  // Fallback defaults
  if (type === 'income') {
    if (descLower.includes('trsf') || descLower.includes('transfer') || descLower.includes('cr')) {
      return 'Lainnya (Pemasukan)';
    }
    return 'Lainnya (Pemasukan)';
  } else {
    if (descLower.includes('biaya adm') || descLower.includes('adm') || descLower.includes('fee')) {
      return 'Tagihan & Utilitas';
    }
    return 'Belanja & Kebutuhan';
  }
}

/**
 * Standardize numeric amounts from Indonesian/US formats
 * e.g. "1.500.000,00" -> 1500000
 * e.g. "1,500,000.00" -> 1500000
 * e.g. "50.000" -> 50000
 * e.g. "Rp 25,000" -> 25000
 */
export function cleanAmount(raw: string): number {
  if (!raw) return 0;
  let s = raw.trim().replace(/^Rp\.?\s*/i, '').replace(/\s+/g, '');

  // Detect whether dot or comma is decimal separator
  // e.g. 1.250.000,50 -> dot is thousands, comma is decimal
  // e.g. 1,250,000.50 -> comma is thousands, dot is decimal
  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');

  if (lastDot > -1 && lastComma > -1) {
    if (lastComma > lastDot) {
      // European/Indonesian standard: 1.000.000,50
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      // US standard: 1,000,000.50
      s = s.replace(/,/g, '');
    }
  } else if (lastDot > -1 && lastComma === -1) {
    // Has only dots. Check if it's thousands separator (e.g. 50.000 or 1.250.000)
    const parts = s.split('.');
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3)) {
      s = s.replace(/\./g, '');
    }
  } else if (lastComma > -1 && lastDot === -1) {
    // Has only commas. Check if it's thousands (1,000,000 or 50,000) or decimal (50,5)
    const parts = s.split(',');
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3)) {
      s = s.replace(/,/g, '');
    } else {
      s = s.replace(',', '.');
    }
  }

  // Remove any remaining non-digit except minus and dot
  s = s.replace(/[^\d.-]/g, '');
  const parsed = Math.abs(parseFloat(s));
  return isNaN(parsed) ? 0 : parsed;
}

/**
 * Standardize dates into YYYY-MM-DD
 */
export function parseIndoDate(raw: string, fallbackYear?: number): string {
  const currentYear = fallbackYear || new Date().getFullYear();
  if (!raw) return new Date().toISOString().split('T')[0];

  const trimmed = raw.trim();

  // Case 1: YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }

  // Case 2: DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    const d = dmyMatch[1].padStart(2, '0');
    const m = dmyMatch[2].padStart(2, '0');
    const y = dmyMatch[3];
    return `${y}-${m}-${d}`;
  }

  // Case 3: DD/MM/YY or DD-MM-YY (e.g. 05/10/26)
  const dmyShortMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2})$/);
  if (dmyShortMatch) {
    const d = dmyShortShort(dmyShortMatch[1]);
    const m = dmyShortShort(dmyShortMatch[2]);
    const y = `20${dmyShortMatch[3]}`;
    return `${y}-${m}-${d}`;
  }

  // Case 4: DD/MM without year (common in KlikBCA, e.g. "02/10" or "02/10/PEND")
  const dmMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})/);
  if (dmMatch) {
    const d = dmMatch[1].padStart(2, '0');
    const m = dmMatch[2].padStart(2, '0');
    return `${currentYear}-${m}-${d}`;
  }

  // Case 5: "28 Okt 2026" or "28 Oktober 2026"
  const monthMap: Record<string, string> = {
    jan: '01', feb: '02', mar: '03', apr: '04', mei: '05', may: '05',
    jun: '06', jul: '07', agu: '08', ags: '08', aug: '08', sep: '09',
    okt: '10', oct: '10', nov: '11', des: '12', dec: '12'
  };

  const wordDateMatch = trimmed.match(/^(\d{1,2})\s+([a-zA-Z]+)(?:\s+(\d{4}))?/i);
  if (wordDateMatch) {
    const d = wordDateMatch[1].padStart(2, '0');
    const monStr = wordDateMatch[2].toLowerCase().substring(0, 3);
    const m = monthMap[monStr] || '01';
    const y = wordDateMatch[3] || String(currentYear);
    return `${y}-${m}-${d}`;
  }

  return new Date().toISOString().split('T')[0];
}

function dmyShortShort(val: string): string {
  return val.padStart(2, '0');
}

/**
 * High-performance Parser for raw bank text / e-statements / copy-pasted tables
 */
export function parseBankStatementText(
  rawText: string,
  existingTransactions: Array<{ date: string; amount: number; notes: string }> = []
): ParsedBankItem[] {
  if (!rawText || !rawText.trim()) return [];

  const lines = rawText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const results: ParsedBankItem[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Ignore known header rows
    if (
      /tanggal|keterangan|mutasi|saldo|debet|kredit|debit|credit|balance|description/i.test(line) &&
      !/\d{3,}/.test(line)
    ) {
      continue;
    }

    // Try CSV or Tab-separated line first
    const parts = line.split(/[,\t;|]/).map(p => p.trim());
    if (parts.length >= 3) {
      const parsedItem = tryParseStructuredParts(parts);
      if (parsedItem && parsedItem.amount > 0) {
        assignDuplicateStatus(parsedItem, existingTransactions);
        results.push(parsedItem);
        continue;
      }
    }

    // Otherwise, try free-text regex parsing (BCA / Mandiri / BRI / SeaBank statement lines)
    const freeTextItem = parseFreeTextLine(line);
    if (freeTextItem && freeTextItem.amount > 0) {
      assignDuplicateStatus(freeTextItem, existingTransactions);
      results.push(freeTextItem);
    }
  }

  return results;
}

/**
 * Handles structured parts (CSV / Tab separated)
 */
function tryParseStructuredParts(parts: string[]): ParsedBankItem | null {
  // Let's identify date, amount, type, description
  let dateRaw = '';
  let descRaw = '';
  let amount = 0;
  let type: TransactionType = 'expense';

  // Find date column
  for (const part of parts) {
    if (/(?:\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{4}-\d{2}-\d{2})/.test(part) && !dateRaw) {
      dateRaw = part;
      break;
    }
  }

  // Check if there are separate Debet / Kredit columns (e.g. Mandiri, BRI)
  // Usually parts: [Date, Description, Debit, Credit, Saldo]
  let debetVal = 0;
  let kreditVal = 0;
  let foundDebitCreditCol = false;

  for (let idx = 0; idx < parts.length; idx++) {
    const val = parts[idx];
    const cleaned = cleanAmount(val);

    // If part explicitly has "DB" or "CR"
    if (/\b(?:db|dr|debet|d)\b/i.test(val)) {
      type = 'expense';
      amount = cleaned || amount;
    } else if (/\b(?:cr|kredit|c)\b/i.test(val)) {
      type = 'income';
      amount = cleaned || amount;
    }
  }

  // If no DB/CR marker found, check column positions
  if (parts.length >= 4) {
    const valCol2 = cleanAmount(parts[2]);
    const valCol3 = cleanAmount(parts[3]);

    if (valCol2 > 0 && valCol3 === 0) {
      debetVal = valCol2;
      foundDebitCreditCol = true;
    } else if (valCol3 > 0 && valCol2 === 0) {
      kreditVal = valCol3;
      foundDebitCreditCol = true;
    }
  }

  if (foundDebitCreditCol) {
    if (kreditVal > 0) {
      type = 'income';
      amount = kreditVal;
    } else if (debetVal > 0) {
      type = 'expense';
      amount = debetVal;
    }
  }

  if (amount === 0) {
    // Find highest reasonable numeric column that isn't the date or balance
    for (let idx = 1; idx < parts.length; idx++) {
      const val = parts[idx];
      const parsedVal = cleanAmount(val);
      if (parsedVal > 0 && parsedVal < 5000000000) {
        amount = parsedVal;
        break;
      }
    }
  }

  // Find description (usually longest non-numeric part)
  const textParts = parts.filter(p => p !== dateRaw && cleanAmount(p) !== amount);
  textParts.sort((a, b) => b.length - a.length);
  descRaw = textParts[0] || parts[1] || 'Transaksi Bank';

  // Clean description
  descRaw = descRaw.replace(/\s+/g, ' ').trim();

  // Deduce type from text if still default
  if (!foundDebitCreditCol) {
    if (/\b(cr|kredit|c|masuk|terima|top up|payroll|salary|bunga|cashback)\b/i.test(parts.join(' '))) {
      type = 'income';
    } else if (/\b(db|dr|debet|d|keluar|biaya|bayar|qris|transfer ke|tarik)\b/i.test(parts.join(' '))) {
      type = 'expense';
    }
  }

  if (!dateRaw || amount === 0) return null;

  const formattedDate = parseIndoDate(dateRaw);
  const category = predictCategory(descRaw, type);

  return {
    id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
    date: formattedDate,
    rawDate: dateRaw,
    description: descRaw,
    amount,
    type,
    category,
    selected: true,
  };
}

/**
 * Free-text line parser for copied m-banking statements
 * Handles BCA KlikBCA: "02/10 TRSF E-BANKING CR 02/10 12345678 ARDIAN 500,000.00 CR 1,500,000.00"
 * Handles Mandiri/BRI: "28/10/2026 QRIS INDOMARET 45.000,00 DB"
 */
function parseFreeTextLine(line: string): ParsedBankItem | null {
  // Extract date at start of line
  const dateMatch = line.match(/^(\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{1,2}\s+[a-zA-Z]{3,9}(?:\s+\d{2,4})?)/);
  if (!dateMatch) return null;

  const dateRaw = dateMatch[1];
  const formattedDate = parseIndoDate(dateRaw);

  // Detect DB or CR or +/-
  let type: TransactionType = 'expense';
  if (/\bCR\b/i.test(line) || /\bKREDIT\b/i.test(line) || /\bMASUK\b/i.test(line) || /\+\s*Rp/i.test(line)) {
    type = 'income';
  } else if (/\bDB\b/i.test(line) || /\bDEBET\b/i.test(line) || /\bKELUAR\b/i.test(line) || /-\s*Rp/i.test(line)) {
    type = 'expense';
  }

  // Extract amount tokens
  // Match numbers with dots/commas e.g. 500,000.00 or 50.000,00 or 1500000
  const numberMatches = line.match(/(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{2})?|\d{4,})/g);
  if (!numberMatches || numberMatches.length === 0) return null;

  // Filter out date numbers
  const candidateAmounts = numberMatches
    .map(n => cleanAmount(n))
    .filter(val => val > 0 && val < 5000000000);

  if (candidateAmounts.length === 0) return null;

  // If there are multiple numbers (e.g. mutation amount and balance), usually the mutation amount is candidateAmounts[0]
  const amount = candidateAmounts[0];

  // Description is what remains after removing date, amount, DB/CR, and trailing balance
  let desc = line
    .replace(dateRaw, '')
    .replace(/\b(CR|DB|DR|KREDIT|DEBET|RP)\b/gi, '')
    .trim();

  // Remove numbers that match amount
  for (const match of numberMatches) {
    desc = desc.replace(match, '');
  }

  desc = desc.replace(/[\s\t,;|-]+/g, ' ').trim();
  if (!desc || desc.length < 2) {
    desc = type === 'income' ? 'Transfer Masuk Bank' : 'Transaksi Pembayaran / Pengeluaran';
  }

  const category = predictCategory(desc, type);

  return {
    id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
    date: formattedDate,
    rawDate: dateRaw,
    description: desc,
    amount,
    type,
    category,
    selected: true,
  };
}

/**
 * Check if the transaction matches an existing one (same date, same amount, similar description)
 */
function assignDuplicateStatus(
  item: ParsedBankItem,
  existingTransactions: Array<{ date: string; amount: number; notes: string }>
) {
  const isDup = existingTransactions.some(
    t => t.date === item.date && Math.abs(t.amount - item.amount) < 1
  );

  if (isDup) {
    item.isDuplicate = true;
    item.selected = false; // uncheck by default if duplicate
  } else {
    item.isDuplicate = false;
    item.selected = true;
  }
}

/**
 * Sample bank statement datasets for quick instant testing by the user
 */
export const SAMPLE_STATEMENTS = {
  BCA: `02/10 TRSF E-BANKING CR 02/10 12345678 ARDIANSYAH 3,500,000.00 CR 18,500,000.00
03/10 QRIS INDOMARET JAKARTA 48,500.00 DB 18,451,500.00
05/10 GOFOOD RESTO KELAPA GADING 95,000.00 DB 18,356,500.00
07/10 BIAYA ADM REKENING BULANAN 15,000.00 DB 18,341,500.00
10/10 SPBU PERTAMINA KUNINGAN 200,000.00 DB 18,141,500.00
15/10 SHOPEE PAYMENT CHECKOUT 185,000.00 DB 17,956,500.00
20/10 TOKEN LISTRIK PLN 200,000.00 DB 17,756,500.00
25/10 GAJI BULANAN PAYROLL PT SOLUSI 15,000,000.00 CR 32,756,500.00`,

  MANDIRI: `Tanggal,Keterangan,Debet,Kredit,Saldo
01/10/2026,QRIS KOPI KENANGAN SUDIRMAN,32000,0,15468000
03/10/2026,TRANSFER DARI PT DIGITAL NUSANTARA,0,2500000,17968000
06/10/2026,TAGIHAN INDIHOME INTERNET WIFI,385000,0,17583000
11/10/2026,ALFAMART BELANJA MINGGUAN,145000,0,17438000
16/10/2026,LANGGANAN NETFLIX BULANAN,186000,0,17252000
22/10/2026,TIKET KERETA KAI ACCESS JAKARTA-BANDUNG,150000,0,17102000`,

  BRI: `02-10-2026 TOP UP GOPAY SALDO 100.000,00 D 5.420.000,00
05-10-2026 TRANSFER MASUK DARI REKAN 500.000,00 C 5.920.000,00
09-10-2026 APOTEK KIMIA FARMA 85.000,00 D 5.835.000,00
14-10-2026 BENSIN SHELL V-POWER 150.000,00 D 5.685.000,00
25-10-2026 CASHBACK PROMO BELANJA 25.000,00 C 5.710.000,00`,
};
