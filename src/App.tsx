import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  BookOpen,
  Building2,
  Check,
  ClipboardCheck,
  Cloud,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  LayoutDashboard,
  LogIn,
  Menu,
  Receipt,
  RefreshCw,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import {
  BkuTransaction,
  BudgetItem,
  HonorRecipient,
  HonorStaffMember,
  KwitansiHonorMode,
  LpjModuleKey,
  SchoolProfile,
  Triwulan,
  TriwulanFilter,
  ValidationIssue,
} from './types/lpj';
import {
  auth,
  FIREBASE_PROJECT_ID,
  signInAnonymouslyUser,
  signInWithGoogle,
  signOutUser,
} from './firebase';
import {
  buildPublishedShareUrl,
  buildRoomShareUrl,
  type CloudRoomCredential,
  createNewRoomCredential,
  deleteCloudHonorRecipient,
  deleteCloudHonorStaffMember,
  deleteCloudTransaction,
  ensureCloudRoomInitialized,
  type KnownCloudIds,
  loadOrInitRoomCredential,
  parseRoomCredentialInput,
  sanitizeDocId,
  saveCloudHonorRecipient,
  saveCloudHonorStaffMember,
  saveCloudSchoolProfile,
  saveCloudTransaction,
  saveStoredRoomCredential,
  subscribeWorkspaceRealtime,
  syncWorkspaceDiffToCloud,
  upsertUserProfile,
} from './services/firestoreSync';
import {
  generateBkuAndHonorFromBudget,
  INITIAL_BUDGET_ITEMS,
  INITIAL_GENERATED,
  INITIAL_HONOR_STAFF,
  INITIAL_SCHOOL_PROFILE,
  rescheduleTransactionsForDisbursement,
  syncHonorStaffToLpjRecords,
} from './data/initialLpjData';
import { runAutomaticValidation } from './utils/validationEngine';
import {
  exportBkuPdf,
  exportCompleteLpjBundlePdf,
  exportHonorPdf,
  exportKwitansiPdf,
  exportRkasPdf,
} from './utils/pdfExporter';
import { exportBudgetTemplateExcel } from './utils/excelService';
import {
  addDaysIso,
  avoidSundayForBku,
  formatBulanTahunIndo,
  formatRupiah,
  formatTanggalIndo,
  getDisbursementDateForTw,
  getSaturdayAndMondayForSunday,
  isSundayIso,
} from './utils/formatters';
import { RingkasanDashboard } from './components/RingkasanDashboard';
import { AnggaranModule } from './components/AnggaranModule';
import { BkuModule } from './components/BkuModule';
import { KwitansiModule } from './components/KwitansiModule';
import { HonorModule } from './components/HonorModule';
import { MasterGuruHonorModule } from './components/MasterGuruHonorModule';
import {
  PengaturanSekolahModule,
  ValidasiModule,
} from './components/ValidasiAndSettings';

import { buildKwitansiVouchers } from './utils/kwitansiBuilder';

const STORAGE_KEY = 'silpj_bos_workspace_v3';
const PREV_STORAGE_KEYS = ['silpj_bos_workspace_v2', 'silpj_bos_workspace_v1'];
const HONOR_MODE_STORAGE_KEY = 'silpj_bos_kwitansi_honor_mode_v1';

function loadHonorReceiptMode(): KwitansiHonorMode {
  try {
    const saved = localStorage.getItem(HONOR_MODE_STORAGE_KEY);
    if (saved === 'per_guru' || saved === 'kolektif') return saved;
  } catch {
    // Ignore storage read failure
  }
  return 'kolektif';
}

interface StoredWorkspace {
  school: SchoolProfile;
  budgetItems: BudgetItem[];
  transactions: BkuTransaction[];
  honorRecipients: HonorRecipient[];
  honorStaff: HonorStaffMember[];
}

function getDisbursementMap(school: SchoolProfile): Record<Triwulan, string> {
  return {
    1: school.tanggalPencairanTw1,
    2: school.tanggalPencairanTw2,
    3: school.tanggalPencairanTw3,
    4: school.tanggalPencairanTw4,
  };
}

function loadInitialWorkspace(): StoredWorkspace {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredWorkspace;
      if (parsed && Array.isArray(parsed.budgetItems) && parsed.school) {
        return {
          ...parsed,
          school: { ...INITIAL_SCHOOL_PROFILE, ...parsed.school },
          honorStaff:
            Array.isArray(parsed.honorStaff) && parsed.honorStaff.length > 0
              ? parsed.honorStaff
              : INITIAL_HONOR_STAFF,
        };
      }
    }

    for (const prevKey of PREV_STORAGE_KEYS) {
      const legacyRaw = localStorage.getItem(prevKey);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw) as StoredWorkspace;
        if (legacy && Array.isArray(legacy.budgetItems) && legacy.school) {
          const mergedSchool: SchoolProfile = {
            ...INITIAL_SCHOOL_PROFILE,
            ...legacy.school,
          };
          const regenerated = generateBkuAndHonorFromBudget(
            legacy.budgetItems,
            mergedSchool.tahunAnggaran,
            getDisbursementMap(mergedSchool),
            INITIAL_HONOR_STAFF
          );
          return {
            school: mergedSchool,
            budgetItems: legacy.budgetItems,
            transactions: regenerated.transactions,
            honorRecipients: regenerated.honorRecipients,
            honorStaff: INITIAL_HONOR_STAFF,
          };
        }
      }
    }
  } catch {
    // Fallback to default dataset
  }
  return {
    school: INITIAL_SCHOOL_PROFILE,
    budgetItems: INITIAL_BUDGET_ITEMS,
    transactions: INITIAL_GENERATED.transactions,
    honorRecipients: INITIAL_GENERATED.honorRecipients,
    honorStaff: INITIAL_HONOR_STAFF,
  };
}

const MODULE_LABELS: Record<LpjModuleKey, string> = {
  ringkasan: 'Ringkasan LPJ',
  anggaran: 'Anggaran & Excel',
  bku: 'Buku Kas Umum',
  kwitansi: 'Kwitansi BOS',
  honor: 'Daftar Honor',
  guru_honor: 'Master Guru & Honor',
  validasi: 'Validasi Otomatis',
  pengaturan: 'Identitas Sekolah',
};

