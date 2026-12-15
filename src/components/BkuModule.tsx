import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  FileText,
  Pencil,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  BkuTransaction,
  BudgetItem,
  SchoolProfile,
  Triwulan,
  TriwulanFilter,
} from '../types/lpj';
import {
  avoidSundayForBku,
  formatBulanTahunIndo,
  formatRupiah,
  formatTanggalIndo,
  getDisbursementDateForTw,
  getSaturdayAndMondayForSunday,
  isKwitansiLunasBayar,
  isSundayIso,
} from '../utils/formatters';

import { buildMonthlyBkuLedgers } from '../utils/bkuMonthly';

interface BkuModuleProps {
  school: SchoolProfile;
  budgetItems: BudgetItem[];
  transactions: BkuTransaction[];
  twFilter: TriwulanFilter;
  onChangeTwFilter: (tw: TriwulanFilter) => void;
  onSaveTransaction: (tx: BkuTransaction) => void;
  onDeleteTransaction: (id: string) => void;
  onMoveSundayTransactions: (target: 'saturday' | 'monday', txIds?: string[]) => void;
  onUpdateDisbursementDatesAndResync: (
    nextSchool: SchoolProfile,
    targetTws?: Triwulan[]
  ) => void;
  onOpenKwitansiForTx: (txId: string) => void;
  onExportBkuPdf: (monthFilter?: string | 'all') => void;
}

