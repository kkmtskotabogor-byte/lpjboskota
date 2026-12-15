import {
  BkuTransaction,
  BudgetItem,
  HonorRecipient,
  HonorStaffKategori,
  HonorStaffMember,
  SchoolProfile,
  Triwulan,
} from '../types/lpj';
import { addDaysIso, avoidSundayForBku, BULAN_INDO, formatTanggalIndo } from '../utils/formatters';

export const INITIAL_SCHOOL_PROFILE: SchoolProfile = {
  namaSekolah: 'MTs Cendekia Kota Bogor',
  npsn: '20278419',
  statusSekolah: 'Swasta Terakreditasi A',
  alamat: 'Jl. Pajajaran Indah No. 18, Kecamatan Bogor Timur',
  kota: 'Kota Bogor',
  provinsi: 'Jawa Barat',
  tahunAnggaran: '2026',
  sumberDana: 'Hibah BOS Kota / Dana BOS Reguler',
  nomorSkNphd: '421.3/NPHD-BOS/DISDIK/2026',
  kepalaSekolah: 'Drs. H. Ahmad Fauzi, M.Pd.',
  nipKepala: '19710412 199803 1 004',
  bendaharaBos: 'Siti Nurhaliza, S.E.',
  nipBendahara: '19860821 201411 2 002',
  tanggalLaporanTw1: '2026-03-31',
  tanggalLaporanTw2: '2026-06-30',
  tanggalLaporanTw3: '2026-09-30',
  tanggalLaporanTw4: '2026-12-29',
  tanggalPencairanTw1: '2026-03-10',
  tanggalPencairanTw2: '2026-05-12',
  tanggalPencairanTw3: '2026-08-11',
  tanggalPencairanTw4: '2026-11-10',
};

export const INITIAL_BUDGET_ITEMS: BudgetItem[] = [
  // 1. Honor (60.852.000)
  {
    id: 'item-honor-guru',
    categoryNo: '1',
    categoryName: 'Honor',
    kodeRekening: '5.1.02.02.01.0013',
    uraian: 'Honor Guru',
    jumlah: 16_200_000,
    keterangan: 'Rp.150.000 x9 guru',
    tw1: 4_050_000,
    tw2: 4_050_000,
    tw3: 4_050_000,
    tw4: 4_050_000,
  },
  {
    id: 'item-honor-pengelola',
    categoryNo: '1',
    categoryName: 'Honor',
    kodeRekening: '5.1.02.02.01.0004',
    uraian: 'Honor Pengelola Hibah Bos Kota',
    jumlah: 6_600_000,
    keterangan: 'Tim Pengelola Hibah BOS (3 personil x 12 bulan)',
    tw1: 1_650_000,
    tw2: 1_650_000,
    tw3: 1_650_000,
    tw4: 1_650_000,
  },
  {
    id: 'item-transport-pramuka',
    categoryNo: '1',
    categoryName: 'Honor',
    kodeRekening: '5.1.02.02.01.0029',
    uraian: 'Transport Ekstrakulikuler Pramuka',
    jumlah: 2_400_000,
    keterangan: 'Rp.185.000 x12 Bulan',
    tw1: 600_000,
    tw2: 600_000,
    tw3: 600_000,
    tw4: 600_000,
  },
  {
    id: 'item-transport-futsal',
    categoryNo: '1',
    categoryName: 'Honor',
    kodeRekening: '5.1.02.02.01.0029',
    uraian: 'Transport Ekstrakulikuler futsal',
    jumlah: 2_400_000,
    keterangan: 'Rp.185.000 x12 Bulan',
    tw1: 600_000,
    tw2: 600_000,
    tw3: 600_000,
    tw4: 600_000,
  },
  {
    id: 'item-koreksi-pas',
    categoryNo: '1',
    categoryName: 'Honor',
    kodeRekening: '5.1.02.02.01.0014',
    uraian: 'Honor Koreksi LJK PAS Smt 1, 2',
    jumlah: 14_076_000,
    keterangan: 'Rp.1.000 x 414 Siswa X 17 Mapel x 2 semster',
    tw1: 0,
    tw2: 7_038_000,
    tw3: 0,
    tw4: 7_038_000,
  },
  {
    id: 'item-koreksi-pts',
    categoryNo: '1',
    categoryName: 'Honor',
    kodeRekening: '5.1.02.02.01.0014',
    uraian: 'Honor Koreksi LJK PTS SMT 1,2',
    jumlah: 14_076_000,
    keterangan: 'Rp.1.000 x 414 Siswa X 17 Mapel x 2 semster',
    tw1: 7_038_000,
    tw2: 0,
    tw3: 7_038_000,
    tw4: 0,
  },
  {
    id: 'item-soal-pas',
    categoryNo: '1',
    categoryName: 'Honor',
    kodeRekening: '5.1.02.02.01.0015',
    uraian: 'Honor pembuatan soal PAS SMT 1,2',
    jumlah: 5_100_000,
    keterangan: 'Rp.50.000 x 17 Mapel X 3 Angkatan',
    tw1: 0,
    tw2: 2_550_000,
    tw3: 0,
    tw4: 2_550_000,
  },

  // 2. Kegiatan (12.850.000)
  {
    id: 'item-kegiatan-sanlat',
    categoryNo: '2',
    categoryName: 'Kegiatan',
    kodeRekening: '5.1.02.02.04.0036',
    uraian: 'kegiatan sanlat dan buka bersama',
    jumlah: 6_425_000,
    keterangan: 'sewa tenda + Sound sistem',
    tw1: 6_425_000,
    tw2: 0,
    tw3: 0,
    tw4: 0,
  },
  {
    id: 'item-kegiatan-maulid',
    categoryNo: '2',
    categoryName: 'Kegiatan',
    kodeRekening: '5.1.02.02.04.0036',
    uraian: 'kegiatan Maulid Nabi',
    jumlah: 6_425_000,
    keterangan: 'sewa tenda + Sound sistem',
    tw1: 0,
    tw2: 0,
    tw3: 6_425_000,
    tw4: 0,
  },

  // 3. Operasional Sekolah (3.600.000)
  {
    id: 'item-internet',
    categoryNo: '3',
    categoryName: 'Operasional Sekolah',
    kodeRekening: '5.1.02.02.01.0063',
    uraian: 'Langganan Internet',
    jumlah: 3_600_000,
    keterangan: 'Tagihan internet sekolah Rp 300.000 x 12 bulan',
    tw1: 900_000,
    tw2: 900_000,
    tw3: 900_000,
    tw4: 900_000,
  },

  // 4. pemenuhan sarana prasarana (35.948.000)
  {
    id: 'item-fc-pas',
    categoryNo: '4',
    categoryName: 'pemenuhan sarana prasarana',
    kodeRekening: '5.1.02.01.01.0026',
    uraian: 'foto copy soal PAS',
    jumlah: 9_241_200,
    keterangan: '17 mapel x 2 lembar x 453 siswa',
    tw1: 0,
    tw2: 4_620_600,
    tw3: 0,
    tw4: 4_620_600,
  },
  {
    id: 'item-fc-pts',
    categoryNo: '4',
    categoryName: 'pemenuhan sarana prasarana',
    kodeRekening: '5.1.02.01.01.0026',
    uraian: 'Fotocopy Soal PTS',
    jumlah: 9_241_200,
    keterangan: '17 mapel x 2 lembar x 453 siswa',
    tw1: 4_620_600,
    tw2: 0,
    tw3: 4_620_600,
    tw4: 0,
  },
  {
    id: 'item-printer',
    categoryNo: '4',
    categoryName: 'pemenuhan sarana prasarana',
    kodeRekening: '5.2.02.10.01.0002',
    uraian: 'Pembelian Printer',
    jumlah: 0,
    keterangan: '',
    tw1: 0,
    tw2: 0,
    tw3: 0,
    tw4: 0,
  },
  {
    id: 'item-laptop',
    categoryNo: '4',
    categoryName: 'pemenuhan sarana prasarana',
    kodeRekening: '5.2.02.10.01.0002',
    uraian: 'Pembelian Laptop',
    jumlah: 7_265_600,
    keterangan: 'Pengadaan 1 unit Laptop Operasional ANBK/Kurikulum',
    tw1: 0,
    tw2: 7_265_600,
    tw3: 0,
    tw4: 0,
  },
  {
    id: 'item-proyektor',
    categoryNo: '4',
    categoryName: 'pemenuhan sarana prasarana',
    kodeRekening: '5.2.02.10.02.0005',
    uraian: 'Pembelian Proyektor',
    jumlah: 0,
    keterangan: '',
    tw1: 0,
    tw2: 0,
    tw3: 0,
    tw4: 0,
  },
  {
    id: 'item-meja-kantor',
    categoryNo: '4',
    categoryName: 'pemenuhan sarana prasarana',
    kodeRekening: '5.2.02.05.02.0001',
    uraian: 'Pembelian Meja Kantor',
    jumlah: 10_200_000,
    keterangan: 'Pengadaan meja kerja ruang guru & tata usaha',
    tw1: 0,
    tw2: 0,
    tw3: 10_200_000,
    tw4: 0,
  },
];

