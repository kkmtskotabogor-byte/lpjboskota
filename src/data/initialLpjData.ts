import { BkuTransaction, BudgetItem, HonorRecipient, SchoolProfile, Triwulan } from '../types/lpj';
import { addDaysIso, BULAN_INDO, formatTanggalIndo } from '../utils/formatters';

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

const GURU_HONOR_NAMES = [
  { nama: 'Dra. Hj. Siti Aminah', jabatan: 'Guru Matematika', golongan: 'Non-ASN' },
  { nama: 'Muhammad Ridwan, S.Pd.', jabatan: 'Guru Bahasa Indonesia', golongan: 'Non-ASN' },
  { nama: 'Nurul Hidayah, S.Pd.I.', jabatan: 'Guru PAI / Fiqih', golongan: 'Non-ASN' },
  { nama: 'Dedi Kurniawan, S.Pd.', jabatan: 'Guru Bahasa Inggris', golongan: 'Non-ASN' },
  { nama: 'Rina Marlina, S.Si.', jabatan: 'Guru IPA Terpadu', golongan: 'Non-ASN' },
  { nama: 'Agus Salim, S.Pd.', jabatan: 'Guru IPS Terpadu', golongan: 'Non-ASN' },
  { nama: 'Fitriani Zahra, S.Pd.', jabatan: 'Guru PKn', golongan: 'Non-ASN' },
  { nama: 'Hendra Gunawan, S.Kom.', jabatan: 'Guru Informatika', golongan: 'Non-ASN' },
  { nama: 'Lukman Hakim, S.Ag.', jabatan: 'Guru Bahasa Arab', golongan: 'Non-ASN' },
];

const PENGELOLA_BOS_TEAM = [
  { nama: 'Drs. H. Ahmad Fauzi, M.Pd.', jabatan: 'Penanggung Jawab Hibah BOS', satuan: 225_000 },
  { nama: 'Siti Nurhaliza, S.E.', jabatan: 'Bendahara Hibah BOS Kota', satuan: 200_000 },
  { nama: 'Rizky Pratama, A.Md.', jabatan: 'Operator Data & Pelaporan BOS', satuan: 125_000 },
];

