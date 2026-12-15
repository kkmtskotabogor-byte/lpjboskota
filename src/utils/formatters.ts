import { BkuTransaction, SchoolProfile, Triwulan } from '../types/lpj';

export function formatRupiah(value: number, withPrefix = true): string {
  const rounded = Math.round(value || 0);
  const isNegative = rounded < 0;
  const formatted = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (!withPrefix) {
    return isNegative ? `-${formatted}` : formatted;
  }
  return isNegative ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function parseIndonesianNumber(raw: unknown): number {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? Math.round(raw) : 0;
  }
  if (raw === null || raw === undefined) return 0;
  const str = String(raw).trim();
  if (!str || str === '-' || str === '—') return 0;
  const cleaned = str.replace(/rp\.?\s*/gi, '').trim();
  if (/^-?[\d.]+(,\d+)?$/.test(cleaned)) {
    const normalized = cleaned.replace(/\./g, '').replace(',', '.');
    const parsed = parseFloat(normalized);
    return Number.isFinite(parsed) ? Math.round(parsed) : 0;
  }
  if (/^-?[\d,]+(\.\d+)?$/.test(cleaned)) {
    const normalized = cleaned.replace(/,/g, '');
    const parsed = parseFloat(normalized);
    return Number.isFinite(parsed) ? Math.round(parsed) : 0;
  }
  const digitsOnly = cleaned.replace(/[^\d-]/g, '');
  const parsed = parseInt(digitsOnly, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

const SATUAN = [
  '',
  'Satu',
  'Dua',
  'Tiga',
  'Empat',
  'Lima',
  'Enam',
  'Tujuh',
  'Delapan',
  'Sembilan',
  'Sepuluh',
  'Sebelas',
];

function terbilangCore(n: number): string {
  const num = Math.floor(Math.abs(n));
  if (num < 12) return SATUAN[num];
  if (num < 20) return `${terbilangCore(num - 10)} Belas`.trim();
  if (num < 100) {
    const puluh = Math.floor(num / 10);
    const sisa = num % 10;
    return `${terbilangCore(puluh)} Puluh ${terbilangCore(sisa)}`.trim();
  }
  if (num < 200) return `Seratus ${terbilangCore(num - 100)}`.trim();
  if (num < 1000) {
    const ratus = Math.floor(num / 100);
    const sisa = num % 100;
    return `${terbilangCore(ratus)} Ratus ${terbilangCore(sisa)}`.trim();
  }
  if (num < 2000) return `Seribu ${terbilangCore(num - 1000)}`.trim();
  if (num < 1_000_000) {
    const ribu = Math.floor(num / 1000);
    const sisa = num % 1000;
    return `${terbilangCore(ribu)} Ribu ${terbilangCore(sisa)}`.trim();
  }
  if (num < 1_000_000_000) {
    const juta = Math.floor(num / 1_000_000);
    const sisa = num % 1_000_000;
    return `${terbilangCore(juta)} Juta ${terbilangCore(sisa)}`.trim();
  }
  if (num < 1_000_000_000_000) {
    const miliar = Math.floor(num / 1_000_000_000);
    const sisa = num % 1_000_000_000;
    return `${terbilangCore(miliar)} Miliar ${terbilangCore(sisa)}`.trim();
  }
  const triliun = Math.floor(num / 1_000_000_000_000);
  const sisa = num % 1_000_000_000_000;
  return `${terbilangCore(triliun)} Triliun ${terbilangCore(sisa)}`.trim();
}

export function terbilangRupiah(nominal: number): string {
  const rounded = Math.round(nominal || 0);
  if (rounded === 0) return 'Nol Rupiah';
  const prefix = rounded < 0 ? 'Minus ' : '';
  return `${prefix}${terbilangCore(Math.abs(rounded)).replace(/\s+/g, ' ')} Rupiah`;
}

export const BULAN_INDO = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatTanggalIndo(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = parts[0];
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  if (Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11 || Number.isNaN(day)) {
    return isoDate;
  }
  return `${day} ${BULAN_INDO[monthIdx]} ${year}`;
}

export function formatBulanTahunIndo(yearMonth?: string): string {
  if (!yearMonth) return '';
  const parts = yearMonth.split('-');
  if (parts.length < 2) return yearMonth;
  const year = parts[0];
  const monthIdx = parseInt(parts[1], 10) - 1;
  if (Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) return yearMonth;
  return `${BULAN_INDO[monthIdx]} ${year}`;
}

export function getTriwulanLabel(tw: 'all' | 1 | 2 | 3 | 4): string {
  if (tw === 'all') return 'Tahun Anggaran Penuh (TW 1–4)';
  const ranges: Record<1 | 2 | 3 | 4, string> = {
    1: 'Triwulan 1 (Januari – Maret)',
    2: 'Triwulan 2 (April – Juni)',
    3: 'Triwulan 3 (Juli – September)',
    4: 'Triwulan 4 (Oktober – Desember)',
  };
  return ranges[tw];
}

export function getDisbursementDateForTw(
  tw: Triwulan,
  school: SchoolProfile,
  allTransactions: BkuTransaction[] = []
): string {
  const penerimaanInTw = allTransactions
    .filter((t) => t.jenis === 'penerimaan' && t.triwulan === tw)
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal))[0];

  if (penerimaanInTw?.tanggal) {
    return penerimaanInTw.tanggal;
  }

  const map: Record<Triwulan, string> = {
    1: school.tanggalPencairanTw1,
    2: school.tanggalPencairanTw2,
    3: school.tanggalPencairanTw3,
    4: school.tanggalPencairanTw4,
  };
  return map[tw];
}