export const INITIAL_HONOR_STAFF: HonorStaffMember[] = [
  // Guru (9 orang @ Rp 150.000/bulan)
  {
    id: 'staff-guru-1',
    kategori: 'guru',
    budgetItemId: 'item-honor-guru',
    nama: 'Dra. Hj. Siti Aminah',
    jabatan: 'Guru Matematika',
    golongan: 'Non-ASN',
    tarifPphPercent: 0,
    honorBulanan: 150_000,
    aktif: true,
  },
  {
    id: 'staff-guru-2',
    kategori: 'guru',
    budgetItemId: 'item-honor-guru',
    nama: 'Muhammad Ridwan, S.Pd.',
    jabatan: 'Guru Bahasa Indonesia',
    golongan: 'Non-ASN',
    tarifPphPercent: 0,
    honorBulanan: 150_000,
    aktif: true,
  },
  {
    id: 'staff-guru-3',
    kategori: 'guru',
    budgetItemId: 'item-honor-guru',
    nama: 'Nurul Hidayah, S.Pd.I.',
    jabatan: 'Guru PAI / Fiqih',
    golongan: 'Non-ASN',
    tarifPphPercent: 0,
    honorBulanan: 150_000,
    aktif: true,
  },
  {
    id: 'staff-guru-4',
    kategori: 'guru',
    budgetItemId: 'item-honor-guru',
    nama: 'Dedi Kurniawan, S.Pd.',
    jabatan: 'Guru Bahasa Inggris',
    golongan: 'Non-ASN',
    tarifPphPercent: 0,
    honorBulanan: 150_000,
    aktif: true,
  },
  {
    id: 'staff-guru-5',
    kategori: 'guru',
    budgetItemId: 'item-honor-guru',
    nama: 'Rina Marlina, S.Si.',
    jabatan: 'Guru IPA Terpadu',
    golongan: 'Non-ASN',
    tarifPphPercent: 0,
    honorBulanan: 150_000,
    aktif: true,
  },
  {
    id: 'staff-guru-6',
    kategori: 'guru',
    budgetItemId: 'item-honor-guru',
    nama: 'Agus Salim, S.Pd.',
    jabatan: 'Guru IPS Terpadu',
    golongan: 'Non-ASN',
    tarifPphPercent: 0,
    honorBulanan: 150_000,
    aktif: true,
  },
  {
    id: 'staff-guru-7',
    kategori: 'guru',
    budgetItemId: 'item-honor-guru',
    nama: 'Fitriani Zahra, S.Pd.',
    jabatan: 'Guru PKn',
    golongan: 'Non-ASN',
    tarifPphPercent: 0,
    honorBulanan: 150_000,
    aktif: true,
  },
  {
    id: 'staff-guru-8',
    kategori: 'guru',
    budgetItemId: 'item-honor-guru',
    nama: 'Hendra Gunawan, S.Kom.',
    jabatan: 'Guru Informatika',
    golongan: 'Non-ASN',
    tarifPphPercent: 0,
    honorBulanan: 150_000,
    aktif: true,
  },
  {
    id: 'staff-guru-9',
    kategori: 'guru',
    budgetItemId: 'item-honor-guru',
    nama: 'Lukman Hakim, S.Ag.',
    jabatan: 'Guru Bahasa Arab',
    golongan: 'Non-ASN',
    tarifPphPercent: 0,
    honorBulanan: 150_000,
    aktif: true,
  },

  // Tim Pengelola BOS (3 orang = Rp 550.000/bulan)
  {
    id: 'staff-pengelola-1',
    kategori: 'pengelola',
    budgetItemId: 'item-honor-pengelola',
    nama: 'Drs. H. Ahmad Fauzi, M.Pd.',
    jabatan: 'Penanggung Jawab Hibah BOS',
    golongan: 'Tim BOS',
    tarifPphPercent: 0,
    honorBulanan: 225_000,
    aktif: true,
  },
  {
    id: 'staff-pengelola-2',
    kategori: 'pengelola',
    budgetItemId: 'item-honor-pengelola',
    nama: 'Siti Nurhaliza, S.E.',
    jabatan: 'Bendahara Hibah BOS Kota',
    golongan: 'Tim BOS',
    tarifPphPercent: 0,
    honorBulanan: 200_000,
    aktif: true,
  },
  {
    id: 'staff-pengelola-3',
    kategori: 'pengelola',
    budgetItemId: 'item-honor-pengelola',
    nama: 'Rizky Pratama, A.Md.',
    jabatan: 'Operator Data & Pelaporan BOS',
    golongan: 'Tim BOS',
    tarifPphPercent: 0,
    honorBulanan: 125_000,
    aktif: true,
  },

  // Pembina / Pelatih Ekstrakurikuler
  {
    id: 'staff-ekskul-pramuka',
    kategori: 'ekstrakurikuler',
    budgetItemId: 'item-transport-pramuka',
    nama: 'Andi Saputra, S.Pd.',
    jabatan: 'Pembina Ekstrakurikuler Pramuka',
    golongan: 'Non-ASN',
    tarifPphPercent: 0,
    honorBulanan: 200_000,
    aktif: true,
  },
  {
    id: 'staff-ekskul-futsal',
    kategori: 'ekstrakurikuler',
    budgetItemId: 'item-transport-futsal',
    nama: 'Bayu Pamungkas, S.Or.',
    jabatan: 'Pelatih Ekstrakurikuler Futsal',
    golongan: 'Non-ASN',
    tarifPphPercent: 0,
    honorBulanan: 200_000,
    aktif: true,
  },
];

