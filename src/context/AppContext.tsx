import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import {
  Wallet,
  Transaction,
  SavingsGoal,
  CategoryBudget,
  RecurringBill,
  ActiveTab,
  FilterState,
  DatabaseBackup,
  RestoreResult,
} from '../types';
import {
  INITIAL_WALLETS,
  INITIAL_TRANSACTIONS,
  INITIAL_SAVINGS_GOALS,
  INITIAL_BUDGETS,
  INITIAL_RECURRING_BILLS,
} from '../data/initialData';
import { calculateNextDueDate } from '../utils/formatters';
import { generateCleanCSV, downloadCSVFile } from '../utils/csvExporter';
import { generateMonthlyPDF } from '../utils/pdfExporter';
import { safeStorage } from '../utils/safeStorage';
import confetti from 'canvas-confetti';

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  variant?: 'danger' | 'primary';
  onConfirm: () => void;
}

interface WorkspaceSnapshot {
  wallets: Wallet[];
  transactions: Transaction[];
  goals: SavingsGoal[];
  budgets: CategoryBudget[];
  recurringBills: RecurringBill[];
}

interface AppContextType {
  // Theme
  isDark: boolean;
  toggleTheme: () => void;

  // Navigation
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;

  // Wallets
  wallets: Wallet[];
  totalNetWorth: number;
  addWallet: (wallet: Omit<Wallet, 'id' | 'createdAt'>) => void;
  updateWallet: (id: string, updates: Partial<Wallet>) => void;
  deleteWallet: (id: string) => void;

  // Transactions
  transactions: Transaction[];
  addTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  updateTransaction: (id: string, updates: Omit<Transaction, 'id' | 'createdAt'>) => void;
  deleteTransaction: (id: string) => void;

  // Savings Goals
  goals: SavingsGoal[];
  addGoal: (goal: Omit<SavingsGoal, 'id' | 'createdAt' | 'isCompleted'>) => void;
  updateGoal: (id: string, updates: Partial<SavingsGoal>) => void;
  deleteGoal: (id: string) => void;
  depositToGoal: (goalId: string, walletId: string, amount: number, note?: string) => boolean;
  toggleGoalCompletion: (id: string) => void;

  // Budgets
  budgets: CategoryBudget[];
  currentMonthYear: string;
  setCurrentMonthYear: (my: string) => void;
  setBudget: (category: string, limit: number, monthYear: string, color?: string) => void;
  deleteBudget: (id: string) => void;
  copyLastMonthBudgets: (currentMY: string) => number;

  // Recurring Bills
  recurringBills: RecurringBill[];
  addRecurringBill: (bill: Omit<RecurringBill, 'id'>) => void;
  updateRecurringBill: (id: string, updates: Partial<RecurringBill>) => void;
  deleteRecurringBill: (id: string) => void;
  payRecurringBill: (id: string) => boolean;

  // Filters & Quick Action Modal
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  isTxModalOpen: boolean;
  setIsTxModalOpen: (open: boolean) => void;
  editingTx: Transaction | null;
  setEditingTx: (tx: Transaction | null) => void;
  isBackupModalOpen: boolean;
  setIsBackupModalOpen: (open: boolean) => void;
  isInstallModalOpen: boolean;
  setIsInstallModalOpen: (open: boolean) => void;
  isPdfModalOpen: boolean;
  setIsPdfModalOpen: (open: boolean) => void;
  isBankImportModalOpen: boolean;
  setIsBankImportModalOpen: (open: boolean) => void;
  bankImportTargetWalletId: string | null;
  setBankImportTargetWalletId: (walletId: string | null) => void;
  batchImportTransactions: (
    importedTxs: Array<Omit<Transaction, 'id' | 'createdAt'>>,
    updateBalance: boolean
  ) => number;
  confirmDialog: ConfirmDialogOptions | null;
  openConfirmDialog: (options: ConfirmDialogOptions) => void;
  closeConfirmDialog: () => void;
  installPromptAvailable: boolean;
  promptInstallPWA: () => Promise<void>;

  // Live Multi-Device Sync
  syncRoomId: string;
  setSyncRoomId: (roomId: string) => void;
  connectedDevices: number;
  isLiveConnected: boolean;
  isSavingToServer: boolean;
  lastSavedAt: string | null;
  syncError: string | null;
  requiresPin: boolean;
  isPinLocked: boolean;
  isSyncModalOpen: boolean;
  setIsSyncModalOpen: (open: boolean) => void;
  saveNowToServer: () => Promise<boolean>;
  unlockSyncRoom: (pin: string) => Promise<{ ok: boolean; error?: string }>;
  updateSyncRoomPin: (newPin: string) => Promise<{ ok: boolean; error?: string }>;
  downloadServerBackup: () => Promise<void>;

