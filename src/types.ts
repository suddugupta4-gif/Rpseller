export type CustomerType = 'gang' | 'civilian';

export type NavTab = 'my-dashboard' | 'team-dashboard' | 'sales-log' | 'settings';

export type SellerColorKey =
  | 'emerald'
  | 'amber'
  | 'sky'
  | 'rose'
  | 'violet'
  | 'teal';

export interface Seller {
  id: string;
  name: string;
  role: string;
  color: SellerColorKey;
  createdAt: string;
}

export interface Sale {
  id: string;
  sellerId: string;
  customerName: string;
  customerType: CustomerType;
  gangName: string;
  packetsSold: number;
  totalReceived: number;
  costPerPacket: number;
  notes: string;
  soldAt: string; // ISO 8601 string
}

export interface Settings {
  costPerPacket: number;
  civilianPricePerPacket: number;
  gangPricePerPacket: number;
  teamPin: string;
}

export interface SellerStats {
  totalPackets: number;
  totalRevenue: number;
  totalCost: number;
  totalProfit: number;
  salesCount: number;
  gangSalesCount: number;
  gangPackets: number;
  gangRevenue: number;
  gangProfit: number;
  civilianSalesCount: number;
  civilianPackets: number;
  civilianRevenue: number;
  civilianProfit: number;
}

export interface LeaderboardEntry extends SellerStats {
  seller: Seller;
}

export interface CustomerSummary {
  customerName: string;
  customerType: CustomerType;
  gangName: string;
  totalPackets: number;
  totalSpent: number;
  totalProfit: number;
  salesCount: number;
  lastPurchaseAt: string;
}

export interface DailyTrendPoint {
  dateKey: string; // YYYY-MM-DD
  label: string; // e.g. Dec 18
  revenue: number;
  profit: number;
  packets: number;
  salesCount: number;
}

export interface CustomerSuggestion {
  name: string;
  customerType: CustomerType;
  gangName: string;
  lastPurchaseAt: string;
}

export interface SalesFilter {
  search: string;
  sellerId: string; // 'all' or seller id
  customerType: 'all' | CustomerType;
  dateFrom: string; // YYYY-MM-DD or ''
  dateTo: string; // YYYY-MM-DD or ''
}

export type DataSourceMode = 'api' | 'local';

export const SELLER_COLOR_OPTIONS: ReadonlyArray<{
  key: SellerColorKey;
  label: string;
  avatarBg: string;
  avatarText: string;
  swatch: string;
}> = [
  {
    key: 'emerald',
    label: 'Emerald',
    avatarBg: 'bg-emerald-500/15',
    avatarText: 'text-emerald-300',
    swatch: '#10b981',
  },
  {
    key: 'amber',
    label: 'Amber',
    avatarBg: 'bg-amber-500/15',
    avatarText: 'text-amber-300',
    swatch: '#d97706',
  },
  {
    key: 'sky',
    label: 'Steel Blue',
    avatarBg: 'bg-sky-500/15',
    avatarText: 'text-sky-300',
    swatch: '#38bdf8',
  },
  {
    key: 'teal',
    label: 'Teal',
    avatarBg: 'bg-teal-500/15',
    avatarText: 'text-teal-300',
    swatch: '#14b8a6',
  },
  {
    key: 'violet',
    label: 'Slate Violet',
    avatarBg: 'bg-violet-500/15',
    avatarText: 'text-violet-300',
    swatch: '#8b5cf6',
  },
  {
    key: 'rose',
    label: 'Crimson',
    avatarBg: 'bg-rose-500/15',
    avatarText: 'text-rose-300',
    swatch: '#f43f5e',
  },
];

export function getSellerColorStyle(color: SellerColorKey) {
  return (
    SELLER_COLOR_OPTIONS.find((item) => item.key === color) ??
    SELLER_COLOR_OPTIONS[0]
  );
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
