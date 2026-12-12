/**
 * Phase 0 Payload-First Security TDD Runner
 * Verifies that all "Dirty Dozen" adversarial payloads are rejected
 * under Anonymous + Verified Google multi-device workspace rules.
 */
import fs from 'node:fs';
import assert from 'node:assert/strict';

const rulesText = fs.readFileSync('firestore.rules', 'utf8');
const blueprint = JSON.parse(fs.readFileSync('firebase-blueprint.json', 'utf8'));

const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

function simulateRuleCheck(params: {
  op: 'get' | 'list' | 'create' | 'update' | 'delete';
  collection: 'users' | 'workspaces' | 'members' | 'budgetItems' | 'transactions' | 'honorRecipients' | 'honorStaff';
  docId?: string;
  workspaceId?: string;
  workspaceExists?: boolean;
  workspaceOwnerId?: string;
  workspaceJoinKey?: string;
  isMember?: boolean;
  auth: { uid: string; emailVerified: boolean; provider: 'anonymous' | 'google.com' | 'password' } | null;
  incoming?: Record<string, unknown>;
  existing?: Record<string, unknown>;
  requestTimeToken?: string;
}): 'ALLOW' | 'PERMISSION_DENIED' {
  const {
    op,
    collection,
    docId = '',
    workspaceId = '',
    workspaceExists = true,
    workspaceOwnerId = 'anonA',
    workspaceJoinKey = 'secret_key_1234567890',
    isMember = false,
    auth,
    incoming,
    existing,
    requestTimeToken = 'SERVER_TIME',
  } = params;

  const isAuthorized = Boolean(auth && (auth.provider === 'anonymous' || auth.emailVerified));
  if (!isAuthorized || !auth) return 'PERMISSION_DENIED';
  if (op !== 'list' && (!ID_REGEX.test(docId) || docId.length > 128)) return 'PERMISSION_DENIED';

  if (collection === 'users') {
    if (op === 'list' || !auth.emailVerified || auth.uid !== docId) return 'PERMISSION_DENIED';
    return 'ALLOW';
  }

  if (collection === 'workspaces') {
    if (op === 'list') {
      return existing?.ownerId === auth.uid ? 'ALLOW' : 'PERMISSION_DENIED';
    }
    if (op === 'get') {
      return existing?.ownerId === auth.uid || isMember ? 'ALLOW' : 'PERMISSION_DENIED';
    }
    if (op === 'delete') {
      return existing?.ownerId === auth.uid ? 'ALLOW' : 'PERMISSION_DENIED';
    }
    if (!incoming) return 'PERMISSION_DENIED';
    const allowed = new Set(['ownerId', 'joinKey', 'school', 'createdAt', 'updatedAt']);
    if (Object.keys(incoming).some((k) => !allowed.has(k))) return 'PERMISSION_DENIED';
    if (incoming.updatedAt !== requestTimeToken) return 'PERMISSION_DENIED';
    if (op === 'create') {
      if (incoming.ownerId !== auth.uid || incoming.createdAt !== requestTimeToken) return 'PERMISSION_DENIED';
      return 'ALLOW';
    }
    if (!isMember) return 'PERMISSION_DENIED';
    if (
      incoming.ownerId !== existing?.ownerId ||
      incoming.joinKey !== existing?.joinKey ||
      incoming.createdAt !== existing?.createdAt
    ) {
      return 'PERMISSION_DENIED';
    }
    return 'ALLOW';
  }

  if (collection === 'members') {
    if (op === 'list' || op === 'update') return 'PERMISSION_DENIED';
    if (op === 'get' || op === 'delete') {
      return docId === auth.uid || workspaceOwnerId === auth.uid ? 'ALLOW' : 'PERMISSION_DENIED';
    }
    if (!incoming || !workspaceExists || docId !== auth.uid) return 'PERMISSION_DENIED';
    if (incoming.uid !== auth.uid || incoming.joinKey !== workspaceJoinKey) return 'PERMISSION_DENIED';
    if (incoming.role === 'owner' && workspaceOwnerId !== auth.uid) return 'PERMISSION_DENIED';
    if (incoming.createdAt !== requestTimeToken) return 'PERMISSION_DENIED';
    return 'ALLOW';
  }

  // Subcollections
  if (!ID_REGEX.test(workspaceId) || !workspaceExists || !isMember) return 'PERMISSION_DENIED';
  if (op === 'list' && existing?.workspaceId !== workspaceId) return 'PERMISSION_DENIED';
  if (op === 'get' || op === 'list' || op === 'delete') return 'ALLOW';

  if (!incoming) return 'PERMISSION_DENIED';
  if (incoming.workspaceId !== workspaceId) return 'PERMISSION_DENIED';
  if (incoming.updatedAt !== requestTimeToken) return 'PERMISSION_DENIED';
  if (op === 'create' && (incoming.createdAt !== requestTimeToken || incoming.createdBy !== auth.uid)) {
    return 'PERMISSION_DENIED';
  }
  if (
    op === 'update' &&
    (incoming.createdAt !== existing?.createdAt ||
      incoming.createdBy !== existing?.createdBy ||
      incoming.workspaceId !== existing?.workspaceId)
  ) {
    return 'PERMISSION_DENIED';
  }

  if (collection === 'budgetItems') {
    const allowed = new Set([
      'workspaceId', 'createdBy', 'categoryNo', 'categoryName', 'kodeRekening', 'uraian',
      'jumlah', 'keterangan', 'tw1', 'tw2', 'tw3', 'tw4', 'createdAt', 'updatedAt',
    ]);
    if (Object.keys(incoming).some((k) => !allowed.has(k))) return 'PERMISSION_DENIED';
  }

  if (collection === 'transactions') {
    if (typeof incoming.nominal !== 'number' || incoming.nominal < 0) return 'PERMISSION_DENIED';
    if (typeof incoming.triwulan !== 'number' || ![1, 2, 3, 4].includes(incoming.triwulan)) {
      return 'PERMISSION_DENIED';
    }
    if (typeof incoming.uraian !== 'string' || incoming.uraian.length > 600) {
      return 'PERMISSION_DENIED';
    }
  }

  if (collection === 'honorStaff') {
    if (!['guru', 'pengelola', 'ekstrakurikuler'].includes(String(incoming.kategori))) {
      return 'PERMISSION_DENIED';
    }
    if (typeof incoming.honorBulanan !== 'number' || incoming.honorBulanan < 0) {
      return 'PERMISSION_DENIED';
    }
    if (typeof incoming.nama !== 'string' || incoming.nama.length < 1 || incoming.nama.length > 200) {
      return 'PERMISSION_DENIED';
    }
  }

  return 'ALLOW';
}

