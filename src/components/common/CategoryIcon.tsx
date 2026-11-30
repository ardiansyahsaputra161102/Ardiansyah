import React from 'react';
import {
  Briefcase,
  Award,
  TrendingUp,
  Laptop,
  Gift,
  PlusCircle,
  Utensils,
  Zap,
  ShoppingBag,
  Car,
  Film,
  HeartPulse,
  GraduationCap,
  HandHeart,
  HelpCircle,
  Building2,
  Building,
  Smartphone,
  CreditCard,
  Wallet,
  ShieldCheck,
  Plane,
  Home,
  ArrowLeftRight,
  ArrowRightLeft,
  ArrowDownLeft,
  ArrowUpRight,
  LucideProps,
} from 'lucide-react';
import { CATEGORIES } from '../../data/initialData';

const ICON_MAP: Record<string, React.FC<LucideProps>> = {
  Briefcase,
  Award,
  TrendingUp,
  Laptop,
  Gift,
  PlusCircle,
  Utensils,
  Zap,
  ShoppingBag,
  Car,
  Film,
  HeartPulse,
  GraduationCap,
  HandHeart,
  HelpCircle,
  Building2,
  Building,
  Smartphone,
  CreditCard,
  Wallet,
  ShieldCheck,
  Plane,
  Home,
  ArrowLeftRight,
  ArrowRightLeft,
  ArrowDownLeft,
  ArrowUpRight,
};

// Map of Indonesian category names to icon names and colors
const CATEGORY_LOOKUP: Record<string, { icon: string; color: string }> = {
  'Gaji Pokok': { icon: 'Briefcase', color: '#10b981' },
  'Bonus & THR': { icon: 'Award', color: '#059669' },
  'Investasi & Dividen': { icon: 'TrendingUp', color: '#3b82f6' },
  'Freelance & Side Job': { icon: 'Laptop', color: '#8b5cf6' },
  'Cashback & Hadiah': { icon: 'Gift', color: '#ec4899' },
  'Lainnya (Pemasukan)': { icon: 'PlusCircle', color: '#6b7280' },
  'Makanan & Minuman': { icon: 'Utensils', color: '#f97316' },
  'Tagihan & Utilitas': { icon: 'Zap', color: '#ef4444' },
  'Belanja & Kebutuhan': { icon: 'ShoppingBag', color: '#ec4899' },
  'Transportasi': { icon: 'Car', color: '#3b82f6' },
  'Hiburan & Rekreasi': { icon: 'Film', color: '#8b5cf6' },
  'Kesehatan & Medis': { icon: 'HeartPulse', color: '#06b6d4' },
  'Pendidikan & Kursus': { icon: 'GraduationCap', color: '#14b8a6' },
  'Donasi & Sosial': { icon: 'HandHeart', color: '#10b981' },
  'Lainnya (Pengeluaran)': { icon: 'HelpCircle', color: '#64748b' },
  'Transfer Antar Dompet': { icon: 'ArrowLeftRight', color: '#3b82f6' },
};

interface CategoryIconProps {
  name?: string;
  categoryName?: string;
  className?: string;
  size?: number | 'sm' | 'md' | 'lg';
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  name,
  categoryName,
  className,
  size = 'md',
}) => {
  const targetName = categoryName || name || '';
  const lookup = CATEGORY_LOOKUP[targetName];
  const iconKey = lookup ? lookup.icon : targetName;
  const IconComponent = ICON_MAP[iconKey] || HelpCircle;

  let sizeNum = 20;
  if (typeof size === 'number') {
    sizeNum = size;
  } else if (size === 'sm') {
    sizeNum = 14;
  } else if (size === 'md') {
    sizeNum = 18;
  } else if (size === 'lg') {
    sizeNum = 24;
  }

  const defaultClasses = lookup
    ? `w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0`
    : `w-5 h-5 shrink-0`;

  if (categoryName && lookup) {
    return (
      <div
        className={className || defaultClasses}
        style={{ backgroundColor: lookup.color }}
      >
        <IconComponent size={sizeNum} className="text-white" />
      </div>
    );
  }

  return <IconComponent className={className || `w-5 h-5`} size={sizeNum} />;
};
