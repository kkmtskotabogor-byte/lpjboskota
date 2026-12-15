import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  BkuTransaction,
  BudgetItem,
  HonorRecipient,
  KwitansiHonorMode,
  SchoolProfile,
  Triwulan,
  TriwulanFilter,
} from '../types/lpj';
import {
  formatBulanTahunIndo,
  formatRupiah,
  formatTanggalIndo,
  getTriwulanLabel,
  isKwitansiLunasBayar,
  terbilangRupiah,
} from './formatters';
import { buildKwitansiVouchers } from './kwitansiBuilder';
import { buildMonthlyBkuLedgers, MonthlyBkuLedger } from './bkuMonthly';

function getReportDateForFilter(school: SchoolProfile, tw: TriwulanFilter): string {
  if (tw === 1) return formatTanggalIndo(school.tanggalLaporanTw1);
  if (tw === 2) return formatTanggalIndo(school.tanggalLaporanTw2);
  if (tw === 3) return formatTanggalIndo(school.tanggalLaporanTw3);
  return formatTanggalIndo(school.tanggalLaporanTw4);
}

function drawLogoInBox(
  doc: jsPDF,
  logoDataUrl: string | undefined,
  boxX: number,
  boxY: number,
  maxW: number,
  maxH: number
): boolean {
  if (!logoDataUrl || !logoDataUrl.startsWith('data:image/')) return false;
  try {
    const format = logoDataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
    const props = doc.getImageProperties(logoDataUrl);
    const iw = props.width || 1;
    const ih = props.height || 1;
    const scale = Math.min(maxW / iw, maxH / ih);
    const drawW = iw * scale;
    const drawH = ih * scale;
    const dx = boxX + (maxW - drawW) / 2;
    const dy = boxY + (maxH - drawH) / 2;
    doc.addImage(logoDataUrl, format, dx, dy, drawW, drawH);
    return true;
  } catch {
    return false;
  }
}

function drawKopSurat(doc: jsPDF, school: SchoolProfile, startY = 14): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const centerX = pageWidth / 2;

  const hasLogo = drawLogoInBox(doc, school.logoSekolah, 16, startY - 3, 15, 15);
  const maxTextWidth = hasLogo ? pageWidth - 76 : pageWidth - 36;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(school.namaSekolah.toUpperCase(), centerX, startY, {
    align: 'center',
    maxWidth: maxTextWidth,
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `NPSN: ${school.npsn}  |  Status: ${school.statusSekolah}  |  ${school.kota}, ${school.provinsi}`,
    centerX,
    startY + 5,
    { align: 'center', maxWidth: maxTextWidth }
  );
  doc.text(
    `${school.alamat}  —  Sumber Dana: ${school.sumberDana} (TA ${school.tahunAnggaran})`,
    centerX,
    startY + 9.5,
    { align: 'center', maxWidth: maxTextWidth }
  );

  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.6);
  doc.line(14, startY + 13, pageWidth - 14, startY + 13);
  doc.setLineWidth(0.2);
  doc.line(14, startY + 14.2, pageWidth - 14, startY + 14.2);

  return startY + 21;
}

function drawSignatureBlock(
  doc: jsPDF,
  school: SchoolProfile,
  contentBottomY: number,
  tanggalSign: string,
  preferredGap = 8
): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const bottomLimit = pageHeight - 8;

  const normalEnd = contentBottomY + preferredGap + 27.5;
  const compactEnd = contentBottomY + 4.5 + 21.5;

  let y: number;
  let sigOffset: number;
  let nipOffset: number;

  if (normalEnd <= bottomLimit) {
    y = contentBottomY + preferredGap;
    sigOffset = 23;
    nipOffset = 4.5;
  } else if (compactEnd <= bottomLimit) {
    y = contentBottomY + 4.5;
    sigOffset = 17.5;
    nipOffset = 4;
  } else {
    const isLandscape = pageWidth > pageHeight;
    doc.addPage('a4', isLandscape ? 'landscape' : 'portrait');
    y = 20;
    sigOffset = 23;
    nipOffset = 4.5;
  }

  const leftX = 32;
  const rightX = pageWidth - 78;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);

  doc.text('Mengetahui / Menyetujui,', leftX, y);
  doc.text('Kepala Sekolah / Madrasah', leftX, y + 4.5);

  doc.text(`${school.kota}, ${tanggalSign}`, rightX, y);
  doc.text('Bendahara Dana BOS', rightX, y + 4.5);

  doc.setFont('helvetica', 'bold');
  doc.text(school.kepalaSekolah, leftX, y + sigOffset);
  doc.text(school.bendaharaBos, rightX, y + sigOffset);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`NIP/NUPTK. ${school.nipKepala || '-'}`, leftX, y + sigOffset + nipOffset);
  doc.text(`NIP/NUPTK. ${school.nipBendahara || '-'}`, rightX, y + sigOffset + nipOffset);
}