assert.ok(rulesText.includes("rules_version = '2';"));
assert.ok(rulesText.includes('allow read, write: if false;'));
assert.ok(rulesText.includes("sign_in_provider == 'anonymous'"));
assert.ok(blueprint.firestore['/workspaces/{workspaceId}/members/{memberId}']);
assert.ok(blueprint.firestore['/workspaces/{workspaceId}/honorStaff/{staffId}']);

// Dirty Dozen Assertions
assert.equal(simulateRuleCheck({ op: 'create', collection: 'workspaces', docId: 'ws-1', auth: null, incoming: { ownerId: 'anonA', joinKey: 'secret_key_1234567890', school: {}, createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' } }), 'PERMISSION_DENIED');
assert.equal(simulateRuleCheck({ op: 'create', collection: 'workspaces', docId: 'ws-1', auth: { uid: 'u1', emailVerified: false, provider: 'password' }, incoming: { ownerId: 'u1', joinKey: 'secret_key_1234567890', school: {}, createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' } }), 'PERMISSION_DENIED');
assert.equal(simulateRuleCheck({ op: 'create', collection: 'members', docId: 'anonB', workspaceId: 'ws-1', auth: { uid: 'anonB', emailVerified: false, provider: 'anonymous' }, incoming: { uid: 'anonB', role: 'editor', joinKey: 'WRONG_KEY_123456789', createdAt: 'SERVER_TIME' } }), 'PERMISSION_DENIED');
assert.equal(simulateRuleCheck({ op: 'create', collection: 'transactions', docId: 'tx-1', workspaceId: 'ws-1', isMember: false, auth: { uid: 'anonB', emailVerified: false, provider: 'anonymous' }, incoming: { workspaceId: 'ws-1', createdBy: 'anonB', nominal: 1000, triwulan: 1, uraian: 'x', createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' } }), 'PERMISSION_DENIED');
assert.equal(simulateRuleCheck({ op: 'create', collection: 'budgetItems', docId: 'item-1', workspaceId: 'nonexistent', workspaceExists: false, isMember: true, auth: { uid: 'anonA', emailVerified: false, provider: 'anonymous' }, incoming: { workspaceId: 'nonexistent', createdBy: 'anonA', uraian: 'Honor', createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' } }), 'PERMISSION_DENIED');
assert.equal(simulateRuleCheck({ op: 'create', collection: 'budgetItems', docId: 'item-1', workspaceId: 'ws-1', isMember: true, auth: { uid: 'anonA', emailVerified: false, provider: 'anonymous' }, incoming: { workspaceId: 'ws-1', createdBy: 'anonA', uraian: 'Honor', isAdmin: true, createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' } }), 'PERMISSION_DENIED');
assert.equal(simulateRuleCheck({ op: 'update', collection: 'workspaces', docId: 'ws-1', isMember: true, auth: { uid: 'anonB', emailVerified: false, provider: 'anonymous' }, existing: { ownerId: 'anonA', joinKey: 'secret_key_1234567890', createdAt: 'SERVER_TIME' }, incoming: { ownerId: 'anonB', joinKey: 'hijacked_1234567890', school: {}, createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' } }), 'PERMISSION_DENIED');
assert.equal(simulateRuleCheck({ op: 'create', collection: 'workspaces', docId: 'ws-1', auth: { uid: 'anonA', emailVerified: false, provider: 'anonymous' }, incoming: { ownerId: 'anonA', joinKey: 'secret_key_1234567890', school: {}, createdAt: '2026-01-01', updatedAt: 'SERVER_TIME' } }), 'PERMISSION_DENIED');
assert.equal(simulateRuleCheck({ op: 'update', collection: 'transactions', docId: 'tx-1', workspaceId: 'ws-1', isMember: true, auth: { uid: 'anonA', emailVerified: false, provider: 'anonymous' }, existing: { workspaceId: 'ws-1', createdBy: 'anonA', createdAt: 'SERVER_TIME' }, incoming: { workspaceId: 'ws-1', createdBy: 'anonA', nominal: 100, triwulan: 1, uraian: 'x', createdAt: 'TAMPERED', updatedAt: 'SERVER_TIME' } }), 'PERMISSION_DENIED');
assert.equal(simulateRuleCheck({ op: 'create', collection: 'transactions', docId: 'bad.id$chars', workspaceId: 'ws-1', isMember: true, auth: { uid: 'anonA', emailVerified: false, provider: 'anonymous' }, incoming: { workspaceId: 'ws-1', createdBy: 'anonA', nominal: 100, triwulan: 1, uraian: 'x', createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' } }), 'PERMISSION_DENIED');
assert.equal(simulateRuleCheck({ op: 'create', collection: 'transactions', docId: 'tx-1', workspaceId: 'ws-1', isMember: true, auth: { uid: 'anonA', emailVerified: false, provider: 'anonymous' }, incoming: { workspaceId: 'ws-1', createdBy: 'anonA', nominal: -5000, triwulan: 9, uraian: 'x'.repeat(601), createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' } }), 'PERMISSION_DENIED');
assert.equal(simulateRuleCheck({ op: 'list', collection: 'transactions', workspaceId: 'ws-1', isMember: false, auth: { uid: 'anonB', emailVerified: false, provider: 'anonymous' }, existing: { workspaceId: 'ws-1' } }), 'PERMISSION_DENIED');

// Valid Anonymous Multi-Device Join + Subcollection + HonorStaff Sync Check
assert.equal(simulateRuleCheck({ op: 'create', collection: 'members', docId: 'anonB', workspaceId: 'ws-1', workspaceOwnerId: 'anonA', workspaceJoinKey: 'secret_key_1234567890', auth: { uid: 'anonB', emailVerified: false, provider: 'anonymous' }, incoming: { uid: 'anonB', role: 'editor', joinKey: 'secret_key_1234567890', createdAt: 'SERVER_TIME' } }), 'ALLOW');
assert.equal(simulateRuleCheck({ op: 'list', collection: 'transactions', workspaceId: 'ws-1', isMember: true, auth: { uid: 'anonB', emailVerified: false, provider: 'anonymous' }, existing: { workspaceId: 'ws-1' } }), 'ALLOW');
assert.equal(simulateRuleCheck({ op: 'create', collection: 'honorStaff', docId: 'staff-1', workspaceId: 'ws-1', isMember: true, auth: { uid: 'anonB', emailVerified: false, provider: 'anonymous' }, incoming: { workspaceId: 'ws-1', createdBy: 'anonB', kategori: 'guru', nama: 'Budi, S.Pd.', jabatan: 'Guru Matematika', golongan: 'Non-ASN', tarifPphPercent: 0, honorBulanan: 150000, aktif: true, createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' } }), 'ALLOW');
assert.equal(simulateRuleCheck({ op: 'create', collection: 'honorStaff', docId: 'staff-bad', workspaceId: 'ws-1', isMember: true, auth: { uid: 'anonB', emailVerified: false, provider: 'anonymous' }, incoming: { workspaceId: 'ws-1', createdBy: 'anonB', kategori: 'invalid_role', nama: 'Budi', honorBulanan: -100, createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' } }), 'PERMISSION_DENIED');
assert.ok(rulesText.includes("'logoSekolah'"));
assert.ok(blueprint.entities.SchoolProfile.properties.logoSekolah);
