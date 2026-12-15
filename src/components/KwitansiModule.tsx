import React, { useMemo, useState } from 'react';
import { AlertTriangle, Download, FileText, Printer, Search, Users } from 'lucide-react';
import {
  BkuTransaction,
  BudgetItem,
  ExpandedKwitansiTransaction,
  HonorRecipient,
  KwitansiHonorMode,
  SchoolProfile,
  TriwulanFilter,
} from '../types/lpj';
import {
  formatBulanTahunIndo,
  formatRupiah,
  formatTanggalIndo,
  getDisbursementDateForTw,
  getSaturdayAndMondayForSunday,
  isKwitansiLunasBayar,
  isSundayIso,
  terbilangRupiah,
} from '../utils/formatters';
import { buildKwitansiVouchers } from '../utils/kwitansiBuilder';

interface KwitansiModuleProps {
  school: SchoolProfile;
  budgetItems: BudgetItem[];
  transactions: BkuTransaction[];
  honorRecipients: HonorRecipient[];
  selectedTxId: string | null;
  twFilter: TriwulanFilter;
  honorReceiptMode: KwitansiHonorMode;
  onChangeTwFilter: (tw: TriwulanFilter) => void;
  onChangeHonorReceiptMode: (mode: KwitansiHonorMode) => void;
  onSelectTx: (id: string) => void;
  onSaveTransaction: (tx: BkuTransaction) => void;
  onSaveHonorRecipient: (recipient: HonorRecipient) => void;
  onExportSingleKwitansiPdf: (tx: ExpandedKwitansiTransaction) => void;
  onExportBatchKwitansiPdf: (
    list: ExpandedKwitansiTransaction[],
    label: string
  ) => void;
}