  // Data management
  resetDataToDefault: () => void;
  exportToCSV: (
    customTxs?: Transaction[],
    options?: {
      title?: string;
      filenamePrefix?: string;
      includeSummarySections?: boolean;
    }
  ) => void;
  exportMonthlyPDF: (monthYear?: string, filterWalletId?: string) => void;
  exportDatabaseToJSON: () => DatabaseBackup;
  downloadJSONBackup: () => void;
  importDatabaseFromJSON: (jsonData: any) => RestoreResult;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const ROOM_ID_REGEX = /^[a-zA-Z0-9_-]{2,48}$/;

const CLEAN_RESET_FLAG = 'savemoney_clean_reset_v1';
if (typeof window !== 'undefined' && safeStorage.getItem(CLEAN_RESET_FLAG) !== 'done') {
  safeStorage.removeItem('savemoney_wallets');
  safeStorage.removeItem('savemoney_transactions');
  safeStorage.removeItem('savemoney_goals');
  safeStorage.removeItem('savemoney_budgets');
  safeStorage.removeItem('savemoney_recurring');
  safeStorage.setItem(CLEAN_RESET_FLAG, 'done');
}

function loadSavedJSON<T>(key: string, fallback: T): T {
  const saved = safeStorage.getItem(key);
  if (!saved) return fallback;
  try {
    return JSON.parse(saved) as T;
  } catch {
    return fallback;
  }
}

function getInitialRoomId(): string {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get('sync')?.trim() || '';
    if (ROOM_ID_REGEX.test(fromUrl)) {
      safeStorage.setItem('savemoney_sync_room', fromUrl);
      return fromUrl;
    }
  }
  const saved = safeStorage.getItem('savemoney_sync_room')?.trim() || '';
  if (ROOM_ID_REGEX.test(saved)) return saved;
  return 'default';
}

