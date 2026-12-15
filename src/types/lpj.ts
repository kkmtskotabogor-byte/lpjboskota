export type Triwulan = 1 | 2 | 3 | 4;
export type TriwulanFilter = 'all' | Triwulan;

export interface SchoolProfile {
  namaSekolah: string;
  npsn: string;
  statusSekolah: string;
  alamat: string;
  kota: string;
  provinsi: string;
  tahunAnggaran: string;
  sumberDana: string;
  nomorSkNphd: string;
  kepalaSekolah: string;
  nipKepala: string;
  bendaharaBos: string;
  nipBendahara: string;
  tanggalLaporanTw1: string;
  tanggalLaporanTw2: string;
  tanggalLaporanTw3: string;
  tanggalLaporanTw4: string;
  tanggalPencairanTw1: string;
  tanggalPencairanTw2: string;
  tanggalPencairanTw3: string;
  tanggalPencairanTw4: string;
  logoSekolah?: string;
}

export interface BudgetItem {
  id: string;
  categoryNo: string;
  categoryName: string;
  kodeRekening: string;
  uraian: string;
  jumlah: number;
  keterangan: string;
  tw1: number;
  tw2: number;
  tw3: number;
  tw4: number;
}

export interface BkuTransaction {
  id: string;
  tanggal: string; // YYYY-MM-DD (tanggal transaksi BKU / pencairan pembayaran)
  triwulan: Triwulan;
  noBukti: string;
  kodeRekening: string;
  uraian: string;
  jenis: 'penerimaan' | 'pengeluaran';
  nominal: number;
  budgetItemId?: string;
  penerima: string;
  jabatanPenerima: string;
  rincianKwitansi: string;
  pph21: number;
  ppn: number;
  bulanKewajiban?: string; // YYYY-MM (bulan kegiatan/kewajiban sebenarnya, misal 2026-01)
  isRapel?: boolean;
  statusLunasBayar?: 'auto' | 'lunas_bayar' | 'tanpa_lunas_bayar';
}

export interface HonorRecipient {
  id: string;
  budgetItemId: string;
  triwulan: Triwulan;
  bulan?: string; // YYYY-MM (bulan penerimaan honor)
  nama: string;
  jabatan: string;
  golongan: string;
  rincianVolume: string;
  satuanNominal: number;
  jumlahVolume: number;
  jumlahBruto: number;
  tarifPphPercent: number;
  pphNominal: number;
  jumlahNetto: number;
}

export type HonorStaffKategori = 'guru' | 'pengelola' | 'ekstrakurikuler';

export interface HonorStaffMember {
  id: string;
  kategori: HonorStaffKategori;
  budgetItemId?: string;
  nama: string;
  jabatan: string;
  golongan: string;
  tarifPphPercent: number;
  honorBulanan: number;
  aktif: boolean;
}

export type KwitansiHonorMode = 'kolektif' | 'per_guru';

export interface ExpandedKwitansiTransaction extends BkuTransaction {
  sourceTxId?: string;
  sourceHonorId?: string;
  isPerGuruSplit?: boolean;
  splitIndex?: number;
  splitCount?: number;
}

export type ValidationSeverity = 'error' | 'warning' | 'valid';
export type LpjModuleKey =
  | 'ringkasan'
  | 'anggaran'
  | 'bku'
  | 'kwitansi'
  | 'honor'
  | 'guru_honor'
  | 'validasi'
  | 'pengaturan';

export interface ValidationIssue {
  id: string;
  severity: ValidationSeverity;
  module: 'anggaran' | 'bku' | 'kwitansi' | 'honor';
  title: string;
  detail: string;
  triwulan?: Triwulan;
  relatedId?: string;
  fixAction?: {
    label: string;
    type:
      | 'sync_jumlah_to_tw'
      | 'fix_keterangan_ekskul'
      | 'sync_bku_from_item'
      | 'sync_honor_from_item'
      | 'remove_zero_item'
      | 'rapel_tx_after_disbursement'
      | 'move_tx_to_saturday'
      | 'move_tx_to_monday';
    payloadId: string;
  };
  secondaryFixAction?: {
    label: string;
    type:
      | 'sync_jumlah_to_tw'
      | 'fix_keterangan_ekskul'
      | 'sync_bku_from_item'
      | 'sync_honor_from_item'
      | 'remove_zero_item'
      | 'rapel_tx_after_disbursement'
      | 'move_tx_to_saturday'
      | 'move_tx_to_monday';
    payloadId: string;
  };
}