export function isHonorCategory(item: BudgetItem): boolean {
  const cat = item.categoryName.toLowerCase();
  const ur = item.uraian.toLowerCase();
  return (
    cat.includes('honor') ||
    ur.includes('honor') ||
    ur.includes('transport ekstrakulikuler') ||
    ur.includes('transport ekstrakurikuler') ||
    ur.includes('ekstrakulikuler') ||
    ur.includes('ekstrakurikuler')
  );
}

export function inferStaffKategoriFromBudgetItem(item: BudgetItem): HonorStaffKategori {
  const ur = item.uraian.toLowerCase();
  if (ur.includes('pengelola') || ur.includes('tim bos') || ur.includes('operator')) {
    return 'pengelola';
  }
  if (
    ur.includes('ekstrakulikuler') ||
    ur.includes('ekstrakurikuler') ||
    ur.includes('pramuka') ||
    ur.includes('futsal') ||
    ur.includes('paskibra') ||
    ur.includes('marawis') ||
    ur.includes('pmr')
  ) {
    return 'ekstrakurikuler';
  }
  return 'guru';
}

export function resolveStaffForBudgetItem(
  item: BudgetItem,
  staffList: HonorStaffMember[]
): HonorStaffMember[] {
  const active = staffList.filter((s) => s.aktif);
  const directMatches = active.filter((s) => s.budgetItemId && s.budgetItemId === item.id);
  if (directMatches.length > 0) return directMatches;

  const ur = item.uraian.toLowerCase();
  if (ur.includes('pengelola')) {
    return active.filter((s) => s.kategori === 'pengelola');
  }

  if (
    ur.includes('ekstrakulikuler') ||
    ur.includes('ekstrakurikuler') ||
    ur.includes('pramuka') ||
    ur.includes('futsal')
  ) {
    const ekskulAll = active.filter((s) => s.kategori === 'ekstrakurikuler');
    if (ur.includes('pramuka')) {
      const pramuka = ekskulAll.filter((s) =>
        `${s.jabatan} ${s.nama}`.toLowerCase().includes('pramuka')
      );
      if (pramuka.length > 0) return pramuka;
    }
    if (ur.includes('futsal')) {
      const futsal = ekskulAll.filter((s) =>
        `${s.jabatan} ${s.nama}`.toLowerCase().includes('futsal')
      );
      if (futsal.length > 0) return futsal;
    }
    const unlinked = ekskulAll.filter((s) => !s.budgetItemId);
    return unlinked.length > 0 ? unlinked : [];
  }

  if (ur.includes('honor guru') || ur.includes('koreksi') || ur.includes('pembuatan soal')) {
    const gurus = active.filter((s) => s.kategori === 'guru');
    if (gurus.length > 0) return gurus;
  }

  return active.filter((s) => !s.budgetItemId && s.kategori === inferStaffKategoriFromBudgetItem(item));
}

function distributeByWeights(totalAmount: number, weights: number[]): number[] {
  if (weights.length === 0) return [];
  if (weights.length === 1) return [totalAmount];

  const sumWeights = weights.reduce((s, w) => s + Math.max(0, w), 0);
  if (sumWeights === totalAmount && weights.every((w) => w >= 0)) {
    return weights.map((w) => Math.round(w));
  }

  if (sumWeights <= 0) {
    const base = Math.floor(totalAmount / weights.length);
    const rem = totalAmount - base * weights.length;
    return weights.map((_, idx) => (idx === weights.length - 1 ? base + rem : base));
  }

  let allocated = 0;
  return weights.map((w, idx) => {
    if (idx === weights.length - 1) {
      return Math.max(0, totalAmount - allocated);
    }
    const portion = Math.floor((Math.max(0, w) / sumWeights) * totalAmount);
    allocated += portion;
    return portion;
  });
}

function buildHonorRecipientRow(params: {
  id: string;
  budgetItemId: string;
  triwulan: Triwulan;
  bulan: string;
  nama: string;
  jabatan: string;
  golongan: string;
  rincianVolume: string;
  satuanNominal: number;
  jumlahVolume: number;
  jumlahBruto: number;
  tarifPphPercent: number;
}): HonorRecipient {
  const pphNominal = Math.round((params.jumlahBruto * params.tarifPphPercent) / 100);
  return {
    id: params.id,
    budgetItemId: params.budgetItemId,
    triwulan: params.triwulan,
    bulan: params.bulan,
    nama: params.nama,
    jabatan: params.jabatan,
    golongan: params.golongan,
    rincianVolume: params.rincianVolume,
    satuanNominal: params.satuanNominal,
    jumlahVolume: params.jumlahVolume,
    jumlahBruto: params.jumlahBruto,
    tarifPphPercent: params.tarifPphPercent,
    pphNominal,
    jumlahNetto: params.jumlahBruto - pphNominal,
  };
}

