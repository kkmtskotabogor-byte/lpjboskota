import { type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BkuTransaction,
  BudgetItem,
  HonorRecipient,
  HonorStaffKategori,
  HonorStaffMember,
  SchoolProfile,
  Triwulan,
} from '../types/lpj';
import { INITIAL_SCHOOL_PROFILE } from '../data/initialLpjData';

export interface CloudWorkspaceData {
  school: SchoolProfile;
  budgetItems: BudgetItem[];
  transactions: BkuTransaction[];
  honorRecipients: HonorRecipient[];
  honorStaff: HonorStaffMember[];
}

export interface KnownCloudIds {
  budgetItemIds: Set<string>;
  transactionIds: Set<string>;
  honorRecipientIds: Set<string>;
  honorStaffIds: Set<string>;
}

export interface CloudRoomCredential {
  workspaceId: string;
  joinKey: string;
}

const ROOM_STORAGE_KEY = 'silpj_bos_cloud_room_v1';
const VALID_ID_RE = /^[a-zA-Z0-9_\-]+$/;
const VALID_KEY_RE = /^[a-zA-Z0-9_\-]{16,64}$/;
const DATE_RE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const MONTH_RE = /^[0-9]{4}-[0-9]{2}$/;

function randomToken(length: number): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

export function createNewRoomCredential(): CloudRoomCredential {
  return {
    workspaceId: `ws-${randomToken(10)}`,
    joinKey: randomToken(24),
  };
}

export function saveStoredRoomCredential(cred: CloudRoomCredential): void {
  try {
    localStorage.setItem(ROOM_STORAGE_KEY, JSON.stringify(cred));
  } catch {
    // Ignore storage issues
  }
}

export function parseRoomCredentialInput(input: string): CloudRoomCredential | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  try {
    const maybeUrl = trimmed.startsWith('http')
      ? new URL(trimmed)
      : trimmed.startsWith('?')
      ? new URL(`https://example.com/${trimmed}`)
      : trimmed.includes('ws=') && trimmed.includes('key=')
      ? new URL(`https://example.com/?${trimmed.replace(/^\?/, '')}`)
      : null;

    if (maybeUrl) {
      const ws = maybeUrl.searchParams.get('ws') || '';
      const key = maybeUrl.searchParams.get('key') || '';
      if (VALID_ID_RE.test(ws) && VALID_KEY_RE.test(key)) {
        return { workspaceId: ws, joinKey: key };
      }
    }
  } catch {
    // Fall through to colon/pipe separator parsing
  }

  const parts = trimmed.split(/[:|\s]+/).filter(Boolean);
  if (parts.length === 2 && VALID_ID_RE.test(parts[0]) && VALID_KEY_RE.test(parts[1])) {
    return { workspaceId: parts[0], joinKey: parts[1] };
  }

  return null;
}

export function loadOrInitRoomCredential(): CloudRoomCredential {
  try {
    const params = new URLSearchParams(window.location.search);
    const urlWs = params.get('ws') || '';
    const urlKey = params.get('key') || '';
    if (VALID_ID_RE.test(urlWs) && VALID_KEY_RE.test(urlKey)) {
      const cred = { workspaceId: urlWs, joinKey: urlKey };
      saveStoredRoomCredential(cred);
      return cred;
    }
  } catch {
    // Ignore URL errors
  }

  try {
    const raw = localStorage.getItem(ROOM_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CloudRoomCredential>;
      if (
        typeof parsed?.workspaceId === 'string' &&
        VALID_ID_RE.test(parsed.workspaceId) &&
        typeof parsed?.joinKey === 'string' &&
        VALID_KEY_RE.test(parsed.joinKey)
      ) {
        return { workspaceId: parsed.workspaceId, joinKey: parsed.joinKey };
      }
    }
  } catch {
    // Ignore JSON parse errors
  }

  const created = createNewRoomCredential();
  saveStoredRoomCredential(created);
  return created;
}

export function buildRoomShareUrl(cred: CloudRoomCredential): string {
  const url = new URL(window.location.href);
  url.searchParams.set('ws', cred.workspaceId);
  url.searchParams.set('key', cred.joinKey);
  return url.toString();
}

export function buildPublishedShareUrl(cred: CloudRoomCredential): string | null {
  try {
    const url = new URL(window.location.href);
    if (!url.hostname.startsWith('ais-dev-')) return null;
    url.hostname = url.hostname.replace(/^ais-dev-/, 'ais-pre-');
    url.searchParams.set('ws', cred.workspaceId);
    url.searchParams.set('key', cred.joinKey);
    return url.toString();
  } catch {
    return null;
  }
}