function appendRkasSection(doc: jsPDF, school: SchoolProfile, items: BudgetItem[]): void {
  const yAfterKop = drawKopSurat(doc, school, 13);
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `REKAPITULASI RENCANA PENGGUNAAN ANGGARAN DANA BOS TAHUN ${school.tahunAnggaran}`,
    pageWidth / 2,
    yAfterKop,
    { align: 'center' }
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Nomor SK / NPHD: ${school.nomorSkNphd}`, pageWidth / 2, yAfterKop + 4.5, {
    align: 'center',
  });

  const groups: { no: string; name: string; rows: BudgetItem[] }[] = [];
  items.forEach((item) => {
    const existing = groups.find((g) => g.no === item.categoryNo && g.name === item.categoryName);
    if (existing) existing.rows.push(item);
    else groups.push({ no: item.categoryNo, name: item.categoryName, rows: [item] });
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const bodyRows: any[] = [];
  groups.forEach((group) => {
    const subTotal = group.rows.reduce((s, r) => s + r.jumlah, 0);
    bodyRows.push([
      { content: `${group.no}.`, styles: { fontStyle: 'bold', fillColor: [226, 232, 240] } },
      { content: group.name, styles: { fontStyle: 'bold', fillColor: [226, 232, 240] } },
      {
        content: formatRupiah(subTotal, false),
        styles: { fontStyle: 'bold', halign: 'right', fillColor: [226, 232, 240] },
      },
      { content: '', styles: { fillColor: [226, 232, 240] } },
      { content: '', styles: { fillColor: [226, 232, 240] } },
      { content: '', styles: { fillColor: [226, 232, 240] } },
      { content: '', styles: { fillColor: [226, 232, 240] } },
      { content: '', styles: { fillColor: [226, 232, 240] } },
      { content: '', styles: { fillColor: [226, 232, 240] } },
    ]);

    group.rows.forEach((r) => {
      bodyRows.push([
        '',
        r.uraian,
        '',
        r.jumlah > 0 ? formatRupiah(r.jumlah, false) : '-',
        r.keterangan || '-',
        r.tw1 > 0 ? formatRupiah(r.tw1, false) : '-',
        r.tw2 > 0 ? formatRupiah(r.tw2, false) : '-',
        r.tw3 > 0 ? formatRupiah(r.tw3, false) : '-',
        r.tw4 > 0 ? formatRupiah(r.tw4, false) : '-',
      ]);
    });
  });

  const grandTotal = items.reduce((s, i) => s + i.jumlah, 0);
  const tw1Total = items.reduce((s, i) => s + i.tw1, 0);
  const tw2Total = items.reduce((s, i) => s + i.tw2, 0);
  const tw3Total = items.reduce((s, i) => s + i.tw3, 0);
  const tw4Total = items.reduce((s, i) => s + i.tw4, 0);

  bodyRows.push([
    {
      content: 'JUMLAH BOS',
      colSpan: 2,
      styles: { fontStyle: 'bold', fillColor: [241, 245, 249] },
    },
    {
      content: formatRupiah(grandTotal, false),
      styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] },
    },
    {
      content: formatRupiah(grandTotal, false),
      styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] },
    },
    { content: '-', styles: { halign: 'center', fillColor: [241, 245, 249] } },
    {
      content: formatRupiah(tw1Total, false),
      styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] },
    },
    {
      content: formatRupiah(tw2Total, false),
      styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] },
    },
    {
      content: formatRupiah(tw3Total, false),
      styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] },
    },
    {
      content: formatRupiah(tw4Total, false),
      styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] },
    },
  ]);

  autoTable(doc, {
    startY: yAfterKop + 8,
    head: [
      [
        'No.',
        'Uraian Kegiatan',
        'Jumlah per Sub Kegiatan (Rp)',
        'Jumlah (Rp)',
        'Keterangan',
        'Tri Wulan 1',
        'Tri Wulan 2',
        'Tri Wulan 3',
        'Tri Wulan 4',
      ],
    ],
    body: bodyRows,
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: 2,
      textColor: [15, 23, 42],
      lineColor: [148, 163, 184],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [30, 58, 138],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 55 },
      2: { cellWidth: 28, halign: 'right' },
      3: { cellWidth: 25, halign: 'right' },
      4: { cellWidth: 48 },
      5: { cellWidth: 25, halign: 'right' },
      6: { cellWidth: 25, halign: 'right' },
      7: { cellWidth: 25, halign: 'right' },
      8: { cellWidth: 25, halign: 'right' },
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const finalY = (doc as any).lastAutoTable?.finalY || 140;
  drawSignatureBlock(doc, school, finalY, getReportDateForFilter(school, 'all'), 8);
}

export function exportRkasPdf(school: SchoolProfile, items: BudgetItem[]): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  appendRkasSection(doc, school, items);
  doc.save(`RKAS_Anggaran_BOS_${school.tahunAnggaran}.pdf`);
}

function renderSingleBkuMonthPage(
  doc: jsPDF,
  school: SchoolProfile,
  month: MonthlyBkuLedger
): void {
  const yAfterKop = drawKopSurat(doc, school, 13);
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(
    `BUKU KAS UMUM (BKU) DANA BOS — BULAN ${month.bulanLabel.toUpperCase()}${
      month.isNihil ? ' (NIHIL)' : ''
    }`,
    pageWidth / 2,
    yAfterKop,
    { align: 'center' }
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    `Bulan: ${month.bulanLabel} (${getTriwulanLabel(month.triwulan)})  —  Tahun Anggaran ${school.tahunAnggaran}`,
    pageWidth / 2,
    yAfterKop + 4.5,
    { align: 'center' }
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const bodyRows: any[] = [
    [
      '-',
      '-',
      '-',
      '-',
      { content: `Saldo Awal Bulan ${month.namaBulan}`, styles: { fontStyle: 'bold' } },
      month.saldoAwal > 0 ? formatRupiah(month.saldoAwal, false) : '-',
      '-',
      { content: formatRupiah(month.saldoAwal, false), styles: { fontStyle: 'bold' } },
    ],
  ];

  if (month.isNihil) {
    bodyRows.push([
      '-',
      '-',
      '-',
      { content: 'NIHIL', styles: { fontStyle: 'bold', textColor: [146, 64, 14] } },
      {
        content: `NIHIL — Tidak ada penerimaan maupun pengeluaran pada bulan ${month.bulanLabel}`,
        styles: { fontStyle: 'bolditalic', textColor: [71, 85, 105] },
      },
      { content: 'NIHIL', styles: { fontStyle: 'bold', halign: 'right' } },
      { content: 'NIHIL', styles: { fontStyle: 'bold', halign: 'right' } },
      { content: formatRupiah(month.saldoAkhir, false), styles: { fontStyle: 'bold' } },
    ]);
  } else {
    month.rows.forEach((tx, idx) => {
      const masuk = tx.jenis === 'penerimaan' ? tx.nominal : 0;
      const keluar = tx.jenis === 'pengeluaran' ? tx.nominal : 0;

      bodyRows.push([
        idx + 1,
        tx.tanggal,
        tx.kodeRekening,
        tx.noBukti,
        tx.uraian,
        masuk > 0 ? formatRupiah(masuk, false) : '-',
        keluar > 0 ? formatRupiah(keluar, false) : '-',
        formatRupiah(tx.saldoSetelah, false),
      ]);
    });
  }

  bodyRows.push([
    {
      content: `JUMLAH BKU BULAN ${month.bulanLabel.toUpperCase()}${
        month.isNihil ? ' (NIHIL)' : ''
      }`,
      colSpan: 5,
      styles: { fontStyle: 'bold', fillColor: [241, 245, 249] },
    },
    {
      content:
        month.isNihil && month.saldoAwal === 0
          ? 'NIHIL'
          : formatRupiah(month.totalMasuk + month.saldoAwal, false),
      styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] },
    },
    {
      content: month.isNihil ? 'NIHIL' : formatRupiah(month.totalKeluar, false),
      styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] },
    },
    {
      content: formatRupiah(month.saldoAkhir, false),
      styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] },
    },
  ]);

  autoTable(doc, {
    startY: yAfterKop + 7,
    margin: { left: 14, right: 14, bottom: 10 },
    head: [
      [
        'No.',
        'Tanggal',
        'Kode Rekening',
        'No. Bukti',
        'Uraian Transaksi',
        'Penerimaan (Rp)',
        'Pengeluaran (Rp)',
        'Saldo (Rp)',
      ],
    ],
    body: bodyRows,
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: 1.8,
      textColor: [15, 23, 42],
      lineColor: [148, 163, 184],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [30, 58, 138],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 22, halign: 'center' },
      2: { cellWidth: 28, halign: 'center' },
      3: { cellWidth: 26, halign: 'center' },
      4: { cellWidth: 96 },
      5: { cellWidth: 28, halign: 'right' },
      6: { cellWidth: 28, halign: 'right' },
      7: { cellWidth: 28, halign: 'right' },
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const finalY = (doc as any).lastAutoTable?.finalY || 130;
  const pageHeight = doc.internal.pageSize.getHeight();
  let closeTextY = finalY + 6;
  if (closeTextY + 27 > pageHeight - 8) {
    doc.addPage('a4', 'landscape');
    closeTextY = 20;
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const closeText = month.isNihil
    ? `Pada akhir bulan ${month.bulanLabel} Buku Kas Umum berstatus NIHIL (tidak ada mutasi penerimaan maupun pengeluaran) dengan keadaan saldo sebesar ${formatRupiah(month.saldoAkhir)} (${terbilangRupiah(month.saldoAkhir)}).`
    : `Pada akhir bulan ${month.bulanLabel} Buku Kas Umum ditutup dengan keadaan saldo sebesar ${formatRupiah(month.saldoAkhir)} (${terbilangRupiah(month.saldoAkhir)}).`;
  doc.text(closeText, 14, closeTextY);

  const closingIso =
    month.monthNumber === 12 && school.tanggalLaporanTw4
      ? school.tanggalLaporanTw4
      : month.endOfMonthIso;
  drawSignatureBlock(doc, school, closeTextY, formatTanggalIndo(closingIso), 6);
}

function appendBkuSection(
  doc: jsPDF,
  school: SchoolProfile,
  transactions: BkuTransaction[],
  twFilter: TriwulanFilter,
  monthFilter: string | 'all' = 'all'
): void {
  const allLedgers = buildMonthlyBkuLedgers(transactions, school.tahunAnggaran, twFilter);
  const targetLedgers =
    monthFilter === 'all'
      ? allLedgers
      : allLedgers.filter((m) => m.yearMonth === monthFilter);

  targetLedgers.forEach((month, mIdx) => {
    if (mIdx > 0) {
      doc.addPage('a4', 'landscape');
    }
    renderSingleBkuMonthPage(doc, school, month);
  });
}

export function exportBkuPdf(
  school: SchoolProfile,
  transactions: BkuTransaction[],
  twFilter: TriwulanFilter,
  monthFilter: string | 'all' = 'all'
): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  appendBkuSection(doc, school, transactions, twFilter, monthFilter);
  const suffix =
    monthFilter !== 'all'
      ? monthFilter
      : twFilter === 'all'
      ? 'Per_Bulan_TW1-4'
      : `Per_Bulan_TW${twFilter}`;
  doc.save(`BKU_Dana_BOS_${suffix}_${school.tahunAnggaran}.pdf`);
}

function drawSingleKwitansi(
  doc: jsPDF,
  school: SchoolProfile,
  tx: BkuTransaction,
  topY: number,
  allTransactions: BkuTransaction[] = []
): void {
  const x = 14;
  const w = 182;
  const h = 128;

  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.rect(x, topY, w, h);
  doc.setLineWidth(0.15);
  doc.rect(x + 1.2, topY + 1.2, w - 2.4, h - 2.4);

  const hasLogo = drawLogoInBox(doc, school.logoSekolah, x + 5, topY + 3.2, 13.5, 13.5);
  const kopTextX = hasLogo ? x + 21 : x + 6;
  const maxKopTextW = hasLogo ? 98 : 112;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.8);
  doc.setTextColor(15, 23, 42);
  doc.text(school.namaSekolah.toUpperCase(), kopTextX, topY + 8, { maxWidth: maxKopTextW });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(71, 85, 105);
  doc.text(`${school.sumberDana} — Tahun Anggaran ${school.tahunAnggaran}`, kopTextX, topY + 12.2, {
    maxWidth: maxKopTextW,
  });
  doc.setFontSize(6.9);
  doc.text(`NPSN: ${school.npsn} · ${school.kota}`, kopTextX, topY + 16, {
    maxWidth: maxKopTextW,
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(`No. Bukti     : ${tx.noBukti}`, x + 122, topY + 7.5);
  doc.text(`Kode Rek.   : ${tx.kodeRekening}`, x + 122, topY + 11.8);
  doc.text(`Triwulan      : TW ${tx.triwulan}`, x + 122, topY + 16.1);

  doc.setLineWidth(0.3);
  doc.line(x + 4, topY + 19, x + w - 4, topY + 19);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('K W I T A N S I   P E M B A Y A R A N', x + w / 2, topY + 26, { align: 'center' });
  doc.setLineWidth(0.3);
  doc.line(x + 62, topY + 27.5, x + 120, topY + 27.5);

  const labelX = x + 6;
  const colonX = x + 44;
  const valX = x + 47;
  doc.setFontSize(8.8);

  doc.setFont('helvetica', 'normal');
  doc.text('Sudah Terima Dari', labelX, topY + 36);
  doc.text(':', colonX, topY + 36);
  doc.setFont('helvetica', 'bold');
  doc.text(`Bendahara BOS ${school.namaSekolah}`, valX, topY + 36);

  doc.setFont('helvetica', 'normal');
  doc.text('Uang Sejumlah', labelX, topY + 45);
  doc.text(':', colonX, topY + 45);

  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(148, 163, 184);
  doc.rect(valX, topY + 40.5, 128, 10, 'FD');
  doc.setFont('helvetica', 'bolditalic');
  doc.setFontSize(8.5);
  const terbilangLines = doc.splitTextToSize(`# ${terbilangRupiah(tx.nominal)} #`, 124);
  doc.text(terbilangLines, valX + 2.5, topY + 45);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.text('Untuk Pembayaran', labelX, topY + 57);
  doc.text(':', colonX, topY + 57);
  const pembayaranText = tx.rincianKwitansi || tx.uraian;
  let payLines = doc.splitTextToSize(pembayaranText, 127);
  if (payLines.length > 3) {
    doc.setFontSize(7.6);
    payLines = doc.splitTextToSize(pembayaranText, 127).slice(0, 4);
    doc.text(payLines, valX, topY + 56, { lineHeightFactor: 1.05 });
    doc.setFontSize(8.8);
  } else {
    doc.text(payLines, valX, topY + 57);
  }

  const lunasBayar = isKwitansiLunasBayar(tx, school, allTransactions);

  doc.setFillColor(226, 232, 240);
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.4);
  doc.rect(labelX, topY + 72, 64, 11, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(`Jumlah: ${formatRupiah(tx.nominal)}`, labelX + 4, topY + 79);

  if (lunasBayar) {
    doc.setDrawColor(30, 58, 138);
    doc.setLineWidth(0.5);
    doc.rect(labelX + 68, topY + 72, 42, 11);
    doc.setTextColor(30, 58, 138);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('LUNAS BAYAR', labelX + 89, topY + 76.6, { align: 'center' });
    if (tx.bulanKewajiban) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.text(`Rapel ${formatBulanTahunIndo(tx.bulanKewajiban)}`, labelX + 89, topY + 80.8, {
        align: 'center',
      });
    }
    doc.setTextColor(15, 23, 42);
    doc.setDrawColor(15, 23, 42);
  }

  if (tx.pph21 > 0 || tx.ppn > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(
      `PPh 21: ${formatRupiah(tx.pph21)} | PPN: ${formatRupiah(tx.ppn)}`,
      labelX + (lunasBayar ? 114 : 70),
      topY + 78.5
    );
  }

  const sigTop = topY + 89;
  const col1 = x + 8;
  const col2 = x + 68;
  const col3 = x + 128;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('Setuju Dibayar,', col1, sigTop);
  doc.text('Kepala Sekolah / Madrasah', col1, sigTop + 4);

  if (lunasBayar) {
    doc.setFont('helvetica', 'bold');
    doc.text(`Lunas Bayar, ${formatTanggalIndo(tx.tanggal)}`, col2, sigTop);
    doc.setFont('helvetica', 'normal');
  } else {
    doc.text(`${school.kota}, ${formatTanggalIndo(tx.tanggal)}`, col2, sigTop);
  }
  doc.text('Bendahara Dana BOS', col2, sigTop + 4);

  doc.text(`${school.kota}, ${formatTanggalIndo(tx.tanggal)}`, col3, sigTop);
  doc.text('Yang Menerima,', col3, sigTop + 4);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.text(school.kepalaSekolah, col1, sigTop + 23);
  doc.text(school.bendaharaBos, col2, sigTop + 23);
  const shortPenerima =
    tx.penerima.length > 28 ? `${tx.penerima.slice(0, 26)}...` : tx.penerima;
  doc.text(shortPenerima, col3, sigTop + 23);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.3);
  doc.text(`NIP. ${school.nipKepala || '-'}`, col1, sigTop + 27);
  doc.text(`NIP. ${school.nipBendahara || '-'}`, col2, sigTop + 27);
  doc.text(tx.jabatanPenerima || 'Penerima', col3, sigTop + 27);
}