function isMonthlyRoutineItem(item: BudgetItem): boolean {
  const ur = item.uraian.toLowerCase();
  const ket = item.keterangan.toLowerCase();
  return (
    ur.includes('honor guru') ||
    ur.includes('pengelola') ||
    ur.includes('transport ekstrakulikuler') ||
    ur.includes('transport ekstrakurikuler') ||
    ur.includes('internet') ||
    ket.includes('12 bulan') ||
    ket.includes('x12 bulan')
  );
}

function getDaysInMonth(year: number, month1Based: number): number {
  return new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
}

function defaultRecipientForItem(
  item: BudgetItem,
  staffList: HonorStaffMember[] = INITIAL_HONOR_STAFF
): { penerima: string; jabatan: string } {
  const ur = item.uraian.toLowerCase();
  const matched = resolveStaffForBudgetItem(item, staffList);

  if (ur.includes('honor guru')) {
    const cnt = matched.length || 9;
    return {
      penerima: cnt === 1 ? matched[0].nama : `Guru Honorer (${cnt} Orang Terlampir)`,
      jabatan: cnt === 1 ? matched[0].jabatan : 'Koordinator Pendidik',
    };
  }
  if (ur.includes('pengelola')) {
    if (matched.length === 1) {
      return { penerima: matched[0].nama, jabatan: matched[0].jabatan };
    }
    const cnt = matched.length || 3;
    return {
      penerima: `Tim Pengelola Hibah BOS Kota (${cnt} Orang Terlampir)`,
      jabatan: 'Bendahara Pengelola',
    };
  }
  if (
    ur.includes('pramuka') ||
    ur.includes('futsal') ||
    ur.includes('ekstrakulikuler') ||
    ur.includes('ekstrakurikuler')
  ) {
    if (matched.length === 1) {
      return {
        penerima: matched[0].nama,
        jabatan: matched[0].jabatan || 'Pembina Ekstrakurikuler',
      };
    }
    if (matched.length > 1) {
      return {
        penerima: `${matched[0].nama} (${matched.length} Pembina Terlampir)`,
        jabatan: 'Koordinator Ekstrakurikuler',
      };
    }
  }
  if (ur.includes('koreksi')) {
    return { penerima: 'Panitia & Korektor Ujian (17 Mapel Terlampir)', jabatan: 'Ketua Panitia Evaluasi' };
  }
  if (ur.includes('pembuatan soal')) {
    return { penerima: 'Tim Penyusun Naskah Soal (17 Mapel Terlampir)', jabatan: 'Koordinator Kurikulum' };
  }
  if (ur.includes('sanlat') || ur.includes('maulid')) {
    return { penerima: 'CV Berkah Mandiri Event & Sound', jabatan: 'Penyedia Jasa Sewa Tenda & Sound' };
  }
  if (ur.includes('internet')) {
    return { penerima: 'PT Telkom Indonesia (IndiBiz Sekolah)', jabatan: 'Penyedia Layanan Internet' };
  }
  if (ur.includes('foto copy') || ur.includes('fotocopy')) {
    return { penerima: 'Percetakan & Fotocopy Mitra Utama Bogor', jabatan: 'Rekanan Penggandaan Naskah' };
  }
  if (ur.includes('laptop') || ur.includes('printer') || ur.includes('proyektor')) {
    return { penerima: 'PT Bhinneka Mentari Dimensi (SIPLah)', jabatan: 'Penyedia Perangkat TIK Sekolah' };
  }
  if (ur.includes('meja')) {
    return { penerima: 'UD Karya Jati Mebelindo Bogor', jabatan: 'Penyedia Sarana Meubelair' };
  }
  if (matched.length === 1) {
    return { penerima: matched[0].nama, jabatan: matched[0].jabatan };
  }
  return { penerima: 'Rekanan / Penerima Manfaat BOS', jabatan: 'Pelaksana Kegiatan' };
}

function buildHonorRecipientsForItemMonth(params: {
  item: BudgetItem;
  tw: Triwulan;
  ym: string;
  mmStr: string;
  volLabel: string;
  targetAmount: number;
  staffList: HonorStaffMember[];
  fallbackRec: { penerima: string; jabatan: string };
  nominalMode?: 'proportional' | 'nominal_master';
}): HonorRecipient[] {
  const {
    item,
    tw,
    ym,
    mmStr,
    volLabel,
    targetAmount,
    staffList,
    fallbackRec,
    nominalMode = 'proportional',
  } = params;
  const matched = resolveStaffForBudgetItem(item, staffList);

  if (matched.length === 0) {
    return [
      buildHonorRecipientRow({
        id: `hon-${item.id}-tw${tw}-m${mmStr}-1`,
        budgetItemId: item.id,
        triwulan: tw,
        bulan: ym,
        nama: fallbackRec.penerima,
        jabatan: fallbackRec.jabatan,
        golongan: 'Non-ASN',
        rincianVolume: volLabel,
        satuanNominal: targetAmount,
        jumlahVolume: 1,
        jumlahBruto: targetAmount,
        tarifPphPercent: 0,
      }),
    ];
  }

  const amounts =
    nominalMode === 'nominal_master' && matched.some((s) => s.honorBulanan > 0)
      ? matched.map((s) => s.honorBulanan)
      : distributeByWeights(
          targetAmount,
          matched.map((s) => s.honorBulanan)
        );

  return matched.map((st, idx) => {
    const bruto = amounts[idx] ?? 0;
    return buildHonorRecipientRow({
      id: `hon-${item.id}-tw${tw}-m${mmStr}-${idx + 1}`,
      budgetItemId: item.id,
      triwulan: tw,
      bulan: ym,
      nama: st.nama,
      jabatan: st.jabatan,
      golongan: st.golongan || (st.kategori === 'pengelola' ? 'Tim BOS' : 'Non-ASN'),
      rincianVolume: volLabel,
      satuanNominal: bruto,
      jumlahVolume: 1,
      jumlahBruto: bruto,
      tarifPphPercent: st.tarifPphPercent || 0,
    });
  });
}

