import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import Database from 'better-sqlite3';
import express from 'express';
import type { Request, Response } from 'express';
import { WebSocket, WebSocketServer } from 'ws';

interface WalletRecord {
  id: string;
  name: string;
  accountNumber: string;
  type: 'bank' | 'cash' | 'ewallet' | 'investment';
  balance: number;
  color: string;
  iconName: string;
  createdAt: string;
}

interface TransactionRecord {
  id: string;
  type: 'income' | 'expense' | 'transfer';
  amount: number;
  date: string;
  category: string;
  walletId: string;
  toWalletId?: string;
  notes: string;
  createdAt: string;
}

interface SavingsGoalRecord {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string;
  category: string;
  color: string;
  iconName: string;
  isCompleted: boolean;
  createdAt: string;
}

interface CategoryBudgetRecord {
  id: string;
  category: string;
  monthlyLimit: number;
  monthYear: string;
  color: string;
}

interface RecurringBillRecord {
  id: string;
  name: string;
  amount: number;
  type: 'expense' | 'income';
  category: string;
  walletId: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  nextDueDate: string;
  isActive: boolean;
  notes?: string;
  lastPaidDate?: string;
}

interface WorkspaceData {
  wallets: WalletRecord[];
  transactions: TransactionRecord[];
  goals: SavingsGoalRecord[];
  budgets: CategoryBudgetRecord[];
  recurringBills: RecurringBillRecord[];
}

interface WorkspaceRow {
  room_id: string;
  passcode_hash: string | null;
  wallets: string;
  transactions: string;
  goals: string;
  budgets: string;
  recurring_bills: string;
  version: number;
  updated_at: string;
}

interface ClientSubscription {
  ws: WebSocket;
  roomId: string;
  clientId: string;
  authenticated: boolean;
}

const PORT = Number(process.env.PORT) || 3000;
const ROOM_ID_REGEX = /^[a-zA-Z0-9_-]{2,48}$/;
const SESSION_SECRET = process.env.SYNC_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

const DB_PATH = path.resolve(process.cwd(), 'savemoney_sync.db');
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.exec(`
  CREATE TABLE IF NOT EXISTS workspaces (
    room_id TEXT PRIMARY KEY,
    passcode_hash TEXT,
    wallets TEXT NOT NULL DEFAULT '[]',
    transactions TEXT NOT NULL DEFAULT '[]',
    goals TEXT NOT NULL DEFAULT '[]',
    budgets TEXT NOT NULL DEFAULT '[]',
    recurring_bills TEXT NOT NULL DEFAULT '[]',
    version INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL
  );
`);

function isValidRoomId(roomId: string): boolean {
  return ROOM_ID_REGEX.test(roomId);
}

function clampString(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.slice(0, maxLen);
}

function finiteNumber(val: unknown, fallback = 0): number {
  const num = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(num) ? num : fallback;
}

function sanitizeWallets(raw: unknown): WalletRecord[] {
  if (!Array.isArray(raw)) return [];
  const allowedTypes = new Set(['bank', 'cash', 'ewallet', 'investment']);
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .slice(0, 200)
    .map((item) => ({
      id: clampString(item.id, 80, `w-${Date.now()}`),
      name: clampString(item.name, 100, 'Dompet'),
      accountNumber: clampString(item.accountNumber, 64, ''),
      type: allowedTypes.has(String(item.type)) ? (item.type as WalletRecord['type']) : 'bank',
      balance: finiteNumber(item.balance, 0),
      color: clampString(item.color, 80, 'from-emerald-500 to-teal-600'),
      iconName: clampString(item.iconName, 40, 'Wallet'),
      createdAt: clampString(item.createdAt, 40, new Date().toISOString().split('T')[0]),
    }));
}

