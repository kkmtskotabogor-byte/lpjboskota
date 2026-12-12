import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import {
  BudgetItem,
  HonorStaffKategori,
  HonorStaffMember,
} from '../types/lpj';
import { inferStaffKategoriFromBudgetItem, isHonorCategory } from '../data/initialLpjData';
import { formatRupiah } from '../utils/formatters';

interface MasterGuruHonorModuleProps {
  budgetItems: BudgetItem[];
  honorStaff: HonorStaffMember[];
  onSaveStaff: (staff: HonorStaffMember, autoApplyToLpj: boolean) => void;
  onDeleteStaff: (staffId: string, autoApplyToLpj: boolean) => void;
  onApplyStaffToLpj: (mode: 'proportional' | 'nominal_master') => void;
  onNavigateHonor: () => void;
}

const KATEGORI_LABELS: Record<HonorStaffKategori, string> = {
  guru: 'Guru',
  pengelola: 'Pengelola BOS',
  ekstrakurikuler: 'Ekstrakurikuler',
};

const KATEGORI_ORDER: HonorStaffKategori[] = ['guru', 'pengelola', 'ekstrakurikuler'];

export const MasterGuruHonorModule: React.FC<MasterGuruHonorModuleProps> = ({
  budgetItems,
  honorStaff,
  onSaveStaff,
  onDeleteStaff,
  onApplyStaffToLpj,
  onNavigateHonor,
}) => {
  const honorBudgetItems = useMemo(
    () => budgetItems.filter(isHonorCategory),
    [budgetItems]
  );

  const [kategoriFilter, setKategoriFilter] = useState<'all' | HonorStaffKategori>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [autoApply, setAutoApply] = useState(true);
  const [syncToast, setSyncToast] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<HonorStaffMember | null>(null);

  const defaultBudgetIdForKategori = (kat: HonorStaffKategori): string => {
    const matched = honorBudgetItems.find(
      (b) => inferStaffKategoriFromBudgetItem(b) === kat
    );
    return matched?.id || '';
  };

  const [formState, setFormState] = useState<Omit<HonorStaffMember, 'id'>>({
    kategori: 'guru',
    budgetItemId: defaultBudgetIdForKategori('guru'),
    nama: '',
    jabatan: 'Guru Mata Pelajaran',
    golongan: 'Non-ASN',
    tarifPphPercent: 0,
    honorBulanan: 150_000,
    aktif: true,
  });

  const showToast = (msg: string) => {
    setSyncToast(msg);
    setTimeout(() => setSyncToast(null), 3200);
  };

  const openAddForm = (presetKategori?: HonorStaffKategori) => {
    const kat: HonorStaffKategori =
      presetKategori || (kategoriFilter === 'all' ? 'guru' : kategoriFilter);
    setEditingStaff(null);
    setFormState({
      kategori: kat,
      budgetItemId: defaultBudgetIdForKategori(kat),
      nama: '',
      jabatan:
        kat === 'pengelola'
          ? 'Tim Pengelola BOS'
          : kat === 'ekstrakurikuler'
          ? 'Pembina Ekstrakurikuler'
          : 'Guru Mata Pelajaran',
      golongan: kat === 'pengelola' ? 'Tim BOS' : 'Non-ASN',
      tarifPphPercent: 0,
      honorBulanan: kat === 'pengelola' ? 150_000 : kat === 'ekstrakurikuler' ? 200_000 : 150_000,
      aktif: true,
    });
    setIsFormOpen(true);
  };

  const openEditForm = (st: HonorStaffMember) => {
    setEditingStaff(st);
    setFormState({
      kategori: st.kategori,
      budgetItemId: st.budgetItemId || '',
      nama: st.nama,
      jabatan: st.jabatan,
      golongan: st.golongan,
      tarifPphPercent: st.tarifPphPercent,
      honorBulanan: st.honorBulanan,
      aktif: st.aktif,
    });
    setIsFormOpen(true);
  };

  const handleChangeFormKategori = (nextKat: HonorStaffKategori) => {
    const currentLinked = honorBudgetItems.find((b) => b.id === formState.budgetItemId);
    const shouldReplaceBudget =
      !currentLinked || inferStaffKategoriFromBudgetItem(currentLinked) !== nextKat;

    setFormState((prev) => ({
      ...prev,
      kategori: nextKat,
      budgetItemId: shouldReplaceBudget
        ? defaultBudgetIdForKategori(nextKat)
        : prev.budgetItemId,
      golongan:
        nextKat === 'pengelola' && prev.golongan === 'Non-ASN'
          ? 'Tim BOS'
          : nextKat !== 'pengelola' && prev.golongan === 'Tim BOS'
          ? 'Non-ASN'
          : prev.golongan,
      jabatan:
        !editingStaff &&
        (prev.jabatan === 'Guru Mata Pelajaran' ||
          prev.jabatan === 'Tim Pengelola BOS' ||
          prev.jabatan === 'Pembina Ekstrakurikuler')
          ? nextKat === 'pengelola'
            ? 'Tim Pengelola BOS'
            : nextKat === 'ekstrakurikuler'
            ? 'Pembina Ekstrakurikuler'
            : 'Guru Mata Pelajaran'
          : prev.jabatan,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = formState.nama.trim();
    if (!cleanedName) return;

    const payload: HonorStaffMember = {
      id: editingStaff
        ? editingStaff.id
        : `staff-${formState.kategori}-${Date.now()}`,
      kategori: formState.kategori,
      budgetItemId: formState.budgetItemId || undefined,
      nama: cleanedName,
      jabatan: formState.jabatan.trim() || KATEGORI_LABELS[formState.kategori],
      golongan: formState.golongan.trim() || 'Non-ASN',
      tarifPphPercent: Math.min(100, Math.max(0, Number(formState.tarifPphPercent) || 0)),
      honorBulanan: Math.max(0, Math.round(Number(formState.honorBulanan) || 0)),
      aktif: formState.aktif,
    };

    onSaveStaff(payload, autoApply);
    setIsFormOpen(false);
    setEditingStaff(null);
    showToast(
      autoApply
        ? `${payload.nama} disimpan dan langsung disinkronkan ke Daftar Honor & Kwitansi.`
        : `${payload.nama} disimpan ke Master Guru & Honor.`
    );
  };

  const handleToggleActive = (st: HonorStaffMember) => {
    const updated: HonorStaffMember = { ...st, aktif: !st.aktif };
    onSaveStaff(updated, autoApply);
    showToast(
      `${st.nama} ditandai ${updated.aktif ? 'Aktif' : 'Nonaktif'}${
        autoApply ? ' & Daftar Honor diperbarui.' : '.'
      }`
    );
  };

  const handleConfirmDelete = (st: HonorStaffMember) => {
    onDeleteStaff(st.id, autoApply);
    setConfirmDeleteId(null);
    showToast(
      `${st.nama} dihapus${autoApply ? ' dan Daftar Honor diperbarui.' : '.'}`
    );
  };

  const categoryStats = useMemo(() => {
    const compute = (kat: HonorStaffKategori) => {
      const list = honorStaff.filter((s) => s.kategori === kat);
      const activeList = list.filter((s) => s.aktif);
      const monthlySum = activeList.reduce((sum, s) => sum + s.honorBulanan, 0);
      const matchingBudgetMonthly = honorBudgetItems
        .filter((b) => inferStaffKategoriFromBudgetItem(b) === kat)
        .filter((b) => {
          const ur = b.uraian.toLowerCase();
          return !ur.includes('koreksi') && !ur.includes('pembuatan soal');
        })
        .reduce((sum, b) => sum + Math.round(b.jumlah / 12), 0);

      return {
        total: list.length,
        active: activeList.length,
        monthlySum,
        paguMonthly: matchingBudgetMonthly,
      };
    };

    return {
      guru: compute('guru'),
      pengelola: compute('pengelola'),
      ekstrakurikuler: compute('ekstrakurikuler'),
    };
  }, [honorStaff, honorBudgetItems]);

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return honorStaff
      .filter((st) => {
        if (kategoriFilter !== 'all' && st.kategori !== kategoriFilter) return false;
        if (statusFilter === 'active' && !st.aktif) return false;
        if (statusFilter === 'inactive' && st.aktif) return false;
        if (q) {
          const itemUraian =
            honorBudgetItems.find((b) => b.id === st.budgetItemId)?.uraian || '';
          const haystack = `${st.nama} ${st.jabatan} ${st.golongan} ${itemUraian}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const kCmp = KATEGORI_ORDER.indexOf(a.kategori) - KATEGORI_ORDER.indexOf(b.kategori);
        if (kCmp !== 0) return kCmp;
        if (a.aktif !== b.aktif) return a.aktif ? -1 : 1;
        return a.nama.localeCompare(b.nama);
      });
  }, [honorStaff, kategoriFilter, statusFilter, searchQuery, honorBudgetItems]);

  const formPphNominal = Math.round(
    (formState.honorBulanan * (Number(formState.tarifPphPercent) || 0)) / 100
  );
  const formNetto = Math.max(0, formState.honorBulanan - formPphNominal);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Master Nama Guru, Pengelola &amp; Ekstrakurikuler
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Tambah, ubah, atau hapus daftar penerima honorarium sekolah (Guru, Tim Pengelola BOS, dan Pembina Ekstrakurikuler). Perubahan langsung terhubung ke Daftar Penerimaan Honorarium &amp; Kwitansi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => openAddForm()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Nama Guru / Honor
          </button>

          <button
            type="button"
            onClick={() => {
              onApplyStaffToLpj('proportional');
              showToast('Daftar Honorarium & Kwitansi berhasil disinkronkan sesuai Master Nama & Pagu BKU.');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sinkronkan ke Daftar Honor
          </button>

          <button
            type="button"
            onClick={onNavigateHonor}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-blue-900 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0"
          >
            Lihat Daftar Honor
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {syncToast && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-xs text-emerald-900 flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 font-medium">
            <Check className="w-4 h-4 text-emerald-700 shrink-0" />
            {syncToast}
          </span>
          <button
            type="button"
            onClick={() => setSyncToast(null)}
            className="text-emerald-700 hover:text-emerald-950 font-medium"
          >
            Tutup
          </button>
        </div>
      )}

      {/* 4-Column Summary Strip */}
      <section className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4">
          <div className="text-xs text-slate-500">1. Guru (Honor &amp; Soal/LJK)</div>
          <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-slate-900">
            {categoryStats.guru.active} Aktif{' '}
            <span className="text-xs font-normal text-slate-500">
              / {categoryStats.guru.total} terdaftar
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
            Total/bln: {formatRupiah(categoryStats.guru.monthlySum)} · Pagu/bln:{' '}
            {formatRupiah(categoryStats.guru.paguMonthly)}
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs text-slate-500">2. Tim Pengelola BOS</div>
          <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-slate-900">
            {categoryStats.pengelola.active} Aktif{' '}
            <span className="text-xs font-normal text-slate-500">
              / {categoryStats.pengelola.total} terdaftar
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
            Total/bln: {formatRupiah(categoryStats.pengelola.monthlySum)} · Pagu/bln:{' '}
            {formatRupiah(categoryStats.pengelola.paguMonthly)}
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs text-slate-500">3. Pembina Ekstrakurikuler</div>
          <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-slate-900">
            {categoryStats.ekstrakurikuler.active} Aktif{' '}
            <span className="text-xs font-normal text-slate-500">
              / {categoryStats.ekstrakurikuler.total} terdaftar
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
            Total/bln: {formatRupiah(categoryStats.ekstrakurikuler.monthlySum)} · Pagu/bln:{' '}
            {formatRupiah(categoryStats.ekstrakurikuler.paguMonthly)}
          </div>
        </div>

        <div className="p-4 flex flex-col justify-between gap-2">
          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={autoApply}
              onChange={(e) => setAutoApply(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-900 focus:ring-blue-900"
            />
            <span className="text-xs text-slate-700 leading-snug">
              <strong className="font-semibold text-slate-900">Otomatis sinkronkan</strong> Daftar Honor &amp; Kwitansi saat simpan/hapus
            </span>
          </label>
          <button
            type="button"
            onClick={() => {
              onApplyStaffToLpj('nominal_master');
              showToast('Nominal honor per guru diterapkan persis sesuai kolom Honor/Bulan Master.');
            }}
            className="text-left text-[11px] font-medium text-blue-900 hover:underline"
          >
            Terapkan nominal honor persis sesuai Master →
          </button>
        </div>
      </section>

      {/* Input / Edit Form */}
      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-blue-300 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="text-sm font-semibold text-slate-900">
              {editingStaff
                ? `Edit Data Penerima Honor: ${editingStaff.nama}`
                : 'Input Nama Guru / Pengelola / Pembina Ekstrakurikuler Baru'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setIsFormOpen(false);
                setEditingStaff(null);
              }}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800"
            >
              <X className="w-3.5 h-3.5" />
              Batal
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kategori Penerima Honor
              </label>
              <select
                value={formState.kategori}
                onChange={(e) =>
                  handleChangeFormKategori(e.target.value as HonorStaffKategori)
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="guru">1. Guru (Mapel / Kelas)</option>
                <option value="pengelola">2. Tim Pengelola BOS</option>
                <option value="ekstrakurikuler">3. Pembina / Pelatih Ekstrakurikuler</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Pos Kegiatan Honorarium di RKAS
              </label>
              <select
                value={formState.budgetItemId || ''}
                onChange={(e) =>
                  setFormState({ ...formState, budgetItemId: e.target.value })
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="">Otomatis sesuai kategori ({KATEGORI_LABELS[formState.kategori]})</option>
                {honorBudgetItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.uraian} (Pagu {formatRupiah(item.jumlah)}/thn)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Status Keaktifan
              </label>
              <label className="flex items-center gap-2 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formState.aktif}
                  onChange={(e) =>
                    setFormState({ ...formState, aktif: e.target.checked })
                  }
                  className="w-4 h-4 rounded border-slate-300 text-blue-900"
                />
                <span>{formState.aktif ? 'Aktif menerima honor' : 'Nonaktif sementara'}</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Lengkap &amp; Gelar
              </label>
              <input
                type="text"
                value={formState.nama}
                onChange={(e) => setFormState({ ...formState, nama: e.target.value })}
                placeholder="Contoh: Ahmad Hidayat, S.Pd."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jabatan / Mapel / Cabang Ekskul
              </label>
              <input
                type="text"
                value={formState.jabatan}
                onChange={(e) =>
                  setFormState({ ...formState, jabatan: e.target.value })
                }
                placeholder="Contoh: Pembina Pramuka / Guru IPA"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Golongan &amp; Tarif PPh 21
              </label>
              <select
                value={
                  formState.tarifPphPercent === 15
                    ? '15'
                    : formState.tarifPphPercent === 5
                    ? '5'
                    : formState.golongan === 'Tim BOS'
                    ? 'tim_bos'
                    : '0'
                }
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === '15') {
                    setFormState({
                      ...formState,
                      tarifPphPercent: 15,
                      golongan: 'Gol. IV (PNS)',
                    });
                  } else if (v === '5') {
                    setFormState({
                      ...formState,
                      tarifPphPercent: 5,
                      golongan: 'Gol. III (PNS)',
                    });
                  } else if (v === 'tim_bos') {
                    setFormState({
                      ...formState,
                      tarifPphPercent: 0,
                      golongan: 'Tim BOS',
                    });
                  } else {
                    setFormState({
                      ...formState,
                      tarifPphPercent: 0,
                      golongan: 'Non-ASN',
                    });
                  }
                }}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="0">Non-ASN / PTKP (PPh 0%)</option>
                <option value="tim_bos">Tim Pengelola BOS (PPh 0%)</option>
                <option value="5">ASN Golongan III (PPh 5%)</option>
                <option value="15">ASN Golongan IV (PPh 15%)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Honor per Bulan (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                value={formState.honorBulanan}
                onChange={(e) =>
                  setFormState({
                    ...formState,
                    honorBulanan: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <div className="text-xs font-mono tabular-nums text-slate-600">
              Bruto/Bln: <strong className="text-slate-900">{formatRupiah(formState.honorBulanan)}</strong> ·
              PPh 21 ({formState.tarifPphPercent}%): <strong>{formatRupiah(formPphNominal)}</strong> ·
              Netto Diterima: <strong className="text-blue-900">{formatRupiah(formNetto)}</strong>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsFormOpen(false);
                  setEditingStaff(null);
                }}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors"
              >
                {editingStaff ? 'Simpan Perubahan' : 'Simpan ke Daftar Master'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start overflow-x-auto max-w-full">
          {(
            [
              { id: 'all', label: `Semua (${honorStaff.length})` },
              { id: 'guru', label: `Guru (${categoryStats.guru.total})` },
              { id: 'pengelola', label: `Pengelola BOS (${categoryStats.pengelola.total})` },
              {
                id: 'ekstrakurikuler',
                label: `Ekstrakurikuler (${categoryStats.ekstrakurikuler.total})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setKategoriFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                kategoriFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, jabatan, atau mapel..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')
            }
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900"
          >
            <option value="all">Semua Status</option>
            <option value="active">Aktif Saja</option>
            <option value="inactive">Nonaktif Saja</option>
          </select>
        </div>
      </div>

      {/* Staff Directory Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-700">
                <th className="py-3 px-3 text-center font-semibold w-10">No.</th>
                <th className="py-3 px-4 text-left font-semibold min-w-[210px]">
                  Nama Lengkap &amp; Gelar
                </th>
                <th className="py-3 px-3 text-left font-semibold whitespace-nowrap">
                  Kategori
                </th>
                <th className="py-3 px-3 text-left font-semibold min-w-[200px]">
                  Jabatan / Mapel &amp; Pos RKAS
                </th>
                <th className="py-3 px-3 text-left font-semibold whitespace-nowrap">
                  Golongan · PPh
                </th>
                <th className="py-3 px-3 text-right font-semibold whitespace-nowrap">
                  Honor / Bln (Rp)
                </th>
                <th className="py-3 px-3 text-right font-semibold whitespace-nowrap">
                  Netto / Bln (Rp)
                </th>
                <th className="py-3 px-3 text-left font-semibold whitespace-nowrap">
                  Status
                </th>
                <th className="py-3 px-3 text-center font-semibold min-w-[130px]">
                  Aksi
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200">
              {filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center space-y-3">
                    <div className="text-slate-500">
                      Belum ada nama penerima honor yang cocok dengan filter ini.
                    </div>
                    <button
                      type="button"
                      onClick={() => openAddForm()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Nama Guru / Honor Pertama
                    </button>
                  </td>
                </tr>
              ) : (
                filteredStaff.map((st, idx) => {
                  const linkedBudget = honorBudgetItems.find(
                    (b) => b.id === st.budgetItemId
                  );
                  const pphAmt = Math.round(
                    (st.honorBulanan * (st.tarifPphPercent || 0)) / 100
                  );
                  const nettoAmt = Math.max(0, st.honorBulanan - pphAmt);
                  const isConfirming = confirmDeleteId === st.id;

                  return (
                    <tr
                      key={st.id}
                      className={`transition-colors ${
                        st.aktif
                          ? 'hover:bg-slate-50/80'
                          : 'bg-slate-50/60 text-slate-400'
                      }`}
                    >
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-4">
                        <div
                          className={`font-medium ${
                            st.aktif ? 'text-slate-900' : 'text-slate-500 line-through'
                          }`}
                        >
                          {st.nama}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap text-slate-700 font-medium">
                        {KATEGORI_LABELS[st.kategori]}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className={st.aktif ? 'text-slate-800' : 'text-slate-500'}>
                          {st.jabatan}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {linkedBudget
                            ? linkedBudget.uraian
                            : `Otomatis (${KATEGORI_LABELS[st.kategori]})`}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap text-slate-600">
                        {st.golongan} · <span className="font-mono">{st.tarifPphPercent}%</span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                        {formatRupiah(st.honorBulanan, false)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-blue-900">
                        {formatRupiah(nettoAmt, false)}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`text-xs font-medium ${
                            st.aktif ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        >
                          {st.aktif ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        {isConfirming ? (
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleConfirmDelete(st)}
                              className="px-2 py-1 text-[11px] font-semibold text-white bg-red-600 rounded hover:bg-red-700 whitespace-nowrap"
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 text-[11px] font-medium text-slate-600 bg-slate-100 rounded hover:bg-slate-200 whitespace-nowrap"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleToggleActive(st)}
                              title={
                                st.aktif
                                  ? 'Nonaktifkan sementara'
                                  : 'Aktifkan kembali'
                              }
                              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded"
                            >
                              {st.aktif ? (
                                <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
                              ) : (
                                <UserX className="w-3.5 h-3.5 text-slate-400" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditForm(st)}
                              title="Edit Nama & Nominal Honor"
                              className="p-1.5 text-slate-500 hover:text-blue-900 hover:bg-slate-100 rounded"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(st.id)}
                              title="Hapus dari Daftar Master"
                              className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>

            <tfoot>
              <tr className="bg-slate-100 border-t border-slate-300 font-semibold text-slate-900">
                <td colSpan={5} className="py-3 px-4">
                  TOTAL AKTIF TERFILTER ({filteredStaff.filter((s) => s.aktif).length} PERSONIL AKTIF)
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums">
                  {formatRupiah(
                    filteredStaff
                      .filter((s) => s.aktif)
                      .reduce((s, r) => s + r.honorBulanan, 0),
                    false
                  )}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-blue-900">
                  {formatRupiah(
                    filteredStaff
                      .filter((s) => s.aktif)
                      .reduce((s, r) => {
                        const pph = Math.round(
                          (r.honorBulanan * (r.tarifPphPercent || 0)) / 100
                        );
                        return s + Math.max(0, r.honorBulanan - pph);
                      }, 0),
                    false
                  )}
                </td>
                <td colSpan={2} className="py-3 px-3" />
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
};