function buildHonorRecipientsForNonMonthlyItem(params: {
  item: BudgetItem;
  tw: Triwulan;
  itemEventMonth: string;
  bulanLabel: string;
  amount: number;
  staffList: HonorStaffMember[];
  fallbackRec: { penerima: string; jabatan: string };
}): HonorRecipient[] {
  const { item, tw, itemEventMonth, bulanLabel, amount, staffList, fallbackRec } = params;
  const ur = item.uraian.toLowerCase();
  const matched = resolveStaffForBudgetItem(item, staffList);

  if (ur.includes('koreksi') && matched.length > 0 && amount === 7_038_000) {
    const totalLjk = 7_038;
    const totalMapel = 17;
    const weights = matched.map((_, idx) => (idx < matched.length - 1 ? 2 : 1));
    const ljkPerGuru = distributeByWeights(totalLjk, weights);
    return matched.map((guru, idx) => {
      const ljkCount = ljkPerGuru[idx] ?? 0;
      const mapelApprox = Math.max(1, Math.round((ljkCount / totalLjk) * totalMapel));
      const bruto = ljkCount * 1_000;
      return buildHonorRecipientRow({
        id: `hon-${item.id}-tw${tw}-${idx + 1}`,
        budgetItemId: item.id,
        triwulan: tw,
        bulan: itemEventMonth,
        nama: guru.nama,
        jabatan: `${guru.jabatan} (${mapelApprox} Mapel)`,
        golongan: guru.golongan || 'Non-ASN',
        rincianVolume: `${ljkCount} LJK`,
        satuanNominal: 1_000,
        jumlahVolume: ljkCount,
        jumlahBruto: bruto,
        tarifPphPercent: guru.tarifPphPercent || 0,
      });
    });
  }

  if (ur.includes('pembuatan soal') && matched.length > 0 && amount === 2_550_000) {
    const totalNaskah = 51;
    const weights = matched.map((_, idx) => (idx < matched.length - 1 ? 2 : 1));
    const naskahPerGuru = distributeByWeights(totalNaskah, weights);
    return matched.map((guru, idx) => {
      const naskahCount = naskahPerGuru[idx] ?? 0;
      const bruto = naskahCount * 50_000;
      return buildHonorRecipientRow({
        id: `hon-${item.id}-tw${tw}-${idx + 1}`,
        budgetItemId: item.id,
        triwulan: tw,
        bulan: itemEventMonth,
        nama: guru.nama,
        jabatan: `Penyusun Soal (${guru.jabatan})`,
        golongan: guru.golongan || 'Non-ASN',
        rincianVolume: `${naskahCount} Naskah Soal`,
        satuanNominal: 50_000,
        jumlahVolume: naskahCount,
        jumlahBruto: bruto,
        tarifPphPercent: guru.tarifPphPercent || 0,
      });
    });
  }

  if (matched.length > 0) {
    const weights = matched.map((s) => s.honorBulanan || 1);
    const shares = distributeByWeights(amount, weights);
    return matched.map((st, idx) => {
      const share = shares[idx] ?? 0;
      return buildHonorRecipientRow({
        id: `hon-${item.id}-tw${tw}-${idx + 1}`,
        budgetItemId: item.id,
        triwulan: tw,
        bulan: itemEventMonth,
        nama: st.nama,
        jabatan: st.jabatan,
        golongan: st.golongan || 'Non-ASN',
        rincianVolume: `1 Paket (${bulanLabel})`,
        satuanNominal: share,
        jumlahVolume: 1,
        jumlahBruto: share,
        tarifPphPercent: st.tarifPphPercent || 0,
      });
    });
  }

  return [
    buildHonorRecipientRow({
      id: `hon-${item.id}-tw${tw}-1`,
      budgetItemId: item.id,
      triwulan: tw,
      bulan: itemEventMonth,
      nama: fallbackRec.penerima,
      jabatan: fallbackRec.jabatan,
      golongan: 'Non-ASN',
      rincianVolume: `1 Paket (${bulanLabel})`,
      satuanNominal: amount,
      jumlahVolume: 1,
      jumlahBruto: amount,
      tarifPphPercent: 0,
    }),
  ];
}