function isHonorCategory(item: BudgetItem): boolean {
  const cat = item.categoryName.toLowerCase();
  const ur = item.uraian.toLowerCase();
  return (
    cat.includes('honor') ||
    ur.includes('honor') ||
    ur.includes('transport ekstrakulikuler') ||
    ur.includes('transport ekstrakurikuler')
  );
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

function defaultRecipientForItem(item: BudgetItem): { penerima: string; jabatan: string } {
  const ur = item.uraian.toLowerCase();
  if (ur.includes('honor guru')) {
    return { penerima: 'Guru Honorer (9 Orang Terlampir)', jabatan: 'Koordinator Pendidik' };
  }
  if (ur.includes('pengelola')) {
    return { penerima: 'Tim Pengelola Hibah BOS Kota (Terlampir)', jabatan: 'Bendahara Pengelola' };
  }
  if (ur.includes('pramuka')) {
    return { penerima: 'Andi Saputra, S.Pd.', jabatan: 'Pembina Ekstrakurikuler Pramuka' };
  }
  if (ur.includes('futsal')) {
    return { penerima: 'Bayu Pamungkas, S.Or.', jabatan: 'Pelatih Ekstrakurikuler Futsal' };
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
  return { penerima: 'Rekanan / Penerima Manfaat BOS', jabatan: 'Pelaksana Kegiatan' };
}

export function generateBkuAndHonorFromBudget(
  items: BudgetItem[],
  tahunAnggaran = '2026',
  disbursementDates?: Partial<Record<Triwulan, string>>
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
    const disbDate = cfg.receiptDate;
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

      const rec = defaultRecipientForItem(item);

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
            payDate = addDaysIso(disbDate, dayOffset);
          } else {
            postSeq += 1;
            const dim = getDaysInMonth(Number(yearPrefix) || Number(tahunAnggaran) || 2026, m);
            const targetDay = Math.min(dim, 20 + ((postSeq - 1) % 8));
            const candidate = `${ym}-${String(targetDay).padStart(2, '0')}`;
            if (candidate <= disbDate) {
              payDate = addDaysIso(disbDate, 2 + Math.floor((postSeq - 1) / 3));
            } else {
              payDate = candidate;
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
        const payDate = addDaysIso(disbDate, 3 + postSeq);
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
        const ur = item.uraian.toLowerCase();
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

            if (ur.includes('honor guru')) {
              const basePerGuru = Math.floor(monthAmt / GURU_HONOR_NAMES.length);
              const remGuru = monthAmt - basePerGuru * GURU_HONOR_NAMES.length;
              GURU_HONOR_NAMES.forEach((guru, idx) => {
                const nominalGuru =
                  idx === GURU_HONOR_NAMES.length - 1 ? basePerGuru + remGuru : basePerGuru;
                honorRecipients.push({
                  id: `hon-${item.id}-tw${tw}-m${mmStr}-${idx + 1}`,
                  budgetItemId: item.id,
                  triwulan: tw,
                  bulan: ym,
                  nama: guru.nama,
                  jabatan: guru.jabatan,
                  golongan: guru.golongan,
                  rincianVolume: volLabel,
                  satuanNominal: nominalGuru,
                  jumlahVolume: 1,
                  jumlahBruto: nominalGuru,
                  tarifPphPercent: 0,
                  pphNominal: 0,
                  jumlahNetto: nominalGuru,
                });
              });
            } else if (ur.includes('pengelola')) {
              if (monthAmt === 550_000) {
                PENGELOLA_BOS_TEAM.forEach((p, idx) => {
                  honorRecipients.push({
                    id: `hon-${item.id}-tw${tw}-m${mmStr}-${idx + 1}`,
                    budgetItemId: item.id,
                    triwulan: tw,
                    bulan: ym,
                    nama: p.nama,
                    jabatan: p.jabatan,
                    golongan: 'Tim BOS',
                    rincianVolume: volLabel,
                    satuanNominal: p.satuan,
                    jumlahVolume: 1,
                    jumlahBruto: p.satuan,
                    tarifPphPercent: 0,
                    pphNominal: 0,
                    jumlahNetto: p.satuan,
                  });
                });
              } else {
                const baseTeam = Math.floor(monthAmt / PENGELOLA_BOS_TEAM.length);
                const remTeam = monthAmt - baseTeam * PENGELOLA_BOS_TEAM.length;
                PENGELOLA_BOS_TEAM.forEach((p, idx) => {
                  const nom =
                    idx === PENGELOLA_BOS_TEAM.length - 1 ? baseTeam + remTeam : baseTeam;
                  honorRecipients.push({
                    id: `hon-${item.id}-tw${tw}-m${mmStr}-${idx + 1}`,
                    budgetItemId: item.id,
                    triwulan: tw,
                    bulan: ym,
                    nama: p.nama,
                    jabatan: p.jabatan,
                    golongan: 'Tim BOS',
                    rincianVolume: volLabel,
                    satuanNominal: nom,
                    jumlahVolume: 1,
                    jumlahBruto: nom,
                    tarifPphPercent: 0,
                    pphNominal: 0,
                    jumlahNetto: nom,
                  });
                });
              }
            } else if (ur.includes('pramuka')) {
              honorRecipients.push({
                id: `hon-${item.id}-tw${tw}-m${mmStr}-1`,
                budgetItemId: item.id,
                triwulan: tw,
                bulan: ym,
                nama: 'Andi Saputra, S.Pd.',
                jabatan: 'Pembina Ekstrakurikuler Pramuka',
                golongan: 'Non-ASN',
                rincianVolume: volLabel,
                satuanNominal: monthAmt,
                jumlahVolume: 1,
                jumlahBruto: monthAmt,
                tarifPphPercent: 0,
                pphNominal: 0,
                jumlahNetto: monthAmt,
              });
            } else if (ur.includes('futsal')) {
              honorRecipients.push({
                id: `hon-${item.id}-tw${tw}-m${mmStr}-1`,
                budgetItemId: item.id,
                triwulan: tw,
                bulan: ym,
                nama: 'Bayu Pamungkas, S.Or.',
                jabatan: 'Pelatih Ekstrakurikuler Futsal',
                golongan: 'Non-ASN',
                rincianVolume: volLabel,
                satuanNominal: monthAmt,
                jumlahVolume: 1,
                jumlahBruto: monthAmt,
                tarifPphPercent: 0,
                pphNominal: 0,
                jumlahNetto: monthAmt,
              });
            } else {
              honorRecipients.push({
                id: `hon-${item.id}-tw${tw}-m${mmStr}-1`,
                budgetItemId: item.id,
                triwulan: tw,
                bulan: ym,
                nama: rec.penerima,
                jabatan: rec.jabatan,
                golongan: 'Non-ASN',
                rincianVolume: volLabel,
                satuanNominal: monthAmt,
                jumlahVolume: 1,
                jumlahBruto: monthAmt,
                tarifPphPercent: 0,
                pphNominal: 0,
                jumlahNetto: monthAmt,
              });
            }
          });
        } else if (ur.includes('koreksi') && amount === 7_038_000) {
          GURU_HONOR_NAMES.forEach((guru, idx) => {
            const mapelCount = idx < 8 ? 2 : 1;
            const ljkCount = 414 * mapelCount;
            const bruto = ljkCount * 1_000;
            honorRecipients.push({
              id: `hon-${item.id}-tw${tw}-${idx + 1}`,
              budgetItemId: item.id,
              triwulan: tw,
              bulan: itemEventMonth,
              nama: guru.nama,
              jabatan: `${guru.jabatan} (${mapelCount} Mapel)`,
              golongan: guru.golongan,
              rincianVolume: `${ljkCount} LJK (${mapelCount} Mapel x 414 Siswa)`,
              satuanNominal: 1_000,
              jumlahVolume: ljkCount,
              jumlahBruto: bruto,
              tarifPphPercent: 0,
              pphNominal: 0,
              jumlahNetto: bruto,
            });
          });
        } else if (ur.includes('pembuatan soal') && amount === 2_550_000) {
          GURU_HONOR_NAMES.forEach((guru, idx) => {
            const mapelCount = idx < 8 ? 2 : 1;
            const naskahCount = mapelCount * 3;
            const bruto = naskahCount * 50_000;
            honorRecipients.push({
              id: `hon-${item.id}-tw${tw}-${idx + 1}`,
              budgetItemId: item.id,
              triwulan: tw,
              bulan: itemEventMonth,
              nama: guru.nama,
              jabatan: `Penyusun Soal (${mapelCount} Mapel x 3 Tingkat)`,
              golongan: guru.golongan,
              rincianVolume: `${naskahCount} Naskah Soal`,
              satuanNominal: 50_000,
              jumlahVolume: naskahCount,
              jumlahBruto: bruto,
              tarifPphPercent: 0,
              pphNominal: 0,
              jumlahNetto: bruto,
            });
          });
        } else {
          honorRecipients.push({
            id: `hon-${item.id}-tw${tw}-1`,
            budgetItemId: item.id,
            triwulan: tw,
            bulan: itemEventMonth,
            nama: rec.penerima,
            jabatan: rec.jabatan,
            golongan: 'Non-ASN',
            rincianVolume: `1 Paket (${cfg.bulanLabel})`,
            satuanNominal: amount,
            jumlahVolume: 1,
            jumlahBruto: amount,
            tarifPphPercent: 0,
            pphNominal: 0,
            jumlahNetto: amount,
          });
        }
      }
    });
  });

  return { transactions, honorRecipients };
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
    const disbDate = disbMap[tw];
    if (!disbDate || !/^\d{4}-\d{2}-\d{2}$/.test(disbDate)) return;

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
          payDate = addDaysIso(disbDate, 1 + Math.floor((rapelSeq - 1) / 4));
        } else {
          postSeq += 1;
          const dim = getDaysInMonth(yNum, mNum);
          const targetDay = Math.min(dim, 20 + ((postSeq - 1) % 8));
          const candidate = `${ym}-${String(targetDay).padStart(2, '0')}`;
          payDate =
            candidate <= disbDate
              ? addDaysIso(disbDate, 2 + Math.floor((postSeq - 1) / 3))
              : candidate;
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
        const payDate = addDaysIso(disbDate, 1 + Math.floor((rapelSeq - 1) / 4));
        return {
          ...tx,
          tanggal: payDate,
          isRapel: true,
        };
      }

      postSeq += 1;
      const payDate = addDaysIso(disbDate, 3 + postSeq);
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
