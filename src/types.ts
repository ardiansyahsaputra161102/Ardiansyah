export type WalletType = 'bank' | 'cash' | 'ewallet' | 'investment';

export interface Wallet {
  id: string;
  name: string;
  accountNumber: string;
  type: WalletType;
  balance: number;
  color: string;
  iconName: string;
  createdAt: string;
}

export type TransactionType = 'income' | 'expense' | 'transfer';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  date: string; // YYYY-MM-DD
  category: string;
  walletId: string;
  toWalletId?: string; // For transfer
  notes: string;
  createdAt: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string; // YYYY-MM-DD
  category: string;
  color: string;
  iconName: string;
  isCompleted: boolean;
  createdAt: string;
}

export interface CategoryBudget {
  id: string;
  category: string;
  monthlyLimit: number;
  monthYear: string; // YYYY-MM
  color: string;
}

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface RecurringBill {
  id: string;
  name: string;
  amount: number;
  type: 'expense' | 'income';
  category: string;
  walletId: string;
  frequency: RecurringFrequency;
  nextDueDate: string; // YYYY-MM-DD
  isActive: boolean;
  notes?: string;
  lastPaidDate?: string;
}

export type ActiveTab = 
  | 'dashboard'
  | 'wallets'
  | 'transactions'
  | 'budgets'
  | 'goals'
  | 'calendar'
  | 'recurring'
  | 'reports';

export interface FilterState {
  search: string;
  type: 'all' | TransactionType;
  walletId: 'all' | string;
  category: 'all' | string;
  startDate: string;
  endDate: string;
}

export interface DatabaseBackup {
  version: string;
  exportedAt: string;
  appName: string;
  summary: {
    walletsCount: number;
    transactionsCount: number;
    goalsCount: number;
    budgetsCount: number;
    recurringBillsCount: number;
    totalNetWorth: number;
  };
  data: {
    wallets: Wallet[];
    transactions: Transaction[];
    goals: SavingsGoal[];
    budgets: CategoryBudget[];
    recurringBills: RecurringBill[];
  };
}

export interface RestoreResult {
  success: boolean;
  message: string;
  error?: string;
  stats?: {
    wallets: number;
    transactions: number;
    goals: number;
    budgets: number;
    recurringBills: number;
  };
}