export const KwitansiModule: React.FC<KwitansiModuleProps> = ({
  school,
  budgetItems,
  transactions,
  honorRecipients,
  selectedTxId,
  twFilter,
  honorReceiptMode,
  onChangeTwFilter,
  onChangeHonorReceiptMode,
  onSelectTx,
  onSaveTransaction,
  onSaveHonorRecipient,
  onExportSingleKwitansiPdf,
  onExportBatchKwitansiPdf,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingSundayDate, setPendingSundayDate] = useState<{
    txId: string;
    date: string;
  } | null>(null);

  const allExpandedVouchers = useMemo(() => {
    return buildKwitansiVouchers(
      transactions,
      budgetItems,
      honorRecipients,
      honorReceiptMode
    );
  }, [transactions, budgetItems, honorRecipients, honorReceiptMode]);

  const expenseVouchers = useMemo(() => {
    return allExpandedVouchers
      .filter((t) => twFilter === 'all' || t.triwulan === twFilter)
      .filter((t) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          t.noBukti.toLowerCase().includes(q) ||
          t.uraian.toLowerCase().includes(q) ||
          t.penerima.toLowerCase().includes(q) ||
          (t.jabatanPenerima || '').toLowerCase().includes(q)
        );
      });
  }, [allExpandedVouchers, twFilter, searchQuery]);

  const activeVoucher = useMemo(() => {
    if (selectedTxId) {
      const exact = expenseVouchers.find((v) => v.id === selectedTxId);
      if (exact) return exact;
      const bySource = expenseVouchers.find(
        (v) =>
          v.sourceTxId === selectedTxId ||
          selectedTxId.startsWith(`${v.id}__hon__`)
      );
      if (bySource) return bySource;
    }
    return expenseVouchers[0] || null;
  }, [expenseVouchers, selectedTxId]);

  const parentTx = useMemo(() => {
    if (!activeVoucher) return null;
    const parentId = activeVoucher.sourceTxId || activeVoucher.id;
    return transactions.find((t) => t.id === parentId) || null;
  }, [activeVoucher, transactions]);

  const linkedHonor = useMemo(() => {
    if (!activeVoucher?.sourceHonorId) return null;
    return (
      honorRecipients.find((h) => h.id === activeVoucher.sourceHonorId) || null
    );
  }, [activeVoucher, honorRecipients]);

  const handleParentFieldChange = <K extends keyof BkuTransaction>(
    key: K,
    val: BkuTransaction[K]
  ) => {
    if (!parentTx) return;
    onSaveTransaction({
      ...parentTx,
      [key]: val,
    });
  };

  const honorSplitCount = useMemo(() => {
    return expenseVouchers.filter((v) => v.isPerGuruSplit).length;
  }, [expenseVouchers]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Kwitansi Pembayaran Dana BOS
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Pilih penerbitan kwitansi honor secara kolektif per bulan atau dipecah 1 kwitansi untuk masing-masing guru, pengelola, dan pembina ekstrakurikuler.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activeVoucher && (
            <button
              type="button"
              onClick={() => onExportSingleKwitansiPdf(activeVoucher)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              Unduh PDF Kwitansi Ini
            </button>
          )}

          <button
            type="button"
            disabled={expenseVouchers.length === 0}
            onClick={() =>
              onExportBatchKwitansiPdf(
                expenseVouchers,
                twFilter === 'all' ? 'TW1-4' : `TW${twFilter}`
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Unduh Semua Kwitansi ({expenseVouchers.length} Bukti)
          </button>
        </div>
      </div>

      {/* Mode Kwitansi Honor Selector */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <Users className="w-4 h-4 text-blue-900 mt-0.5 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-900">
              Mode Kwitansi Honorarium (Guru, Pengelola &amp; Ekstrakurikuler)
            </div>
            <p className="text-[11px] text-slate-600 mt-0.5">
              {honorReceiptMode === 'kolektif'
                ? 'Mode Kolektif: 1 kwitansi per bulan mewakili seluruh penerima honor sesuai baris BKU (lampiran daftar tanda tangan di menu Daftar Honor).'
                : `Mode Per Guru / Penerima: setiap penerima honor mendapatkan 1 lembar kwitansi tersendiri lengkap dengan nominal masing-masing (${honorSplitCount} kwitansi honor pada filter ini).`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start lg:self-auto shrink-0">
          <button
            type="button"
            onClick={() => onChangeHonorReceiptMode('kolektif')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              honorReceiptMode === 'kolektif'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            1 Kwitansi / Bulan (Kolektif)
          </button>
          <button
            type="button"
            onClick={() => onChangeHonorReceiptMode('per_guru')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              honorReceiptMode === 'per_guru'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            1 Guru 1 Kwitansi
          </button>
        </div>
      </section>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start overflow-x-auto max-w-full">
          {(['all', 1, 2, 3, 4] as TriwulanFilter[]).map((tw) => (
            <button
              key={String(tw)}
              type="button"
              onClick={() => onChangeTwFilter(tw)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                twFilter === tw
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tw === 'all' ? 'Semua TW' : `Triwulan ${tw}`}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari no. bukti, nama guru, atau uraian..."
            className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">
              Daftar Kwitansi ({expenseVouchers.length})
            </span>
            <span className="text-[11px] font-mono tabular-nums text-slate-500">
              {formatRupiah(expenseVouchers.reduce((s, v) => s + v.nominal, 0))}
            </span>
          </div>

          <div className="max-h-[620px] overflow-y-auto divide-y divide-slate-200">
            {expenseVouchers.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Belum ada pengeluaran BKU pada periode ini.
              </div>
            ) : (
              expenseVouchers.map((v) => {
                const isSelected = activeVoucher?.id === v.id;
                const lunasBayar = isKwitansiLunasBayar(v, school, transactions);
                const periodeLabel = v.bulanKewajiban
                  ? formatBulanTahunIndo(v.bulanKewajiban)
                  : '';
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => onSelectTx(v.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-semibold text-blue-950">
                        {v.noBukti}
                      </span>
                      <span className="text-xs font-mono font-semibold tabular-nums text-slate-900">
                        {formatRupiah(v.nominal)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-slate-800 line-clamp-1">
                      {v.uraian}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 truncate">
                      {v.tanggal} · TW {v.triwulan} · {v.penerima}
                    </p>
                    <p
                      className={`mt-0.5 text-[11px] font-medium truncate ${
                        lunasBayar ? 'text-blue-900' : 'text-slate-500'
                      }`}
                    >
                      {lunasBayar
                        ? `Rapel ${periodeLabel || 'Bulan Terlewat'} · Lunas Bayar`
                        : 'Setelah Dana Masuk · Tanpa Lunas Bayar'}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-8 space-y-5">
          {!activeVoucher || !parentTx ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-xs text-slate-500">
              Pilih salah satu bukti pengeluaran di sebelah kiri untuk menampilkan dan menyunting Kwitansi.
            </div>
          ) : (
            <>
              <section className="bg-white border-2 border-slate-800 rounded-md p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-300">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {school.logoSekolah && (
                      <img
                        src={school.logoSekolah}
                        alt={`Logo ${school.namaSekolah}`}
                        className="w-12 h-12 object-contain shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                        {school.namaSekolah}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        {school.sumberDana} · Tahun Anggaran {school.tahunAnggaran}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        NPSN: {school.npsn} · {school.kota}
                      </div>
                    </div>
                  </div>

                  <div className="text-xs font-mono space-y-1 text-slate-800 bg-slate-50 px-3.5 py-2 border border-slate-200 rounded">
                    <div>No. Bukti : {activeVoucher.noBukti}</div>
                    <div>Kode Rek. : {activeVoucher.kodeRekening}</div>
                    <div>Triwulan  : TW {activeVoucher.triwulan}</div>
                  </div>
                </div>

                <div className="py-5 text-center">
                  <h2 className="text-lg font-bold tracking-[0.2em] text-slate-900 underline underline-offset-4">
                    KWITANSI PEMBAYARAN
                  </h2>
                </div>

                <div className="space-y-4 text-xs sm:text-sm text-slate-900">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3 items-baseline">
                    <span className="sm:col-span-3 text-slate-600">Sudah Terima Dari</span>
                    <span className="sm:col-span-9 font-semibold">
                      : Bendahara BOS {school.namaSekolah}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3 items-center">
                    <span className="sm:col-span-3 text-slate-600">Uang Sejumlah</span>
                    <div className="sm:col-span-9 bg-slate-100 border border-slate-300 px-3.5 py-2.5 italic font-semibold text-slate-900">
                      # {terbilangRupiah(activeVoucher.nominal)} #
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3 items-baseline">
                    <span className="sm:col-span-3 text-slate-600">Untuk Pembayaran</span>
                    <span className="sm:col-span-9 leading-relaxed">
                      : {activeVoucher.rincianKwitansi || activeVoucher.uraian}
                    </span>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="inline-flex items-center gap-3 bg-slate-100 border-2 border-slate-900 px-5 py-2.5">
                      <span className="text-xs font-semibold text-slate-700 uppercase">Jumlah Rp</span>
                      <span className="text-lg font-bold font-mono tabular-nums text-slate-900">
                        {formatRupiah(activeVoucher.nominal, false)}
                      </span>
                    </div>

                    {isKwitansiLunasBayar(activeVoucher, school, transactions) && (
                      <div className="border-2 border-blue-900 px-3.5 py-1.5 text-blue-900">
                        <div className="text-xs font-bold tracking-widest uppercase">
                          LUNAS BAYAR
                        </div>
                        {activeVoucher.bulanKewajiban && (
                          <div className="text-[10px] font-medium">
                            Rapel {formatBulanTahunIndo(activeVoucher.bulanKewajiban)}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {(activeVoucher.pph21 > 0 || activeVoucher.ppn > 0) && (
                    <div className="text-xs font-mono text-slate-600">
                      Potongan Pajak — PPh 21: {formatRupiah(activeVoucher.pph21)} · PPN:{' '}
                      {formatRupiah(activeVoucher.ppn)}
                    </div>
                  )}
                </div>

                <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs text-slate-800">
                  <div>
                    <p>Setuju Dibayar,</p>
                    <p className="text-slate-600">Kepala Sekolah / Madrasah</p>
                    <div className="h-14" />
                    <p className="font-bold text-slate-900 underline">{school.kepalaSekolah}</p>
                    <p className="text-[11px] font-mono text-slate-600">
                      NIP. {school.nipKepala || '-'}
                    </p>
                  </div>

                  <div>
                    {isKwitansiLunasBayar(activeVoucher, school, transactions) ? (
                      <p className="font-semibold text-slate-900">
                        Lunas Bayar, {formatTanggalIndo(activeVoucher.tanggal)}
                      </p>
                    ) : (
                      <p>
                        {school.kota}, {formatTanggalIndo(activeVoucher.tanggal)}
                      </p>
                    )}
                    <p className="text-slate-600">Bendahara Dana BOS</p>
                    <div className="h-14" />
                    <p className="font-bold text-slate-900 underline">{school.bendaharaBos}</p>
                    <p className="text-[11px] font-mono text-slate-600">
                      NIP. {school.nipBendahara || '-'}
                    </p>
                  </div>

                  <div>
                    <p>
                      {school.kota}, {formatTanggalIndo(activeVoucher.tanggal)}
                    </p>
                    <p className="text-slate-600">Yang Menerima,</p>
                    <div className="h-14" />
                    <p className="font-bold text-slate-900 underline">{activeVoucher.penerima}</p>
                    <p className="text-[11px] text-slate-600">
                      {activeVoucher.jabatanPenerima || 'Penerima'}
                    </p>
                  </div>
                </div>
              </section>

              <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-900" />
                    {linkedHonor
                      ? 'Sesuaikan Detail Kwitansi Per Penerima (Tersimpan ke BKU & Daftar Honor)'
                      : 'Sesuaikan Detail Kwitansi & Pajak (Tersimpan Otomatis ke BKU)'}
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Dana TW {activeVoucher.triwulan} masuk:{' '}
                    <span className="font-mono font-medium text-slate-700">
                      {formatTanggalIndo(
                        getDisbursementDateForTw(activeVoucher.triwulan, school, transactions)
                      )}
                    </span>
                  </span>
                </div>

                {linkedHonor && (
                  <div className="bg-blue-50/70 border border-blue-200 rounded-lg px-3.5 py-2 text-[11px] text-blue-950">
                    Kwitansi ini merupakan pecahan ke-{activeVoucher.splitIndex} dari{' '}
                    {activeVoucher.splitCount} penerima pada bukti induk{' '}
                    <span className="font-mono font-semibold">{parentTx.noBukti}</span>. Perubahan tanggal, bulan rapel, atau status Lunas Bayar berlaku untuk transaksi induk BKU; perubahan nama/nominal memperbarui data penerima honor terkait.
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {linkedHonor ? 'No. Bukti Induk (BKU)' : 'Nomor Bukti Kwitansi'}
                    </label>
                    <input
                      type="text"
                      value={parentTx.noBukti}
                      onChange={(e) => handleParentFieldChange('noBukti', e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Tanggal Pembayaran (BKU)
                    </label>
                    <input
                      type="date"
                      value={
                        pendingSundayDate?.txId === parentTx.id
                          ? pendingSundayDate.date
                          : parentTx.tanggal
                      }
                      onChange={(e) => {
                        const val = e.target.value;
                        if (isSundayIso(val)) {
                          setPendingSundayDate({ txId: parentTx.id, date: val });
                          return;
                        }
                        setPendingSundayDate(null);
                        handleParentFieldChange('tanggal', val);
                      }}
                      className={`w-full px-3 py-2 text-xs font-mono border rounded-lg ${
                        (pendingSundayDate?.txId === parentTx.id &&
                          isSundayIso(pendingSundayDate.date)) ||
                        isSundayIso(parentTx.tanggal)
                          ? 'border-red-500 bg-red-50 text-red-900'
                          : 'border-slate-300'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {linkedHonor ? 'Nominal Honor Penerima (Rp)' : 'Nominal Kwitansi (Rp)'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={linkedHonor ? linkedHonor.jumlahBruto : parentTx.nominal}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        if (linkedHonor) {
                          onSaveHonorRecipient({
                            ...linkedHonor,
                            jumlahBruto: val,
                            satuanNominal:
                              linkedHonor.jumlahVolume <= 1
                                ? val
                                : linkedHonor.satuanNominal,
                            jumlahNetto: Math.max(0, val - linkedHonor.pphNominal),
                          });
                        } else {
                          handleParentFieldChange('nominal', val);
                        }
                      }}
                      className="w-full px-3 py-2 text-xs font-mono font-semibold tabular-nums border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                {(() => {
                  const warnSundayDate =
                    pendingSundayDate?.txId === parentTx.id &&
                    isSundayIso(pendingSundayDate.date)
                      ? pendingSundayDate.date
                      : isSundayIso(parentTx.tanggal)
                      ? parentTx.tanggal
                      : null;
                  if (!warnSundayDate) return null;
                  const pair = getSaturdayAndMondayForSunday(warnSundayDate);
                  return (
                    <div className="bg-red-50 border border-red-300 rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-2 text-xs text-red-950">
                        <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                        <div>
                          <div className="font-semibold">
                            Tanggal {formatTanggalIndo(warnSundayDate)} adalah Hari Minggu (Tidak Diperbolehkan)
                          </div>
                          <p className="text-[11px] text-red-800 mt-0.5">
                            Pilih hari Sabtu atau Senin agar tanggal kwitansi dan BKU valid.
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setPendingSundayDate(null);
                            handleParentFieldChange('tanggal', pair.saturday);
                          }}
                          className="px-3 py-1.5 text-[11px] font-semibold text-white bg-blue-900 rounded-md hover:bg-blue-800 whitespace-nowrap"
                        >
                          Pindah ke Sabtu ({formatTanggalIndo(pair.saturday)})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPendingSundayDate(null);
                            handleParentFieldChange('tanggal', pair.monday);
                          }}
                          className="px-3 py-1.5 text-[11px] font-semibold text-blue-900 bg-white border border-blue-300 rounded-md hover:bg-blue-50 whitespace-nowrap"
                        >
                          Pindah ke Senin ({formatTanggalIndo(pair.monday)})
                        </button>
                      </div>
                    </div>
                  );
                })()}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Bulan Kewajiban / Kegiatan (Untuk Deteksi Rapel)
                    </label>
                    <input
                      type="month"
                      value={parentTx.bulanKewajiban || parentTx.tanggal.slice(0, 7)}
                      onChange={(e) => {
                        const ym = e.target.value;
                        const disbDate = getDisbursementDateForTw(
                          parentTx.triwulan,
                          school,
                          transactions
                        );
                        const disbYm = disbDate.slice(0, 7);
                        onSaveTransaction({
                          ...parentTx,
                          bulanKewajiban: ym,
                          isRapel: Boolean(ym && disbYm && ym < disbYm),
                        });
                      }}
                      className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Keterangan &ldquo;Lunas Bayar&rdquo; pada Kwitansi
                    </label>
                    <select
                      value={parentTx.statusLunasBayar || 'auto'}
                      onChange={(e) =>
                        handleParentFieldChange(
                          'statusLunasBayar',
                          e.target.value as 'auto' | 'lunas_bayar' | 'tanpa_lunas_bayar'
                        )
                      }
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="auto">
                        Otomatis (Lunas Bayar jika bulan terlewat / rapel)
                      </option>
                      <option value="lunas_bayar">
                        Selalu Tampilkan &ldquo;Lunas Bayar&rdquo;
                      </option>
                      <option value="tanpa_lunas_bayar">
                        Tanpa Tulisan &ldquo;Lunas Bayar&rdquo;
                      </option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nama Penerima Pembayaran
                    </label>
                    <input
                      type="text"
                      value={linkedHonor ? linkedHonor.nama : parentTx.penerima}
                      onChange={(e) => {
                        if (linkedHonor) {
                          onSaveHonorRecipient({
                            ...linkedHonor,
                            nama: e.target.value,
                          });
                        } else {
                          handleParentFieldChange('penerima', e.target.value);
                        }
                      }}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Jabatan / Nama Penyedia
                    </label>
                    <input
                      type="text"
                      value={linkedHonor ? linkedHonor.jabatan : parentTx.jabatanPenerima}
                      onChange={(e) => {
                        if (linkedHonor) {
                          onSaveHonorRecipient({
                            ...linkedHonor,
                            jabatan: e.target.value,
                          });
                        } else {
                          handleParentFieldChange('jabatanPenerima', e.target.value);
                        }
                      }}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {linkedHonor
                        ? 'Rincian Volume / Periode Penerima'
                        : 'Uraian Rincian Untuk Pembayaran'}
                    </label>
                    <input
                      type="text"
                      value={
                        linkedHonor
                          ? linkedHonor.rincianVolume
                          : parentTx.rincianKwitansi
                      }
                      onChange={(e) => {
                        if (linkedHonor) {
                          onSaveHonorRecipient({
                            ...linkedHonor,
                            rincianVolume: e.target.value,
                          });
                        } else {
                          handleParentFieldChange('rincianKwitansi', e.target.value);
                        }
                      }}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      PPh Pasal 21/23 (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={linkedHonor ? linkedHonor.pphNominal : parentTx.pph21}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        if (linkedHonor) {
                          onSaveHonorRecipient({
                            ...linkedHonor,
                            pphNominal: val,
                            jumlahNetto: Math.max(0, linkedHonor.jumlahBruto - val),
                          });
                        } else {
                          handleParentFieldChange('pph21', val);
                        }
                      }}
                      className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      PPN (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      disabled={Boolean(linkedHonor)}
                      value={linkedHonor ? 0 : parentTx.ppn}
                      onChange={(e) =>
                        handleParentFieldChange('ppn', Number(e.target.value) || 0)
                      }
                      className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-400"
                    />
                  </div>
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