function createClientId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `client-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function isSnapshotEmpty(s: WorkspaceSnapshot): boolean {
  return (
    s.wallets.length === 0 &&
    s.transactions.length === 0 &&
    s.goals.length === 0 &&
    s.budgets.length === 0 &&
    s.recurringBills.length === 0
  );
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Theme State
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = safeStorage.getItem('savemoney_theme');
    if (saved) return saved === 'dark';
    return typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      safeStorage.setItem('savemoney_theme', 'dark');
    } else {
      root.classList.remove('dark');
      safeStorage.setItem('savemoney_theme', 'light');
    }
  }, [isDark]);

  const toggleTheme = () => setIsDark(prev => !prev);

  // Navigation State
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');

  // Month-Year Selection for Budgets and Reports (default: current YYYY-MM)
  const [currentMonthYear, setCurrentMonthYear] = useState<string>(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  });

  // Financial States
  const [wallets, setWallets] = useState<Wallet[]>(() =>
    loadSavedJSON('savemoney_wallets', INITIAL_WALLETS)
  );
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    loadSavedJSON('savemoney_transactions', INITIAL_TRANSACTIONS)
  );
  const [goals, setGoals] = useState<SavingsGoal[]>(() =>
    loadSavedJSON('savemoney_goals', INITIAL_SAVINGS_GOALS)
  );
  const [budgets, setBudgets] = useState<CategoryBudget[]>(() =>
    loadSavedJSON('savemoney_budgets', INITIAL_BUDGETS)
  );
  const [recurringBills, setRecurringBills] = useState<RecurringBill[]>(() =>
    loadSavedJSON('savemoney_recurring', INITIAL_RECURRING_BILLS)
  );

  // Synchronous ref of latest state so batched actions (e.g. payRecurringBill) compose atomically
  const snapshotRef = useRef<WorkspaceSnapshot>({
    wallets,
    transactions,
    goals,
    budgets,
    recurringBills,
  });
  snapshotRef.current = { wallets, transactions, goals, budgets, recurringBills };

  // Filters State
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    type: 'all',
    walletId: 'all',
    category: 'all',
    startDate: '',
    endDate: '',
  });

  // Modal State
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [isBankImportModalOpen, setIsBankImportModalOpen] = useState(false);
  const [bankImportTargetWalletId, setBankImportTargetWalletId] = useState<string | null>(null);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogOptions | null>(null);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  // Live Multi-Device Sync State
  const [syncRoomId, setSyncRoomIdState] = useState<string>(() => getInitialRoomId());
  const [syncToken, setSyncToken] = useState<string | undefined>(undefined);
  const [connectedDevices, setConnectedDevices] = useState<number>(1);
  const [isLiveConnected, setIsLiveConnected] = useState<boolean>(false);
  const [isSavingToServer, setIsSavingToServer] = useState<boolean>(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [requiresPin, setRequiresPin] = useState<boolean>(false);
  const [isPinLocked, setIsPinLocked] = useState<boolean>(false);

  const clientIdRef = useRef<string>(createClientId());
  const syncRoomIdRef = useRef<string>(syncRoomId);
  syncRoomIdRef.current = syncRoomId;
  const syncTokenRef = useRef<string | undefined>(syncToken);
  syncTokenRef.current = syncToken;
  const wsRef = useRef<WebSocket | null>(null);
  const pendingPushTimerRef = useRef<number | null>(null);

  const openConfirmDialog = (options: ConfirmDialogOptions) => setConfirmDialog(options);
  const closeConfirmDialog = () => setConfirmDialog(null);

  // Listen for PWA beforeinstallprompt
  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const promptInstallPWA = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
    } else {
      setIsInstallModalOpen(true);
    }
  };

  // Sync to LocalStorage safely
  useEffect(() => {
    safeStorage.setItem('savemoney_wallets', JSON.stringify(wallets));
  }, [wallets]);

  useEffect(() => {
    safeStorage.setItem('savemoney_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    safeStorage.setItem('savemoney_goals', JSON.stringify(goals));
  }, [goals]);

  useEffect(() => {
    safeStorage.setItem('savemoney_budgets', JSON.stringify(budgets));
  }, [budgets]);

  useEffect(() => {
    safeStorage.setItem('savemoney_recurring', JSON.stringify(recurringBills));
  }, [recurringBills]);

  const applyRemoteSnapshot = useCallback((data: WorkspaceSnapshot) => {
    const next: WorkspaceSnapshot = {
      wallets: Array.isArray(data.wallets) ? data.wallets : [],
      transactions: Array.isArray(data.transactions) ? data.transactions : [],
      goals: Array.isArray(data.goals) ? data.goals : [],
      budgets: Array.isArray(data.budgets) ? data.budgets : [],
      recurringBills: Array.isArray(data.recurringBills) ? data.recurringBills : [],
    };
    snapshotRef.current = next;
    setWallets(next.wallets);
    setTransactions(next.transactions);
    setGoals(next.goals);
    setBudgets(next.budgets);
    setRecurringBills(next.recurringBills);
  }, []);

  const pushSnapshotToServer = useCallback(async (snapshot: WorkspaceSnapshot): Promise<boolean> => {
    const roomId = syncRoomIdRef.current;
    const token = syncTokenRef.current;
    setIsSavingToServer(true);
    setSyncError(null);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`/api/workspace/${encodeURIComponent(roomId)}/sync`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          clientId: clientIdRef.current,
          data: snapshot,
        }),
      });

      if (response.status === 401) {
        setIsPinLocked(true);
        setRequiresPin(true);
        setSyncError('Ruang sinkronisasi dikunci PIN. Buka kunci untuk menyimpan.');
        return false;
      }

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        setSyncError(errBody.error || 'Gagal menyimpan ke server.');
        return false;
      }

      const resData = await response.json();
      setLastSavedAt(resData.updatedAt || new Date().toISOString());
      if (typeof resData.connectedDevices === 'number') {
        setConnectedDevices(resData.connectedDevices);
      }
      return true;
    } catch {
      setSyncError('Koneksi ke server terputus. Perubahan tetap tersimpan di perangkat ini.');
      return false;
    } finally {
      setIsSavingToServer(false);
    }
  }, []);

  const scheduleServerPush = useCallback(() => {
    if (pendingPushTimerRef.current !== null) {
      window.clearTimeout(pendingPushTimerRef.current);
    }
    pendingPushTimerRef.current = window.setTimeout(() => {
      pendingPushTimerRef.current = null;
      void pushSnapshotToServer(snapshotRef.current);
    }, 30);
  }, [pushSnapshotToServer]);

  const applyLocalMutation = useCallback(
    (updater: (prev: WorkspaceSnapshot) => WorkspaceSnapshot) => {
      const next = updater(snapshotRef.current);
      snapshotRef.current = next;
      setWallets(next.wallets);
      setTransactions(next.transactions);
      setGoals(next.goals);
      setBudgets(next.budgets);
      setRecurringBills(next.recurringBills);
      scheduleServerPush();
    },
    [scheduleServerPush]
  );

  // Connect WebSocket + HTTP sync for live 2-device updates
  useEffect(() => {
    let isDisposed = false;
    let reconnectTimer: number | null = null;
    let attempt = 0;

    const hydrateViaHttp = async () => {
      try {
        const headers: Record<string, string> = {};
        if (syncToken) headers['Authorization'] = `Bearer ${syncToken}`;
        const res = await fetch(`/api/workspace/${encodeURIComponent(syncRoomId)}`, { headers });
        if (isDisposed) return;

        if (res.status === 401) {
          setIsPinLocked(true);
          setRequiresPin(true);
          return;
        }
        if (!res.ok) return;
        const payload = await res.json();
        setRequiresPin(Boolean(payload.requiresPin));
        setIsPinLocked(false);
        setLastSavedAt(payload.updatedAt || null);
        if (typeof payload.connectedDevices === 'number') {
          setConnectedDevices(payload.connectedDevices);
        }

        const remoteData = payload.data as WorkspaceSnapshot;
        if (payload.version === 1 && isSnapshotEmpty(remoteData) && !isSnapshotEmpty(snapshotRef.current)) {
          await pushSnapshotToServer(snapshotRef.current);
        } else {
          applyRemoteSnapshot(remoteData);
        }
      } catch {
        // Handled by reconnect loop
      }
    };

    const connectWebSocket = () => {
      if (isDisposed || typeof window === 'undefined') return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;

      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          if (isDisposed) {
            ws.close();
            return;
          }
          attempt = 0;
          setIsLiveConnected(true);
          setSyncError(null);
          ws.send(
            JSON.stringify({
              type: 'subscribe',
              roomId: syncRoomId,
              clientId: clientIdRef.current,
              token: syncToken,
            })
          );
        };

        ws.onmessage = (event) => {
          if (isDisposed) return;
          try {
            const msg = JSON.parse(event.data as string);
            if (msg.type === 'workspace:locked') {
              setIsPinLocked(true);
              setRequiresPin(true);
              return;
            }
            if (msg.type === 'workspace:init') {
              setIsPinLocked(false);
              setRequiresPin(Boolean(msg.requiresPin));
              setLastSavedAt(msg.updatedAt || null);
              if (typeof msg.connectedDevices === 'number') {
                setConnectedDevices(msg.connectedDevices);
              }
              const remoteData = msg.data as WorkspaceSnapshot;
              if (msg.version === 1 && isSnapshotEmpty(remoteData) && !isSnapshotEmpty(snapshotRef.current)) {
                void pushSnapshotToServer(snapshotRef.current);
              } else {
                applyRemoteSnapshot(remoteData);
              }
              return;
            }
            if (msg.type === 'workspace:updated') {
              if (msg.sourceClientId === clientIdRef.current) return;
              setLastSavedAt(msg.updatedAt || new Date().toISOString());
              applyRemoteSnapshot(msg.data as WorkspaceSnapshot);
              return;
            }
            if (msg.type === 'presence:count') {
              if (typeof msg.connectedDevices === 'number') {
                setConnectedDevices(msg.connectedDevices);
              }
            }
          } catch {
            // Ignore malformed socket message
          }
        };

        ws.onclose = () => {
          if (isDisposed) return;
          setIsLiveConnected(false);
          attempt += 1;
          const delay = Math.min(5000, 1200 * attempt);
          reconnectTimer = window.setTimeout(() => {
            void hydrateViaHttp();
            connectWebSocket();
          }, delay);
        };

        ws.onerror = () => {
          setIsLiveConnected(false);
        };
      } catch {
        setIsLiveConnected(false);
      }
    };

    void hydrateViaHttp();
    connectWebSocket();

    return () => {
      isDisposed = true;
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [syncRoomId, syncToken, applyRemoteSnapshot, pushSnapshotToServer]);

  const setSyncRoomId = (rawRoomId: string) => {
    const cleaned = rawRoomId.trim() || 'default';
    if (!ROOM_ID_REGEX.test(cleaned)) {
      setSyncError('Kode ruang hanya boleh huruf, angka, "-" atau "_" (2-48 karakter).');
      return;
    }
    setSyncError(null);
    setSyncToken(undefined);
    setIsPinLocked(false);
    safeStorage.setItem('savemoney_sync_room', cleaned);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (cleaned === 'default') {
        url.searchParams.delete('sync');
      } else {
        url.searchParams.set('sync', cleaned);
      }
      window.history.replaceState({}, '', url.toString());
    }
    setSyncRoomIdState(cleaned);
  };

  const saveNowToServer = async (): Promise<boolean> => {
    return pushSnapshotToServer(snapshotRef.current);
  };

  const unlockSyncRoom = async (pin: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/workspace/${encodeURIComponent(syncRoomId)}/unlock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: body.error || 'PIN salah.' };
      }
      setSyncToken(body.token);
      setIsPinLocked(false);
      setRequiresPin(Boolean(body.requiresPin));
      if (body.data) {
        applyRemoteSnapshot(body.data as WorkspaceSnapshot);
      }
      if (body.updatedAt) setLastSavedAt(body.updatedAt);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Gagal menghubungi server.' };
    }
  };

  const updateSyncRoomPin = async (newPin: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (syncTokenRef.current) headers['Authorization'] = `Bearer ${syncTokenRef.current}`;
      const res = await fetch(`/api/workspace/${encodeURIComponent(syncRoomId)}/pin`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ newPin }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: body.error || 'Gagal memperbarui PIN.' };
      }
      setRequiresPin(Boolean(body.requiresPin));
      setSyncToken(body.token);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Gagal menghubungi server.' };
    }
  };

  // Net worth calculation
  const totalNetWorth = wallets.reduce((acc, curr) => acc + curr.balance, 0);

  // --- Wallet Actions ---
  const addWallet = (walletData: Omit<Wallet, 'id' | 'createdAt'>) => {
    const newWallet: Wallet = {
      ...walletData,
      id: `w-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      createdAt: new Date().toISOString().split('T')[0],
    };
    applyLocalMutation(prev => ({
      ...prev,
      wallets: [newWallet, ...prev.wallets],
    }));
  };

  const updateWallet = (id: string, updates: Partial<Wallet>) => {
    applyLocalMutation(prev => ({
      ...prev,
      wallets: prev.wallets.map(w => (w.id === id ? { ...w, ...updates } : w)),
    }));
  };

  const deleteWallet = (id: string) => {
    applyLocalMutation(prev => ({
      ...prev,
      wallets: prev.wallets.filter(w => w.id !== id),
    }));
  };

  // --- Transaction Actions ---
  const addTransaction = (txData: Omit<Transaction, 'id' | 'createdAt'>) => {
    const newTx: Transaction = {
      ...txData,
      id: `tx-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      createdAt: new Date().toISOString(),
    };

    applyLocalMutation(prev => {
      const nextWallets = prev.wallets.map(w => {
        if (newTx.type === 'income' && w.id === newTx.walletId) {
          return { ...w, balance: w.balance + newTx.amount };
        }
        if (newTx.type === 'expense' && w.id === newTx.walletId) {
          return { ...w, balance: w.balance - newTx.amount };
        }
        if (newTx.type === 'transfer' && newTx.toWalletId) {
          if (w.id === newTx.walletId) return { ...w, balance: w.balance - newTx.amount };
          if (w.id === newTx.toWalletId) return { ...w, balance: w.balance + newTx.amount };
        }
        return w;
      });
      return {
        ...prev,
        wallets: nextWallets,
        transactions: [newTx, ...prev.transactions],
      };
    });
  };

  const updateTransaction = (id: string, updates: Omit<Transaction, 'id' | 'createdAt'>) => {
    applyLocalMutation(prev => {
      const oldTx = prev.transactions.find(t => t.id === id);
      if (!oldTx) return prev;

      const deltaByWallet: Record<string, number> = {};
      const addDelta = (wId: string | undefined, amount: number) => {
        if (!wId) return;
        deltaByWallet[wId] = (deltaByWallet[wId] || 0) + amount;
      };

      // Revert old impact
      if (oldTx.type === 'income') addDelta(oldTx.walletId, -oldTx.amount);
      else if (oldTx.type === 'expense') addDelta(oldTx.walletId, oldTx.amount);
      else if (oldTx.type === 'transfer' && oldTx.toWalletId) {
        addDelta(oldTx.walletId, oldTx.amount);
        addDelta(oldTx.toWalletId, -oldTx.amount);
      }

      // Apply new impact
      if (updates.type === 'income') addDelta(updates.walletId, updates.amount);
      else if (updates.type === 'expense') addDelta(updates.walletId, -updates.amount);
      else if (updates.type === 'transfer' && updates.toWalletId) {
        addDelta(updates.walletId, -updates.amount);
        addDelta(updates.toWalletId, updates.amount);
      }

      return {
        ...prev,
        wallets: prev.wallets.map(w =>
          deltaByWallet[w.id] ? { ...w, balance: w.balance + deltaByWallet[w.id] } : w
        ),
        transactions: prev.transactions.map(t => (t.id === id ? { ...t, ...updates } : t)),
      };
    });
  };

  const deleteTransaction = (id: string) => {
    applyLocalMutation(prev => {
      const oldTx = prev.transactions.find(t => t.id === id);
      if (!oldTx) return prev;

      const nextWallets = prev.wallets.map(w => {
        if (oldTx.type === 'income' && w.id === oldTx.walletId) {
          return { ...w, balance: w.balance - oldTx.amount };
        }
        if (oldTx.type === 'expense' && w.id === oldTx.walletId) {
          return { ...w, balance: w.balance + oldTx.amount };
        }
        if (oldTx.type === 'transfer' && oldTx.toWalletId) {
          if (w.id === oldTx.walletId) return { ...w, balance: w.balance + oldTx.amount };
          if (w.id === oldTx.toWalletId) return { ...w, balance: w.balance - oldTx.amount };
        }
        return w;
      });

      return {
        ...prev,
        wallets: nextWallets,
        transactions: prev.transactions.filter(t => t.id !== id),
      };
    });
  };

  const batchImportTransactions = (
    importedTxs: Array<Omit<Transaction, 'id' | 'createdAt'>>,
    updateBalance: boolean
  ): number => {
    if (!importedTxs || importedTxs.length === 0) return 0;

    const baseTimestamp = Date.now();
    const newItems: Transaction[] = importedTxs.map((item, idx) => ({
      ...item,
      id: `tx-bank-${baseTimestamp}-${idx}-${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date(baseTimestamp - idx * 1000).toISOString(),
    }));

    applyLocalMutation(prev => {
      let nextWallets = prev.wallets;
      if (updateBalance) {
        const deltaMap: Record<string, number> = {};
        for (const t of newItems) {
          if (!deltaMap[t.walletId]) deltaMap[t.walletId] = 0;
          if (t.type === 'income') {
            deltaMap[t.walletId] += t.amount;
          } else if (t.type === 'expense') {
            deltaMap[t.walletId] -= t.amount;
          } else if (t.type === 'transfer' && t.toWalletId) {
            deltaMap[t.walletId] -= t.amount;
            if (!deltaMap[t.toWalletId]) deltaMap[t.toWalletId] = 0;
            deltaMap[t.toWalletId] += t.amount;
          }
        }
        nextWallets = prev.wallets.map(w => {
          const delta = deltaMap[w.id];
          return delta !== undefined ? { ...w, balance: w.balance + delta } : w;
        });
      }
      return {
        ...prev,
        wallets: nextWallets,
        transactions: [...newItems, ...prev.transactions],
      };
    });

    try {
      confetti({
        particleCount: 50,
        spread: 70,
        origin: { y: 0.6 },
      });
    } catch {
      // ignore
    }

    return newItems.length;
  };

  // --- Savings Goals Actions ---
  const addGoal = (goalData: Omit<SavingsGoal, 'id' | 'createdAt' | 'isCompleted'>) => {
    const newGoal: SavingsGoal = {
      ...goalData,
      id: `goal-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      isCompleted: goalData.currentAmount >= goalData.targetAmount,
      createdAt: new Date().toISOString().split('T')[0],
    };
    applyLocalMutation(prev => ({
      ...prev,
      goals: [newGoal, ...prev.goals],
    }));
  };

  const updateGoal = (id: string, updates: Partial<SavingsGoal>) => {
    let celebrate = false;
    applyLocalMutation(prev => ({
      ...prev,
      goals: prev.goals.map(g => {
        if (g.id === id) {
          const updated = { ...g, ...updates };
          if (updated.currentAmount >= updated.targetAmount && !g.isCompleted) {
            updated.isCompleted = true;
            celebrate = true;
          }
          return updated;
        }
        return g;
      }),
    }));
    if (celebrate) {
      try {
        confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
      } catch {
        // ignore
      }
    }
  };

  const deleteGoal = (id: string) => {
    applyLocalMutation(prev => ({
      ...prev,
      goals: prev.goals.filter(g => g.id !== id),
    }));
  };

  const depositToGoal = (goalId: string, walletId: string, amount: number, note?: string): boolean => {
    const wallet = snapshotRef.current.wallets.find(w => w.id === walletId);
    const goal = snapshotRef.current.goals.find(g => g.id === goalId);
    if (!wallet || !goal || amount <= 0) return false;

    let celebrate = false;
    const newTx: Transaction = {
      id: `tx-goal-${Date.now()}`,
      type: 'expense',
      amount,
      date: new Date().toISOString().split('T')[0],
      category: 'Investasi & Dividen',
      walletId,
      notes: note || `Alokasi Tabungan: ${goal.name}`,
      createdAt: new Date().toISOString(),
    };

    applyLocalMutation(prev => ({
      ...prev,
      wallets: prev.wallets.map(w => (w.id === walletId ? { ...w, balance: w.balance - amount } : w)),
      transactions: [newTx, ...prev.transactions],
      goals: prev.goals.map(g => {
        if (g.id === goalId) {
          const newAmount = g.currentAmount + amount;
          const completed = newAmount >= g.targetAmount;
          if (completed && !g.isCompleted) celebrate = true;
          return {
            ...g,
            currentAmount: newAmount,
            isCompleted: completed,
          };
        }
        return g;
      }),
    }));

    if (celebrate) {
      try {
        confetti({ particleCount: 100, spread: 80, origin: { y: 0.5 } });
      } catch {
        // ignore
      }
    }

    return true;
  };

  const toggleGoalCompletion = (id: string) => {
    let celebrate = false;
    applyLocalMutation(prev => ({
      ...prev,
      goals: prev.goals.map(g => {
        if (g.id === id) {
          const isComp = !g.isCompleted;
          if (isComp) celebrate = true;
          return { ...g, isCompleted: isComp };
        }
        return g;
      }),
    }));
    if (celebrate) {
      try {
        confetti({ particleCount: 60, spread: 60 });
      } catch {
        // ignore
      }
    }
  };

  // --- Budget Actions ---
  const setBudget = (category: string, limit: number, monthYear: string, color = '#f97316') => {
    applyLocalMutation(prev => {
      const existing = prev.budgets.find(b => b.category === category && b.monthYear === monthYear);
      if (existing) {
        return {
          ...prev,
          budgets: prev.budgets.map(b => (b.id === existing.id ? { ...b, monthlyLimit: limit } : b)),
        };
      }
      const newB: CategoryBudget = {
        id: `b-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        category,
        monthlyLimit: limit,
        monthYear,
        color,
      };
      return {
        ...prev,
        budgets: [...prev.budgets, newB],
      };
    });
  };

  const deleteBudget = (id: string) => {
    applyLocalMutation(prev => ({
      ...prev,
      budgets: prev.budgets.filter(b => b.id !== id),
    }));
  };

  const copyLastMonthBudgets = (currentMY: string): number => {
    const [year, month] = currentMY.split('-').map(Number);
    const prevDate = new Date(year, month - 2, 1);
    const prevMY = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;

    const prevBudgets = snapshotRef.current.budgets.filter(b => b.monthYear === prevMY);
    if (prevBudgets.length === 0) return 0;

    let copiedCount = 0;
    applyLocalMutation(prev => {
      const currentList = [...prev.budgets];
      prevBudgets.forEach(pb => {
        const exists = currentList.find(b => b.category === pb.category && b.monthYear === currentMY);
        if (!exists) {
          currentList.push({
            ...pb,
            id: `b-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            monthYear: currentMY,
          });
          copiedCount++;
        }
      });
      return {
        ...prev,
        budgets: currentList,
      };
    });

    return copiedCount;
  };

  // --- Recurring Bills Actions ---
  const addRecurringBill = (billData: Omit<RecurringBill, 'id'>) => {
    const newBill: RecurringBill = {
      ...billData,
      id: `rec-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
    };
    applyLocalMutation(prev => ({
      ...prev,
      recurringBills: [newBill, ...prev.recurringBills],
    }));
  };

  const updateRecurringBill = (id: string, updates: Partial<RecurringBill>) => {
    applyLocalMutation(prev => ({
      ...prev,
      recurringBills: prev.recurringBills.map(b => (b.id === id ? { ...b, ...updates } : b)),
    }));
  };

  const deleteRecurringBill = (id: string) => {
    applyLocalMutation(prev => ({
      ...prev,
      recurringBills: prev.recurringBills.filter(b => b.id !== id),
    }));
  };

  const payRecurringBill = (id: string): boolean => {
    const bill = snapshotRef.current.recurringBills.find(b => b.id === id);
    if (!bill) return false;

    const todayStr = new Date().toISOString().split('T')[0];

    const tx: Omit<Transaction, 'id' | 'createdAt'> = {
      type: bill.type,
      amount: bill.amount,
      date: todayStr,
      category: bill.category,
      walletId: bill.walletId,
      notes: `Tagihan Rutin: ${bill.name} (${bill.notes || ''})`,
    };
    addTransaction(tx);

    const nextDate = calculateNextDueDate(bill.nextDueDate, bill.frequency);
    updateRecurringBill(id, {
      nextDueDate: nextDate,
      lastPaidDate: todayStr,
    });

    return true;
  };

  // --- Reset & Export Data ---
  const resetDataToDefault = () => {
    applyLocalMutation(() => ({
      wallets: INITIAL_WALLETS,
      transactions: INITIAL_TRANSACTIONS,
      goals: INITIAL_SAVINGS_GOALS,
      budgets: INITIAL_BUDGETS,
      recurringBills: INITIAL_RECURRING_BILLS,
    }));
    safeStorage.removeItem('savemoney_wallets');
    safeStorage.removeItem('savemoney_transactions');
    safeStorage.removeItem('savemoney_goals');
    safeStorage.removeItem('savemoney_budgets');
    safeStorage.removeItem('savemoney_recurring');
  };

  const exportToCSV = (
    customTxs?: Transaction[],
    options?: {
      title?: string;
      filenamePrefix?: string;
      includeSummarySections?: boolean;
    }
  ) => {
    const txList = customTxs || transactions;
    const dateStr = new Date().toISOString().split('T')[0];
    const fileName = `${options?.filenamePrefix || 'SaveMoney_Laporan_Keuangan'}_${dateStr}.csv`;

    const csvString = generateCleanCSV({
      transactions: txList,
      wallets,
      goals,
      budgets,
      recurringBills,
      title: options?.title || 'Laporan Riwayat Mutasi Keuangan Lengkap',
      includeSummarySections: options?.includeSummarySections ?? true,
    });

    downloadCSVFile(csvString, fileName);
  };

  const exportMonthlyPDF = (monthYear?: string, filterWalletId = 'all') => {
    const targetMonthYear = monthYear || currentMonthYear;
    const doc = generateMonthlyPDF({
      monthYear: targetMonthYear,
      transactions,
      wallets,
      budgets,
      goals,
      recurringBills,
      filterWalletId,
    });
    doc.save(`SaveMoney_Laporan_${targetMonthYear}.pdf`);
  };

  // --- JSON Database Backup & Restore ---
  const exportDatabaseToJSON = (): DatabaseBackup => {
    return {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      appName: 'SaveMoney App Pro',
      summary: {
        walletsCount: wallets.length,
        transactionsCount: transactions.length,
        goalsCount: goals.length,
        budgetsCount: budgets.length,
        recurringBillsCount: recurringBills.length,
        totalNetWorth,
      },
      data: {
        wallets,
        transactions,
        goals,
        budgets,
        recurringBills,
      },
    };
  };

  const downloadJSONBackup = () => {
    const backupData = exportDatabaseToJSON();
    const jsonString = JSON.stringify(backupData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStr = new Date().toISOString().split('T')[0];
    link.setAttribute('href', url);
    link.setAttribute('download', `SaveMoney_Backup_${dateStr}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const downloadServerBackup = async () => {
    try {
      const headers: Record<string, string> = {};
      if (syncTokenRef.current) headers['Authorization'] = `Bearer ${syncTokenRef.current}`;
      const res = await fetch(`/api/workspace/${encodeURIComponent(syncRoomId)}/download`, {
        headers,
      });
      if (!res.ok) {
        downloadJSONBackup();
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const dateStr = new Date().toISOString().split('T')[0];
      link.setAttribute('href', url);
      link.setAttribute('download', `SaveMoney_${syncRoomId}_${dateStr}.json`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      downloadJSONBackup();
    }
  };

  const importDatabaseFromJSON = (input: any): RestoreResult => {
    try {
      let parsedData: any = input;
      if (typeof input === 'string') {
        try {
          parsedData = JSON.parse(input);
        } catch (e: any) {
          return {
            success: false,
            message: 'Format berkas tidak valid. Pastikan berkas berformat JSON yang benar.',
            error: e.message || 'JSON Parse Error',
          };
        }
      }

      if (!parsedData || typeof parsedData !== 'object') {
        return {
          success: false,
          message: 'Struktur data cadangan tidak dikenali atau kosong.',
        };
      }

      const source = parsedData.data && typeof parsedData.data === 'object' ? parsedData.data : parsedData;

      const restoredWallets: Wallet[] = Array.isArray(source.wallets) ? source.wallets : [];
      const restoredTransactions: Transaction[] = Array.isArray(source.transactions) ? source.transactions : [];
      const restoredGoals: SavingsGoal[] = Array.isArray(source.goals) ? source.goals : [];
      const restoredBudgets: CategoryBudget[] = Array.isArray(source.budgets) ? source.budgets : [];
      const restoredRecurring: RecurringBill[] = Array.isArray(source.recurringBills)
        ? source.recurringBills
        : Array.isArray(source.recurring)
        ? source.recurring
        : [];

      if (
        restoredWallets.length === 0 &&
        restoredTransactions.length === 0 &&
        restoredGoals.length === 0 &&
        restoredBudgets.length === 0 &&
        restoredRecurring.length === 0
      ) {
        return {
          success: false,
          message: 'Berkas JSON tidak memuat entitas keuangan yang valid (Dompet, Transaksi, Anggaran, dsb).',
        };
      }

      applyLocalMutation(() => ({
        wallets: restoredWallets,
        transactions: restoredTransactions,
        goals: restoredGoals,
        budgets: restoredBudgets,
        recurringBills: restoredRecurring,
      }));

      safeStorage.setItem('savemoney_wallets', JSON.stringify(restoredWallets));
      safeStorage.setItem('savemoney_transactions', JSON.stringify(restoredTransactions));
      safeStorage.setItem('savemoney_goals', JSON.stringify(restoredGoals));
      safeStorage.setItem('savemoney_budgets', JSON.stringify(restoredBudgets));
      safeStorage.setItem('savemoney_recurring', JSON.stringify(restoredRecurring));

      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch {
        // Ignore in environments without canvas
      }

      return {
        success: true,
        message: 'Pemulihan data berhasil dan langsung tersinkron ke semua perangkat Anda!',
        stats: {
          wallets: restoredWallets.length,
          transactions: restoredTransactions.length,
          goals: restoredGoals.length,
          budgets: restoredBudgets.length,
          recurringBills: restoredRecurring.length,
        },
      };
    } catch (err: any) {
      return {
        success: false,
        message: 'Gagal memproses pemulihan data.',
        error: err?.message || String(err),
      };
    }
  };

  return (
    <AppContext.Provider
      value={{
        isDark,
        toggleTheme,
        activeTab,
        setActiveTab,
        wallets,
        totalNetWorth,
        addWallet,
        updateWallet,
        deleteWallet,
        transactions,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        goals,
        addGoal,
        updateGoal,
        deleteGoal,
        depositToGoal,
        toggleGoalCompletion,
        budgets,
        currentMonthYear,
        setCurrentMonthYear,
        setBudget,
        deleteBudget,
        copyLastMonthBudgets,
        recurringBills,
        addRecurringBill,
        updateRecurringBill,
        deleteRecurringBill,
        payRecurringBill,
        filters,
        setFilters,
        isTxModalOpen,
        setIsTxModalOpen,
        editingTx,
        setEditingTx,
        isBackupModalOpen,
        setIsBackupModalOpen,
        isInstallModalOpen,
        setIsInstallModalOpen,
        isPdfModalOpen,
        setIsPdfModalOpen,
        isBankImportModalOpen,
        setIsBankImportModalOpen,
        bankImportTargetWalletId,
        setBankImportTargetWalletId,
        batchImportTransactions,
        confirmDialog,
        openConfirmDialog,
        closeConfirmDialog,
        installPromptAvailable: !!deferredPrompt,
        promptInstallPWA,
        syncRoomId,
        setSyncRoomId,
        connectedDevices,
        isLiveConnected,
        isSavingToServer,
        lastSavedAt,
        syncError,
        requiresPin,
        isPinLocked,
        isSyncModalOpen,
        setIsSyncModalOpen,
        saveNowToServer,
        unlockSyncRoom,
        updateSyncRoomPin,
        downloadServerBackup,
        resetDataToDefault,
        exportToCSV,
        exportMonthlyPDF,
        exportDatabaseToJSON,
        downloadJSONBackup,
        importDatabaseFromJSON,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