export function generateBkuAndHonorFromBudget(
  items: BudgetItem[],
  tahunAnggaran = '2026',
  disbursementDates?: Partial<Record<Triwulan, string>>,
  staffList: HonorStaffMember[] = INITIAL_HONOR_STAFF
): { transactions: BkuTransaction[]; honorRecipients: HonorRecipient[] } {
  const transactions: BkuTransaction[] = [];
  const honorRecipients: HonorRecipient[] = [];

  const twConfig: Record<
    Triwulan,
    {
      receiptDate: string;
      months: [number, number, number];
      key: 'tw1' | 'tw2' | 'tw3' | 'tw4';
      bulanLabel: string;
    }
  > = {
    1: {
      receiptDate: disbursementDates?.[1] || `${tahunAnggaran}-03-10`,
      months: [1, 2, 3],
      key: 'tw1',
      bulanLabel: 'Januari–Maret',
    },
    2: {
      receiptDate: disbursementDates?.[2] || `${tahunAnggaran}-05-12`,
      months: [4, 5, 6],
      key: 'tw2',
      bulanLabel: 'April–Juni',
    },
    3: {
      receiptDate: disbursementDates?.[3] || `${tahunAnggaran}-08-11`,
      months: [7, 8, 9],
      key: 'tw3',
      bulanLabel: 'Juli–September',
    },
    4: {
      receiptDate: disbursementDates?.[4] || `${tahunAnggaran}-11-10`,
      months: [10, 11, 12],
      key: 'tw4',
      bulanLabel: 'Oktober–Desember',
    },
  };

  ([1, 2, 3, 4] as Triwulan[]).forEach((tw) => {
    const cfg = twConfig[tw];
    const disbDate = avoidSundayForBku(cfg.receiptDate, { preferDirection: 'monday' });
    const disbYearMonth = disbDate.slice(0, 7);
    const yearPrefix = disbDate.slice(0, 4) || tahunAnggaran;
    const totalTwPenerimaan = items.reduce((acc, item) => acc + (item[cfg.key] || 0), 0);

    if (totalTwPenerimaan > 0) {
      transactions.push({
        id: `bku-in-tw${tw}`,
        tanggal: disbDate,
        triwulan: tw,
        noBukti: `BNK-TW${tw}-001`,
        kodeRekening: '4.1.04.16.01.0001',
        uraian: `Penerimaan Pencairan Dana BOS / Hibah BOS Kota Triwulan ${tw} (Masuk Rekening ${formatTanggalIndo(disbDate)})`,
        jenis: 'penerimaan',
        nominal: totalTwPenerimaan,
        penerima: 'Rekening Giro BOS Satuan Pendidikan',
        jabatanPenerima: 'Bendahara BOS',
        rincianKwitansi: `Pencairan Tahap/Triwulan ${tw} Tahun Anggaran ${tahunAnggaran}`,
        pph21: 0,
        ppn: 0,
      });
    }

    let voucherSeq = 1;
    let rapelSeq = 0;
    let postSeq = 0;

    items.forEach((item) => {
      const amount = item[cfg.key] || 0;
      if (amount <= 0) return;

      const rec = defaultRecipientForItem(item, staffList);

      if (isMonthlyRoutineItem(item)) {
        const baseMonthAmt = Math.floor(amount / 3);
        const remainder = amount - baseMonthAmt * 3;

        cfg.months.forEach((m, mIdx) => {
          const monthAmt = mIdx === 2 ? baseMonthAmt + remainder : baseMonthAmt;
          if (monthAmt <= 0) return;

          const mmStr = String(m).padStart(2, '0');
          const ym = `${yearPrefix}-${mmStr}`;
          const namaBulan = BULAN_INDO[m - 1];
          const isRapel = ym < disbYearMonth;

          let payDate: string;
          if (isRapel) {
            rapelSeq += 1;
            const dayOffset = 1 + Math.floor((rapelSeq - 1) / 4);
            payDate = avoidSundayForBku(addDaysIso(disbDate, dayOffset), {
              minDateIso: disbDate,
              preferDirection: 'monday',
            });
          } else {
            postSeq += 1;
            const dim = getDaysInMonth(Number(yearPrefix) || Number(tahunAnggaran) || 2026, m);
            const targetDay = Math.min(dim, 20 + ((postSeq - 1) % 8));
            const candidate = `${ym}-${String(targetDay).padStart(2, '0')}`;
            if (candidate <= disbDate) {
              payDate = avoidSundayForBku(
                addDaysIso(disbDate, 2 + Math.floor((postSeq - 1) / 3)),
                {
                  minDateIso: disbDate,
                  preferDirection: 'monday',
                }
              );
            } else {
              payDate = avoidSundayForBku(candidate, {
                minDateIso: disbDate,
                keepSameMonth: true,
                preferDirection: 'monday',
              });
            }
          }

          const voucherCode = `BKU-TW${tw}-${String(voucherSeq).padStart(3, '0')}`;
          voucherSeq += 1;

          transactions.push({
            id: `bku-out-${item.id}-tw${tw}-m${mmStr}`,
            tanggal: payDate,
            triwulan: tw,
            noBukti: voucherCode,
            kodeRekening: item.kodeRekening || '5.1.02.02.01.0000',
            uraian: isRapel
              ? `Pembayaran ${item.uraian} (Rapel ${namaBulan} ${yearPrefix})`
              : `Pembayaran ${item.uraian} — Bulan ${namaBulan} ${yearPrefix}`,
            jenis: 'pengeluaran',
            nominal: monthAmt,
            budgetItemId: item.id,
            penerima: rec.penerima,
            jabatanPenerima: rec.jabatan,
            rincianKwitansi: isRapel
              ? `${item.uraian}${item.keterangan ? ` (${item.keterangan})` : ''} — Rapel Bulan ${namaBulan} ${yearPrefix} (dibayar setelah dana BOS masuk ${formatTanggalIndo(disbDate)})`
              : `${item.uraian}${item.keterangan ? ` (${item.keterangan})` : ''} periode Bulan ${namaBulan} ${yearPrefix}`,
            pph21: 0,
            ppn: 0,
            bulanKewajiban: ym,
            isRapel,
            statusLunasBayar: 'auto',
          });
        });
      }

      let itemEventMonth = `${yearPrefix}-${String(cfg.months[2]).padStart(2, '0')}`;

      if (!isMonthlyRoutineItem(item)) {
        postSeq += 1;
        const payDate = avoidSundayForBku(addDaysIso(disbDate, 3 + postSeq), {
          minDateIso: disbDate,
          preferDirection: 'monday',
        });
        const ym = payDate.slice(0, 7);
        itemEventMonth = ym;
        const voucherCode = `BKU-TW${tw}-${String(voucherSeq).padStart(3, '0')}`;
        voucherSeq += 1;

        transactions.push({
          id: `bku-out-${item.id}-tw${tw}`,
          tanggal: payDate,
          triwulan: tw,
          noBukti: voucherCode,
          kodeRekening: item.kodeRekening || '5.1.02.02.01.0000',
          uraian: `Pembayaran ${item.uraian} — Triwulan ${tw}`,
          jenis: 'pengeluaran',
          nominal: amount,
          budgetItemId: item.id,
          penerima: rec.penerima,
          jabatanPenerima: rec.jabatan,
          rincianKwitansi: item.keterangan
            ? `${item.uraian} (${item.keterangan}) periode ${cfg.bulanLabel} ${yearPrefix}`
            : `${item.uraian} periode ${cfg.bulanLabel} ${yearPrefix}`,
          pph21: 0,
          ppn: 0,
          bulanKewajiban: ym,
          isRapel: false,
          statusLunasBayar: 'auto',
        });
      }

      if (isHonorCategory(item)) {
        if (isMonthlyRoutineItem(item)) {
          const baseMonthAmt = Math.floor(amount / 3);
          const remainder = amount - baseMonthAmt * 3;

          cfg.months.forEach((m, mIdx) => {
            const monthAmt = mIdx === 2 ? baseMonthAmt + remainder : baseMonthAmt;
            if (monthAmt <= 0) return;

            const mmStr = String(m).padStart(2, '0');
            const ym = `${yearPrefix}-${mmStr}`;
            const namaBulan = BULAN_INDO[m - 1];
            const volLabel = `1 Bulan (${namaBulan} ${yearPrefix})`;

            honorRecipients.push(
              ...buildHonorRecipientsForItemMonth({
                item,
                tw,
                ym,
                mmStr,
                volLabel,
                targetAmount: monthAmt,
                staffList,
                fallbackRec: rec,
                nominalMode: 'proportional',
              })
            );
          });
        } else {
          honorRecipients.push(
            ...buildHonorRecipientsForNonMonthlyItem({
              item,
              tw,
              itemEventMonth,
              bulanLabel: cfg.bulanLabel,
              amount,
              staffList,
              fallbackRec: rec,
            })
          );
        }
      }
    });
  });

  return { transactions, honorRecipients };
}

