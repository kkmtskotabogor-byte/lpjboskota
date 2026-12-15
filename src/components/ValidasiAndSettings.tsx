import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ImagePlus,
  Link2,
  RotateCcw,
  Save,
  Trash2,
  Wrench,
} from 'lucide-react';
import {
  LpjModuleKey,
  SchoolProfile,
  ValidationIssue,
  ValidationSeverity,
} from '../types/lpj';
import {
  formatTanggalIndo,
  getSaturdayAndMondayForSunday,
  isSundayIso,
} from '../utils/formatters';

interface ValidasiModuleProps {
  issues: ValidationIssue[];
  onApplyFix: (issue: ValidationIssue) => void;
  onNavigate: (mod: LpjModuleKey) => void;
}

export const ValidasiModule: React.FC<ValidasiModuleProps> = ({
  issues,
  onApplyFix,
  onNavigate,
}) => {
  const [filterSeverity, setFilterSeverity] = useState<'all' | ValidationSeverity>('all');

  const errors = issues.filter((i) => i.severity === 'error');
  const warnings = issues.filter((i) => i.severity === 'warning');
  const valids = issues.filter((i) => i.severity === 'valid');

  const visible =
    filterSeverity === 'all'
      ? issues
      : issues.filter((i) => i.severity === filterSeverity);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Validasi Data & Rekonsiliasi Otomatis LPJ
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Pemeriksaan silang otomatis antara Pagu Anggaran Excel, Distribusi Triwulan 1–4, Saldo Buku Kas Umum, Kelengkapan Kwitansi, dan Daftar Tanda Tangan Honorarium.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          {(
            [
              { id: 'all', label: `Semua (${issues.length})` },
              { id: 'error', label: `Selisih (${errors.length})` },
              { id: 'warning', label: `Catatan (${warnings.length})` },
              { id: 'valid', label: `Lolos (${valids.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterSeverity(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filterSeverity === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          <div>
            <div className="text-xs text-slate-500">Temuan Kritis / Selisih Angka</div>
            <div className="text-lg font-semibold font-mono tabular-nums text-slate-900">
              {errors.length} Temuan
            </div>
          </div>
        </div>
        <div className="p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          <div>
            <div className="text-xs text-slate-500">Peringatan Rumus / Sisa Pagu</div>
            <div className="text-lg font-semibold font-mono tabular-nums text-slate-900">
              {warnings.length} Catatan
            </div>
          </div>
        </div>
        <div className="p-4 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
          <div>
            <div className="text-xs text-slate-500">Indikator Kepatuhan LPJ Lolos</div>
            <div className="text-lg font-semibold font-mono tabular-nums text-emerald-800">
              {valids.length} Pemeriksaan
            </div>
          </div>
        </div>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
        {visible.map((issue) => (
          <div
            key={issue.id}
            className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3.5">
              {issue.severity === 'error' ? (
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              ) : issue.severity === 'warning' ? (
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              )}

              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-medium text-slate-700 capitalize">
                    Modul {issue.module.toUpperCase()}
                  </span>
                  {issue.triwulan && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Triwulan {issue.triwulan}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>
                    {issue.severity === 'error'
                      ? 'Wajib Diperbaiki'
                      : issue.severity === 'warning'
                      ? 'Perlu Ditinjau'
                      : 'Terverifikasi'}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900">{issue.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{issue.detail}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 pl-8 md:pl-0">
              {issue.fixAction && (
                <button
                  type="button"
                  onClick={() => onApplyFix(issue)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  {issue.fixAction.label}
                </button>
              )}
              {issue.secondaryFixAction && (
                <button
                  type="button"
                  onClick={() =>
                    onApplyFix({
                      ...issue,
                      fixAction: issue.secondaryFixAction,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-900 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  {issue.secondaryFixAction.label}
                </button>
              )}

              <button
                type="button"
                onClick={() => onNavigate(issue.module)}
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                Buka Modul
              </button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
};

interface PengaturanSekolahProps {
  school: SchoolProfile;
  onUpdateSchool: (next: SchoolProfile) => void;
  onResetAllDefault: () => void;
  roomWorkspaceId?: string;
  roomShareUrl?: string;
  publishedShareUrl?: string | null;
  isCloudConnected?: boolean;
  isCloudLoading?: boolean;
  cloudUserEmail?: string | null;
  cloudUserName?: string | null;
  onJoinRoomInput?: (input: string) => { ok: boolean; error?: string };
  onCreateNewRoom?: () => void;
  onSignInGoogle?: () => void;
  onSignOutGoogle?: () => void;
  onForcePushCloud?: () => void;
}

export const PengaturanSekolahModule: React.FC<PengaturanSekolahProps> = ({
  school,
  onUpdateSchool,
  onResetAllDefault,
  roomWorkspaceId,
  roomShareUrl,
  publishedShareUrl,
  isCloudConnected,
  isCloudLoading,
  cloudUserEmail,
  cloudUserName,
  onJoinRoomInput,
  onCreateNewRoom,
  onSignInGoogle,
  onSignOutGoogle,
  onForcePushCloud,
}) => {
  const [draft, setDraft] = useState<SchoolProfile>(school);
  const [savedNotice, setSavedNotice] = useState(false);
  const [sundayDisbError, setSundayDisbError] = useState<string | null>(null);
  const [logoStatus, setLogoStatus] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedPublishLink, setCopiedPublishLink] = useState(false);
  const [joinInput, setJoinInput] = useState('');
  const [joinFeedback, setJoinFeedback] = useState<string | null>(null);

  useEffect(() => {
    setDraft(school);
  }, [school]);

  const processLogoFile = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.onload = () => {
        const src = String(reader.result || '');
        const img = new Image();
        img.onerror = () => reject(new Error('Format gambar tidak didukung browser.'));
        img.onload = () => {
          const renderScaled = (maxDim: number, mime: 'image/png' | 'image/jpeg', quality?: number) => {
            const w = img.naturalWidth || 200;
            const h = img.naturalHeight || 200;
            const scale = Math.min(1, maxDim / Math.max(w, h));
            const outW = Math.max(1, Math.round(w * scale));
            const outH = Math.max(1, Math.round(h * scale));
            const canvas = document.createElement('canvas');
            canvas.width = outW;
            canvas.height = outH;
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Canvas tidak tersedia.');
            if (mime === 'image/jpeg') {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, outW, outH);
            }
            ctx.drawImage(img, 0, 0, outW, outH);
            return canvas.toDataURL(mime, quality);
          };

          try {
            let dataUrl = renderScaled(220, 'image/png');
            if (dataUrl.length > 160_000) {
              dataUrl = renderScaled(160, 'image/png');
            }
            if (dataUrl.length > 160_000) {
              dataUrl = renderScaled(220, 'image/jpeg', 0.85);
            }
            if (dataUrl.length > 190_000) {
              dataUrl = renderScaled(160, 'image/jpeg', 0.72);
            }
            if (dataUrl.length > 195_000) {
              reject(new Error('Ukuran logo terlalu besar setelah dikompres. Gunakan gambar lebih sederhana.'));
              return;
            }
            resolve(dataUrl);
          } catch (err) {
            reject(err instanceof Error ? err : new Error('Gagal memproses logo.'));
          }
        };
        img.src = src;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setLogoStatus({ type: 'error', text: 'Pilih file gambar (PNG, JPG, WebP, atau SVG).' });
      return;
    }

    setIsUploadingLogo(true);
    setLogoStatus(null);
    try {
      const processed = await processLogoFile(file);
      const nextProfile: SchoolProfile = { ...draft, logoSekolah: processed };
      setDraft(nextProfile);
      onUpdateSchool(nextProfile);
      setLogoStatus({
        type: 'ok',
        text: 'Logo sekolah tersimpan dan otomatis tampil di Kop Kwitansi serta Daftar Penerima Honor.',
      });
    } catch (err) {
      setLogoStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal mengunggah logo sekolah.',
      });
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleRemoveLogo = () => {
    const nextProfile: SchoolProfile = { ...draft };
    delete nextProfile.logoSekolah;
    setDraft(nextProfile);
    onUpdateSchool(nextProfile);
    setLogoStatus({ type: 'ok', text: 'Logo sekolah dihapus dari Kop dokumen.' });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const sundayDisb = (
      [
        { label: 'Dana Masuk TW 1', val: draft.tanggalPencairanTw1 },
        { label: 'Dana Masuk TW 2', val: draft.tanggalPencairanTw2 },
        { label: 'Dana Masuk TW 3', val: draft.tanggalPencairanTw3 },
        { label: 'Dana Masuk TW 4', val: draft.tanggalPencairanTw4 },
      ] as const
    ).find((f) => isSundayIso(f.val));
    if (sundayDisb) {
      setSundayDisbError(
        `${sundayDisb.label} (${formatTanggalIndo(sundayDisb.val)}) jatuh pada Hari Minggu. Pindahkan ke hari Sabtu atau Senin terlebih dahulu.`
      );
      return;
    }
    setSundayDisbError(null);
    onUpdateSchool(draft);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleCopyShareUrl = async () => {
    if (!roomShareUrl) return;
    try {
      await navigator.clipboard.writeText(roomShareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setJoinFeedback('Salin manual tautan di kotak di bawah ini.');
    }
  };

  const handleCopyPublishUrl = async () => {
    if (!publishedShareUrl) return;
    try {
      await navigator.clipboard.writeText(publishedShareUrl);
      setCopiedPublishLink(true);
      setTimeout(() => setCopiedPublishLink(false), 2500);
    } catch {
      setJoinFeedback('Salin manual tautan versi Publish di bawah ini.');
    }
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onJoinRoomInput) return;
    const res = onJoinRoomInput(joinInput);
    if (res.ok) {
      setJoinInput('');
      setJoinFeedback('Berhasil terhubung ke ruang perangkat lain secara real-time.');
      setTimeout(() => setJoinFeedback(null), 3500);
    } else {
      setJoinFeedback(res.error || 'Format tautan atau kode sinkronisasi tidak valid.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Identitas Satuan Pendidikan & Pejabat Penandatangan
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Data ini dicetak otomatis pada Kop Surat, SPTJM, Buku Kas Umum, Kwitansi BOS, dan Daftar Penerimaan Honorarium PDF.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetAllDefault}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors self-start whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Kembalikan ke Data Awal Excel
        </button>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-slate-900">
              Sinkronisasi Real-Time Lintas Perangkat (Tanpa Login Google)
            </h2>
            <p className="text-xs text-slate-600">
              Ruang data aktif:{' '}
              <span className="font-mono font-semibold text-slate-900">
                {roomWorkspaceId || '-'}
              </span>
              {isCloudConnected
                ? ' · Tersambung otomatis ke Firebase. Buka Tautan Sinkronisasi di HP, tablet, atau laptop lain agar tersinkron real-time.'
                : ' · Menunggu aktivasi koneksi Firebase.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {publishedShareUrl && (
              <button
                type="button"
                onClick={handleCopyPublishUrl}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
              >
                {copiedPublishLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedPublishLink ? 'Link Publish Tersalin' : 'Salin Link Versi Publish'}
              </button>
            )}
            {roomShareUrl && (
              <button
                type="button"
                onClick={handleCopyShareUrl}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  publishedShareUrl
                    ? 'text-slate-800 bg-white border border-slate-300 hover:bg-slate-50'
                    : 'text-white bg-blue-900 hover:bg-blue-800'
                }`}
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedLink ? 'Tautan Tersalin' : 'Salin Tautan Sinkron'}
              </button>
            )}
            {onForcePushCloud && isCloudConnected && (
              <button
                type="button"
                disabled={isCloudLoading}
                onClick={onForcePushCloud}
                className="px-3.5 py-2 text-xs font-medium text-blue-900 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                Kirim Ulang ke Cloud
              </button>
            )}
            {onCreateNewRoom && (
              <button
                type="button"
                onClick={onCreateNewRoom}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Buat Ruang Baru
              </button>
            )}
          </div>
        </div>

        {roomShareUrl && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
            <div className="space-y-2.5">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Tautan Langsung untuk Perangkat Lain (Tanpa Login)
                </label>
                <input
                  type="text"
                  readOnly
                  value={roomShareUrl}
                  onFocus={(e) => e.target.select()}
                  className="w-full px-3 py-2 text-[11px] font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-700"
                />
              </div>
              {publishedShareUrl && (
                <div>
                  <label className="block text-[11px] font-medium text-blue-900 mb-1">
                    Link Versi Publish dengan Data Ini (Buka di Tab/Domain Publish)
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={publishedShareUrl}
                    onFocus={(e) => e.target.select()}
                    className="w-full px-3 py-2 text-[11px] font-mono bg-blue-50/70 border border-blue-200 rounded-lg text-blue-950"
                  />
                </div>
              )}
            </div>

            {onJoinRoomInput && (
              <form onSubmit={handleJoinSubmit} className="space-y-1">
                <label className="block text-[11px] font-medium text-slate-600">
                  Gabung ke Ruang Data dari Perangkat Lain (Tempel Tautan Sinkron)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={joinInput}
                    onChange={(e) => setJoinInput(e.target.value)}
                    placeholder="Tempel tautan ?ws=...&key=... dari perangkat lain"
                    className="flex-1 px-3 py-2 text-[11px] font-mono border border-slate-300 rounded-lg"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium text-slate-900 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    Hubungkan
                  </button>
                </div>
                {joinFeedback && (
                  <p className="text-[11px] text-blue-900">{joinFeedback}</p>
                )}
              </form>
            )}
          </div>
        )}

        <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
          {cloudUserEmail ? (
            <>
              <span>
                Opsional: akun Google terhubung sebagai{' '}
                <span className="font-semibold text-slate-900">
                  {cloudUserName || cloudUserEmail}
                </span>{' '}
                (<span className="font-mono">{cloudUserEmail}</span>).
              </span>
              {onSignOutGoogle && (
                <button
                  type="button"
                  onClick={onSignOutGoogle}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 self-start"
                >
                  Putuskan Akun Google
                </button>
              )}
            </>
          ) : (
            <>
              <span>
                Opsional: ingin cadangan akun Google? Anda tetap bisa masuk tanpa memengaruhi sinkronisasi langsung.
              </span>
              {onSignInGoogle && (
                <button
                  type="button"
                  onClick={onSignInGoogle}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 self-start whitespace-nowrap"
                >
                  Masuk dengan Google (Opsional)
                </button>
              )}
            </>
          )}
        </div>
      </section>

      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
      >
        {/* Upload Logo Sekolah untuk Kop Kwitansi & Daftar Honor */}
        <div className="pb-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 shrink-0 rounded-lg border border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden p-1">
              {draft.logoSekolah ? (
                <img
                  src={draft.logoSekolah}
                  alt={`Logo ${draft.namaSekolah}`}
                  className="w-full h-full object-contain"
                />
              ) : (
                <ImagePlus className="w-6 h-6 text-slate-400" />
              )}
            </div>
            <div className="min-w-0 space-y-1">
              <div className="text-xs font-semibold text-slate-900">
                Logo Sekolah / Madrasah (Kop Kwitansi &amp; Daftar Penerima Honor)
              </div>
              <p className="text-[11px] text-slate-600">
                Unggah file PNG/JPG logo instansi. Logo otomatis disesuaikan ukurannya, disinkronkan ke cloud, dan dicetak di Kop Kwitansi BOS serta Kop Daftar Penerima Honorarium.
              </p>
              {logoStatus && (
                <p
                  className={`text-[11px] font-medium ${
                    logoStatus.type === 'error' ? 'text-red-700' : 'text-emerald-700'
                  }`}
                >
                  {logoStatus.text}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              ref={logoInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={(e) => void handleLogoFileChange(e)}
              className="hidden"
            />
            <button
              type="button"
              disabled={isUploadingLogo}
              onClick={() => logoInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              {isUploadingLogo
                ? 'Memproses...'
                : draft.logoSekolah
                ? 'Ganti Logo'
                : 'Upload Logo Sekolah'}
            </button>
            {draft.logoSekolah && (
              <button
                type="button"
                onClick={handleRemoveLogo}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus Logo
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama Sekolah / Madrasah
            </label>
            <input
              type="text"
              value={draft.namaSekolah}
              onChange={(e) => setDraft({ ...draft, namaSekolah: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">NPSN</label>
            <input
              type="text"
              value={draft.npsn}
              onChange={(e) => setDraft({ ...draft, npsn: e.target.value })}
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Tahun Anggaran
            </label>
            <input
              type="text"
              value={draft.tahunAnggaran}
              onChange={(e) => setDraft({ ...draft, tahunAnggaran: e.target.value })}
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              required
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Alamat Lengkap Satuan Pendidikan
            </label>
            <input
              type="text"
              value={draft.alamat}
              onChange={(e) => setDraft({ ...draft, alamat: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Kota / Kabupaten
            </label>
            <input
              type="text"
              value={draft.kota}
              onChange={(e) => setDraft({ ...draft, kota: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Sumber Dana BOS
            </label>
            <input
              type="text"
              value={draft.sumberDana}
              onChange={(e) => setDraft({ ...draft, sumberDana: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nomor SK Penetapan / NPHD BOS
            </label>
            <input
              type="text"
              value={draft.nomorSkNphd}
              onChange={(e) => setDraft({ ...draft, nomorSkNphd: e.target.value })}
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Status & Akreditasi
            </label>
            <input
              type="text"
              value={draft.statusSekolah}
              onChange={(e) => setDraft({ ...draft, statusSekolah: e.target.value })}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-900">
              Pejabat Penanggung Jawab (Kepala Sekolah / Madrasah)
            </h3>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Nama Lengkap & Gelar</label>
              <input
                type="text"
                value={draft.kepalaSekolah}
                onChange={(e) => setDraft({ ...draft, kepalaSekolah: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">NIP / NUPTK</label>
              <input
                type="text"
                value={draft.nipKepala}
                onChange={(e) => setDraft({ ...draft, nipKepala: e.target.value })}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-900">Bendahara Dana BOS</h3>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Nama Lengkap & Gelar</label>
              <input
                type="text"
                value={draft.bendaharaBos}
                onChange={(e) => setDraft({ ...draft, bendaharaBos: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">NIP / NUPTK</label>
              <input
                type="text"
                value={draft.nipBendahara}
                onChange={(e) => setDraft({ ...draft, nipBendahara: e.target.value })}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 space-y-4">
          <h3 className="text-xs font-semibold text-slate-900">
            Jadwal Pencairan Dana Masuk Rekening BOS (Untuk Aturan Rapel &amp; Lunas Bayar Kwitansi)
          </h3>
          {sundayDisbError && (
            <div className="bg-red-50 border border-red-300 rounded-lg px-3.5 py-2.5 text-xs text-red-900">
              {sundayDisbError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(
              [
                { key: 'tanggalPencairanTw1', label: 'Dana Masuk TW 1' },
                { key: 'tanggalPencairanTw2', label: 'Dana Masuk TW 2' },
                { key: 'tanggalPencairanTw3', label: 'Dana Masuk TW 3' },
                { key: 'tanggalPencairanTw4', label: 'Dana Masuk TW 4' },
              ] as const
            ).map((field) => {
              const val = draft[field.key];
              const isSun = isSundayIso(val);
              const pair = isSun ? getSaturdayAndMondayForSunday(val) : null;
              return (
                <div key={field.key} className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">
                    {field.label}
                  </label>
                  <input
                    type="date"
                    value={val}
                    onChange={(e) => {
                      setSundayDisbError(null);
                      setDraft({ ...draft, [field.key]: e.target.value });
                    }}
                    className={`w-full px-3 py-2 text-xs font-mono border rounded-lg ${
                      isSun ? 'border-red-500 bg-red-50 text-red-900' : 'border-slate-300'
                    }`}
                  />
                  {isSun && pair && (
                    <div className="bg-red-50 border border-red-200 rounded-md p-2 space-y-1 text-[10px] text-red-900">
                      <div className="font-semibold">Hari Minggu — pindah ke:</div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSundayDisbError(null);
                            setDraft({ ...draft, [field.key]: pair.saturday });
                          }}
                          className="px-2 py-1 font-semibold text-white bg-blue-900 rounded hover:bg-blue-800"
                        >
                          Sabtu ({pair.saturday.slice(8)}/{pair.saturday.slice(5, 7)})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSundayDisbError(null);
                            setDraft({ ...draft, [field.key]: pair.monday });
                          }}
                          className="px-2 py-1 font-semibold text-blue-900 bg-white border border-blue-300 rounded hover:bg-blue-50"
                        >
                          Senin ({pair.monday.slice(8)}/{pair.monday.slice(5, 7)})
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Tgl Tutup Buku TW 1
            </label>
            <input
              type="date"
              value={draft.tanggalLaporanTw1}
              onChange={(e) => setDraft({ ...draft, tanggalLaporanTw1: e.target.value })}
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Tgl Tutup Buku TW 2
            </label>
            <input
              type="date"
              value={draft.tanggalLaporanTw2}
              onChange={(e) => setDraft({ ...draft, tanggalLaporanTw2: e.target.value })}
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Tgl Tutup Buku TW 3
            </label>
            <input
              type="date"
              value={draft.tanggalLaporanTw3}
              onChange={(e) => setDraft({ ...draft, tanggalLaporanTw3: e.target.value })}
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Tgl Tutup Buku TW 4
            </label>
            <input
              type="date"
              value={draft.tanggalLaporanTw4}
              onChange={(e) => setDraft({ ...draft, tanggalLaporanTw4: e.target.value })}
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <div>
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                Pengaturan satuan pendidikan berhasil disimpan.
              </span>
            )}
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            Simpan Identitas Satuan Pendidikan
          </button>
        </div>
      </form>
    </div>
  );
};