function appendKwitansiPages(
  doc: jsPDF,
  school: SchoolProfile,
  vouchers: BkuTransaction[],
  refTransactions: BkuTransaction[],
  addPageOnFirst = false
): void {
  const sorted = vouchers
    .filter((t) => t.jenis === 'pengeluaran')
    .sort((a, b) => {
      const dateCmp = a.tanggal.localeCompare(b.tanggal);
      if (dateCmp !== 0) return dateCmp;
      return a.noBukti.localeCompare(b.noBukti, undefined, { numeric: true });
    });

  sorted.forEach((tx, idx) => {
    if (idx % 2 === 0 && (addPageOnFirst || idx > 0)) {
      doc.addPage('a4', 'portrait');
    }
    const topY = idx % 2 === 0 ? 14 : 154;
    drawSingleKwitansi(doc, school, tx, topY, refTransactions);

    if (idx % 2 === 0 && idx + 1 < sorted.length) {
      doc.setDrawColor(148, 163, 184);
      doc.setLineDashPattern([2, 2], 0);
      doc.line(10, 148, 200, 148);
      doc.setLineDashPattern([], 0);
    }
  });
}

export function exportKwitansiPdf(
  school: SchoolProfile,
  transactions: BkuTransaction[],
  filenameLabel = 'Semua',
  allTransactions?: BkuTransaction[]
): void {
  const expenses = transactions.filter((t) => t.jenis === 'pengeluaran');
  if (expenses.length === 0) return;

  const refList = allTransactions || transactions;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  appendKwitansiPages(doc, school, expenses, refList, false);

  doc.save(`Kwitansi_BOS_${filenameLabel}_${school.tahunAnggaran}.pdf`);
}