export const BkuModule: React.FC<BkuModuleProps> = ({
  school,
  budgetItems,
  transactions,
  twFilter,
  onChangeTwFilter,
  onSaveTransaction,
  onDeleteTransaction,
  onMoveSundayTransactions,
  onUpdateDisbursementDatesAndResync,
  onOpenKwitansiForTx,
  onExportBkuPdf,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [jenisFilter, setJenisFilter] = useState<'all' | 'penerimaan' | 'pengeluaran'>('all');
  const [selectedMonth, setSelectedMonth] = useState<string | 'all'>('all');
  const [editingTx, setEditingTx] = useState<BkuTransaction | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [disbSavedNotice, setDisbSavedNotice] = useState(false);
  const [formSundayError, setFormSundayError] = useState<string | null>(null);
  const [sundayMovedNotice, setSundayMovedNotice] = useState<string | null>(null);

  const [disbDraft, setDisbDraft] = useState({
    tanggalPencairanTw1: school.tanggalPencairanTw1,
    tanggalPencairanTw2: school.tanggalPencairanTw2,
    tanggalPencairanTw3: school.tanggalPencairanTw3,
    tanggalPencairanTw4: school.tanggalPencairanTw4,
  });

  useEffect(() => {
    setDisbDraft({
      tanggalPencairanTw1: school.tanggalPencairanTw1,
      tanggalPencairanTw2: school.tanggalPencairanTw2,
      tanggalPencairanTw3: school.tanggalPencairanTw3,
      tanggalPencairanTw4: school.tanggalPencairanTw4,
    });
  }, [
    school.tanggalPencairanTw1,
    school.tanggalPencairanTw2,
    school.tanggalPencairanTw3,
    school.tanggalPencairanTw4,
  ]);

  const defaultTw: Triwulan = twFilter === 'all' ? 1 : twFilter;
  const [formState, setFormState] = useState<Omit<BkuTransaction, 'id'>>({
    tanggal: `2026-0${defaultTw * 3}-20`,
    triwulan: defaultTw,
    noBukti: `BKU-TW${defaultTw}-010`,
    kodeRekening: '5.1.02.02.01.0013',
    uraian: '',
    jenis: 'pengeluaran',
    nominal: 0,
    budgetItemId: budgetItems[0]?.id || '',
    penerima: '',
    jabatanPenerima: 'Pelaksana Kegiatan',
    rincianKwitansi: '',
    pph21: 0,
    ppn: 0,
    bulanKewajiban: `2026-0${defaultTw * 3}`,
    isRapel: false,
    statusLunasBayar: 'auto',
  });

  const monthlyLedgers = useMemo(
    () => buildMonthlyBkuLedgers(transactions, school.tahunAnggaran, twFilter),
    [transactions, school.tahunAnggaran, twFilter]
  );

  useEffect(() => {
    if (
      selectedMonth !== 'all' &&
      !monthlyLedgers.some((m) => m.yearMonth === selectedMonth)
    ) {
      setSelectedMonth('all');
    }
  }, [monthlyLedgers, selectedMonth]);

  const activeLedgers = useMemo(() => {
    if (selectedMonth === 'all') return monthlyLedgers;
    return monthlyLedgers.filter((m) => m.yearMonth === selectedMonth);
  }, [monthlyLedgers, selectedMonth]);

  const isFilteredView = jenisFilter !== 'all' || searchQuery.trim().length > 0;

  const filteredLedgers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeLedgers
      .map((ledger) => {
        const rows = ledger.rows.filter((row) => {
          if (jenisFilter !== 'all' && row.jenis !== jenisFilter) return false;
          if (q) {
            return (
              row.uraian.toLowerCase().includes(q) ||
              row.noBukti.toLowerCase().includes(q) ||
              row.penerima.toLowerCase().includes(q) ||
              row.kodeRekening.toLowerCase().includes(q)
            );
          }
          return true;
        });
        return { ...ledger, visibleRows: rows };
      })
      .filter((ledger) => !isFilteredView || ledger.visibleRows.length > 0);
  }, [activeLedgers, jenisFilter, searchQuery, isFilteredView]);

  const openingBalance = activeLedgers[0]?.saldoAwal ?? 0;
  const totalMasuk = activeLedgers.reduce((s, m) => s + m.totalMasuk, 0);
  const totalKeluar = activeLedgers.reduce((s, m) => s + m.totalKeluar, 0);
  const saldoAkhir =
    activeLedgers.length > 0
      ? activeLedgers[activeLedgers.length - 1].saldoAkhir
      : openingBalance;
  const totalTxInPeriod = activeLedgers.reduce((s, m) => s + m.rows.length, 0);

  const sundayTransactions = useMemo(
    () => transactions.filter((t) => isSundayIso(t.tanggal)),
    [transactions]
  );

  const triggerMoveSunday = (target: 'saturday' | 'monday', txIds?: string[]) => {
    const count = txIds ? txIds.length : sundayTransactions.length;
    onMoveSundayTransactions(target, txIds);
    if (txIds && editingTx && txIds.includes(editingTx.id) && isSundayIso(formState.tanggal)) {
      const { saturday, monday } = getSaturdayAndMondayForSunday(formState.tanggal);
      const nextDate = target === 'saturday' ? saturday : monday;
      setFormState((prev) => ({ ...prev, tanggal: nextDate }));
      setFormSundayError(null);
    }
    const dayLabel = target === 'saturday' ? 'Sabtu' : 'Senin';
    setSundayMovedNotice(
      `${count} transaksi hari Minggu berhasil dipindahkan ke hari ${dayLabel}.`
    );
    setTimeout(() => setSundayMovedNotice(null), 4000);
  };

  const openNewForm = () => {
    const tw: Triwulan = twFilter === 'all' ? 1 : twFilter;
    const monthStr =
      selectedMonth !== 'all'
        ? selectedMonth.split('-')[1] || String(tw * 3).padStart(2, '0')
        : String(tw * 3).padStart(2, '0');
    const yearStr = school.tahunAnggaran || '2026';
    const safeDefaultDate = avoidSundayForBku(`${yearStr}-${monthStr}-25`, {
      keepSameMonth: true,
      preferDirection: 'monday',
    });
    setEditingTx(null);
    setFormSundayError(null);
    setFormState({
      tanggal: safeDefaultDate,
      triwulan: tw,
      noBukti: `BKU-TW${tw}-${String(totalTxInPeriod + 1).padStart(3, '0')}`,
      kodeRekening: budgetItems[0]?.kodeRekening || '5.1.02.02.01.0000',
      uraian: budgetItems[0] ? `Pembayaran ${budgetItems[0].uraian} — Triwulan ${tw}` : '',
      jenis: 'pengeluaran',
      nominal: 0,
      budgetItemId: budgetItems[0]?.id || '',
      penerima: '',
      jabatanPenerima: 'Penerima Pembayaran',
      rincianKwitansi: '',
      pph21: 0,
      ppn: 0,
      bulanKewajiban: `${yearStr}-${monthStr}`,
      isRapel: false,
      statusLunasBayar: 'auto',
    });
    setIsFormOpen(true);
  };

  const openEditForm = (tx: BkuTransaction) => {
    if (isFormOpen && editingTx?.id === tx.id) {
      setIsFormOpen(false);
      setEditingTx(null);
      setFormSundayError(null);
      return;
    }
    setEditingTx(tx);
    setFormSundayError(null);
    setFormState({
      tanggal: tx.tanggal,
      triwulan: tx.triwulan,
      noBukti: tx.noBukti,
      kodeRekening: tx.kodeRekening,
      uraian: tx.uraian,
      jenis: tx.jenis,
      nominal: tx.nominal,
      budgetItemId: tx.budgetItemId || '',
      penerima: tx.penerima,
      jabatanPenerima: tx.jabatanPenerima,
      rincianKwitansi: tx.rincianKwitansi,
      pph21: tx.pph21,
      ppn: tx.ppn,
      bulanKewajiban: tx.bulanKewajiban || tx.tanggal.slice(0, 7),
      isRapel: tx.isRapel || false,
      statusLunasBayar: tx.statusLunasBayar || 'auto',
    });
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSundayIso(formState.tanggal)) {
      setFormSundayError(
        `Tanggal ${formatTanggalIndo(formState.tanggal)} jatuh pada Hari Minggu dan tidak diperbolehkan. Silakan pindah ke hari Sabtu atau Senin terlebih dahulu.`
      );
      return;
    }
    if (!formState.uraian.trim() || formState.nominal <= 0) return;
    const disbDate = getDisbursementDateForTw(formState.triwulan, school, transactions);
    const disbYm = disbDate.slice(0, 7);
    const ym = formState.bulanKewajiban || formState.tanggal.slice(0, 7);
    const computedRapel = Boolean(
      formState.jenis === 'pengeluaran' && ym && disbYm && ym < disbYm
    );

    onSaveTransaction({
      ...formState,
      id: editingTx ? editingTx.id : `bku-custom-${Date.now()}`,
      budgetItemId: formState.jenis === 'pengeluaran' ? formState.budgetItemId : undefined,
      bulanKewajiban: formState.jenis === 'pengeluaran' ? ym : undefined,
      isRapel: formState.jenis === 'pengeluaran' ? computedRapel : undefined,
      statusLunasBayar:
        formState.jenis === 'pengeluaran' ? formState.statusLunasBayar || 'auto' : undefined,
    });
    setFormSundayError(null);
    setIsFormOpen(false);
    setEditingTx(null);
  };

  const selectedItemInfo = useMemo(() => {
    if (formState.jenis !== 'pengeluaran' || !formState.budgetItemId) return null;
    const item = budgetItems.find((b) => b.id === formState.budgetItemId);
    if (!item) return null;
    const key = `tw${formState.triwulan}` as 'tw1' | 'tw2' | 'tw3' | 'tw4';
    const paguTw = item[key];
    const usedOther = transactions
      .filter(
        (t) =>
          t.jenis === 'pengeluaran' &&
          t.budgetItemId === item.id &&
          t.triwulan === formState.triwulan &&
          t.id !== editingTx?.id
      )
      .reduce((s, t) => s + t.nominal, 0);
    return { item, paguTw, sisa: paguTw - usedOther };
  }, [formState.jenis, formState.budgetItemId, formState.triwulan, budgetItems, transactions, editingTx]);

  const renderTransactionForm = (isInline: boolean) => {
    const isFormSunday = isSundayIso(formState.tanggal);
    const formSundayPair = isFormSunday
      ? getSaturdayAndMondayForSunday(formState.tanggal)
      : null;

    return (
      <form
        onSubmit={handleSubmit}
        className={`bg-white border border-blue-300 rounded-xl p-4 sm:p-5 space-y-4 ${
          isInline ? 'shadow-xs' : ''
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h2 className="text-sm font-semibold text-slate-900">
            {editingTx
              ? `Sunting Transaksi ${editingTx.noBukti}`
              : 'Catat Transaksi Buku Kas Umum'}
          </h2>
          <button
            type="button"
            onClick={() => {
              setIsFormOpen(false);
              setEditingTx(null);
              setFormSundayError(null);
            }}
            className="text-xs text-slate-500 hover:text-slate-800"
          >
            Tutup
          </button>
        </div>

        {(isFormSunday || formSundayError) && formSundayPair && (
          <div className="bg-red-50 border border-red-300 rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
              <div className="text-xs text-red-950 space-y-0.5">
                <div className="font-semibold">
                  Tanggal {formatTanggalIndo(formState.tanggal)} adalah Hari Minggu (Tidak Diperbolehkan)
                </div>
                <p className="text-[11px] text-red-800">
                  {formSundayError ||
                    'Transaksi BKU tidak diperbolehkan pada hari Minggu. Pindahkan ke hari Sabtu atau Senin agar dapat disimpan.'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setFormState({ ...formState, tanggal: formSundayPair.saturday });
                  setFormSundayError(null);
                }}
                className="px-3 py-1.5 text-[11px] font-semibold text-white bg-blue-900 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap"
              >
                Pindah ke Sabtu ({formatTanggalIndo(formSundayPair.saturday)})
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormState({ ...formState, tanggal: formSundayPair.monday });
                  setFormSundayError(null);
                }}
                className="px-3 py-1.5 text-[11px] font-semibold text-blue-900 bg-white border border-blue-300 rounded-md hover:bg-blue-50 transition-colors whitespace-nowrap"
              >
                Pindah ke Senin ({formatTanggalIndo(formSundayPair.monday)})
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Jenis Transaksi
            </label>
            <select
              value={formState.jenis}
              onChange={(e) =>
                setFormState({
                  ...formState,
                  jenis: e.target.value as 'penerimaan' | 'pengeluaran',
                })
              }
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="pengeluaran">Pengeluaran (Belanja)</option>
              <option value="penerimaan">Penerimaan (Dana Masuk)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Triwulan</label>
            <select
              value={formState.triwulan}
              onChange={(e) =>
                setFormState({
                  ...formState,
                  triwulan: Number(e.target.value) as Triwulan,
                })
              }
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value={1}>Triwulan 1 (Jan–Mar)</option>
              <option value={2}>Triwulan 2 (Apr–Jun)</option>
              <option value={3}>Triwulan 3 (Jul–Sep)</option>
              <option value={4}>Triwulan 4 (Okt–Des)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Tanggal Buku / Pembayaran
            </label>
            <input
              type="date"
              value={formState.tanggal}
              onChange={(e) => {
                setFormState({ ...formState, tanggal: e.target.value });
                setFormSundayError(null);
              }}
              className={`w-full px-3 py-2 text-xs font-mono border rounded-lg ${
                isFormSunday
                  ? 'border-red-500 bg-red-50 text-red-900'
                  : 'border-slate-300'
              }`}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nomor Bukti / Kwitansi
            </label>
            <input
              type="text"
              value={formState.noBukti}
              onChange={(e) => setFormState({ ...formState, noBukti: e.target.value })}
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Nominal (Rp)</label>
            <input
              type="number"
              min={1}
              value={formState.nominal}
              onChange={(e) =>
                setFormState({ ...formState, nominal: Number(e.target.value) || 0 })
              }
              className="w-full px-3 py-2 text-xs font-mono font-semibold tabular-nums border border-slate-300 rounded-lg"
              required
            />
          </div>
        </div>

      {formState.jenis === 'pengeluaran' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Pos Anggaran Kegiatan (RKAS)
            </label>
            <select
              value={formState.budgetItemId || ''}
              onChange={(e) => {
                const chosen = budgetItems.find((b) => b.id === e.target.value);
                if (chosen) {
                  const twKey = `tw${formState.triwulan}` as 'tw1' | 'tw2' | 'tw3' | 'tw4';
                  setFormState({
                    ...formState,
                    budgetItemId: chosen.id,
                    kodeRekening: chosen.kodeRekening,
                    uraian: `Pembayaran ${chosen.uraian} — Triwulan ${formState.triwulan}`,
                    nominal: formState.nominal || chosen[twKey],
                    rincianKwitansi: chosen.keterangan
                      ? `${chosen.uraian} (${chosen.keterangan})`
                      : chosen.uraian,
                  });
                } else {
                  setFormState({ ...formState, budgetItemId: '' });
                }
              }}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="">-- Tanpa Tautan Pos Anggaran --</option>
              {budgetItems.map((b) => (
                <option key={b.id} value={b.id}>
                  [{b.categoryName}] {b.uraian} (Pagu TW {formState.triwulan}:{' '}
                  {formatRupiah(b[`tw${formState.triwulan}` as 'tw1' | 'tw2' | 'tw3' | 'tw4'])})
                </option>
              ))}
            </select>
            {selectedItemInfo && (
              <p className="mt-1 text-[11px] text-slate-600">
                Pagu TW {formState.triwulan}:{' '}
                <span className="font-mono font-medium">
                  {formatRupiah(selectedItemInfo.paguTw)}
                </span>{' '}
                · Sisa pagu tersedia:{' '}
                <span
                  className={`font-mono font-semibold ${
                    formState.nominal > selectedItemInfo.sisa
                      ? 'text-red-700'
                      : 'text-emerald-700'
                  }`}
                >
                  {formatRupiah(selectedItemInfo.sisa)}
                </span>
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Penerima Kwitansi
              </label>
              <input
                type="text"
                value={formState.penerima}
                onChange={(e) => setFormState({ ...formState, penerima: e.target.value })}
                placeholder="Nama rekanan / koordinator"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jabatan / Keterangan Penerima
              </label>
              <input
                type="text"
                value={formState.jabatanPenerima}
                onChange={(e) =>
                  setFormState({ ...formState, jabatanPenerima: e.target.value })
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        </div>
      )}

      {formState.jenis === 'pengeluaran' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Bulan Kewajiban / Kegiatan (Untuk Deteksi Rapel)
            </label>
            <input
              type="month"
              value={formState.bulanKewajiban || formState.tanggal.slice(0, 7)}
              onChange={(e) =>
                setFormState({ ...formState, bulanKewajiban: e.target.value })
              }
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Tulisan &ldquo;Lunas Bayar&rdquo; di Kwitansi
            </label>
            <select
              value={formState.statusLunasBayar || 'auto'}
              onChange={(e) =>
                setFormState({
                  ...formState,
                  statusLunasBayar: e.target.value as
                    | 'auto'
                    | 'lunas_bayar'
                    | 'tanpa_lunas_bayar',
                })
              }
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="auto">Otomatis (Lunas Bayar jika bulan terlewat / rapel)</option>
              <option value="lunas_bayar">Tampilkan &ldquo;Lunas Bayar&rdquo;</option>
              <option value="tanpa_lunas_bayar">Tanpa Tulisan &ldquo;Lunas Bayar&rdquo;</option>
            </select>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Uraian Buku Kas Umum
          </label>
          <input
            type="text"
            value={formState.uraian}
            onChange={(e) => setFormState({ ...formState, uraian: e.target.value })}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Kode Rekening</label>
          <input
            type="text"
            value={formState.kodeRekening}
            onChange={(e) => setFormState({ ...formState, kodeRekening: e.target.value })}
            className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={() => {
            setIsFormOpen(false);
            setEditingTx(null);
            setFormSundayError(null);
          }}
          className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={isFormSunday}
          className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {editingTx ? 'Simpan Perubahan' : 'Simpan ke Buku Kas Umum'}
        </button>
      </div>
    </form>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Buku Kas Umum (BKU) Dana BOS — Per Bulan
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Pencatatan kronologis penerimaan dan pengeluaran kas per bulan lengkap dengan status NIHIL untuk bulan tanpa mutasi dan tautan langsung ke Kwitansi SPJ.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Catat Transaksi BKU
          </button>

          <button
            type="button"
            onClick={() => onExportBkuPdf(selectedMonth)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <FileText className="w-3.5 h-3.5" />
            {selectedMonth === 'all'
              ? 'Ekspor PDF BKU Per Bulan'
              : `Ekspor PDF BKU ${formatBulanTahunIndo(selectedMonth)}`}
          </button>
        </div>
      </div>

      {sundayMovedNotice && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs text-emerald-900">
          <span className="inline-flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            {sundayMovedNotice}
          </span>
          <button
            type="button"
            onClick={() => setSundayMovedNotice(null)}
            className="text-emerald-800 hover:text-emerald-950 font-medium"
          >
            Tutup
          </button>
        </div>
      )}

      {sundayTransactions.length > 0 && (
        <section className="bg-red-50 border border-red-300 rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h2 className="text-xs sm:text-sm font-semibold text-red-950">
                  Peringatan: Ditemukan {sundayTransactions.length} Transaksi pada Hari Minggu (Tidak Diperbolehkan)
                </h2>
                <p className="text-[11px] text-red-900 leading-relaxed">
                  Transaksi BKU tidak diperbolehkan pada hari Minggu. Perbaiki sekaligus atau per baris dengan memindahkan tanggal ke hari Sabtu sebelum Minggu atau Senin sesudah Minggu:
                </p>
                <div className="pt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono text-red-900">
                  {sundayTransactions.slice(0, 6).map((tx) => (
                    <span key={tx.id}>
                      • {tx.noBukti} ({formatTanggalIndo(tx.tanggal)})
                    </span>
                  ))}
                  {sundayTransactions.length > 6 && (
                    <span>• +{sundayTransactions.length - 6} transaksi lainnya</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => triggerMoveSunday('saturday')}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
              >
                Pindahkan Semua ke Hari Sabtu
              </button>
              <button
                type="button"
                onClick={() => triggerMoveSunday('monday')}
                className="px-3.5 py-2 text-xs font-semibold text-blue-900 bg-white border border-blue-300 rounded-lg hover:bg-blue-50 transition-colors whitespace-nowrap"
              >
                Pindahkan Semua ke Hari Senin
              </button>
            </div>
          </div>
        </section>
      )}

      <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4">
          <div className="text-xs text-slate-500">Saldo Awal Periode</div>
          <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-slate-900">
            {formatRupiah(openingBalance)}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">Penerimaan Kas Masuk</div>
          <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-emerald-800">
            {formatRupiah(totalMasuk)}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">Pengeluaran Belanja BOS</div>
          <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-slate-900">
            {formatRupiah(totalKeluar)}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">Saldo Akhir Buku Kas</div>
          <div
            className={`mt-1 text-lg font-semibold font-mono tabular-nums ${
              saldoAkhir < 0 ? 'text-red-700' : 'text-blue-900'
            }`}
          >
            {formatRupiah(saldoAkhir)}
          </div>
        </div>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-xs font-semibold text-slate-900 flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-blue-900 shrink-0" />
              Jadwal Pencairan Dana BOS Masuk Rekening (Aturan Rapel &amp; Lunas Bayar)
            </h2>
            <p className="text-[11px] text-slate-600">
              Jika dana masuk bukan di Januari (misal Maret), bulan yang terlewat otomatis dirapel setelah tanggal dana masuk dengan tulisan &ldquo;Lunas Bayar&rdquo;, sedangkan pengeluaran setelah dana masuk dicetak tanpa tulisan &ldquo;Lunas Bayar&rdquo;.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            {disbSavedNotice && (
              <span className="text-[11px] font-medium text-emerald-700">
                Tanggal pengeluaran otomatis disesuaikan setelah dana masuk
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                onUpdateDisbursementDatesAndResync(
                  {
                    ...school,
                    ...disbDraft,
                  },
                  [1, 2, 3, 4]
                );
                setDisbSavedNotice(true);
                setTimeout(() => setDisbSavedNotice(false), 3000);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-900 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sesuaikan Semua Tanggal
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          {(
            [
              { tw: 1 as Triwulan, key: 'tanggalPencairanTw1', label: 'Dana Masuk TW 1' },
              { tw: 2 as Triwulan, key: 'tanggalPencairanTw2', label: 'Dana Masuk TW 2' },
              { tw: 3 as Triwulan, key: 'tanggalPencairanTw3', label: 'Dana Masuk TW 3' },
              { tw: 4 as Triwulan, key: 'tanggalPencairanTw4', label: 'Dana Masuk TW 4' },
            ] as const
          ).map((field) => {
            const isDisbSunday = isSundayIso(disbDraft[field.key]);
            const disbPair = isDisbSunday
              ? getSaturdayAndMondayForSunday(disbDraft[field.key])
              : null;

            return (
              <div key={field.key} className="space-y-1.5">
                <label className="block text-[11px] font-medium text-slate-600">
                  {field.label}
                </label>
                <input
                  type="date"
                  value={disbDraft[field.key]}
                  onChange={(e) => {
                    const val = e.target.value;
                    const nextDraft = { ...disbDraft, [field.key]: val };
                    setDisbDraft(nextDraft);
                    if (/^\d{4}-\d{2}-\d{2}$/.test(val) && !isSundayIso(val)) {
                      onUpdateDisbursementDatesAndResync(
                        { ...school, ...nextDraft },
                        [field.tw]
                      );
                      setDisbSavedNotice(true);
                      setTimeout(() => setDisbSavedNotice(false), 3000);
                    }
                  }}
                  className={`w-full px-2.5 py-1.5 text-xs font-mono border rounded-lg ${
                    isDisbSunday
                      ? 'border-red-500 bg-red-50 text-red-900'
                      : 'border-slate-300 bg-slate-50/50'
                  }`}
                />
                {isDisbSunday && disbPair && (
                  <div className="bg-red-50 border border-red-200 rounded-md p-2 space-y-1.5 text-[10px] text-red-900">
                    <div className="font-semibold">
                      Hari Minggu tidak diperbolehkan. Pindah ke:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const nextDraft = {
                            ...disbDraft,
                            [field.key]: disbPair.saturday,
                          };
                          setDisbDraft(nextDraft);
                          onUpdateDisbursementDatesAndResync(
                            { ...school, ...nextDraft },
                            [field.tw]
                          );
                          setDisbSavedNotice(true);
                          setTimeout(() => setDisbSavedNotice(false), 3000);
                        }}
                        className="px-2 py-1 font-semibold text-white bg-blue-900 rounded hover:bg-blue-800"
                      >
                        Sabtu ({disbPair.saturday.slice(8)}/{disbPair.saturday.slice(5, 7)})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const nextDraft = {
                            ...disbDraft,
                            [field.key]: disbPair.monday,
                          };
                          setDisbDraft(nextDraft);
                          onUpdateDisbursementDatesAndResync(
                            { ...school, ...nextDraft },
                            [field.tw]
                          );
                          setDisbSavedNotice(true);
                          setTimeout(() => setDisbSavedNotice(false), 3000);
                        }}
                        className="px-2 py-1 font-semibold text-blue-900 bg-white border border-blue-300 rounded hover:bg-blue-50"
                      >
                        Senin ({disbPair.monday.slice(8)}/{disbPair.monday.slice(5, 7)})
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {isFormOpen && !editingTx && renderTransactionForm(false)}

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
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
                {tw === 'all' ? 'Semua TW' : `TW ${tw}`}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter Bulan BKU"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900"
          >
            <option value="all">Semua Bulan ({monthlyLedgers.length} Bulan)</option>
            {monthlyLedgers.map((m) => (
              <option key={m.yearMonth} value={m.yearMonth}>
                {m.bulanLabel} {m.isNihil ? '— NIHIL' : `(${m.rows.length} trx)`}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {(
              [
                { id: 'all', label: 'Semua Arus' },
                { id: 'penerimaan', label: 'Penerimaan' },
                { id: 'pengeluaran', label: 'Pengeluaran' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setJenisFilter(opt.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  jenisFilter === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari no. bukti, uraian, penerima..."
            className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900"
          />
        </div>
      </div>

      {filteredLedgers.length === 0 ? (
        <section className="bg-white border border-slate-200 rounded-xl py-12 px-6 text-center text-xs text-slate-500">
          Tidak ada transaksi BKU yang sesuai filter pencarian.
        </section>
      ) : (
        <div className="space-y-5">
          {filteredLedgers.map((month) => (
            <section
              key={month.yearMonth}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden"
            >
              <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Buku Kas Umum — {month.bulanLabel}
                  </h2>
                  <span className="text-[11px] font-medium text-slate-500">
                    Triwulan {month.triwulan}
                  </span>
                  {month.isNihil ? (
                    <span className="px-2 py-0.5 text-[11px] font-bold tracking-wide text-amber-900 bg-amber-100 border border-amber-300 rounded">
                      NIHIL
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-500 font-mono">
                      · {month.rows.length} transaksi
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono tabular-nums text-slate-600">
                  <span>
                    Awal:{' '}
                    <strong className="text-slate-900">{formatRupiah(month.saldoAwal)}</strong>
                  </span>
                  <span>
                    Masuk:{' '}
                    <strong className="text-emerald-800">
                      {month.totalMasuk === 0 ? 'NIHIL' : formatRupiah(month.totalMasuk)}
                    </strong>
                  </span>
                  <span>
                    Keluar:{' '}
                    <strong className="text-slate-900">
                      {month.totalKeluar === 0 ? 'NIHIL' : formatRupiah(month.totalKeluar)}
                    </strong>
                  </span>
                  <span>
                    Akhir:{' '}
                    <strong
                      className={month.saldoAkhir < 0 ? 'text-red-700' : 'text-blue-900'}
                    >
                      {formatRupiah(month.saldoAkhir)}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => onExportBkuPdf(month.yearMonth)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 font-sans text-[11px] font-medium text-blue-900 bg-white border border-blue-200 rounded-md hover:bg-blue-50 transition-colors"
                  >
                    <FileText className="w-3 h-3" />
                    PDF Bulan Ini
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 text-slate-700">
                      <th className="py-2.5 px-3 text-center font-semibold w-10">No.</th>
                      <th className="py-2.5 px-3 text-left font-semibold whitespace-nowrap">
                        Tanggal
                      </th>
                      <th className="py-2.5 px-3 text-left font-semibold whitespace-nowrap">
                        No. Bukti
                      </th>
                      <th className="py-2.5 px-3 text-left font-semibold whitespace-nowrap">
                        Kode Rek.
                      </th>
                      <th className="py-2.5 px-4 text-left font-semibold min-w-[260px]">
                        Uraian Transaksi
                      </th>
                      <th className="py-2.5 px-3 text-right font-semibold whitespace-nowrap">
                        Penerimaan (Rp)
                      </th>
                      <th className="py-2.5 px-3 text-right font-semibold whitespace-nowrap">
                        Pengeluaran (Rp)
                      </th>
                      <th className="py-2.5 px-3 text-right font-semibold whitespace-nowrap">
                        Saldo (Rp)
                      </th>
                      <th className="py-2.5 px-3 text-center font-semibold w-28">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {!isFilteredView && (
                      <tr className="bg-slate-50/80 font-medium text-slate-700">
                        <td className="py-2.5 px-3 text-center">-</td>
                        <td className="py-2.5 px-3 font-mono">-</td>
                        <td className="py-2.5 px-3 font-mono">-</td>
                        <td className="py-2.5 px-3 font-mono">-</td>
                        <td className="py-2.5 px-4">Saldo Awal Bulan {month.namaBulan}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {month.saldoAwal > 0 ? formatRupiah(month.saldoAwal, false) : '-'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">-</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
                          {formatRupiah(month.saldoAwal, false)}
                        </td>
                        <td className="py-2.5 px-3" />
                      </tr>
                    )}

                    {month.isNihil && !isFilteredView ? (
                      <tr className="bg-amber-50/40">
                        <td className="py-4 px-3 text-center text-slate-400 font-mono">-</td>
                        <td className="py-4 px-3 text-slate-400 font-mono">-</td>
                        <td className="py-4 px-3 font-mono font-bold text-amber-800">NIHIL</td>
                        <td className="py-4 px-3 text-slate-400 font-mono">-</td>
                        <td className="py-4 px-4 font-semibold text-slate-700">
                          NIHIL — Tidak ada penerimaan maupun pengeluaran pada bulan{' '}
                          {month.bulanLabel}
                        </td>
                        <td className="py-4 px-3 text-right font-mono font-semibold text-slate-500">
                          NIHIL
                        </td>
                        <td className="py-4 px-3 text-right font-mono font-semibold text-slate-500">
                          NIHIL
                        </td>
                        <td className="py-4 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {formatRupiah(month.saldoAkhir, false)}
                        </td>
                        <td className="py-4 px-3 text-center text-slate-400">-</td>
                      </tr>
                    ) : (
                      month.visibleRows.map((row, idx) => {
                        const isEditingRow = isFormOpen && editingTx?.id === row.id;
                        const rowIsSunday = isSundayIso(row.tanggal);
                        const rowSundayPair = rowIsSunday
                          ? getSaturdayAndMondayForSunday(row.tanggal)
                          : null;

                        return (
                          <React.Fragment key={row.id}>
                            <tr
                              className={
                                rowIsSunday
                                  ? 'bg-red-50/70 transition-colors'
                                  : isEditingRow
                                  ? 'bg-blue-50/50 transition-colors'
                                  : 'hover:bg-slate-50/70 transition-colors'
                              }
                            >
                              <td className="py-2.5 px-3 text-center text-slate-500 font-mono tabular-nums">
                                {idx + 1}
                              </td>
                              <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                                <span className={rowIsSunday ? 'font-bold text-red-700' : ''}>
                                  {row.tanggal}
                                </span>
                                {rowIsSunday && (
                                  <div className="font-sans text-[10px] font-semibold text-red-700 mt-0.5">
                                    Hari Minggu
                                  </div>
                                )}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-slate-800 whitespace-nowrap">
                                {row.noBukti}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-slate-500 whitespace-nowrap">
                                {row.kodeRekening}
                              </td>
                              <td className="py-2.5 px-4">
                                <div className="font-medium text-slate-900">{row.uraian}</div>
                                <div className="text-[11px] text-slate-500">
                                  TW {row.triwulan} · {row.penerima}
                                  {row.jenis === 'pengeluaran' && (
                                    <>
                                      {' · '}
                                      {isKwitansiLunasBayar(row, school, transactions) ? (
                                        <span className="font-medium text-blue-900">
                                          Rapel {formatBulanTahunIndo(row.bulanKewajiban) || ''} (Lunas
                                          Bayar)
                                        </span>
                                      ) : (
                                        <span>Tanpa Lunas Bayar</span>
                                      )}
                                    </>
                                  )}
                                </div>
                                {rowIsSunday && rowSundayPair && (
                                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                                    <span className="font-semibold text-red-800">
                                      Tidak boleh hari Minggu — pindah ke:
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => triggerMoveSunday('saturday', [row.id])}
                                      className="px-2 py-0.5 font-semibold text-white bg-blue-900 rounded hover:bg-blue-800 transition-colors"
                                    >
                                      Sabtu ({formatTanggalIndo(rowSundayPair.saturday)})
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => triggerMoveSunday('monday', [row.id])}
                                      className="px-2 py-0.5 font-semibold text-blue-900 bg-white border border-blue-300 rounded hover:bg-blue-50 transition-colors"
                                    >
                                      Senin ({formatTanggalIndo(rowSundayPair.monday)})
                                    </button>
                                  </div>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-800 font-medium">
                                {row.jenis === 'penerimaan' ? formatRupiah(row.nominal, false) : '-'}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900 font-medium">
                                {row.jenis === 'pengeluaran' ? formatRupiah(row.nominal, false) : '-'}
                              </td>
                              <td
                                className={`py-2.5 px-3 text-right font-mono tabular-nums font-semibold ${
                                  row.saldoSetelah < 0 ? 'text-red-700' : 'text-slate-900'
                                }`}
                              >
                                {formatRupiah(row.saldoSetelah, false)}
                              </td>
                              <td className="py-2.5 px-3">
                                <div className="flex items-center justify-center gap-1">
                                  {row.jenis === 'pengeluaran' && (
                                    <button
                                      type="button"
                                      onClick={() => onOpenKwitansiForTx(row.id)}
                                      title="Lihat & Cetak Kwitansi"
                                      className="p-1.5 text-blue-900 hover:bg-blue-50 rounded"
                                    >
                                      <Receipt className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => openEditForm(row)}
                                    title="Sunting Transaksi"
                                    className={`p-1.5 rounded ${
                                      isEditingRow
                                        ? 'bg-blue-100 text-blue-900'
                                        : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                                    }`}
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (editingTx?.id === row.id) {
                                        setIsFormOpen(false);
                                        setEditingTx(null);
                                      }
                                      onDeleteTransaction(row.id);
                                    }}
                                    title="Hapus Transaksi"
                                    className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                            {isEditingRow && (
                              <tr className="bg-blue-50/30">
                                <td colSpan={9} className="p-3 sm:p-4">
                                  {renderTransactionForm(true)}
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })
                    )}
                  </tbody>
                  {!isFilteredView && (
                    <tfoot>
                      <tr className="bg-slate-100 border-t-2 border-slate-300 font-semibold text-slate-900">
                        <td colSpan={5} className="py-2.5 px-4">
                          JUMLAH BKU BULAN {month.bulanLabel.toUpperCase()}
                          {month.isNihil ? ' (NIHIL)' : ''}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-800">
                          {month.isNihil && month.saldoAwal === 0
                            ? 'NIHIL'
                            : formatRupiah(month.totalMasuk + month.saldoAwal, false)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {month.isNihil ? 'NIHIL' : formatRupiah(month.totalKeluar, false)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-blue-900">
                          {formatRupiah(month.saldoAkhir, false)}
                        </td>
                        <td className="py-2.5 px-3" />
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