function sanitizeTransactions(raw: unknown): TransactionRecord[] {
  if (!Array.isArray(raw)) return [];
  const allowedTypes = new Set(['income', 'expense', 'transfer']);
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .slice(0, 10000)
    .map((item) => {
      const record: TransactionRecord = {
        id: clampString(item.id, 80, `tx-${Date.now()}`),
        type: allowedTypes.has(String(item.type))
          ? (item.type as TransactionRecord['type'])
          : 'expense',
        amount: Math.max(0, finiteNumber(item.amount, 0)),
        date: clampString(item.date, 20, new Date().toISOString().split('T')[0]),
        category: clampString(item.category, 80, 'Lainnya'),
        walletId: clampString(item.walletId, 80, ''),
        notes: clampString(item.notes, 500, ''),
        createdAt: clampString(item.createdAt, 40, new Date().toISOString()),
      };
      if (typeof item.toWalletId === 'string' && item.toWalletId.trim()) {
        record.toWalletId = clampString(item.toWalletId, 80);
      }
      return record;
    });
}

function sanitizeGoals(raw: unknown): SavingsGoalRecord[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .slice(0, 200)
    .map((item) => ({
      id: clampString(item.id, 80, `goal-${Date.now()}`),
      name: clampString(item.name, 120, 'Target Tabungan'),
      targetAmount: Math.max(0, finiteNumber(item.targetAmount, 0)),
      currentAmount: Math.max(0, finiteNumber(item.currentAmount, 0)),
      deadline: clampString(item.deadline, 20, ''),
      category: clampString(item.category, 80, 'Tabungan'),
      color: clampString(item.color, 80, 'from-emerald-500 to-teal-600'),
      iconName: clampString(item.iconName, 40, 'Target'),
      isCompleted: Boolean(item.isCompleted),
      createdAt: clampString(item.createdAt, 40, new Date().toISOString().split('T')[0]),
    }));
}

function sanitizeBudgets(raw: unknown): CategoryBudgetRecord[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .slice(0, 500)
    .map((item) => ({
      id: clampString(item.id, 80, `b-${Date.now()}`),
      category: clampString(item.category, 80, 'Lainnya'),
      monthlyLimit: Math.max(0, finiteNumber(item.monthlyLimit, 0)),
      monthYear: clampString(item.monthYear, 10, new Date().toISOString().slice(0, 7)),
      color: clampString(item.color, 40, '#f97316'),
    }));
}

function sanitizeRecurringBills(raw: unknown): RecurringBillRecord[] {
  if (!Array.isArray(raw)) return [];
  const allowedFreq = new Set(['daily', 'weekly', 'monthly', 'yearly']);
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .slice(0, 500)
    .map((item) => {
      const record: RecurringBillRecord = {
        id: clampString(item.id, 80, `rec-${Date.now()}`),
        name: clampString(item.name, 120, 'Tagihan'),
        amount: Math.max(0, finiteNumber(item.amount, 0)),
        type: item.type === 'income' ? 'income' : 'expense',
        category: clampString(item.category, 80, 'Tagihan & Utilitas'),
        walletId: clampString(item.walletId, 80, ''),
        frequency: allowedFreq.has(String(item.frequency))
          ? (item.frequency as RecurringBillRecord['frequency'])
          : 'monthly',
        nextDueDate: clampString(item.nextDueDate, 20, new Date().toISOString().split('T')[0]),
        isActive: item.isActive !== false,
      };
      if (typeof item.notes === 'string' && item.notes) {
        record.notes = clampString(item.notes, 300);
      }
      if (typeof item.lastPaidDate === 'string' && item.lastPaidDate) {
        record.lastPaidDate = clampString(item.lastPaidDate, 20);
      }
      return record;
    });
}

function sanitizeWorkspaceData(raw: unknown): WorkspaceData | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (
    !Array.isArray(obj.wallets) &&
    !Array.isArray(obj.transactions) &&
    !Array.isArray(obj.goals) &&
    !Array.isArray(obj.budgets) &&
    !Array.isArray(obj.recurringBills)
  ) {
    return null;
  }
  return {
    wallets: sanitizeWallets(obj.wallets),
    transactions: sanitizeTransactions(obj.transactions),
    goals: sanitizeGoals(obj.goals),
    budgets: sanitizeBudgets(obj.budgets),
    recurringBills: sanitizeRecurringBills(obj.recurringBills),
  };
}