interface HonorGroup {
  key: string;
  item: BudgetItem | undefined;
  tw: Triwulan;
  bulan: string;
  rows: HonorRecipient[];
}

function buildHonorGroups(
  budgetItems: BudgetItem[],
  honorRecipients: HonorRecipient[],
  filterBudgetId: string | 'all',
  twFilter: TriwulanFilter,
  monthFilter: string | 'all' = 'all'
): HonorGroup[] {
  const filtered = honorRecipients.filter((hr) => {
    const matchItem = filterBudgetId === 'all' || hr.budgetItemId === filterBudgetId;
    const matchTw = twFilter === 'all' || hr.triwulan === twFilter;
    const matchMonth = monthFilter === 'all' || hr.bulan === monthFilter;
    return matchItem && matchTw && matchMonth;
  });

  const groups = new Map<string, HonorGroup>();
  filtered.forEach((hr) => {
    const monthKey = hr.bulan || `tw${hr.triwulan}`;
    const key = `${hr.budgetItemId}__${monthKey}`;
    const existing = groups.get(key);
    if (existing) {
      existing.rows.push(hr);
    } else {
      groups.set(key, {
        key,
        item: budgetItems.find((b) => b.id === hr.budgetItemId),
        tw: hr.triwulan,
        bulan: hr.bulan || '',
        rows: [hr],
      });
    }
  });

  return Array.from(groups.values()).sort((a, b) => {
    const mCmp = (a.bulan || '').localeCompare(b.bulan || '');
    if (mCmp !== 0) return mCmp;
    if (a.tw !== b.tw) return a.tw - b.tw;
    return (a.item?.uraian || '').localeCompare(b.item?.uraian || '');
  });
}

