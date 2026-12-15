import { BkuTransaction, Triwulan, TriwulanFilter } from '../types/lpj';
import { BULAN_INDO, formatBulanTahunIndo } from './formatters';

export interface BkuLedgerRow extends BkuTransaction {
  saldoSetelah: number;
}

export interface MonthlyBkuLedger {
  yearMonth: string; // e.g. '2026-01'
  year: string;
  monthNumber: number; // 1..12
  namaBulan: string; // e.g. 'Januari'
  bulanLabel: string; // e.g. 'Januari 2026'
  triwulan: Triwulan;
  endOfMonthIso: string; // e.g. '2026-01-31'
  saldoAwal: number;
  totalMasuk: number;
  totalKeluar: number;
  saldoAkhir: number;
  isNihil: boolean;
  rows: BkuLedgerRow[];
}

export function resolveBkuYear(
  tahunAnggaran?: string,
  transactions: BkuTransaction[] = []
): string {
  const match = (tahunAnggaran || '').match(/20\d{2}|19\d{2}/);
  if (match) return match[0];
  for (const tx of transactions) {
    const txYear = tx.tanggal?.slice(0, 4);
    if (/^\d{4}$/.test(txYear)) return txYear;
  }
  return '2026';
}

export function getEndOfMonthIso(year: string, monthNumber: number): string {
  const y = Number(year) || 2026;
  const lastDay = new Date(Date.UTC(y, monthNumber, 0)).getUTCDate();
  return `${String(y).padStart(4, '0')}-${String(monthNumber).padStart(2, '0')}-${String(
    lastDay
  ).padStart(2, '0')}`;
}

export function buildMonthlyBkuLedgers(
  transactions: BkuTransaction[],
  tahunAnggaran: string,
  twFilter: TriwulanFilter = 'all'
): MonthlyBkuLedger[] {
  const year = resolveBkuYear(tahunAnggaran, transactions);
  const firstYearMonth = `${year}-01`;

  const sortedAll = [...transactions].sort((a, b) => {
    const cmp = a.tanggal.localeCompare(b.tanggal);
    if (cmp !== 0) return cmp;
    if (a.jenis !== b.jenis) return a.jenis === 'penerimaan' ? -1 : 1;
    return a.noBukti.localeCompare(b.noBukti, undefined, { numeric: true });
  });

  // Include any prior-year balance into January's opening balance just in case
  let runningBalance = sortedAll
    .filter((tx) => tx.tanggal.slice(0, 7) < firstYearMonth)
    .reduce((acc, tx) => acc + (tx.jenis === 'penerimaan' ? tx.nominal : -tx.nominal), 0);

  const allMonths: MonthlyBkuLedger[] = [];

  for (let m = 1; m <= 12; m++) {
    const mm = String(m).padStart(2, '0');
    const yearMonth = `${year}-${mm}`;
    const triwulan = Math.ceil(m / 3) as Triwulan;
    const saldoAwal = runningBalance;

    const monthTx = sortedAll.filter((tx) => tx.tanggal.slice(0, 7) === yearMonth);
    let totalMasuk = 0;
    let totalKeluar = 0;

    const rows: BkuLedgerRow[] = monthTx.map((tx) => {
      if (tx.jenis === 'penerimaan') {
        totalMasuk += tx.nominal;
        runningBalance += tx.nominal;
      } else {
        totalKeluar += tx.nominal;
        runningBalance -= tx.nominal;
      }
      return {
        ...tx,
        saldoSetelah: runningBalance,
      };
    });

    const isNihil = rows.length === 0 || (totalMasuk === 0 && totalKeluar === 0);

    allMonths.push({
      yearMonth,
      year,
      monthNumber: m,
      namaBulan: BULAN_INDO[m - 1],
      bulanLabel: formatBulanTahunIndo(yearMonth),
      triwulan,
      endOfMonthIso: getEndOfMonthIso(year, m),
      saldoAwal,
      totalMasuk,
      totalKeluar,
      saldoAkhir: runningBalance,
      isNihil,
      rows,
    });
  }

  if (twFilter === 'all') {
    return allMonths;
  }
  return allMonths.filter((m) => m.triwulan === twFilter);
}