function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pin, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPin(pin: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  const derived = crypto.scryptSync(pin, salt, 64);
  const expected = Buffer.from(hexHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function createRoomToken(roomId: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      roomId,
      exp: Date.now() + TOKEN_TTL_MS,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyRoomToken(token: string | undefined, roomId: string): boolean {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  const sigBuf = Buffer.from(sigB64);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      roomId?: string;
      exp?: number;
    };
    return parsed.roomId === roomId && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function extractBearerToken(req: Request): string | undefined {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return undefined;
  return auth.slice(7).trim();
}

const getWorkspaceStmt = db.prepare('SELECT * FROM workspaces WHERE room_id = ?');
const insertWorkspaceStmt = db.prepare(`
  INSERT INTO workspaces (room_id, passcode_hash, wallets, transactions, goals, budgets, recurring_bills, version, updated_at)
  VALUES (?, NULL, '[]', '[]', '[]', '[]', '[]', 1, ?)
`);
const updateWorkspaceDataStmt = db.prepare(`
  UPDATE workspaces
  SET wallets = ?, transactions = ?, goals = ?, budgets = ?, recurring_bills = ?, version = version + 1, updated_at = ?
  WHERE room_id = ?
`);
const updateWorkspacePinStmt = db.prepare(`
  UPDATE workspaces SET passcode_hash = ?, updated_at = ? WHERE room_id = ?
`);

function getOrCreateWorkspace(roomId: string): WorkspaceRow {
  let row = getWorkspaceStmt.get(roomId) as WorkspaceRow | undefined;
  if (!row) {
    const now = new Date().toISOString();
    insertWorkspaceStmt.run(roomId, now);
    row = getWorkspaceStmt.get(roomId) as WorkspaceRow;
  }
  return row;
}

function parseWorkspaceRow(row: WorkspaceRow): WorkspaceData {
  return {
    wallets: JSON.parse(row.wallets || '[]') as WalletRecord[],
    transactions: JSON.parse(row.transactions || '[]') as TransactionRecord[],
    goals: JSON.parse(row.goals || '[]') as SavingsGoalRecord[],
    budgets: JSON.parse(row.budgets || '[]') as CategoryBudgetRecord[],
    recurringBills: JSON.parse(row.recurring_bills || '[]') as RecurringBillRecord[],
  };
}

function isWorkspaceAuthorized(row: WorkspaceRow, token?: string): boolean {
  if (!row.passcode_hash) return true;
  return verifyRoomToken(token, row.room_id);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });
  const clients = new Map<WebSocket, ClientSubscription>();

  function getRoomDeviceCount(roomId: string): number {
    let count = 0;
    for (const sub of clients.values()) {
      if (sub.roomId === roomId && sub.authenticated && sub.ws.readyState === WebSocket.OPEN) {
        count++;
      }
    }
    return count;
  }

  function broadcastToRoom(
    roomId: string,
    payload: Record<string, unknown>,
    excludeWs?: WebSocket
  ) {
    const serialized = JSON.stringify(payload);
    for (const sub of clients.values()) {
      if (
        sub.roomId === roomId &&
        sub.authenticated &&
        sub.ws !== excludeWs &&
        sub.ws.readyState === WebSocket.OPEN
      ) {
        sub.ws.send(serialized);
      }
    }
  }

  function broadcastDeviceCount(roomId: string) {
    broadcastToRoom(roomId, {
      type: 'presence:count',
      roomId,
      connectedDevices: getRoomDeviceCount(roomId),
    });
  }

  wss.on('connection', (ws) => {
    clients.set(ws, {
      ws,
      roomId: '',
      clientId: '',
      authenticated: false,
    });

    ws.on('message', (rawMsg) => {
      try {
        const msg = JSON.parse(rawMsg.toString('utf8')) as {
          type?: string;
          roomId?: string;
          clientId?: string;
          token?: string;
          data?: unknown;
        };

        if (msg.type === 'subscribe') {
          const roomId = clampString(msg.roomId, 48, 'default') || 'default';
          if (!isValidRoomId(roomId)) {
            ws.send(JSON.stringify({ type: 'error', message: 'Kode ruang sync tidak valid.' }));
            return;
          }

          const row = getOrCreateWorkspace(roomId);
          const authorized = isWorkspaceAuthorized(row, msg.token);
          const prevSub = clients.get(ws);
          const prevRoomId = prevSub?.roomId;

          clients.set(ws, {
            ws,
            roomId,
            clientId: clampString(msg.clientId, 80, ''),
            authenticated: authorized,
          });

          if (prevRoomId && prevRoomId !== roomId) {
            broadcastDeviceCount(prevRoomId);
          }

          if (!authorized) {
            ws.send(
              JSON.stringify({
                type: 'workspace:locked',
                roomId,
                requiresPin: true,
              })
            );
            return;
          }

          const data = parseWorkspaceRow(row);
          ws.send(
            JSON.stringify({
              type: 'workspace:init',
              roomId,
              data,
              version: row.version,
              updatedAt: row.updated_at,
              requiresPin: Boolean(row.passcode_hash),
              connectedDevices: getRoomDeviceCount(roomId),
            })
          );

          broadcastDeviceCount(roomId);
          return;
        }

        if (msg.type === 'workspace:commit') {
          const sub = clients.get(ws);
          if (!sub || !sub.roomId) return;
          const row = getOrCreateWorkspace(sub.roomId);
          if (!isWorkspaceAuthorized(row, msg.token)) {
            ws.send(JSON.stringify({ type: 'workspace:locked', roomId: sub.roomId, requiresPin: true }));
            return;
          }
          const sanitized = sanitizeWorkspaceData(msg.data);
          if (!sanitized) return;

          const now = new Date().toISOString();
          updateWorkspaceDataStmt.run(
            JSON.stringify(sanitized.wallets),
            JSON.stringify(sanitized.transactions),
            JSON.stringify(sanitized.goals),
            JSON.stringify(sanitized.budgets),
            JSON.stringify(sanitized.recurringBills),
            now,
            sub.roomId
          );

          const updatedRow = getOrCreateWorkspace(sub.roomId);
          const payload = {
            type: 'workspace:updated',
            roomId: sub.roomId,
            data: sanitized,
            version: updatedRow.version,
            updatedAt: updatedRow.updated_at,
            sourceClientId: sub.clientId,
          };

          ws.send(JSON.stringify({ type: 'workspace:ack', version: updatedRow.version, updatedAt: updatedRow.updated_at }));
          broadcastToRoom(sub.roomId, payload, ws);
        }
      } catch {
        // Ignore malformed websocket frames
      }
    });

    ws.on('close', () => {
      const sub = clients.get(ws);
      clients.delete(ws);
      if (sub?.roomId && sub.authenticated) {
        broadcastDeviceCount(sub.roomId);
      }
    });
  });

  // REST API Routes
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/workspace/:roomId', (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || 'default');
    if (!isValidRoomId(roomId)) {
      res.status(400).json({ error: 'Kode ruang sync hanya boleh huruf, angka, "-" dan "_" (2-48 karakter).' });
      return;
    }

    const row = getOrCreateWorkspace(roomId);
    const token = extractBearerToken(req);
    const requiresPin = Boolean(row.passcode_hash);

    if (!isWorkspaceAuthorized(row, token)) {
      res.status(401).json({
        error: 'Ruang sync ini dilindungi PIN.',
        requiresPin: true,
        roomId,
      });
      return;
    }

    res.json({
      roomId,
      requiresPin,
      version: row.version,
      updatedAt: row.updated_at,
      connectedDevices: getRoomDeviceCount(roomId),
      data: parseWorkspaceRow(row),
    });
  });

  app.post('/api/workspace/:roomId/unlock', (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || 'default');
    if (!isValidRoomId(roomId)) {
      res.status(400).json({ error: 'Kode ruang sync tidak valid.' });
      return;
    }

    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    const row = getOrCreateWorkspace(roomId);

    if (!row.passcode_hash) {
      res.json({ token: createRoomToken(roomId), requiresPin: false });
      return;
    }

    if (!pin || !verifyPin(pin, row.passcode_hash)) {
      res.status(403).json({ error: 'PIN salah. Silakan coba lagi.' });
      return;
    }

    res.json({
      token: createRoomToken(roomId),
      requiresPin: true,
      version: row.version,
      updatedAt: row.updated_at,
      data: parseWorkspaceRow(row),
    });
  });

  app.put('/api/workspace/:roomId/pin', (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || 'default');
    if (!isValidRoomId(roomId)) {
      res.status(400).json({ error: 'Kode ruang sync tidak valid.' });
      return;
    }

    const row = getOrCreateWorkspace(roomId);
    const token = extractBearerToken(req);
    if (!isWorkspaceAuthorized(row, token)) {
      res.status(401).json({ error: 'Masukkan PIN saat ini terlebih dahulu sebelum mengubah PIN.' });
      return;
    }

    const newPin = typeof req.body?.newPin === 'string' ? req.body.newPin.trim() : '';
    if (newPin.length > 0 && (newPin.length < 4 || newPin.length > 32)) {
      res.status(400).json({ error: 'PIN harus terdiri dari 4 hingga 32 karakter.' });
      return;
    }

    const now = new Date().toISOString();
    const newHash = newPin.length > 0 ? hashPin(newPin) : null;
    updateWorkspacePinStmt.run(newHash, now, roomId);

    const newToken = newHash ? createRoomToken(roomId) : undefined;
    res.json({
      requiresPin: Boolean(newHash),
      token: newToken,
      updatedAt: now,
    });
  });

  app.post('/api/workspace/:roomId/sync', (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || 'default');
    if (!isValidRoomId(roomId)) {
      res.status(400).json({ error: 'Kode ruang sync tidak valid.' });
      return;
    }

    const row = getOrCreateWorkspace(roomId);
    const token = extractBearerToken(req);
    if (!isWorkspaceAuthorized(row, token)) {
      res.status(401).json({ error: 'Akses ditolak. Ruang sync dilindungi PIN.', requiresPin: true });
      return;
    }

    const sanitized = sanitizeWorkspaceData(req.body?.data);
    if (!sanitized) {
      res.status(400).json({ error: 'Format data keuangan tidak valid.' });
      return;
    }

    const clientId = clampString(req.body?.clientId, 80, '');
    const now = new Date().toISOString();
    updateWorkspaceDataStmt.run(
      JSON.stringify(sanitized.wallets),
      JSON.stringify(sanitized.transactions),
      JSON.stringify(sanitized.goals),
      JSON.stringify(sanitized.budgets),
      JSON.stringify(sanitized.recurringBills),
      now,
      roomId
    );

    const updatedRow = getOrCreateWorkspace(roomId);
    broadcastToRoom(roomId, {
      type: 'workspace:updated',
      roomId,
      data: sanitized,
      version: updatedRow.version,
      updatedAt: updatedRow.updated_at,
      sourceClientId: clientId,
    });

    res.json({
      ok: true,
      roomId,
      version: updatedRow.version,
      updatedAt: updatedRow.updated_at,
      connectedDevices: getRoomDeviceCount(roomId),
    });
  });

  app.get('/api/workspace/:roomId/download', (req: Request, res: Response) => {
    const roomId = String(req.params.roomId || 'default');
    if (!isValidRoomId(roomId)) {
      res.status(400).json({ error: 'Kode ruang sync tidak valid.' });
      return;
    }

    const row = getOrCreateWorkspace(roomId);
    const token = extractBearerToken(req);
    if (!isWorkspaceAuthorized(row, token)) {
      res.status(401).json({ error: 'Akses ditolak. Ruang sync dilindungi PIN.' });
      return;
    }

    const data = parseWorkspaceRow(row);
    const totalNetWorth = data.wallets.reduce((sum, w) => sum + w.balance, 0);
    const backup = {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      appName: 'SaveMoney App Pro',
      roomId,
      summary: {
        walletsCount: data.wallets.length,
        transactionsCount: data.transactions.length,
        goalsCount: data.goals.length,
        budgetsCount: data.budgets.length,
        recurringBillsCount: data.recurringBills.length,
        totalNetWorth,
      },
      data,
    };

    const dateStr = new Date().toISOString().split('T')[0];
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="SaveMoney_${roomId}_${dateStr}.json"`
    );
    res.send(JSON.stringify(backup, null, 2));
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`SaveMoney Live Sync server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