function findMatchingExpenseForHonorGroup(
  grp: HonorGroup,
  transactions: BkuTransaction[]
): BkuTransaction | undefined {
  const itemExpenses = transactions.filter(
    (t) =>
      t.jenis === 'pengeluaran' &&
      t.budgetItemId === grp.item?.id &&
      t.triwulan === grp.tw
  );
  if (itemExpenses.length === 0) return undefined;

  if (grp.bulan) {
    const exact = itemExpenses.find(
      (t) => (t.bulanKewajiban || t.tanggal.slice(0, 7)) === grp.bulan
    );
    if (exact) return exact;
  }

  if (itemExpenses.length === 1) {
    return itemExpenses[0];
  }
  return itemExpenses[0];
}

function renderSingleHonorGroupPage(
  doc: jsPDF,
  school: SchoolProfile,
  grp: HonorGroup,
  transactions: BkuTransaction[]
): void {
  const yAfterKop = drawKopSurat(doc, school, 13);
  const pageWidth = doc.internal.pageSize.getWidth();
  const titleHonor = grp.item?.uraian || 'Honorarium Kegiatan BOS';
  const bulanLabel = grp.bulan ? formatBulanTahunIndo(grp.bulan) : '';

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(
    `DAFTAR PENERIMAAN HONORARIUM — ${titleHonor.toUpperCase()}${
      bulanLabel ? ` (${bulanLabel.toUpperCase()})` : ''
    }`,
    pageWidth / 2,
    yAfterKop,
    { align: 'center' }
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.text(
    `${bulanLabel ? `Bulan ${bulanLabel} (${getTriwulanLabel(grp.tw)})` : getTriwulanLabel(grp.tw)}  |  Tahun Anggaran ${school.tahunAnggaran}  |  Kode Rekening: ${grp.item?.kodeRekening || '-'}`,
    pageWidth / 2,
    yAfterKop + 4.5,
    { align: 'center' }
  );

  const totalBruto = grp.rows.reduce((s, r) => s + r.jumlahBruto, 0);
  const totalPph = grp.rows.reduce((s, r) => s + r.pphNominal, 0);
  const totalNetto = grp.rows.reduce((s, r) => s + r.jumlahNetto, 0);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const bodyRows: any[] = grp.rows.map((r, idx) => {
    const noUrut = idx + 1;
    const ttdZigZag =
      noUrut % 2 === 1 ? `${noUrut}. .....................` : `            ${noUrut}. .....................`;
    return [
      noUrut,
      r.nama,
      r.jabatan,
      r.golongan || '-',
      r.rincianVolume,
      formatRupiah(r.satuanNominal, false),
      formatRupiah(r.jumlahBruto, false),
      r.pphNominal > 0 ? formatRupiah(r.pphNominal, false) : '-',
      formatRupiah(r.jumlahNetto, false),
      ttdZigZag,
    ];
  });

  bodyRows.push([
    {
      content: 'JUMLAH TOTAL PENERIMAAN HONORARIUM',
      colSpan: 6,
      styles: { fontStyle: 'bold', fillColor: [241, 245, 249] },
    },
    {
      content: formatRupiah(totalBruto, false),
      styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] },
    },
    {
      content: totalPph > 0 ? formatRupiah(totalPph, false) : '-',
      styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] },
    },
    {
      content: formatRupiah(totalNetto, false),
      styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] },
    },
    { content: '', styles: { fillColor: [241, 245, 249] } },
  ]);

  autoTable(doc, {
    startY: yAfterKop + 6.5,
    margin: { left: 14, right: 14, bottom: 10 },
    head: [
      [
        'No.',
        'Nama Penerima',
        'Jabatan / Tugas',
        'Gol.',
        'Volume',
        'Satuan (Rp)',
        'Jumlah Bruto (Rp)',
        'PPh 21 (Rp)',
        'Diterima Netto (Rp)',
        'Tanda Tangan',
      ],
    ],
    body: bodyRows,
    theme: 'grid',
    styles: {
      fontSize: 7.8,
      cellPadding: 1.7,
      textColor: [15, 23, 42],
      lineColor: [148, 163, 184],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [30, 58, 138],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles: {
      0: { cellWidth: 9, halign: 'center' },
      1: { cellWidth: 41 },
      2: { cellWidth: 34 },
      3: { cellWidth: 20, halign: 'center' },
      4: { cellWidth: 35 },
      5: { cellWidth: 22, halign: 'right' },
      6: { cellWidth: 25, halign: 'right' },
      7: { cellWidth: 20, halign: 'right' },
      8: { cellWidth: 26, halign: 'right' },
      9: { cellWidth: 37 },
    },
  });

  const matchingTx = findMatchingExpenseForHonorGroup(grp, transactions);
  const signDate = matchingTx
    ? formatTanggalIndo(matchingTx.tanggal)
    : getReportDateForFilter(school, grp.tw);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const finalY = (doc as any).lastAutoTable?.finalY || 130;
  drawSignatureBlock(doc, school, finalY, signDate, 7);
}

