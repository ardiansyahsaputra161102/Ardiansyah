import { Wallet, Transaction, SavingsGoal, CategoryBudget, RecurringBill } from '../types';

export const INITIAL_WALLETS: Wallet[] = [];

export const CATEGORIES = {
  income: [
    { name: 'Gaji Pokok', color: '#10b981', icon: 'Briefcase' },
    { name: 'Bonus & THR', color: '#059669', icon: 'Award' },
    { name: 'Investasi & Dividen', color: '#3b82f6', icon: 'TrendingUp' },
    { name: 'Freelance & Side Job', color: '#8b5cf6', icon: 'Laptop' },
    { name: 'Cashback & Hadiah', color: '#ec4899', icon: 'Gift' },
    { name: 'Lainnya (Pemasukan)', color: '#6b7280', icon: 'PlusCircle' },
  ],
  expense: [
    { name: 'Makanan & Minuman', color: '#f97316', icon: 'Utensils' },
    { name: 'Tagihan & Utilitas', color: '#ef4444', icon: 'Zap' },
    { name: 'Belanja & Kebutuhan', color: '#ec4899', icon: 'ShoppingBag' },
    { name: 'Transportasi', color: '#3b82f6', icon: 'Car' },
    { name: 'Hiburan & Rekreasi', color: '#8b5cf6', icon: 'Film' },
    { name: 'Kesehatan & Medis', color: '#06b6d4', icon: 'HeartPulse' },
    { name: 'Pendidikan & Kursus', color: '#14b8a6', icon: 'GraduationCap' },
    { name: 'Donasi & Sosial', color: '#10b981', icon: 'HandHeart' },
    { name: 'Lainnya (Pengeluaran)', color: '#64748b', icon: 'HelpCircle' },
  ],
};

export const INITIAL_TRANSACTIONS: Transaction[] = [];

export const INITIAL_SAVINGS_GOALS: SavingsGoal[] = [];

export const INITIAL_BUDGETS: CategoryBudget[] = [];

export const INITIAL_RECURRING_BILLS: RecurringBill[] = [];