/**
 * Menentukan apakah Kwitansi harus bertuliskan "Lunas Bayar":
 * - Kwitansi yang terlewat bulannya (rapel dari bulan sebelum dana masuk rekening) -> TRUE ("Lunas Bayar")
 * - Pengeluaran pada tanggal setelah dana masuk (bukan bulan terlewat) -> FALSE (tanpa tulisan "Lunas Bayar")
 */
export function isKwitansiLunasBayar(
  tx: BkuTransaction,
  school: SchoolProfile,
  allTransactions: BkuTransaction[] = []
): boolean {
  if (tx.jenis !== 'pengeluaran') return false;
  if (tx.statusLunasBayar === 'lunas_bayar') return true;
  if (tx.statusLunasBayar === 'tanpa_lunas_bayar') return false;

  const disbDate = getDisbursementDateForTw(tx.triwulan, school, allTransactions);
  const disbYearMonth = disbDate ? disbDate.slice(0, 7) : '';

  if (tx.bulanKewajiban && disbYearMonth && tx.bulanKewajiban < disbYearMonth) {
    return true;
  }
  if (tx.isRapel) {
    return true;
  }
  return false;
}

export function addDaysIso(isoDate: string, days: number): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + days));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const HARI_INDO = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

export function isValidIsoDate(isoDate?: string): boolean {
  return Boolean(isoDate && /^\d{4}-\d{2}-\d{2}$/.test(isoDate));
}

export function getUtcDayOfWeek(isoDate?: string): number | null {
  if (!isValidIsoDate(isoDate)) return null;
  const parts = isoDate!.split('-').map(Number);
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  if (Number.isNaN(d.getTime())) return null;
  return d.getUTCDay();
}

export function isSundayIso(isoDate?: string): boolean {
  return getUtcDayOfWeek(isoDate) === 0;
}

export function getDayNameIndo(isoDate?: string): string {
  const day = getUtcDayOfWeek(isoDate);
  if (day === null) return '';
  return HARI_INDO[day] || '';
}

export function getSaturdayAndMondayForSunday(isoDate: string): {
  saturday: string;
  monday: string;
} {
  return {
    saturday: addDaysIso(isoDate, -1),
    monday: addDaysIso(isoDate, 1),
  };
}

export function avoidSundayForBku(
  isoDate: string,
  options?: {
    minDateIso?: string;
    preferDirection?: 'monday' | 'saturday';
    keepSameMonth?: boolean;
  }
): string {
  if (!isSundayIso(isoDate)) return isoDate;
  const { saturday, monday } = getSaturdayAndMondayForSunday(isoDate);
  const minDateIso = options?.minDateIso;
  const keepSameMonth = options?.keepSameMonth;
  const preferDirection = options?.preferDirection || 'monday';

  const origYm = isoDate.slice(0, 7);
  const satValid =
    (!minDateIso || saturday >= minDateIso) &&
    (!keepSameMonth || saturday.slice(0, 7) === origYm);
  const monValid =
    (!minDateIso || monday >= minDateIso) &&
    (!keepSameMonth || monday.slice(0, 7) === origYm);

  if (preferDirection === 'saturday') {
    if (satValid) return saturday;
    if (monValid) return monday;
  } else {
    if (monValid) return monday;
    if (satValid) return saturday;
  }

  if (minDateIso && saturday < minDateIso) {
    return monday;
  }
  return preferDirection === 'saturday' ? saturday : monday;
}

