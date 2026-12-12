import {
  BkuTransaction,
  BudgetItem,
  ExpandedKwitansiTransaction,
  HonorRecipient,
  KwitansiHonorMode,
} from '../types/lpj';
import { formatBulanTahunIndo, formatRupiah } from './formatters';

function compareVouchers(
  a: ExpandedKwitansiTransaction,
  b: ExpandedKwitansiTransaction
): number {
  const dateCmp = a.tanggal.localeCompare(b.tanggal);
  if (dateCmp !== 0) return dateCmp;
  return a.noBukti.localeCompare(b.noBukti, undefined, { numeric: true });
}

export function matchHonorRecipientsForTransaction(
  tx: BkuTransaction,
  allExpenseTransactions: BkuTransaction[],
  honorRecipients: HonorRecipient[]
): HonorRecipient[] {
  if (tx.jenis !== 'pengeluaran' || !tx.budgetItemId) return [];

  const inBucket = honorRecipients.filter(
    (h) => h.budgetItemId === tx.budgetItemId && h.triwulan === tx.triwulan
  );
  if (inBucket.length === 0) return [];

  const sameBucketTxCount = allExpenseTransactions.filter(
    (t) =>
      t.jenis === 'pengeluaran' &&
      t.budgetItemId === tx.budgetItemId &&
      t.triwulan === tx.triwulan
  ).length;

  const txMonth = tx.bulanKewajiban || tx.tanggal.slice(0, 7);
  const exactMonthMatches = inBucket.filter((h) => (h.bulan || '') === txMonth);

  if (exactMonthMatches.length > 0) {
    return exactMonthMatches;
  }

  if (sameBucketTxCount <= 1) {
    return inBucket;
  }

  return inBucket.filter((h) => !h.bulan);
}

export function buildKwitansiVouchers(
  transactions: BkuTransaction[],
  budgetItems: BudgetItem[],
  honorRecipients: HonorRecipient[],
  mode: KwitansiHonorMode
): ExpandedKwitansiTransaction[] {
  const expenses = transactions
    .filter((t) => t.jenis === 'pengeluaran')
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));

  if (mode === 'kolektif') {
    return expenses
      .map((tx) => ({
        ...tx,
        sourceTxId: tx.id,
        isPerGuruSplit: false,
      }))
      .sort(compareVouchers);
  }

  const budgetMap = new Map(budgetItems.map((b) => [b.id, b]));
  const expanded: ExpandedKwitansiTransaction[] = [];

  expenses.forEach((tx) => {
    const matched = matchHonorRecipientsForTransaction(tx, expenses, honorRecipients);
    if (matched.length === 0) {
      expanded.push({
        ...tx,
        sourceTxId: tx.id,
        isPerGuruSplit: false,
      });
      return;
    }

    const budgetItem = tx.budgetItemId ? budgetMap.get(tx.budgetItemId) : undefined;
    const baseLabel = budgetItem?.uraian || tx.uraian;
    const periodeText = tx.bulanKewajiban
      ? formatBulanTahunIndo(tx.bulanKewajiban)
      : `Triwulan ${tx.triwulan}`;

    matched.forEach((hr, idx) => {
      const noBukti =
        matched.length > 1
          ? `${tx.noBukti}/${String(idx + 1).padStart(2, '0')}`
          : tx.noBukti;

      const jabatanFull =
        hr.golongan && hr.golongan !== '-'
          ? `${hr.jabatan} (${hr.golongan})`
          : hr.jabatan;

      const taxNote =
        hr.pphNominal > 0
          ? ` [Bruto ${formatRupiah(hr.jumlahBruto)}, PPh 21 ${formatRupiah(
              hr.pphNominal
            )}, Netto diterima ${formatRupiah(hr.jumlahNetto)}]`
          : '';

      const rincianText = tx.isRapel && tx.bulanKewajiban
        ? `Pembayaran ${baseLabel} a.n. ${hr.nama} (${hr.jabatan}${
            hr.rincianVolume ? ` · ${hr.rincianVolume}` : ''
          }) — Rapel Bulan ${periodeText}${taxNote}`
        : `Pembayaran ${baseLabel} a.n. ${hr.nama} (${hr.jabatan}${
            hr.rincianVolume ? ` · ${hr.rincianVolume}` : ''
          }) periode ${tx.bulanKewajiban ? `Bulan ${periodeText}` : periodeText}${taxNote}`;

      const uraianText = tx.isRapel && tx.bulanKewajiban
        ? `${baseLabel} — ${hr.nama} (Rapel ${periodeText})`
        : `${baseLabel} — ${hr.nama} (${periodeText})`;

      expanded.push({
        ...tx,
        id: `${tx.id}__hon__${hr.id}`,
        noBukti,
        uraian: uraianText,
        nominal: hr.jumlahBruto,
        penerima: hr.nama,
        jabatanPenerima: jabatanFull,
        rincianKwitansi: rincianText,
        pph21: hr.pphNominal,
        ppn: matched.length === 1 ? tx.ppn : 0,
        sourceTxId: tx.id,
        sourceHonorId: hr.id,
        isPerGuruSplit: true,
        splitIndex: idx + 1,
        splitCount: matched.length,
      });
    });
  });

  return expanded.sort(compareVouchers);
}