/**
 * Menerapkan daftar Master Guru, Pengelola BOS, dan Pembina Ekstrakurikuler ke Daftar Penerima Honorarium
 * serta memperbarui nama penerima pada Kwitansi/BKU honor terkait tanpa merusak tanggal pencairan atau rapel.
 */
export function syncHonorStaffToLpjRecords(params: {
  budgetItems: BudgetItem[];
  transactions: BkuTransaction[];
  school: SchoolProfile;
  staffList: HonorStaffMember[];
  nominalMode?: 'proportional' | 'nominal_master';
}): { transactions: BkuTransaction[]; honorRecipients: HonorRecipient[] } {
  const {
    budgetItems,
    transactions,
    school,
    staffList,
    nominalMode = 'proportional',
  } = params;

  const year = school.tahunAnggaran || '2026';
  const twLabels: Record<Triwulan, string> = {
    1: 'Januari–Maret',
    2: 'April–Juni',
    3: 'Juli–September',
    4: 'Oktober–Desember',
  };
  const twMonths: Record<Triwulan, [number, number, number]> = {
    1: [1, 2, 3],
    2: [4, 5, 6],
    3: [7, 8, 9],
    4: [10, 11, 12],
  };

  const honorBudgetItems = budgetItems.filter(isHonorCategory);
  const honorItemMap = new Map(honorBudgetItems.map((i) => [i.id, i]));

  const nextTransactions = transactions.map((tx) => {
    if (tx.jenis !== 'pengeluaran' || !tx.budgetItemId) return tx;
    const item = honorItemMap.get(tx.budgetItemId);
    if (!item) return tx;
    const rec = defaultRecipientForItem(item, staffList);
    return {
      ...tx,
      penerima: rec.penerima,
      jabatanPenerima: rec.jabatan,
    };
  });

  const nextHonor: HonorRecipient[] = [];

  ([1, 2, 3, 4] as Triwulan[]).forEach((tw) => {
    const key = `tw${tw}` as 'tw1' | 'tw2' | 'tw3' | 'tw4';
    honorBudgetItems.forEach((item) => {
      const paguTw = item[key] || 0;
      const itemTxTw = nextTransactions.filter(
        (t) => t.jenis === 'pengeluaran' && t.budgetItemId === item.id && t.triwulan === tw
      );
      const totalTwNominal = itemTxTw.reduce((s, t) => s + t.nominal, 0) || paguTw;
      if (totalTwNominal <= 0) return;

      const fallbackRec = defaultRecipientForItem(item, staffList);

      if (isMonthlyRoutineItem(item)) {
        const baseMonthAmt = Math.floor(totalTwNominal / 3);
        const remainder = totalTwNominal - baseMonthAmt * 3;
        twMonths[tw].forEach((m, mIdx) => {
          const mmStr = String(m).padStart(2, '0');
          const ym = `${year}-${mmStr}`;
          const matchedMonthTx = itemTxTw.find(
            (t) => (t.bulanKewajiban || t.tanggal.slice(0, 7)) === ym
          );
          const monthAmt = matchedMonthTx
            ? matchedMonthTx.nominal
            : mIdx === 2
            ? baseMonthAmt + remainder
            : baseMonthAmt;
          if (monthAmt <= 0) return;

          const namaBulan = BULAN_INDO[m - 1];
          const volLabel = `1 Bulan (${namaBulan} ${year})`;
          nextHonor.push(
            ...buildHonorRecipientsForItemMonth({
              item,
              tw,
              ym,
              mmStr,
              volLabel,
              targetAmount: monthAmt,
              staffList,
              fallbackRec,
              nominalMode,
            })
          );
        });
      } else {
        const eventMonth =
          itemTxTw[0]?.bulanKewajiban ||
          itemTxTw[0]?.tanggal.slice(0, 7) ||
          `${year}-${String(twMonths[tw][2]).padStart(2, '0')}`;
        nextHonor.push(
          ...buildHonorRecipientsForNonMonthlyItem({
            item,
            tw,
            itemEventMonth: eventMonth,
            bulanLabel: twLabels[tw],
            amount: totalTwNominal,
            staffList,
            fallbackRec,
          })
        );
      }
    });
  });

  return { transactions: nextTransactions, honorRecipients: nextHonor };
}

/**
 * Ketika tanggal pemasukan Dana BOS berubah, otomatis menyesuaikan seluruh
 * tanggal pengeluaran pada Triwulan tersebut agar berada pada tanggal setelah
 * dana masuk rekening (termasuk menghitung ulang status rapel & Lunas Bayar),
 * tanpa menghapus penyesuaian nominal/penerima/nomor bukti yang sudah diedit.
 */