export function sanitizeDocId(raw: string, fallbackPrefix = 'doc'): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_\-]/g, '-')
    .slice(0, 128);
  if (cleaned.length > 0 && VALID_ID_RE.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Date.now()}`;
}

function clampStr(val: unknown, maxLen: number): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

function clampDate(val: unknown, fallback = ''): string {
  const s = clampStr(val, 20);
  return DATE_RE.test(s) ? s : fallback;
}

function clampMonth(val: unknown): string {
  const s = clampStr(val, 20);
  return MONTH_RE.test(s) ? s : '';
}

function clampNum(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return 0;
  return n;
}

function clampTriwulan(val: unknown): Triwulan {
  const n = Math.trunc(Number(val));
  if (n >= 1 && n <= 4) return n as Triwulan;
  return 1;
}

export function sanitizeSchoolProfile(school: SchoolProfile): SchoolProfile {
  const merged = { ...INITIAL_SCHOOL_PROFILE, ...school };
  const yearStr = clampStr(merged.tahunAnggaran, 20);
  const logoRaw = typeof merged.logoSekolah === 'string' ? merged.logoSekolah.trim() : '';
  const validLogo =
    logoRaw.length <= 200_000 &&
    /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(logoRaw)
      ? logoRaw
      : '';
  return {
    namaSekolah: clampStr(merged.namaSekolah, 200) || INITIAL_SCHOOL_PROFILE.namaSekolah,
    npsn: clampStr(merged.npsn, 50),
    statusSekolah: clampStr(merged.statusSekolah, 150),
    alamat: clampStr(merged.alamat, 300),
    kota: clampStr(merged.kota, 100),
    provinsi: clampStr(merged.provinsi, 100),
    tahunAnggaran: /^[0-9]{4}$/.test(yearStr) ? yearStr : '2026',
    sumberDana: clampStr(merged.sumberDana, 200),
    nomorSkNphd: clampStr(merged.nomorSkNphd, 150),
    kepalaSekolah: clampStr(merged.kepalaSekolah, 200),
    nipKepala: clampStr(merged.nipKepala, 100),
    bendaharaBos: clampStr(merged.bendaharaBos, 200),
    nipBendahara: clampStr(merged.nipBendahara, 100),
    tanggalLaporanTw1: clampDate(merged.tanggalLaporanTw1),
    tanggalLaporanTw2: clampDate(merged.tanggalLaporanTw2),
    tanggalLaporanTw3: clampDate(merged.tanggalLaporanTw3),
    tanggalLaporanTw4: clampDate(merged.tanggalLaporanTw4),
    tanggalPencairanTw1: clampDate(merged.tanggalPencairanTw1),
    tanggalPencairanTw2: clampDate(merged.tanggalPencairanTw2),
    tanggalPencairanTw3: clampDate(merged.tanggalPencairanTw3),
    tanggalPencairanTw4: clampDate(merged.tanggalPencairanTw4),
    ...(validLogo ? { logoSekolah: validLogo } : {}),
  };
}

function buildBudgetItemFields(item: BudgetItem) {
  return {
    categoryNo: clampStr(item.categoryNo, 20) || '1',
    categoryName: clampStr(item.categoryName, 200) || 'Umum',
    kodeRekening: clampStr(item.kodeRekening, 100),
    uraian: clampStr(item.uraian, 500) || 'Kegiatan BOS',
    jumlah: clampNum(item.jumlah),
    keterangan: clampStr(item.keterangan, 500),
    tw1: clampNum(item.tw1),
    tw2: clampNum(item.tw2),
    tw3: clampNum(item.tw3),
    tw4: clampNum(item.tw4),
  };
}

function buildTransactionFields(tx: BkuTransaction, isUpdate: boolean) {
  const base: Record<string, unknown> = {
    tanggal: clampDate(tx.tanggal, `${new Date().getFullYear()}-01-15`),
    triwulan: clampTriwulan(tx.triwulan),
    noBukti: clampStr(tx.noBukti, 100) || `BKU-${Date.now()}`,
    kodeRekening: clampStr(tx.kodeRekening, 100),
    uraian: clampStr(tx.uraian, 600) || 'Transaksi BOS',
    jenis: tx.jenis === 'penerimaan' ? 'penerimaan' : 'pengeluaran',
    nominal: clampNum(tx.nominal),
    penerima: clampStr(tx.penerima, 200),
    jabatanPenerima: clampStr(tx.jabatanPenerima, 200),
    rincianKwitansi: clampStr(tx.rincianKwitansi, 1000),
    pph21: clampNum(tx.pph21),
    ppn: clampNum(tx.ppn),
  };

  if (tx.budgetItemId) {
    base.budgetItemId = sanitizeDocId(tx.budgetItemId, 'item');
  } else if (isUpdate) {
    base.budgetItemId = deleteField();
  }

  const bulan = tx.bulanKewajiban ? clampMonth(tx.bulanKewajiban) : '';
  if (bulan) {
    base.bulanKewajiban = bulan;
  } else if (isUpdate) {
    base.bulanKewajiban = deleteField();
  }

  if (typeof tx.isRapel === 'boolean') {
    base.isRapel = tx.isRapel;
  } else if (isUpdate) {
    base.isRapel = deleteField();
  }

  if (
    tx.statusLunasBayar === 'auto' ||
    tx.statusLunasBayar === 'lunas_bayar' ||
    tx.statusLunasBayar === 'tanpa_lunas_bayar'
  ) {
    base.statusLunasBayar = tx.statusLunasBayar;
  } else if (isUpdate) {
    base.statusLunasBayar = deleteField();
  }

  return base;
}

function buildHonorFields(rec: HonorRecipient, isUpdate: boolean) {
  const base: Record<string, unknown> = {
    budgetItemId: sanitizeDocId(rec.budgetItemId, 'item'),
    triwulan: clampTriwulan(rec.triwulan),
    nama: clampStr(rec.nama, 200) || 'Penerima Honor',
    jabatan: clampStr(rec.jabatan, 200),
    golongan: clampStr(rec.golongan, 100),
    rincianVolume: clampStr(rec.rincianVolume, 200),
    satuanNominal: clampNum(rec.satuanNominal),
    jumlahVolume: clampNum(rec.jumlahVolume),
    jumlahBruto: clampNum(rec.jumlahBruto),
    tarifPphPercent: Math.min(100, clampNum(rec.tarifPphPercent)),
    pphNominal: clampNum(rec.pphNominal),
    jumlahNetto: clampNum(rec.jumlahNetto),
  };

  const bulan = rec.bulan ? clampMonth(rec.bulan) : '';
  if (bulan) {
    base.bulan = bulan;
  } else if (isUpdate) {
    base.bulan = deleteField();
  }

  return base;
}

function clampStaffKategori(val: unknown): HonorStaffKategori {
  if (val === 'pengelola' || val === 'ekstrakurikuler') return val;
  return 'guru';
}

function buildHonorStaffFields(staff: HonorStaffMember, isUpdate: boolean) {
  const base: Record<string, unknown> = {
    kategori: clampStaffKategori(staff.kategori),
    nama: clampStr(staff.nama, 200) || 'Guru / Penerima Honor',
    jabatan: clampStr(staff.jabatan, 200),
    golongan: clampStr(staff.golongan, 100),
    tarifPphPercent: Math.min(100, clampNum(staff.tarifPphPercent)),
    honorBulanan: clampNum(staff.honorBulanan),
    aktif: Boolean(staff.aktif),
  };

  if (staff.budgetItemId) {
    base.budgetItemId = sanitizeDocId(staff.budgetItemId, 'item');
  } else if (isUpdate) {
    base.budgetItemId = deleteField();
  }

  return base;
}

export async function upsertUserProfile(user: User): Promise<void> {
  if (user.isAnonymous || !user.emailVerified || !user.email) return;
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const payload = {
    displayName: clampStr(user.displayName || user.email || 'Bendahara BOS', 200),
    email: clampStr(user.email, 320),
    ...(user.photoURL ? { photoURL: clampStr(user.photoURL, 1000) } : {}),
  };

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const prev = snap.data();
      if (
        prev.displayName !== payload.displayName ||
        prev.email !== payload.email ||
        prev.photoURL !== payload.photoURL
      ) {
        await updateDoc(userRef, {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

async function commitBatchedOperations(
  ops: Array<(batch: ReturnType<typeof writeBatch>) => void>,
  contextPath: string
): Promise<void> {
  const CHUNK_SIZE = 400;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const chunk = ops.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    chunk.forEach((applyOp) => applyOp(batch));
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, contextPath);
    }
  }
}

export async function ensureCloudRoomInitialized(
  uid: string,
  cred: CloudRoomCredential,
  localSeedData: CloudWorkspaceData
): Promise<'loaded_existing' | 'seeded_new'> {
  const wsId = sanitizeDocId(cred.workspaceId, 'ws');
  const wsPath = `workspaces/${wsId}`;
  const wsRef = doc(db, 'workspaces', wsId);
  const memberPath = `workspaces/${wsId}/members/${uid}`;
  const memberRef = doc(db, 'workspaces', wsId, 'members', uid);

  let memberExists = false;
  try {
    const memberSnap = await getDoc(memberRef);
    memberExists = memberSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, memberPath);
  }

  const migrateLegacyHonorStaffIfNeeded = async () => {
    if (localSeedData.honorStaff.length === 0) return;
    try {
      const existingStaffSnap = await getDocs(
        query(collection(db, 'workspaces', wsId, 'honorStaff'), where('workspaceId', '==', wsId), limit(1))
      );
      if (!existingStaffSnap.empty) return;

      const existingHonorSnap = await getDocs(
        query(collection(db, 'workspaces', wsId, 'honorRecipients'), where('workspaceId', '==', wsId), limit(1))
      );
      if (existingHonorSnap.empty) return;

      const migrateOps: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
      localSeedData.honorStaff.forEach((st) => {
        const id = sanitizeDocId(st.id, 'staff');
        const ref = doc(db, 'workspaces', wsId, 'honorStaff', id);
        migrateOps.push((batch) =>
          batch.set(ref, {
            workspaceId: wsId,
            createdBy: uid,
            ...buildHonorStaffFields(st, false),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      });
      await commitBatchedOperations(migrateOps, `${wsPath}/honorStaff`);
    } catch {
      // Non-fatal migration check
    }
  };

  if (memberExists) {
    await migrateLegacyHonorStaffIfNeeded();
    return 'loaded_existing';
  }

  // Try joining an existing room as editor first; if parent doesn't exist, create the room.
  // Because non-members cannot `get` /workspaces/{wsId}, attempting member create when
  // workspace already exists succeeds directly when joinKey matches; otherwise create room.
  try {
    await setDoc(memberRef, {
      uid,
      role: 'editor',
      joinKey: cred.joinKey,
      createdAt: serverTimestamp(),
    });
    await migrateLegacyHonorStaffIfNeeded();
    return 'loaded_existing';
  } catch {
    // Workspace either doesn't exist yet or joinKey was incorrect for an existing room.
    // Check if we can create it as a brand-new room (or if joining failed due to wrong key).
    try {
      await setDoc(wsRef, {
        ownerId: uid,
        joinKey: cred.joinKey,
        school: sanitizeSchoolProfile(localSeedData.school),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (createErr) {
      handleFirestoreError(createErr, OperationType.CREATE, wsPath);
    }
  }

  try {
    await setDoc(memberRef, {
      uid,
      role: 'owner',
      joinKey: cred.joinKey,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, memberPath);
  }

  const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

  localSeedData.budgetItems.forEach((item) => {
    const id = sanitizeDocId(item.id, 'item');
    const ref = doc(db, 'workspaces', wsId, 'budgetItems', id);
    ops.push((batch) =>
      batch.set(ref, {
        workspaceId: wsId,
        createdBy: uid,
        ...buildBudgetItemFields(item),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  localSeedData.transactions.forEach((tx) => {
    const id = sanitizeDocId(tx.id, 'bku');
    const ref = doc(db, 'workspaces', wsId, 'transactions', id);
    ops.push((batch) =>
      batch.set(ref, {
        workspaceId: wsId,
        createdBy: uid,
        ...buildTransactionFields(tx, false),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  localSeedData.honorRecipients.forEach((rec) => {
    const id = sanitizeDocId(rec.id, 'hon');
    const ref = doc(db, 'workspaces', wsId, 'honorRecipients', id);
    ops.push((batch) =>
      batch.set(ref, {
        workspaceId: wsId,
        createdBy: uid,
        ...buildHonorFields(rec, false),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  localSeedData.honorStaff.forEach((st) => {
    const id = sanitizeDocId(st.id, 'staff');
    const ref = doc(db, 'workspaces', wsId, 'honorStaff', id);
    ops.push((batch) =>
      batch.set(ref, {
        workspaceId: wsId,
        createdBy: uid,
        ...buildHonorStaffFields(st, false),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  await commitBatchedOperations(ops, wsPath);
  return 'seeded_new';
}

export function subscribeWorkspaceRealtime(
  workspaceId: string,
  callbacks: {
    onFullSnapshot: (data: CloudWorkspaceData, knownIds: KnownCloudIds) => void;
    onError: (err: Error) => void;
  }
): Unsubscribe {
  const wsId = sanitizeDocId(workspaceId, 'ws');
  let latestSchool: SchoolProfile | null = null;
  let latestBudget: BudgetItem[] | null = null;
  let latestTxs: BkuTransaction[] | null = null;
  let latestHonor: HonorRecipient[] | null = null;
  let latestStaff: HonorStaffMember[] | null = null;

  const knownIds: KnownCloudIds = {
    budgetItemIds: new Set(),
    transactionIds: new Set(),
    honorRecipientIds: new Set(),
    honorStaffIds: new Set(),
  };

  const emitIfReady = () => {
    if (latestSchool && latestBudget && latestTxs && latestHonor && latestStaff) {
      callbacks.onFullSnapshot(
        {
          school: latestSchool,
          budgetItems: latestBudget,
          transactions: latestTxs,
          honorRecipients: latestHonor,
          honorStaff: latestStaff,
        },
        {
          budgetItemIds: new Set(knownIds.budgetItemIds),
          transactionIds: new Set(knownIds.transactionIds),
          honorRecipientIds: new Set(knownIds.honorRecipientIds),
          honorStaffIds: new Set(knownIds.honorStaffIds),
        }
      );
    }
  };

  const wsPath = `workspaces/${wsId}`;
  const unsubWs = onSnapshot(
    doc(db, 'workspaces', wsId),
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      if (data?.school) {
        latestSchool = sanitizeSchoolProfile(data.school as SchoolProfile);
        emitIfReady();
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, wsPath);
      } catch (wrapped) {
        callbacks.onError(wrapped as Error);
      }
    }
  );

  const budgetPath = `workspaces/${wsId}/budgetItems`;
  const unsubBudget = onSnapshot(
    query(collection(db, budgetPath), where('workspaceId', '==', wsId), limit(250)),
    (snap) => {
      const nextIds = new Set<string>();
      const items: BudgetItem[] = snap.docs.map((d) => {
        nextIds.add(d.id);
        const raw = d.data();
        return {
          id: d.id,
          categoryNo: String(raw.categoryNo ?? '1'),
          categoryName: String(raw.categoryName ?? ''),
          kodeRekening: String(raw.kodeRekening ?? ''),
          uraian: String(raw.uraian ?? ''),
          jumlah: Number(raw.jumlah ?? 0),
          keterangan: String(raw.keterangan ?? ''),
          tw1: Number(raw.tw1 ?? 0),
          tw2: Number(raw.tw2 ?? 0),
          tw3: Number(raw.tw3 ?? 0),
          tw4: Number(raw.tw4 ?? 0),
        };
      });
      items.sort((a, b) => {
        const c = a.categoryNo.localeCompare(b.categoryNo, undefined, { numeric: true });
        return c !== 0 ? c : a.id.localeCompare(b.id);
      });
      knownIds.budgetItemIds = nextIds;
      latestBudget = items;
      emitIfReady();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, budgetPath);
      } catch (wrapped) {
        callbacks.onError(wrapped as Error);
      }
    }
  );

  const txPath = `workspaces/${wsId}/transactions`;
  const unsubTx = onSnapshot(
    query(collection(db, txPath), where('workspaceId', '==', wsId), limit(500)),
    (snap) => {
      const nextIds = new Set<string>();
      const txs: BkuTransaction[] = snap.docs.map((d) => {
        nextIds.add(d.id);
        const raw = d.data();
        const tx: BkuTransaction = {
          id: d.id,
          tanggal: String(raw.tanggal ?? ''),
          triwulan: clampTriwulan(raw.triwulan),
          noBukti: String(raw.noBukti ?? ''),
          kodeRekening: String(raw.kodeRekening ?? ''),
          uraian: String(raw.uraian ?? ''),
          jenis: raw.jenis === 'penerimaan' ? 'penerimaan' : 'pengeluaran',
          nominal: Number(raw.nominal ?? 0),
          penerima: String(raw.penerima ?? ''),
          jabatanPenerima: String(raw.jabatanPenerima ?? ''),
          rincianKwitansi: String(raw.rincianKwitansi ?? ''),
          pph21: Number(raw.pph21 ?? 0),
          ppn: Number(raw.ppn ?? 0),
        };
        if (typeof raw.budgetItemId === 'string' && raw.budgetItemId) {
          tx.budgetItemId = raw.budgetItemId;
        }
        if (typeof raw.bulanKewajiban === 'string' && raw.bulanKewajiban) {
          tx.bulanKewajiban = raw.bulanKewajiban;
        }
        if (typeof raw.isRapel === 'boolean') {
          tx.isRapel = raw.isRapel;
        }
        if (
          raw.statusLunasBayar === 'auto' ||
          raw.statusLunasBayar === 'lunas_bayar' ||
          raw.statusLunasBayar === 'tanpa_lunas_bayar'
        ) {
          tx.statusLunasBayar = raw.statusLunasBayar;
        }
        return tx;
      });
      txs.sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.noBukti.localeCompare(b.noBukti));
      knownIds.transactionIds = nextIds;
      latestTxs = txs;
      emitIfReady();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, txPath);
      } catch (wrapped) {
        callbacks.onError(wrapped as Error);
      }
    }
  );

  const honorPath = `workspaces/${wsId}/honorRecipients`;
  const unsubHonor = onSnapshot(
    query(collection(db, honorPath), where('workspaceId', '==', wsId), limit(500)),
    (snap) => {
      const nextIds = new Set<string>();
      const list: HonorRecipient[] = snap.docs.map((d) => {
        nextIds.add(d.id);
        const raw = d.data();
        const hr: HonorRecipient = {
          id: d.id,
          budgetItemId: String(raw.budgetItemId ?? ''),
          triwulan: clampTriwulan(raw.triwulan),
          nama: String(raw.nama ?? ''),
          jabatan: String(raw.jabatan ?? ''),
          golongan: String(raw.golongan ?? ''),
          rincianVolume: String(raw.rincianVolume ?? ''),
          satuanNominal: Number(raw.satuanNominal ?? 0),
          jumlahVolume: Number(raw.jumlahVolume ?? 0),
          jumlahBruto: Number(raw.jumlahBruto ?? 0),
          tarifPphPercent: Number(raw.tarifPphPercent ?? 0),
          pphNominal: Number(raw.pphNominal ?? 0),
          jumlahNetto: Number(raw.jumlahNetto ?? 0),
        };
        if (typeof raw.bulan === 'string' && raw.bulan) {
          hr.bulan = raw.bulan;
        }
        return hr;
      });
      list.sort(
        (a, b) =>
          (a.bulan || '').localeCompare(b.bulan || '') ||
          a.triwulan - b.triwulan ||
          a.id.localeCompare(b.id)
      );
      knownIds.honorRecipientIds = nextIds;
      latestHonor = list;
      emitIfReady();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, honorPath);
      } catch (wrapped) {
        callbacks.onError(wrapped as Error);
      }
    }
  );

  const staffPath = `workspaces/${wsId}/honorStaff`;
  const unsubStaff = onSnapshot(
    query(collection(db, staffPath), where('workspaceId', '==', wsId), limit(250)),
    (snap) => {
      const nextIds = new Set<string>();
      const list: HonorStaffMember[] = snap.docs.map((d) => {
        nextIds.add(d.id);
        const raw = d.data();
        const st: HonorStaffMember = {
          id: d.id,
          kategori: clampStaffKategori(raw.kategori),
          nama: String(raw.nama ?? ''),
          jabatan: String(raw.jabatan ?? ''),
          golongan: String(raw.golongan ?? ''),
          tarifPphPercent: Number(raw.tarifPphPercent ?? 0),
          honorBulanan: Number(raw.honorBulanan ?? 0),
          aktif: raw.aktif !== false,
        };
        if (typeof raw.budgetItemId === 'string' && raw.budgetItemId) {
          st.budgetItemId = raw.budgetItemId;
        }
        return st;
      });
      const roleOrder: Record<HonorStaffKategori, number> = {
        guru: 1,
        pengelola: 2,
        ekstrakurikuler: 3,
      };
      list.sort(
        (a, b) =>
          roleOrder[a.kategori] - roleOrder[b.kategori] ||
          a.nama.localeCompare(b.nama) ||
          a.id.localeCompare(b.id)
      );
      knownIds.honorStaffIds = nextIds;
      latestStaff = list;
      emitIfReady();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, staffPath);
      } catch (wrapped) {
        callbacks.onError(wrapped as Error);
      }
    }
  );

  return () => {
    unsubWs();
    unsubBudget();
    unsubTx();
    unsubHonor();
    unsubStaff();
  };
}

export async function saveCloudSchoolProfile(
  workspaceId: string,
  school: SchoolProfile
): Promise<void> {
  const wsId = sanitizeDocId(workspaceId, 'ws');
  const wsPath = `workspaces/${wsId}`;
  try {
    await updateDoc(doc(db, 'workspaces', wsId), {
      school: sanitizeSchoolProfile(school),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, wsPath);
  }
}

export async function saveCloudTransaction(
  workspaceId: string,
  actorUid: string,
  tx: BkuTransaction,
  existsInCloud: boolean
): Promise<void> {
  const wsId = sanitizeDocId(workspaceId, 'ws');
  const id = sanitizeDocId(tx.id, 'bku');
  const path = `workspaces/${wsId}/transactions/${id}`;
  const ref = doc(db, 'workspaces', wsId, 'transactions', id);
  try {
    if (existsInCloud) {
      await updateDoc(ref, {
        ...buildTransactionFields(tx, true),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        workspaceId: wsId,
        createdBy: actorUid,
        ...buildTransactionFields(tx, false),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, existsInCloud ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCloudTransaction(
  workspaceId: string,
  txId: string
): Promise<void> {
  const wsId = sanitizeDocId(workspaceId, 'ws');
  const id = sanitizeDocId(txId, 'bku');
  const path = `workspaces/${wsId}/transactions/${id}`;
  try {
    await deleteDoc(doc(db, 'workspaces', wsId, 'transactions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCloudHonorRecipient(
  workspaceId: string,
  actorUid: string,
  rec: HonorRecipient,
  existsInCloud: boolean
): Promise<void> {
  const wsId = sanitizeDocId(workspaceId, 'ws');
  const id = sanitizeDocId(rec.id, 'hon');
  const path = `workspaces/${wsId}/honorRecipients/${id}`;
  const ref = doc(db, 'workspaces', wsId, 'honorRecipients', id);
  try {
    if (existsInCloud) {
      await updateDoc(ref, {
        ...buildHonorFields(rec, true),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        workspaceId: wsId,
        createdBy: actorUid,
        ...buildHonorFields(rec, false),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, existsInCloud ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCloudHonorRecipient(
  workspaceId: string,
  honorId: string
): Promise<void> {
  const wsId = sanitizeDocId(workspaceId, 'ws');
  const id = sanitizeDocId(honorId, 'hon');
  const path = `workspaces/${wsId}/honorRecipients/${id}`;
  try {
    await deleteDoc(doc(db, 'workspaces', wsId, 'honorRecipients', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCloudHonorStaffMember(
  workspaceId: string,
  actorUid: string,
  staff: HonorStaffMember,
  existsInCloud: boolean
): Promise<void> {
  const wsId = sanitizeDocId(workspaceId, 'ws');
  const id = sanitizeDocId(staff.id, 'staff');
  const path = `workspaces/${wsId}/honorStaff/${id}`;
  const ref = doc(db, 'workspaces', wsId, 'honorStaff', id);
  try {
    if (existsInCloud) {
      await updateDoc(ref, {
        ...buildHonorStaffFields(staff, true),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        workspaceId: wsId,
        createdBy: actorUid,
        ...buildHonorStaffFields(staff, false),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, existsInCloud ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCloudHonorStaffMember(
  workspaceId: string,
  staffId: string
): Promise<void> {
  const wsId = sanitizeDocId(workspaceId, 'ws');
  const id = sanitizeDocId(staffId, 'staff');
  const path = `workspaces/${wsId}/honorStaff/${id}`;
  try {
    await deleteDoc(doc(db, 'workspaces', wsId, 'honorStaff', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function stableJson(obj: unknown): string {
  return JSON.stringify(obj);
}

/**
 * Diffs the previous and next workspace states so only changed, added,
 * or deleted documents are written to Firestore (quota-efficient).
 */
export async function syncWorkspaceDiffToCloud(
  workspaceId: string,
  actorUid: string,
  prev: CloudWorkspaceData,
  next: CloudWorkspaceData,
  knownIds: KnownCloudIds,
  forceFull = false
): Promise<void> {
  const wsId = sanitizeDocId(workspaceId, 'ws');
  const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

  if (
    forceFull ||
    stableJson(sanitizeSchoolProfile(prev.school)) !== stableJson(sanitizeSchoolProfile(next.school))
  ) {
    const wsRef = doc(db, 'workspaces', wsId);
    ops.push((batch) =>
      batch.update(wsRef, {
        school: sanitizeSchoolProfile(next.school),
        updatedAt: serverTimestamp(),
      })
    );
  }

  // Diff budgetItems
  const prevBudgetMap = new Map(prev.budgetItems.map((i) => [sanitizeDocId(i.id, 'item'), i]));
  const nextBudgetIds = new Set<string>();
  next.budgetItems.forEach((item) => {
    const id = sanitizeDocId(item.id, 'item');
    nextBudgetIds.add(id);
    const prevItem = prevBudgetMap.get(id);
    const nextFields = buildBudgetItemFields(item);
    const existsInCloud = knownIds.budgetItemIds.has(id);
    if (!existsInCloud) {
      const ref = doc(db, 'workspaces', wsId, 'budgetItems', id);
      ops.push((batch) =>
        batch.set(ref, {
          workspaceId: wsId,
          createdBy: actorUid,
          ...nextFields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    } else if (
      forceFull ||
      !prevItem ||
      stableJson(buildBudgetItemFields(prevItem)) !== stableJson(nextFields)
    ) {
      const ref = doc(db, 'workspaces', wsId, 'budgetItems', id);
      ops.push((batch) =>
        batch.update(ref, {
          ...nextFields,
          updatedAt: serverTimestamp(),
        })
      );
    }
  });
  knownIds.budgetItemIds.forEach((id) => {
    if (!nextBudgetIds.has(id)) {
      const ref = doc(db, 'workspaces', wsId, 'budgetItems', id);
      ops.push((batch) => batch.delete(ref));
    }
  });

  // Diff transactions
  const prevTxMap = new Map(prev.transactions.map((t) => [sanitizeDocId(t.id, 'bku'), t]));
  const nextTxIds = new Set<string>();
  next.transactions.forEach((tx) => {
    const id = sanitizeDocId(tx.id, 'bku');
    nextTxIds.add(id);
    const prevTx = prevTxMap.get(id);
    const existsInCloud = knownIds.transactionIds.has(id);
    if (!existsInCloud) {
      const ref = doc(db, 'workspaces', wsId, 'transactions', id);
      ops.push((batch) =>
        batch.set(ref, {
          workspaceId: wsId,
          createdBy: actorUid,
          ...buildTransactionFields(tx, false),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    } else if (forceFull || !prevTx || stableJson(prevTx) !== stableJson(tx)) {
      const ref = doc(db, 'workspaces', wsId, 'transactions', id);
      ops.push((batch) =>
        batch.update(ref, {
          ...buildTransactionFields(tx, true),
          updatedAt: serverTimestamp(),
        })
      );
    }
  });
  knownIds.transactionIds.forEach((id) => {
    if (!nextTxIds.has(id)) {
      const ref = doc(db, 'workspaces', wsId, 'transactions', id);
      ops.push((batch) => batch.delete(ref));
    }
  });

  // Diff honorRecipients
  const prevHonorMap = new Map(prev.honorRecipients.map((h) => [sanitizeDocId(h.id, 'hon'), h]));
  const nextHonorIds = new Set<string>();
  next.honorRecipients.forEach((rec) => {
    const id = sanitizeDocId(rec.id, 'hon');
    nextHonorIds.add(id);
    const prevRec = prevHonorMap.get(id);
    const existsInCloud = knownIds.honorRecipientIds.has(id);
    if (!existsInCloud) {
      const ref = doc(db, 'workspaces', wsId, 'honorRecipients', id);
      ops.push((batch) =>
        batch.set(ref, {
          workspaceId: wsId,
          createdBy: actorUid,
          ...buildHonorFields(rec, false),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    } else if (forceFull || !prevRec || stableJson(prevRec) !== stableJson(rec)) {
      const ref = doc(db, 'workspaces', wsId, 'honorRecipients', id);
      ops.push((batch) =>
        batch.update(ref, {
          ...buildHonorFields(rec, true),
          updatedAt: serverTimestamp(),
        })
      );
    }
  });
  knownIds.honorRecipientIds.forEach((id) => {
    if (!nextHonorIds.has(id)) {
      const ref = doc(db, 'workspaces', wsId, 'honorRecipients', id);
      ops.push((batch) => batch.delete(ref));
    }
  });

  // Diff honorStaff
  const prevStaffMap = new Map(prev.honorStaff.map((s) => [sanitizeDocId(s.id, 'staff'), s]));
  const nextStaffIds = new Set<string>();
  next.honorStaff.forEach((st) => {
    const id = sanitizeDocId(st.id, 'staff');
    nextStaffIds.add(id);
    const prevSt = prevStaffMap.get(id);
    const existsInCloud = knownIds.honorStaffIds.has(id);
    if (!existsInCloud) {
      const ref = doc(db, 'workspaces', wsId, 'honorStaff', id);
      ops.push((batch) =>
        batch.set(ref, {
          workspaceId: wsId,
          createdBy: actorUid,
          ...buildHonorStaffFields(st, false),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    } else if (forceFull || !prevSt || stableJson(prevSt) !== stableJson(st)) {
      const ref = doc(db, 'workspaces', wsId, 'honorStaff', id);
      ops.push((batch) =>
        batch.update(ref, {
          ...buildHonorStaffFields(st, true),
          updatedAt: serverTimestamp(),
        })
      );
    }
  });
  knownIds.honorStaffIds.forEach((id) => {
    if (!nextStaffIds.has(id)) {
      const ref = doc(db, 'workspaces', wsId, 'honorStaff', id);
      ops.push((batch) => batch.delete(ref));
    }
  });

  if (ops.length === 0) return;
  await commitBatchedOperations(ops, `workspaces/${wsId}`);
}
