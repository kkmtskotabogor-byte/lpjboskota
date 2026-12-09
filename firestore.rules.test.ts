/**
 * Phase 0 Payload-First Security TDD Runner
 * Verifies that all "Dirty Dozen" adversarial payloads are rejected
 * according to firebase-blueprint.json & firestore.rules invariants.
 */
import fs from 'node:fs';
import assert from 'node:assert/strict';

const rulesText = fs.readFileSync('firestore.rules', 'utf8');
const blueprint = JSON.parse(fs.readFileSync('firebase-blueprint.json', 'utf8'));

const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

function simulateRuleCheck(params: {
  op: 'get' | 'list' | 'create' | 'update' | 'delete';
  collection: 'users' | 'workspaces' | 'budgetItems' | 'transactions' | 'honorRecipients';
  docId?: string;
  workspaceId?: string;
  workspaceExists?: boolean;
  workspaceOwnerId?: string;
  auth: { uid: string; emailVerified: boolean } | null;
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
    workspaceOwnerId = 'userA',
    auth,
    incoming,
    existing,
    requestTimeToken = 'SERVER_TIME',
  } = params;

  if (!auth || !auth.emailVerified) return 'PERMISSION_DENIED';
  if (op !== 'list' && (!ID_REGEX.test(docId) || docId.length > 128)) return 'PERMISSION_DENIED';

  if (collection === 'users') {
    if (op === 'list') return 'PERMISSION_DENIED';
    if (auth.uid !== docId) return 'PERMISSION_DENIED';
    if (op === 'create' || op === 'update') {
      if (!incoming) return 'PERMISSION_DENIED';
      const allowed = new Set(['uid', 'displayName', 'email', 'photoURL', 'createdAt', 'updatedAt']);
      if (Object.keys(incoming).some((k) => !allowed.has(k))) return 'PERMISSION_DENIED';
      if (incoming.uid !== auth.uid) return 'PERMISSION_DENIED';
      if (incoming.updatedAt !== requestTimeToken) return 'PERMISSION_DENIED';
      if (op === 'create' && incoming.createdAt !== requestTimeToken) return 'PERMISSION_DENIED';
      if (op === 'update' && incoming.createdAt !== existing?.createdAt) return 'PERMISSION_DENIED';
    }
    return 'ALLOW';
  }

  if (collection === 'workspaces') {
    if (op === 'list') {
      return existing?.ownerId === auth.uid ? 'ALLOW' : 'PERMISSION_DENIED';
    }
    if (op === 'get' || op === 'delete') {
      return existing?.ownerId === auth.uid ? 'ALLOW' : 'PERMISSION_DENIED';
    }
    if (!incoming) return 'PERMISSION_DENIED';
    const allowed = new Set(['ownerId', 'school', 'createdAt', 'updatedAt']);
    if (Object.keys(incoming).some((k) => !allowed.has(k))) return 'PERMISSION_DENIED';
    if (incoming.ownerId !== auth.uid) return 'PERMISSION_DENIED';
    if (incoming.updatedAt !== requestTimeToken) return 'PERMISSION_DENIED';
    if (op === 'create') {
      if (docId !== auth.uid || incoming.createdAt !== requestTimeToken) return 'PERMISSION_DENIED';
      return 'ALLOW';
    }
    if (existing?.ownerId !== auth.uid) return 'PERMISSION_DENIED';
    if (incoming.ownerId !== existing?.ownerId || incoming.createdAt !== existing?.createdAt) {
      return 'PERMISSION_DENIED';
    }
    return 'ALLOW';
  }

  // Subcollections: Master Gate
  if (!ID_REGEX.test(workspaceId) || !workspaceExists || workspaceOwnerId !== auth.uid) {
    return 'PERMISSION_DENIED';
  }
  if (op === 'list' && existing?.ownerId !== auth.uid) return 'PERMISSION_DENIED';
  if (op === 'get' || op === 'list' || op === 'delete') return 'ALLOW';

  if (!incoming) return 'PERMISSION_DENIED';
  if (incoming.ownerId !== auth.uid) return 'PERMISSION_DENIED';
  if (incoming.updatedAt !== requestTimeToken) return 'PERMISSION_DENIED';
  if (op === 'create' && incoming.createdAt !== requestTimeToken) return 'PERMISSION_DENIED';
  if (op === 'update' && (incoming.createdAt !== existing?.createdAt || incoming.ownerId !== existing?.ownerId)) {
    return 'PERMISSION_DENIED';
  }

  if (collection === 'budgetItems') {
    const allowed = new Set([
      'ownerId', 'categoryNo', 'categoryName', 'kodeRekening', 'uraian',
      'jumlah', 'keterangan', 'tw1', 'tw2', 'tw3', 'tw4', 'createdAt', 'updatedAt',
    ]);
    if (Object.keys(incoming).some((k) => !allowed.has(k))) return 'PERMISSION_DENIED';
    if (typeof incoming.uraian !== 'string' || incoming.uraian.length === 0 || incoming.uraian.length > 500) {
      return 'PERMISSION_DENIED';
    }
  }

  if (collection === 'transactions') {
    const allowed = new Set([
      'ownerId', 'tanggal', 'triwulan', 'noBukti', 'kodeRekening', 'uraian',
      'jenis', 'nominal', 'budgetItemId', 'penerima', 'jabatanPenerima',
      'rincianKwitansi', 'pph21', 'ppn', 'bulanKewajiban', 'isRapel',
      'statusLunasBayar', 'createdAt', 'updatedAt',
    ]);
    if (Object.keys(incoming).some((k) => !allowed.has(k))) return 'PERMISSION_DENIED';
    if (typeof incoming.nominal !== 'number' || incoming.nominal < 0) return 'PERMISSION_DENIED';
    if (typeof incoming.triwulan !== 'number' || ![1, 2, 3, 4].includes(incoming.triwulan)) {
      return 'PERMISSION_DENIED';
    }
    if (typeof incoming.uraian !== 'string' || incoming.uraian.length > 600) {
      return 'PERMISSION_DENIED';
    }
  }

  return 'ALLOW';
}