function appendHonorTablesSection(
  doc: jsPDF,
  school: SchoolProfile,
  budgetItems: BudgetItem[],
  honorRecipients: HonorRecipient[],
  filterBudgetId: string | 'all',
  twFilter: TriwulanFilter,
  monthFilter: string | 'all' = 'all',
  transactions: BkuTransaction[] = []
): void {
  const groupList = buildHonorGroups(
    budgetItems,
    honorRecipients,
    filterBudgetId,
    twFilter,
    monthFilter
  );

  groupList.forEach((grp, gIdx) => {
    if (gIdx > 0) {
      doc.addPage('a4', 'landscape');
    }
    renderSingleHonorGroupPage(doc, school, grp, transactions);
  });
}

export function exportHonorPdf(
  school: SchoolProfile,
  budgetItems: BudgetItem[],
  honorRecipients: HonorRecipient[],
  filterBudgetId: string | 'all',
  twFilter: TriwulanFilter,
  monthFilter: string | 'all' = 'all',
  transactions: BkuTransaction[] = []
): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  appendHonorTablesSection(
    doc,
    school,
    budgetItems,
    honorRecipients,
    filterBudgetId,
    twFilter,
    monthFilter,
    transactions
  );
  const suffix =
    monthFilter !== 'all'
      ? monthFilter
      : twFilter === 'all'
      ? 'Per_Bulan_TW1-4'
      : `Per_Bulan_TW${twFilter}`;
  doc.save(`Daftar_Penerimaan_Honor_${suffix}_${school.tahunAnggaran}.pdf`);
}