export default function App() {
  const [workspace, setWorkspace] = useState<StoredWorkspace>(loadInitialWorkspace);
  const workspaceRef = useRef<StoredWorkspace>(workspace);
  const [activeModule, setActiveModule] = useState<LpjModuleKey>('ringkasan');
  const [twFilter, setTwFilter] = useState<TriwulanFilter>('all');
  const [honorReceiptMode, setHonorReceiptMode] =
    useState<KwitansiHonorMode>(loadHonorReceiptMode);
  const [selectedKwitansiTxId, setSelectedKwitansiTxId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  const [roomCred, setRoomCred] = useState<CloudRoomCredential>(loadOrInitRoomCredential);
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isCloudLoading, setIsCloudLoading] = useState(false);
  const [isCloudConnected, setIsCloudConnected] = useState(false);
  const [anonBlockedByConsole, setAnonBlockedByConsole] = useState(false);
  const [copiedSidebarLink, setCopiedSidebarLink] = useState(false);
  const [copiedPublishLink, setCopiedPublishLink] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [, setFatalError] = useState<Error | null>(null);

  const cloudReadyRef = useRef(false);
  const anonAttemptedRef = useRef(false);
  const knownCloudIdsRef = useRef<KnownCloudIds>({
    budgetItemIds: new Set(),
    transactionIds: new Set(),
    honorRecipientIds: new Set(),
    honorStaffIds: new Set(),
  });
  const syncQueueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    workspaceRef.current = workspace;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
    } catch {
      // Ignore storage quota issues
    }
  }, [workspace]);

  useEffect(() => {
    try {
      localStorage.setItem(HONOR_MODE_STORAGE_KEY, honorReceiptMode);
    } catch {
      // Ignore storage quota issues
    }
  }, [honorReceiptMode]);

  const tryAnonymousConnect = async () => {
    setAnonBlockedByConsole(false);
    try {
      await signInAnonymouslyUser();
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (
        code === 'auth/operation-not-allowed' ||
        code === 'auth/admin-restricted-operation'
      ) {
        setAnonBlockedByConsole(true);
      } else {
        setAuthNotice(
          err instanceof Error
            ? err.message
            : 'Gagal memulai sesi cloud otomatis.'
        );
      }
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (!user && !anonAttemptedRef.current) {
        anonAttemptedRef.current = true;
        void tryAnonymousConnect();
      }
    });
    return unsubscribe;
  }, []);

  const currentUid = authUser?.uid || null;
  const currentCanSync = Boolean(
    authUser && (authUser.isAnonymous || authUser.emailVerified)
  );
  const roomShareUrl = useMemo(() => buildRoomShareUrl(roomCred), [roomCred]);
  const publishedShareUrl = useMemo(() => buildPublishedShareUrl(roomCred), [roomCred]);

  useEffect(() => {
    if (!authReady || !currentUid || !currentCanSync || !authUser) {
      cloudReadyRef.current = false;
      setIsCloudConnected(false);
      setIsCloudLoading(false);
      return;
    }

    let cancelled = false;
    let unsubRealtime: (() => void) | null = null;
    setIsCloudLoading(true);
    setAuthNotice(null);

    const bootstrapAndSubscribe = async () => {
      try {
        if (!authUser.isAnonymous && authUser.emailVerified) {
          await upsertUserProfile(authUser);
          if (cancelled) return;
        }

        await ensureCloudRoomInitialized(
          currentUid,
          roomCred,
          workspaceRef.current
        );
        if (cancelled) return;

        unsubRealtime = subscribeWorkspaceRealtime(roomCred.workspaceId, {
          onFullSnapshot: (cloudData, knownIds) => {
            if (cancelled) return;
            knownCloudIdsRef.current = knownIds;
            cloudReadyRef.current = true;
            setIsCloudConnected(true);
            workspaceRef.current = cloudData;
            setWorkspace(cloudData);
            setIsCloudLoading(false);
          },
          onError: (err) => {
            if (cancelled) return;
            setIsCloudLoading(false);
            setIsCloudConnected(false);
            setFatalError(() => {
              throw err;
            });
          },
        });
      } catch (err) {
        if (cancelled) return;
        setIsCloudLoading(false);
        setIsCloudConnected(false);
        const errorObj = err instanceof Error ? err : new Error(String(err));
        setFatalError(() => {
          throw errorObj;
        });
      }
    };

    void bootstrapAndSubscribe();

    return () => {
      cancelled = true;
      cloudReadyRef.current = false;
      setIsCloudConnected(false);
      if (unsubRealtime) {
        unsubRealtime();
      }
    };
  }, [authReady, currentUid, currentCanSync, roomCred.workspaceId, roomCred.joinKey]);

  const enqueueCloudTask = (
    task: (workspaceId: string, uid: string) => Promise<void>
  ) => {
    if (!currentUid || !currentCanSync || !cloudReadyRef.current) return;
    const uid = currentUid;
    const wsId = roomCred.workspaceId;
    syncQueueRef.current = syncQueueRef.current
      .then(() => task(wsId, uid))
      .catch((err) => {
        const errorObj = err instanceof Error ? err : new Error(String(err));
        setFatalError(() => {
          throw errorObj;
        });
      });
  };

  const handleSignInGoogle = async () => {
    setAuthNotice(null);
    try {
      await signInWithGoogle();
      setAnonBlockedByConsole(false);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      setAuthNotice(
        err instanceof Error ? err.message : 'Gagal masuk dengan akun Google. Silakan coba kembali.'
      );
    }
  };

  const handleSignOutGoogle = async () => {
    cloudReadyRef.current = false;
    anonAttemptedRef.current = false;
    await signOutUser();
  };

  const handleForcePushLocalToCloud = () => {
    if (!currentUid || !currentCanSync) return;
    const snapshot = workspaceRef.current;
    enqueueCloudTask(async (wsId, uid) => {
      setIsCloudLoading(true);
      try {
        await syncWorkspaceDiffToCloud(
          wsId,
          uid,
          snapshot,
          snapshot,
          knownCloudIdsRef.current,
          true
        );
        setAuthNotice('Seluruh data perangkat ini berhasil disinkronkan ulang ke cloud.');
        setTimeout(() => setAuthNotice(null), 3500);
      } finally {
        setIsCloudLoading(false);
      }
    });
  };

  const handleJoinRoomInput = (input: string): { ok: boolean; error?: string } => {
    const parsed = parseRoomCredentialInput(input);
    if (!parsed) {
      return {
        ok: false,
        error: 'Tautan tidak dikenali. Tempel tautan lengkap (?ws=...&key=...) dari perangkat pertama.',
      };
    }
    saveStoredRoomCredential(parsed);
    setRoomCred(parsed);
    return { ok: true };
  };

  const handleCreateNewRoom = () => {
    const fresh = createNewRoomCredential();
    saveStoredRoomCredential(fresh);
    setRoomCred(fresh);
  };

  const handleCopySidebarShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(roomShareUrl);
      setCopiedSidebarLink(true);
      setTimeout(() => setCopiedSidebarLink(false), 2500);
    } catch {
      setActiveModule('pengaturan');
    }
  };

  const handleCopyPublishShareUrl = async () => {
    if (!publishedShareUrl) return;
    try {
      await navigator.clipboard.writeText(publishedShareUrl);
      setCopiedPublishLink(true);
      setTimeout(() => setCopiedPublishLink(false), 2500);
    } catch {
      setActiveModule('pengaturan');
    }
  };

  const validationIssues = useMemo(
    () =>
      runAutomaticValidation(
        workspace.budgetItems,
        workspace.transactions,
        workspace.honorRecipients,
        workspace.school
      ),
    [
      workspace.budgetItems,
      workspace.transactions,
      workspace.honorRecipients,
      workspace.school,
    ]
  );

  const errorCount = validationIssues.filter((v) => v.severity === 'error').length;
  const warningCount = validationIssues.filter((v) => v.severity === 'warning').length;

  const commitWorkspaceChange = (
    computeNext: (prev: StoredWorkspace) => StoredWorkspace,
    cloudOp?: (
      workspaceId: string,
      uid: string,
      prev: StoredWorkspace,
      next: StoredWorkspace
    ) => Promise<void>
  ) => {
    const prev = workspaceRef.current;
    const next = computeNext(prev);
    workspaceRef.current = next;
    setWorkspace(next);
    if (cloudOp) {
      enqueueCloudTask((wsId, uid) => cloudOp(wsId, uid, prev, next));
    }
  };

  const handleUpdateBudgetItems = (
    items: BudgetItem[],
    autoSyncBkuAndHonor = false
  ) => {
    commitWorkspaceChange(
      (prev) => {
        if (autoSyncBkuAndHonor) {
          const regenerated = generateBkuAndHonorFromBudget(
            items,
            prev.school.tahunAnggaran,
            getDisbursementMap(prev.school),
            prev.honorStaff
          );
          return {
            ...prev,
            budgetItems: items,
            transactions: regenerated.transactions,
            honorRecipients: regenerated.honorRecipients,
          };
        }
        return {
          ...prev,
          budgetItems: items,
        };
      },
      (wsId, uid, prev, next) =>
        syncWorkspaceDiffToCloud(wsId, uid, prev, next, knownCloudIdsRef.current)
    );
  };

  const handleUpdateDisbursementDatesAndResync = (
    nextSchool: SchoolProfile,
    targetTws?: Triwulan[]
  ) => {
    const sanitizedSchool: SchoolProfile = {
      ...nextSchool,
      tanggalPencairanTw1: avoidSundayForBku(nextSchool.tanggalPencairanTw1, {
        preferDirection: 'monday',
      }),
      tanggalPencairanTw2: avoidSundayForBku(nextSchool.tanggalPencairanTw2, {
        preferDirection: 'monday',
      }),
      tanggalPencairanTw3: avoidSundayForBku(nextSchool.tanggalPencairanTw3, {
        preferDirection: 'monday',
      }),
      tanggalPencairanTw4: avoidSundayForBku(nextSchool.tanggalPencairanTw4, {
        preferDirection: 'monday',
      }),
    };

    commitWorkspaceChange(
      (prev) => {
        const changedTws =
          targetTws && targetTws.length > 0
            ? targetTws
            : ([1, 2, 3, 4] as Triwulan[]).filter(
                (tw) =>
                  prev.school[`tanggalPencairanTw${tw}`] !==
                  sanitizedSchool[`tanggalPencairanTw${tw}`]
              );
        const effectiveTws =
          changedTws.length > 0 ? changedTws : ([1, 2, 3, 4] as Triwulan[]);
        const rescheduled = rescheduleTransactionsForDisbursement(
          prev.transactions,
          prev.budgetItems,
          sanitizedSchool,
          prev.honorRecipients,
          effectiveTws
        );
        return {
          ...prev,
          school: sanitizedSchool,
          transactions: rescheduled.transactions,
          honorRecipients: rescheduled.honorRecipients,
        };
      },
      (wsId, uid, prev, next) =>
        syncWorkspaceDiffToCloud(wsId, uid, prev, next, knownCloudIdsRef.current)
    );
  };

  const handleRequestSyncAll = () => {
    setConfirmModal({
      title: 'Sinkronkan Ulang BKU, Kwitansi & Daftar Honor?',
      description:
        'Tindakan ini akan menyusun ulang transaksi Buku Kas Umum, Kwitansi, dan Daftar Penerimaan Honorarium agar 100% sesuai dengan tabel Anggaran BOS Triwulan 1–4, Master Nama Guru/Pengelola/Ekskul, dan jadwal pencairan dana masuk saat ini.',
      confirmLabel: 'Ya, Sinkronkan Sekarang',
      onConfirm: () => {
        commitWorkspaceChange(
          (prev) => {
            const regenerated = generateBkuAndHonorFromBudget(
              prev.budgetItems,
              prev.school.tahunAnggaran,
              getDisbursementMap(prev.school),
              prev.honorStaff
            );
            return {
              ...prev,
              transactions: regenerated.transactions,
              honorRecipients: regenerated.honorRecipients,
            };
          },
          (wsId, uid, prev, next) =>
            syncWorkspaceDiffToCloud(wsId, uid, prev, next, knownCloudIdsRef.current)
        );
        setConfirmModal(null);
      },
    });
  };

  const handleResetDefault = () => {
    setConfirmModal({
      title: 'Kembalikan ke Data Awal Excel?',
      description:
        'Seluruh perubahan pada Anggaran, Buku Kas Umum, Kwitansi, Master Guru, dan Daftar Penerimaan Honor akan dikembalikan sesuai data awal (Total Pagu Rp 113.250.000).',
      confirmLabel: 'Kembalikan Data Awal',
      onConfirm: () => {
        commitWorkspaceChange(
          () => {
            const fresh = generateBkuAndHonorFromBudget(
              INITIAL_BUDGET_ITEMS,
              INITIAL_SCHOOL_PROFILE.tahunAnggaran,
              getDisbursementMap(INITIAL_SCHOOL_PROFILE),
              INITIAL_HONOR_STAFF
            );
            return {
              school: INITIAL_SCHOOL_PROFILE,
              budgetItems: INITIAL_BUDGET_ITEMS,
              transactions: fresh.transactions,
              honorRecipients: fresh.honorRecipients,
              honorStaff: INITIAL_HONOR_STAFF,
            };
          },
          (wsId, uid, prev, next) =>
            syncWorkspaceDiffToCloud(wsId, uid, prev, next, knownCloudIdsRef.current)
        );
        setConfirmModal(null);
      },
    });
  };

  const handleSaveTransaction = (tx: BkuTransaction) => {
    if (isSundayIso(tx.tanggal)) {
      return;
    }
    const isIncomeResync =
      tx.jenis === 'penerimaan' && /^\d{4}-\d{2}-\d{2}$/.test(tx.tanggal);
    commitWorkspaceChange(
      (prev) => {
        const exists = prev.transactions.some((t) => t.id === tx.id);
        const nextTx = exists
          ? prev.transactions.map((t) => (t.id === tx.id ? tx : t))
          : [...prev.transactions, tx];

        if (isIncomeResync) {
          const twKey = `tanggalPencairanTw${tx.triwulan}` as
            | 'tanggalPencairanTw1'
            | 'tanggalPencairanTw2'
            | 'tanggalPencairanTw3'
            | 'tanggalPencairanTw4';
          const nextSchool: SchoolProfile = {
            ...prev.school,
            [twKey]: tx.tanggal,
          };
          const rescheduled = rescheduleTransactionsForDisbursement(
            nextTx,
            prev.budgetItems,
            nextSchool,
            prev.honorRecipients,
            [tx.triwulan]
          );
          return {
            ...prev,
            school: nextSchool,
            transactions: rescheduled.transactions,
            honorRecipients: rescheduled.honorRecipients,
          };
        }

        return {
          ...prev,
          transactions: nextTx,
        };
      },
      async (wsId, uid, prev, next) => {
        if (isIncomeResync) {
          await syncWorkspaceDiffToCloud(wsId, uid, prev, next, knownCloudIdsRef.current);
        } else {
          const docId = sanitizeDocId(tx.id, 'bku');
          const existsInCloud = knownCloudIdsRef.current.transactionIds.has(docId);
          await saveCloudTransaction(wsId, uid, tx, existsInCloud);
          knownCloudIdsRef.current.transactionIds.add(docId);
        }
      }
    );
  };

  const handleMoveSundayTransactions = (
    target: 'saturday' | 'monday',
    txIds?: string[]
  ) => {
    const idFilter = txIds ? new Set(txIds) : null;
    commitWorkspaceChange(
      (prev) => {
        let nextSchool = { ...prev.school };
        const affectedIncomeTws = new Set<Triwulan>();
        let movedAny = false;

        const movedTransactions = prev.transactions.map((tx) => {
          if (idFilter && !idFilter.has(tx.id)) return tx;
          if (!isSundayIso(tx.tanggal)) return tx;
          movedAny = true;
          const { saturday, monday } = getSaturdayAndMondayForSunday(tx.tanggal);
          const nextDate = target === 'saturday' ? saturday : monday;

          if (tx.jenis === 'penerimaan') {
            affectedIncomeTws.add(tx.triwulan);
            const twKey = `tanggalPencairanTw${tx.triwulan}` as
              | 'tanggalPencairanTw1'
              | 'tanggalPencairanTw2'
              | 'tanggalPencairanTw3'
              | 'tanggalPencairanTw4';
            nextSchool = {
              ...nextSchool,
              [twKey]: nextDate,
            };
          }

          return {
            ...tx,
            tanggal: nextDate,
          };
        });

        if (!movedAny) return prev;

        if (affectedIncomeTws.size > 0) {
          const rescheduled = rescheduleTransactionsForDisbursement(
            movedTransactions,
            prev.budgetItems,
            nextSchool,
            prev.honorRecipients,
            Array.from(affectedIncomeTws)
          );
          return {
            ...prev,
            school: nextSchool,
            transactions: rescheduled.transactions,
            honorRecipients: rescheduled.honorRecipients,
          };
        }

        return {
          ...prev,
          school: nextSchool,
          transactions: movedTransactions,
        };
      },
      (wsId, uid, prev, next) =>
        syncWorkspaceDiffToCloud(wsId, uid, prev, next, knownCloudIdsRef.current)
    );
  };

  const handleDeleteTransaction = (id: string) => {
    commitWorkspaceChange(
      (prev) => ({
        ...prev,
        transactions: prev.transactions.filter((t) => t.id !== id),
      }),
      async (wsId) => {
        const docId = sanitizeDocId(id, 'bku');
        await deleteCloudTransaction(wsId, docId);
        knownCloudIdsRef.current.transactionIds.delete(docId);
      }
    );
  };

  const handleSaveHonorRecipient = (rec: HonorRecipient) => {
    commitWorkspaceChange(
      (prev) => {
        const exists = prev.honorRecipients.some((h) => h.id === rec.id);
        const nextHonor = exists
          ? prev.honorRecipients.map((h) => (h.id === rec.id ? rec : h))
          : [...prev.honorRecipients, rec];
        return {
          ...prev,
          honorRecipients: nextHonor,
        };
      },
      async (wsId, uid) => {
        const docId = sanitizeDocId(rec.id, 'hon');
        const existsInCloud = knownCloudIdsRef.current.honorRecipientIds.has(docId);
        await saveCloudHonorRecipient(wsId, uid, rec, existsInCloud);
        knownCloudIdsRef.current.honorRecipientIds.add(docId);
      }
    );
  };

  const handleDeleteHonorRecipient = (id: string) => {
    commitWorkspaceChange(
      (prev) => ({
        ...prev,
        honorRecipients: prev.honorRecipients.filter((h) => h.id !== id),
      }),
      async (wsId) => {
        const docId = sanitizeDocId(id, 'hon');
        await deleteCloudHonorRecipient(wsId, docId);
        knownCloudIdsRef.current.honorRecipientIds.delete(docId);
      }
    );
  };

  const handleSaveHonorStaff = (staff: HonorStaffMember, autoApplyToLpj: boolean) => {
    commitWorkspaceChange(
      (prev) => {
        const exists = prev.honorStaff.some((s) => s.id === staff.id);
        const nextStaff = exists
          ? prev.honorStaff.map((s) => (s.id === staff.id ? staff : s))
          : [...prev.honorStaff, staff];

        if (!autoApplyToLpj) {
          return { ...prev, honorStaff: nextStaff };
        }

        const synced = syncHonorStaffToLpjRecords({
          budgetItems: prev.budgetItems,
          transactions: prev.transactions,
          school: prev.school,
          staffList: nextStaff,
          nominalMode: 'proportional',
        });

        return {
          ...prev,
          honorStaff: nextStaff,
          transactions: synced.transactions,
          honorRecipients: synced.honorRecipients,
        };
      },
      async (wsId, uid, prev, next) => {
        if (autoApplyToLpj) {
          await syncWorkspaceDiffToCloud(wsId, uid, prev, next, knownCloudIdsRef.current);
        } else {
          const docId = sanitizeDocId(staff.id, 'staff');
          const existsInCloud = knownCloudIdsRef.current.honorStaffIds.has(docId);
          await saveCloudHonorStaffMember(wsId, uid, staff, existsInCloud);
          knownCloudIdsRef.current.honorStaffIds.add(docId);
        }
      }
    );
  };

  const handleDeleteHonorStaff = (staffId: string, autoApplyToLpj: boolean) => {
    commitWorkspaceChange(
      (prev) => {
        const nextStaff = prev.honorStaff.filter((s) => s.id !== staffId);
        if (!autoApplyToLpj) {
          return { ...prev, honorStaff: nextStaff };
        }
        const synced = syncHonorStaffToLpjRecords({
          budgetItems: prev.budgetItems,
          transactions: prev.transactions,
          school: prev.school,
          staffList: nextStaff,
          nominalMode: 'proportional',
        });
        return {
          ...prev,
          honorStaff: nextStaff,
          transactions: synced.transactions,
          honorRecipients: synced.honorRecipients,
        };
      },
      async (wsId, uid, prev, next) => {
        if (autoApplyToLpj) {
          await syncWorkspaceDiffToCloud(wsId, uid, prev, next, knownCloudIdsRef.current);
        } else {
          const docId = sanitizeDocId(staffId, 'staff');
          await deleteCloudHonorStaffMember(wsId, docId);
          knownCloudIdsRef.current.honorStaffIds.delete(docId);
        }
      }
    );
  };

  const handleApplyHonorStaffToLpj = (mode: 'proportional' | 'nominal_master') => {
    commitWorkspaceChange(
      (prev) => {
        const synced = syncHonorStaffToLpjRecords({
          budgetItems: prev.budgetItems,
          transactions: prev.transactions,
          school: prev.school,
          staffList: prev.honorStaff,
          nominalMode: mode,
        });
        return {
          ...prev,
          transactions: synced.transactions,
          honorRecipients: synced.honorRecipients,
        };
      },
      (wsId, uid, prev, next) =>
        syncWorkspaceDiffToCloud(wsId, uid, prev, next, knownCloudIdsRef.current)
    );
  };

  const handleApplyValidationFix = (issue: ValidationIssue) => {
    if (!issue.fixAction) return;
    const { type, payloadId } = issue.fixAction;

    if (type === 'sync_jumlah_to_tw') {
      commitWorkspaceChange(
        (prev) => ({
          ...prev,
          budgetItems: prev.budgetItems.map((b) =>
            b.id === payloadId
              ? { ...b, jumlah: b.tw1 + b.tw2 + b.tw3 + b.tw4 }
              : b
          ),
        }),
        (wsId, uid, prev, next) =>
          syncWorkspaceDiffToCloud(wsId, uid, prev, next, knownCloudIdsRef.current)
      );
    } else if (type === 'fix_keterangan_ekskul') {
      commitWorkspaceChange(
        (prev) => ({
          ...prev,
          budgetItems: prev.budgetItems.map((b) => {
            if (b.id !== payloadId) return b;
            const monthly = Math.round(b.jumlah / 12);
            return {
              ...b,
              keterangan: `${formatRupiah(monthly)} x 12 Bulan`,
            };
          }),
        }),
        (wsId, uid, prev, next) =>
          syncWorkspaceDiffToCloud(wsId, uid, prev, next, knownCloudIdsRef.current)
      );
    } else if (type === 'remove_zero_item') {
      commitWorkspaceChange(
        (prev) => ({
          ...prev,
          budgetItems: prev.budgetItems.filter((b) => b.id !== payloadId),
        }),
        (wsId, uid, prev, next) =>
          syncWorkspaceDiffToCloud(wsId, uid, prev, next, knownCloudIdsRef.current)
      );
    } else if (type === 'sync_bku_from_item') {
      const [itemId, twStr] = payloadId.split('|');
      const tw = Number(twStr) as Triwulan;
      const item = workspaceRef.current.budgetItems.find((b) => b.id === itemId);
      if (!item) return;
      const targetNominal = item[`tw${tw}` as 'tw1' | 'tw2' | 'tw3' | 'tw4'];
      const regeneratedSingle = generateBkuAndHonorFromBudget(
        [item],
        workspaceRef.current.school.tahunAnggaran,
        getDisbursementMap(workspaceRef.current.school),
        workspaceRef.current.honorStaff
      );
      const replacementTxs = regeneratedSingle.transactions.filter(
        (t) => t.jenis === 'pengeluaran' && t.triwulan === tw
      );

      commitWorkspaceChange(
        (prev) => {
          const filteredOut = prev.transactions.filter(
            (t) => !(t.jenis === 'pengeluaran' && t.budgetItemId === itemId && t.triwulan === tw)
          );
          if (targetNominal > 0 && replacementTxs.length > 0) {
            filteredOut.push(...replacementTxs);
          }
          return { ...prev, transactions: filteredOut };
        },
        (wsId, uid, prev, next) =>
          syncWorkspaceDiffToCloud(wsId, uid, prev, next, knownCloudIdsRef.current)
      );
    } else if (type === 'sync_honor_from_item') {
      const [itemId, twStr] = payloadId.split('|');
      const tw = Number(twStr) as Triwulan;
      const item = workspaceRef.current.budgetItems.find((b) => b.id === itemId);
      if (!item) return;
      const regeneratedSingle = generateBkuAndHonorFromBudget(
        [item],
        workspaceRef.current.school.tahunAnggaran,
        getDisbursementMap(workspaceRef.current.school),
        workspaceRef.current.honorStaff
      );
      const freshHonorRows = regeneratedSingle.honorRecipients.filter(
        (h) => h.budgetItemId === itemId && h.triwulan === tw
      );

      commitWorkspaceChange(
        (prev) => ({
          ...prev,
          honorRecipients: [
            ...prev.honorRecipients.filter(
              (h) => !(h.budgetItemId === itemId && h.triwulan === tw)
            ),
            ...freshHonorRows,
          ],
        }),
        (wsId, uid, prev, next) =>
          syncWorkspaceDiffToCloud(wsId, uid, prev, next, knownCloudIdsRef.current)
      );
    } else if (type === 'rapel_tx_after_disbursement') {
      commitWorkspaceChange(
        (prev) => {
          const targetTx = prev.transactions.find((t) => t.id === payloadId);
          if (!targetTx) return prev;
          const disbDate = getDisbursementDateForTw(
            targetTx.triwulan,
            prev.school,
            prev.transactions
          );
          const origYm = targetTx.bulanKewajiban || targetTx.tanggal.slice(0, 7);
          const bulanLabel = formatBulanTahunIndo(origYm);
          const nextDate = avoidSundayForBku(addDaysIso(disbDate, 1), {
            minDateIso: disbDate,
            preferDirection: 'monday',
          });

          return {
            ...prev,
            transactions: prev.transactions.map((t) =>
              t.id === payloadId
                ? {
                    ...t,
                    tanggal: nextDate,
                    bulanKewajiban: origYm,
                    isRapel: true,
                    statusLunasBayar: 'lunas_bayar',
                    uraian: t.uraian.toLowerCase().includes('rapel')
                      ? t.uraian
                      : `${t.uraian} (Rapel ${bulanLabel})`,
                    rincianKwitansi: t.rincianKwitansi.toLowerCase().includes('rapel')
                      ? t.rincianKwitansi
                      : `${t.rincianKwitansi || t.uraian} — Rapel ${bulanLabel} (dibayar setelah dana BOS masuk ${formatTanggalIndo(disbDate)})`,
                  }
                : t
            ),
          };
        },
        (wsId, uid, prev, next) =>
          syncWorkspaceDiffToCloud(wsId, uid, prev, next, knownCloudIdsRef.current)
      );
    } else if (type === 'move_tx_to_saturday') {
      handleMoveSundayTransactions('saturday', [payloadId]);
    } else if (type === 'move_tx_to_monday') {
      handleMoveSundayTransactions('monday', [payloadId]);
    }
  };

  const navItems: {
    id: LpjModuleKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    meta?: string;
  }[] = [
    { id: 'ringkasan', label: 'Ringkasan LPJ', icon: LayoutDashboard },
    { id: 'anggaran', label: 'Anggaran & Excel', icon: FileSpreadsheet },
    { id: 'bku', label: 'Buku Kas Umum', icon: BookOpen },
    { id: 'kwitansi', label: 'Kwitansi BOS', icon: Receipt },
    { id: 'honor', label: 'Daftar Honorarium', icon: Users },
    {
      id: 'guru_honor',
      label: 'Master Guru & Honor',
      icon: UserCog,
      meta: `${workspace.honorStaff.filter((s) => s.aktif).length} org`,
    },
    {
      id: 'validasi',
      label: 'Validasi Otomatis',
      icon: ClipboardCheck,
      meta:
        errorCount > 0
          ? `${errorCount} selisih`
          : warningCount > 0
          ? `${warningCount} catatan`
          : '100%',
    },
    { id: 'pengaturan', label: 'Identitas Sekolah', icon: Building2 },
  ];

  const totalBudget = workspace.budgetItems.reduce((s, i) => s + i.jumlah, 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar strictly obeying 3-Zone Contract: [Brand] — [4-5 Single-Line Nav Links] — [1 Primary CTA] */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-8">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-md"
            aria-label="Buka navigasi modul"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <a
            href="#ringkasan"
            onClick={(e) => {
              e.preventDefault();
              setActiveModule('ringkasan');
            }}
            className="text-base font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0"
          >
            SiLPJ BOS
          </a>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-600">
          {(
            [
              { id: 'ringkasan', label: 'Ringkasan' },
              { id: 'anggaran', label: 'Anggaran' },
              { id: 'bku', label: 'Kas Umum' },
              { id: 'kwitansi', label: 'Kwitansi' },
              { id: 'honor', label: 'Daftar Honor' },
            ] as { id: LpjModuleKey; label: string }[]
          ).map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => setActiveModule(link.id)}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 hover:text-slate-900 ${
                activeModule === link.id
                  ? 'text-blue-900 font-semibold underline underline-offset-8 decoration-2'
                  : ''
              }`}
            >
              {link.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() =>
              exportCompleteLpjBundlePdf(
                workspace.school,
                workspace.budgetItems,
                workspace.transactions,
                workspace.honorRecipients,
                twFilter,
                honorReceiptMode
              )
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor Bundel PDF
          </button>
        </div>
      </header>

      {/* Workspace Body: Sidebar + Main Viewport */}
      <div className="flex-1 flex relative">
        {/* Sidebar Navigation */}
        <aside
          className={`${
            mobileMenuOpen ? 'fixed inset-y-0 left-0 z-40 pt-16' : 'hidden'
          } lg:static lg:block w-64 shrink-0 bg-white border-r border-slate-200 flex flex-col justify-between`}
        >
          <div className="p-4 space-y-6">
            <div className="px-2 pb-4 border-b border-slate-100">
              <div className="text-xs font-semibold text-slate-900 truncate">
                {workspace.school.namaSekolah}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                TA {workspace.school.tahunAnggaran} · {workspace.school.kota}
              </div>
              <div className="mt-2 text-xs font-mono tabular-nums font-semibold text-blue-950">
                Pagu {formatRupiah(totalBudget)}
              </div>
            </div>

            <div className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveModule(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.meta && (
                      <span
                        className={`text-[11px] font-mono tabular-nums ${
                          active
                            ? 'text-slate-300'
                            : errorCount > 0
                            ? 'text-red-700 font-semibold'
                            : 'text-slate-500'
                        }`}
                      >
                        {item.meta}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-4 border-t border-slate-200 text-[11px] text-slate-500 space-y-3">
            <div className="space-y-1.5">
              <div className="font-medium text-slate-700 flex items-center gap-1.5">
                <Cloud className="w-3.5 h-3.5 text-blue-900 shrink-0" />
                <span>Sinkronisasi Cloud</span>
              </div>
              <div className="font-mono text-[10px] text-slate-700 truncate">
                Ruang: {roomCred.workspaceId}
              </div>
              {isCloudConnected && (
                <>
                  {publishedShareUrl && (
                    <button
                      type="button"
                      onClick={handleCopyPublishShareUrl}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors"
                    >
                      {copiedPublishLink ? (
                        <Check className="w-3 h-3" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      {copiedPublishLink ? 'Link Publish Tersalin!' : 'Salin Link Versi Publish'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleCopySidebarShareUrl}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-blue-900 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
                  >
                    {copiedSidebarLink ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    {copiedSidebarLink ? 'Tautan Tersalin!' : 'Salin Link Perangkat Lain'}
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  setActiveModule('pengaturan');
                  setMobileMenuOpen(false);
                }}
                className="text-[11px] text-slate-600 hover:text-blue-900 underline underline-offset-2"
              >
                Kelola / Gabung Perangkat Lain
              </button>
            </div>

            <div className="pt-2.5 border-t border-slate-100 space-y-0.5">
              <div className="font-medium text-slate-700">Bendahara BOS</div>
              <div className="truncate">{workspace.school.bendaharaBos}</div>
              <div className="font-mono text-[10px]">
                Modul Aktif: {MODULE_LABELS[activeModule]}
              </div>
            </div>
          </div>
        </aside>

        {/* Mobile Scrim */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        {/* Main Viewport */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1320px] mx-auto w-full">
          {anonBlockedByConsole && !currentCanSync && (
            <div className="mb-6 bg-white border border-amber-300 rounded-xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-slate-900">
                    Aktifkan Anonymous Auth 1x di Firebase Console untuk Sinkronisasi Tanpa Login Google
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Agar aplikasi langsung tersinkronisasi real-time tanpa masuk akun Google, buka{' '}
                    <span className="font-mono">Authentication → Sign-in method → Anonymous → Enable → Save</span>{' '}
                    pada proyek Firebase Anda, lalu klik Hubungkan Ulang.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href={`https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/providers`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Buka Firebase Console
                  </a>
                  <button
                    type="button"
                    onClick={() => void tryAnonymousConnect()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Hubungkan Ulang
                  </button>
                  <button
                    type="button"
                    onClick={handleSignInGoogle}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-900 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Atau Masuk Google
                  </button>
                </div>
              </div>
            </div>
          )}

          {authNotice && (
            <div className="mb-6 bg-blue-50 border border-blue-200 rounded-xl p-3.5 text-xs text-blue-900 flex items-center justify-between gap-3">
              <span>{authNotice}</span>
              <button
                type="button"
                onClick={() => setAuthNotice(null)}
                className="text-blue-700 hover:text-blue-950 font-medium"
              >
                Tutup
              </button>
            </div>
          )}
          {activeModule === 'ringkasan' && (
            <RingkasanDashboard
              school={workspace.school}
              budgetItems={workspace.budgetItems}
              transactions={workspace.transactions}
              honorRecipients={workspace.honorRecipients}
              validationIssues={validationIssues}
              twFilter={twFilter}
              honorReceiptMode={honorReceiptMode}
              onChangeTwFilter={setTwFilter}
              onNavigate={setActiveModule}
              onExportBundlePdf={() =>
                exportCompleteLpjBundlePdf(
                  workspace.school,
                  workspace.budgetItems,
                  workspace.transactions,
                  workspace.honorRecipients,
                  twFilter,
                  honorReceiptMode
                )
              }
              onExportRkasPdf={() =>
                exportRkasPdf(workspace.school, workspace.budgetItems)
              }
              onExportBkuPdf={() =>
                exportBkuPdf(workspace.school, workspace.transactions, twFilter)
              }
              onExportKwitansiPdf={() => {
                const expanded = buildKwitansiVouchers(
                  workspace.transactions,
                  workspace.budgetItems,
                  workspace.honorRecipients,
                  honorReceiptMode
                ).filter((t) => twFilter === 'all' || t.triwulan === twFilter);
                exportKwitansiPdf(
                  workspace.school,
                  expanded,
                  twFilter === 'all' ? 'TW1-4' : `TW${twFilter}`,
                  workspace.transactions
                );
              }}
              onExportHonorPdf={() =>
                exportHonorPdf(
                  workspace.school,
                  workspace.budgetItems,
                  workspace.honorRecipients,
                  'all',
                  twFilter,
                  'all',
                  workspace.transactions
                )
              }
              onExportExcel={() =>
                exportBudgetTemplateExcel(
                  workspace.school,
                  workspace.budgetItems,
                  workspace.transactions,
                  workspace.honorRecipients
                )
              }
            />
          )}

          {activeModule === 'anggaran' && (
            <AnggaranModule
              budgetItems={workspace.budgetItems}
              onUpdateItems={handleUpdateBudgetItems}
              onSyncBkuAndHonor={handleRequestSyncAll}
              onExportRkasPdf={() =>
                exportRkasPdf(workspace.school, workspace.budgetItems)
              }
              onExportTemplateExcel={() =>
                exportBudgetTemplateExcel(
                  workspace.school,
                  workspace.budgetItems,
                  workspace.transactions,
                  workspace.honorRecipients
                )
              }
            />
          )}

          {activeModule === 'bku' && (
            <BkuModule
              school={workspace.school}
              budgetItems={workspace.budgetItems}
              transactions={workspace.transactions}
              twFilter={twFilter}
              onChangeTwFilter={setTwFilter}
              onSaveTransaction={handleSaveTransaction}
              onDeleteTransaction={handleDeleteTransaction}
              onMoveSundayTransactions={handleMoveSundayTransactions}
              onUpdateDisbursementDatesAndResync={handleUpdateDisbursementDatesAndResync}
              onOpenKwitansiForTx={(txId) => {
                setSelectedKwitansiTxId(txId);
                setActiveModule('kwitansi');
              }}
              onExportBkuPdf={(monthFilter) =>
                exportBkuPdf(
                  workspace.school,
                  workspace.transactions,
                  twFilter,
                  monthFilter || 'all'
                )
              }
            />
          )}

          {activeModule === 'kwitansi' && (
            <KwitansiModule
              school={workspace.school}
              budgetItems={workspace.budgetItems}
              transactions={workspace.transactions}
              honorRecipients={workspace.honorRecipients}
              selectedTxId={selectedKwitansiTxId}
              twFilter={twFilter}
              honorReceiptMode={honorReceiptMode}
              onChangeTwFilter={setTwFilter}
              onChangeHonorReceiptMode={setHonorReceiptMode}
              onSelectTx={setSelectedKwitansiTxId}
              onSaveTransaction={handleSaveTransaction}
              onSaveHonorRecipient={handleSaveHonorRecipient}
              onExportSingleKwitansiPdf={(tx) =>
                exportKwitansiPdf(workspace.school, [tx], tx.noBukti, workspace.transactions)
              }
              onExportBatchKwitansiPdf={(list, label) =>
                exportKwitansiPdf(workspace.school, list, label, workspace.transactions)
              }
            />
          )}

          {activeModule === 'honor' && (
            <HonorModule
              school={workspace.school}
              budgetItems={workspace.budgetItems}
              transactions={workspace.transactions}
              honorRecipients={workspace.honorRecipients}
              twFilter={twFilter}
              onChangeTwFilter={setTwFilter}
              onSaveRecipient={handleSaveHonorRecipient}
              onDeleteRecipient={handleDeleteHonorRecipient}
              onOpenMasterGuru={() => setActiveModule('guru_honor')}
              onExportHonorPdf={(budgetItemId, tw, monthFilter) =>
                exportHonorPdf(
                  workspace.school,
                  workspace.budgetItems,
                  workspace.honorRecipients,
                  budgetItemId,
                  tw,
                  monthFilter || 'all',
                  workspace.transactions
                )
              }
            />
          )}

          {activeModule === 'guru_honor' && (
            <MasterGuruHonorModule
              budgetItems={workspace.budgetItems}
              honorStaff={workspace.honorStaff}
              onSaveStaff={handleSaveHonorStaff}
              onDeleteStaff={handleDeleteHonorStaff}
              onApplyStaffToLpj={handleApplyHonorStaffToLpj}
              onNavigateHonor={() => setActiveModule('honor')}
            />
          )}

          {activeModule === 'validasi' && (
            <ValidasiModule
              issues={validationIssues}
              onApplyFix={handleApplyValidationFix}
              onNavigate={setActiveModule}
            />
          )}

          {activeModule === 'pengaturan' && (
            <PengaturanSekolahModule
              school={workspace.school}
              onUpdateSchool={(next) => {
                const changedTws = ([1, 2, 3, 4] as Triwulan[]).filter(
                  (tw) =>
                    workspace.school[`tanggalPencairanTw${tw}`] !==
                    next[`tanggalPencairanTw${tw}`]
                );
                if (changedTws.length > 0) {
                  handleUpdateDisbursementDatesAndResync(next, changedTws);
                } else {
                  commitWorkspaceChange(
                    (prev) => ({ ...prev, school: next }),
                    (wsId) => saveCloudSchoolProfile(wsId, next)
                  );
                }
              }}
              onResetAllDefault={handleResetDefault}
              roomWorkspaceId={roomCred.workspaceId}
              roomShareUrl={roomShareUrl}
              publishedShareUrl={publishedShareUrl}
              isCloudConnected={isCloudConnected}
              isCloudLoading={isCloudLoading}
              cloudUserEmail={authUser?.isAnonymous ? null : authUser?.email || null}
              cloudUserName={authUser?.isAnonymous ? null : authUser?.displayName || null}
              onJoinRoomInput={handleJoinRoomInput}
              onCreateNewRoom={handleCreateNewRoom}
              onSignInGoogle={handleSignInGoogle}
              onSignOutGoogle={handleSignOutGoogle}
              onForcePushCloud={handleForcePushLocalToCloud}
            />
          )}
        </main>
      </div>

      {/* Accessible Confirmation Dialog (Zero window.alert / window.confirm) */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4 shadow-lg">
            <h3 className="text-base font-semibold text-slate-900">
              {confirmModal.title}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {confirmModal.description}
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmModal.onConfirm}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-900 rounded-lg hover:bg-blue-800 transition-colors"
              >
                {confirmModal.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