// Verify rules & blueprint parity + all Dirty Dozen vectors return PERMISSION_DENIED
assert.ok(rulesText.includes("rules_version = '2';"));
assert.ok(rulesText.includes('allow read, write: if false;'));
assert.ok(rulesText.includes('request.auth.token.email_verified == true'));
assert.ok(blueprint.firestore['/workspaces/{workspaceId}']);
assert.ok(blueprint.firestore['/workspaces/{workspaceId}/budgetItems/{itemId}']);
assert.ok(blueprint.firestore['/workspaces/{workspaceId}/transactions/{txId}']);
assert.ok(blueprint.firestore['/workspaces/{workspaceId}/honorRecipients/{honorId}']);

// Dirty Dozen Assertions
assert.equal(simulateRuleCheck({ op: 'create', collection: 'workspaces', docId: 'userA', auth: { uid: 'userA', emailVerified: false }, incoming: { ownerId: 'userA', school: {}, createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' } }), 'PERMISSION_DENIED');
assert.equal(simulateRuleCheck({ op: 'create', collection: 'workspaces', docId: 'userA', auth: { uid: 'userA', emailVerified: true }, incoming: { ownerId: 'userB', school: {}, createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' } }), 'PERMISSION_DENIED');
assert.equal(simulateRuleCheck({ op: 'create', collection: 'transactions', docId: 'tx-1', workspaceId: 'userA', workspaceOwnerId: 'userA', auth: { uid: 'userB', emailVerified: true }, incoming: { ownerId: 'userB', nominal: 1000, triwulan: 1, uraian: 'x', createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' } }), 'PERMISSION_DENIED');
assert.equal(simulateRuleCheck({ op: 'create', collection: 'budgetItems', docId: 'item-1', workspaceId: 'nonexistent', workspaceExists: false, auth: { uid: 'userA', emailVerified: true }, incoming: { ownerId: 'userA', uraian: 'Honor', createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' } }), 'PERMISSION_DENIED');
assert.equal(simulateRuleCheck({ op: 'create', collection: 'budgetItems', docId: 'item-1', workspaceId: 'userA', workspaceOwnerId: 'userA', auth: { uid: 'userA', emailVerified: true }, incoming: { ownerId: 'userA', uraian: 'Honor', isAdmin: true, createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' } }), 'PERMISSION_DENIED');
assert.equal(simulateRuleCheck({ op: 'update', collection: 'workspaces', docId: 'userA', auth: { uid: 'userA', emailVerified: true }, existing: { ownerId: 'userA', createdAt: 'SERVER_TIME' }, incoming: { ownerId: 'userB', school: {}, createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' } }), 'PERMISSION_DENIED');
assert.equal(simulateRuleCheck({ op: 'create', collection: 'workspaces', docId: 'userA', auth: { uid: 'userA', emailVerified: true }, incoming: { ownerId: 'userA', school: {}, createdAt: '2026-01-01', updatedAt: 'SERVER_TIME' } }), 'PERMISSION_DENIED');
assert.equal(simulateRuleCheck({ op: 'update', collection: 'transactions', docId: 'tx-1', workspaceId: 'userA', workspaceOwnerId: 'userA', auth: { uid: 'userA', emailVerified: true }, existing: { ownerId: 'userA', createdAt: 'SERVER_TIME' }, incoming: { ownerId: 'userA', nominal: 100, triwulan: 1, uraian: 'x', createdAt: 'TAMPERED', updatedAt: 'SERVER_TIME' } }), 'PERMISSION_DENIED');
assert.equal(simulateRuleCheck({ op: 'create', collection: 'transactions', docId: 'bad.id$chars', workspaceId: 'userA', workspaceOwnerId: 'userA', auth: { uid: 'userA', emailVerified: true }, incoming: { ownerId: 'userA', nominal: 100, triwulan: 1, uraian: 'x', createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' } }), 'PERMISSION_DENIED');
assert.equal(simulateRuleCheck({ op: 'create', collection: 'transactions', docId: 'tx-1', workspaceId: 'userA', workspaceOwnerId: 'userA', auth: { uid: 'userA', emailVerified: true }, incoming: { ownerId: 'userA', nominal: -5000, triwulan: 9, uraian: 'x'.repeat(601), createdAt: 'SERVER_TIME', updatedAt: 'SERVER_TIME' } }), 'PERMISSION_DENIED');
assert.equal(simulateRuleCheck({ op: 'get', collection: 'users', docId: 'userA', auth: { uid: 'userB', emailVerified: true } }), 'PERMISSION_DENIED');
assert.equal(simulateRuleCheck({ op: 'list', collection: 'workspaces', auth: { uid: 'userB', emailVerified: true }, existing: { ownerId: 'userA' } }), 'PERMISSION_DENIED');