export function exportCompleteLpjBundlePdf(
  school: SchoolProfile,
  budgetItems: BudgetItem[],
  transactions: BkuTransaction[],
  honorRecipients: HonorRecipient[],
  twFilter: TriwulanFilter,
  honorReceiptMode: KwitansiHonorMode = 'kolektif'
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setDrawColor(30, 58, 138);
  doc.setLineWidth(1.2);
  doc.rect(12, 12, pageWidth - 24, 273);
  doc.setLineWidth(0.3);
  doc.rect(14, 14, pageWidth - 28, 269);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(15, 23, 42);
  doc.text('LAPORAN PERTANGGUNGJAWABAN (LPJ)', pageWidth / 2, 42, { align: 'center' });
  doc.setFontSize(13);
  doc.text(school.sumberDana.toUpperCase(), pageWidth / 2, 50, { align: 'center' });
  doc.setFontSize(11);
  doc.setTextColor(30, 58, 138);
  doc.text(
    `${getTriwulanLabel(twFilter).toUpperCase()} — TAHUN ANGGARAN ${school.tahunAnggaran}`,
    pageWidth / 2,
    58,
    { align: 'center' }
  );

  doc.setDrawColor(148, 163, 184);
  doc.line(36, 66, pageWidth - 36, 66);

  const totalPagu = budgetItems.reduce((s, i) => s + i.jumlah, 0);
  const filteredOut = transactions
    .filter((t) => t.jenis === 'pengeluaran' && (twFilter === 'all' || t.triwulan === twFilter))
    .reduce((s, t) => s + t.nominal, 0);
  const filteredIn = transactions
    .filter((t) => t.jenis === 'penerimaan' && (twFilter === 'all' || t.triwulan === twFilter))
    .reduce((s, t) => s + t.nominal, 0);

  autoTable(doc, {
    startY: 76,
    margin: { left: 26, right: 26 },
    theme: 'plain',
    styles: { fontSize: 10, cellPadding: 2.5, textColor: [15, 23, 42] },
    columnStyles: {
      0: { cellWidth: 52, fontStyle: 'bold' },
      1: { cellWidth: 5 },
      2: { cellWidth: 100 },
    },
    body: [
      ['Nama Satuan Pendidikan', ':', school.namaSekolah],
      ['NPSN', ':', school.npsn],
      ['Alamat', ':', `${school.alamat}, ${school.kota}`],
      ['Nomor SK / NPHD', ':', school.nomorSkNphd],
      ['Kepala Sekolah / Madrasah', ':', school.kepalaSekolah],
      ['Bendahara Dana BOS', ':', school.bendaharaBos],
      ['Total Pagu Tahunan BOS', ':', formatRupiah(totalPagu)],
      ['Dana Diterima Periode Ini', ':', formatRupiah(filteredIn)],
      ['Realisasi Belanja Periode Ini', ':', formatRupiah(filteredOut)],
      ['Sisa Saldo Periode Ini', ':', formatRupiah(filteredIn - filteredOut)],
    ],
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sptjmY = ((doc as any).lastAutoTable?.finalY || 165) + 12;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('SURAT PERNYATAAN TANGGUNG JAWAB MUTLAK (SPTJM)', pageWidth / 2, sptjmY, {
    align: 'center',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  const sptjmParagraph = doc.splitTextToSize(
    `Saya yang bertanda tangan di bawah ini menyatakan bahwa seluruh penggunaan ${school.sumberDana} pada ${school.namaSekolah} periode ${getTriwulanLabel(twFilter)} sejumlah ${formatRupiah(filteredOut)} (${terbilangRupiah(filteredOut)}) telah dicatat dalam Buku Kas Umum, didukung bukti Kwitansi serta Daftar Penerimaan Honorarium yang sah dan lengkap sesuai ketentuan peraturan perundang-undangan.`,
    pageWidth - 52
  );
  doc.text(sptjmParagraph, 26, sptjmY + 8);

  drawSignatureBlock(doc, school, sptjmY + 26, getReportDateForFilter(school, twFilter), 8);

  doc.addPage('a4', 'landscape');
  appendRkasSection(doc, school, budgetItems);

  const monthlyLedgers = buildMonthlyBkuLedgers(transactions, school.tahunAnggaran, twFilter);
  const relevantExpenses = buildKwitansiVouchers(
    transactions,
    budgetItems,
    honorRecipients,
    honorReceiptMode
  ).filter((t) => twFilter === 'all' || t.triwulan === twFilter);

  const allHonorGroups = buildHonorGroups(
    budgetItems,
    honorRecipients,
    'all',
    twFilter,
    'all'
  );

  const renderedVoucherIds = new Set<string>();
  const renderedHonorKeys = new Set<string>();

  // Susunan berurutan per bulan: BKU Bulan X -> Kwitansi Bulan X -> Tanda Terima Honor Bulan X
  monthlyLedgers.forEach((month) => {
    doc.addPage('a4', 'landscape');
    renderSingleBkuMonthPage(doc, school, month);

    const monthVouchers = relevantExpenses.filter(
      (v) => v.tanggal.slice(0, 7) === month.yearMonth
    );
    if (monthVouchers.length > 0) {
      monthVouchers.forEach((v) => renderedVoucherIds.add(v.id));
      appendKwitansiPages(doc, school, monthVouchers, transactions, true);
    }

    const monthHonorGroups = allHonorGroups.filter((grp) => {
      const matchingTx = findMatchingExpenseForHonorGroup(grp, transactions);
      const honorBookMonth = matchingTx
        ? matchingTx.tanggal.slice(0, 7)
        : grp.bulan || '';
      return honorBookMonth === month.yearMonth;
    });
    if (monthHonorGroups.length > 0) {
      monthHonorGroups.forEach((grp) => {
        renderedHonorKeys.add(grp.key);
        doc.addPage('a4', 'landscape');
        renderSingleHonorGroupPage(doc, school, grp, transactions);
      });
    }
  });

  // Pengaman jika ada kwitansi atau daftar honor di luar rentang 12 bulan standar tahun anggaran
  const remainingVouchers = relevantExpenses.filter((v) => !renderedVoucherIds.has(v.id));
  if (remainingVouchers.length > 0) {
    appendKwitansiPages(doc, school, remainingVouchers, transactions, true);
  }

  const remainingHonors = allHonorGroups.filter((grp) => !renderedHonorKeys.has(grp.key));
  remainingHonors.forEach((grp) => {
    doc.addPage('a4', 'landscape');
    renderSingleHonorGroupPage(doc, school, grp, transactions);
  });

  const suffix = twFilter === 'all' ? 'Lengkap_TW1-4' : `TW${twFilter}`;
  doc.save(`Bundel_LPJ_BOS_${suffix}_${school.tahunAnggaran}.pdf`);
}