export function rescheduleTransactionsForDisbursement(
  transactions: BkuTransaction[],
  budgetItems: BudgetItem[],
  school: SchoolProfile,
  honorRecipients: HonorRecipient[],
  targetTriwulans: Triwulan[] = [1, 2, 3, 4]
): { transactions: BkuTransaction[]; honorRecipients: HonorRecipient[] } {
  const disbMap: Record<Triwulan, string> = {
    1: school.tanggalPencairanTw1,
    2: school.tanggalPencairanTw2,
    3: school.tanggalPencairanTw3,
    4: school.tanggalPencairanTw4,
  };

  let nextTransactions = [...transactions];
  let nextHonor = [...honorRecipients];

  targetTriwulans.forEach((tw) => {
    const rawDisbDate = disbMap[tw];
    if (!rawDisbDate || !/^\d{4}-\d{2}-\d{2}$/.test(rawDisbDate)) return;
    const disbDate = avoidSundayForBku(rawDisbDate, { preferDirection: 'monday' });

    const disbYearMonth = disbDate.slice(0, 7);
    const nonTwTx = nextTransactions.filter((t) => t.triwulan !== tw);

    const twInTx = nextTransactions
      .filter((t) => t.triwulan === tw && t.jenis === 'penerimaan')
      .map((t) => {
        if (t.id === `bku-in-tw${tw}` || t.uraian.startsWith('Penerimaan Pencairan Dana BOS')) {
          return {
            ...t,
            tanggal: disbDate,
            uraian: `Penerimaan Pencairan Dana BOS / Hibah BOS Kota Triwulan ${tw} (Masuk Rekening ${formatTanggalIndo(disbDate)})`,
          };
        }
        return { ...t, tanggal: disbDate };
      });

    const twOutTx = nextTransactions
      .filter((t) => t.triwulan === tw && t.jenis === 'pengeluaran')
      .sort((a, b) => {
        const mCmp = (a.bulanKewajiban || a.tanggal.slice(0, 7)).localeCompare(
          b.bulanKewajiban || b.tanggal.slice(0, 7)
        );
        if (mCmp !== 0) return mCmp;
        return a.noBukti.localeCompare(b.noBukti);
      });

    let rapelSeq = 0;
    let postSeq = 0;
    const nonMonthlyEventMonths = new Map<string, string>();

    const updatedTwOut = twOutTx.map((tx) => {
      const linkedItem = budgetItems.find((b) => b.id === tx.budgetItemId);
      const isMonthly =
        /-m\d{2}$/.test(tx.id) || (linkedItem ? isMonthlyRoutineItem(linkedItem) : false);

      if (isMonthly) {
        const ym = tx.bulanKewajiban || tx.tanggal.slice(0, 7);
        const [yStr, mStr] = ym.split('-');
        const yNum = Number(yStr) || Number(school.tahunAnggaran) || 2026;
        const mNum = Number(mStr) || 1;
        const namaBulan = BULAN_INDO[mNum - 1] || ym;
        const isRapel = Boolean(ym && disbYearMonth && ym < disbYearMonth);

        let payDate: string;
        if (isRapel) {
          rapelSeq += 1;
          payDate = avoidSundayForBku(
            addDaysIso(disbDate, 1 + Math.floor((rapelSeq - 1) / 4)),
            {
              minDateIso: disbDate,
              preferDirection: 'monday',
            }
          );
        } else {
          postSeq += 1;
          const dim = getDaysInMonth(yNum, mNum);
          const targetDay = Math.min(dim, 20 + ((postSeq - 1) % 8));
          const candidate = `${ym}-${String(targetDay).padStart(2, '0')}`;
          payDate =
            candidate <= disbDate
              ? avoidSundayForBku(
                  addDaysIso(disbDate, 2 + Math.floor((postSeq - 1) / 3)),
                  {
                    minDateIso: disbDate,
                    preferDirection: 'monday',
                  }
                )
              : avoidSundayForBku(candidate, {
                  minDateIso: disbDate,
                  keepSameMonth: true,
                  preferDirection: 'monday',
                });
        }

        let nextUraian = tx.uraian;
        let nextRincian = tx.rincianKwitansi;
        if (linkedItem && tx.uraian.startsWith('Pembayaran ')) {
          nextUraian = isRapel
            ? `Pembayaran ${linkedItem.uraian} (Rapel ${namaBulan} ${yStr})`
            : `Pembayaran ${linkedItem.uraian} — Bulan ${namaBulan} ${yStr}`;
        }
        if (
          linkedItem &&
          (!tx.rincianKwitansi || tx.rincianKwitansi.startsWith(linkedItem.uraian))
        ) {
          nextRincian = isRapel
            ? `${linkedItem.uraian}${linkedItem.keterangan ? ` (${linkedItem.keterangan})` : ''} — Rapel Bulan ${namaBulan} ${yStr} (dibayar setelah dana BOS masuk ${formatTanggalIndo(disbDate)})`
            : `${linkedItem.uraian}${linkedItem.keterangan ? ` (${linkedItem.keterangan})` : ''} periode Bulan ${namaBulan} ${yStr}`;
        }

        return {
          ...tx,
          tanggal: payDate,
          bulanKewajiban: ym,
          isRapel,
          statusLunasBayar: tx.statusLunasBayar || 'auto',
          uraian: nextUraian,
          rincianKwitansi: nextRincian,
        };
      }

      // Pengeluaran non-bulanan atau transaksi custom: pastikan selalu setelah tanggal dana masuk
      const customHasPriorMonth =
        tx.id.startsWith('bku-custom-') &&
        Boolean(tx.bulanKewajiban && disbYearMonth && tx.bulanKewajiban < disbYearMonth);

      if (customHasPriorMonth) {
        rapelSeq += 1;
        const payDate = avoidSundayForBku(
          addDaysIso(disbDate, 1 + Math.floor((rapelSeq - 1) / 4)),
          {
            minDateIso: disbDate,
            preferDirection: 'monday',
          }
        );
        return {
          ...tx,
          tanggal: payDate,
          isRapel: true,
        };
      }

      postSeq += 1;
      const payDate = avoidSundayForBku(addDaysIso(disbDate, 3 + postSeq), {
        minDateIso: disbDate,
        preferDirection: 'monday',
      });
      const ym = payDate.slice(0, 7);
      if (tx.budgetItemId) {
        nonMonthlyEventMonths.set(tx.budgetItemId, ym);
      }
      return {
        ...tx,
        tanggal: payDate,
        bulanKewajiban: ym,
        isRapel: false,
      };
    });

    nextTransactions = [...nonTwTx, ...twInTx, ...updatedTwOut];

    if (nonMonthlyEventMonths.size > 0) {
      nextHonor = nextHonor.map((hr) => {
        if (hr.triwulan === tw && nonMonthlyEventMonths.has(hr.budgetItemId)) {
          return {
            ...hr,
            bulan: nonMonthlyEventMonths.get(hr.budgetItemId),
          };
        }
        return hr;
      });
    }
  });

  return { transactions: nextTransactions, honorRecipients: nextHonor };
}

export const INITIAL_GENERATED = generateBkuAndHonorFromBudget(
  INITIAL_BUDGET_ITEMS,
  INITIAL_SCHOOL_PROFILE.tahunAnggaran,
  {
    1: INITIAL_SCHOOL_PROFILE.tanggalPencairanTw1,
    2: INITIAL_SCHOOL_PROFILE.tanggalPencairanTw2,
    3: INITIAL_SCHOOL_PROFILE.tanggalPencairanTw3,
    4: INITIAL_SCHOOL_PROFILE.tanggalPencairanTw4,
  }
);
