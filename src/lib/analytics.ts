import type {
  CustomerSuggestion,
  CustomerSummary,
  CustomerType,
  DailyTrendPoint,
  LeaderboardEntry,
  Sale,
  SalesFilter,
  Seller,
  SellerStats,
  Settings,
} from '../types';

export function calculateSaleCost(packetsSold: number, costPerPacket: number): number {
  const safePackets = Number.isFinite(packetsSold) ? Math.max(0, packetsSold) : 0;
  const safeCost = Number.isFinite(costPerPacket) ? Math.max(0, costPerPacket) : 0;
  return roundMoney(safePackets * safeCost);
}

export function calculateSaleProfit(
  totalReceived: number,
  packetsSold: number,
  costPerPacket: number,
): number {
  const safeReceived = Number.isFinite(totalReceived) ? totalReceived : 0;
  return roundMoney(safeReceived - calculateSaleCost(packetsSold, costPerPacket));
}

export function calculateDefaultTotal(
  packetsSold: number,
  customerType: CustomerType,
  settings: Pick<Settings, 'civilianPricePerPacket' | 'gangPricePerPacket'>,
): number {
  const safePackets = Number.isFinite(packetsSold) ? Math.max(0, packetsSold) : 0;
  const unitPrice =
    customerType === 'gang'
      ? settings.gangPricePerPacket
      : settings.civilianPricePerPacket;
  return roundMoney(safePackets * Math.max(0, unitPrice));
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function computeSellerStats(sales: readonly Sale[], sellerId?: string): SellerStats {
  const scoped = sellerId ? sales.filter((s) => s.sellerId === sellerId) : sales;
  const stats: SellerStats = {
    totalPackets: 0,
    totalRevenue: 0,
    totalCost: 0,
    totalProfit: 0,
    salesCount: 0,
    gangSalesCount: 0,
    gangPackets: 0,
    gangRevenue: 0,
    gangProfit: 0,
    civilianSalesCount: 0,
    civilianPackets: 0,
    civilianRevenue: 0,
    civilianProfit: 0,
  };

  for (const sale of scoped) {
    const cost = calculateSaleCost(sale.packetsSold, sale.costPerPacket);
    const profit = roundMoney(sale.totalReceived - cost);

    stats.totalPackets += sale.packetsSold;
    stats.totalRevenue = roundMoney(stats.totalRevenue + sale.totalReceived);
    stats.totalCost = roundMoney(stats.totalCost + cost);
    stats.totalProfit = roundMoney(stats.totalProfit + profit);
    stats.salesCount += 1;

    if (sale.customerType === 'gang') {
      stats.gangSalesCount += 1;
      stats.gangPackets += sale.packetsSold;
      stats.gangRevenue = roundMoney(stats.gangRevenue + sale.totalReceived);
      stats.gangProfit = roundMoney(stats.gangProfit + profit);
    } else {
      stats.civilianSalesCount += 1;
      stats.civilianPackets += sale.packetsSold;
      stats.civilianRevenue = roundMoney(stats.civilianRevenue + sale.totalReceived);
      stats.civilianProfit = roundMoney(stats.civilianProfit + profit);
    }
  }

  return stats;
}

export function computeLeaderboard(
  sellers: readonly Seller[],
  sales: readonly Sale[],
): LeaderboardEntry[] {
  return sellers
    .map((seller) => ({
      seller,
      ...computeSellerStats(sales, seller.id),
    }))
    .sort((a, b) => {
      if (b.totalProfit !== a.totalProfit) return b.totalProfit - a.totalProfit;
      if (b.totalRevenue !== a.totalRevenue) return b.totalRevenue - a.totalRevenue;
      return b.totalPackets - a.totalPackets;
    });
}

export function computeCustomerBreakdown(sales: readonly Sale[]): CustomerSummary[] {
  const map = new Map<string, CustomerSummary>();

  for (const sale of sales) {
    const key = sale.customerName.trim().toLowerCase();
    if (!key) continue;

    const profit = calculateSaleProfit(
      sale.totalReceived,
      sale.packetsSold,
      sale.costPerPacket,
    );
    const existing = map.get(key);

    if (!existing) {
      map.set(key, {
        customerName: sale.customerName.trim(),
        customerType: sale.customerType,
        gangName: sale.customerType === 'gang' ? sale.gangName.trim() : '',
        totalPackets: sale.packetsSold,
        totalSpent: roundMoney(sale.totalReceived),
        totalProfit: profit,
        salesCount: 1,
        lastPurchaseAt: sale.soldAt,
      });
    } else {
      existing.totalPackets += sale.packetsSold;
      existing.totalSpent = roundMoney(existing.totalSpent + sale.totalReceived);
      existing.totalProfit = roundMoney(existing.totalProfit + profit);
      existing.salesCount += 1;
      if (sale.soldAt > existing.lastPurchaseAt) {
        existing.lastPurchaseAt = sale.soldAt;
        existing.customerType = sale.customerType;
        existing.gangName = sale.customerType === 'gang' ? sale.gangName.trim() : '';
        existing.customerName = sale.customerName.trim();
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    if (b.totalSpent !== a.totalSpent) return b.totalSpent - a.totalSpent;
    return b.totalPackets - a.totalPackets;
  });
}

export function computeUniqueCustomerCount(sales: readonly Sale[]): number {
  const set = new Set<string>();
  for (const sale of sales) {
    const normalized = sale.customerName.trim().toLowerCase();
    if (normalized) set.add(normalized);
  }
  return set.size;
}

export function getUniqueCustomerSuggestions(
  sales: readonly Sale[],
): CustomerSuggestion[] {
  const map = new Map<string, CustomerSuggestion>();

  for (const sale of sales) {
    const trimmed = sale.customerName.trim();
    const key = trimmed.toLowerCase();
    if (!key) continue;

    const existing = map.get(key);
    if (!existing || sale.soldAt > existing.lastPurchaseAt) {
      map.set(key, {
        name: trimmed,
        customerType: sale.customerType,
        gangName: sale.customerType === 'gang' ? sale.gangName.trim() : '',
        lastPurchaseAt: sale.soldAt,
      });
    }
  }

  return Array.from(map.values()).sort((a, b) =>
    b.lastPurchaseAt.localeCompare(a.lastPurchaseAt),
  );
}

export function toLocalDateKey(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatShortDateLabel(dateKey: string): string {
  const [yearStr, monthStr, dayStr] = dateKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  if (!year || !month || !day) return dateKey;
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function computeDailyTrend(
  sales: readonly Sale[],
  days = 10,
  referenceDate: Date = new Date(),
): DailyTrendPoint[] {
  const buckets = new Map<string, DailyTrendPoint>();

  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(referenceDate);
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const key = toLocalDateKey(d.toISOString());
    buckets.set(key, {
      dateKey: key,
      label: formatShortDateLabel(key),
      revenue: 0,
      profit: 0,
      packets: 0,
      salesCount: 0,
    });
  }

  for (const sale of sales) {
    const key = toLocalDateKey(sale.soldAt);
    if (!key) continue;
    const bucket = buckets.get(key);
    if (!bucket) continue;
    bucket.revenue = roundMoney(bucket.revenue + sale.totalReceived);
    bucket.profit = roundMoney(
      bucket.profit +
        calculateSaleProfit(sale.totalReceived, sale.packetsSold, sale.costPerPacket),
    );
    bucket.packets += sale.packetsSold;
    bucket.salesCount += 1;
  }

  return Array.from(buckets.values());
}

export function filterSales(
  sales: readonly Sale[],
  filter: SalesFilter,
  sellersById: ReadonlyMap<string, Seller>,
): Sale[] {
  const query = filter.search.trim().toLowerCase();

  return sales
    .filter((sale) => {
      if (filter.sellerId !== 'all' && sale.sellerId !== filter.sellerId) {
        return false;
      }
      if (filter.customerType !== 'all' && sale.customerType !== filter.customerType) {
        return false;
      }

      const saleDay = toLocalDateKey(sale.soldAt);
      if (filter.dateFrom && saleDay && saleDay < filter.dateFrom) {
        return false;
      }
      if (filter.dateTo && saleDay && saleDay > filter.dateTo) {
        return false;
      }

      if (query) {
        const sellerName = sellersById.get(sale.sellerId)?.name.toLowerCase() ?? '';
        const haystack = [
          sale.customerName.toLowerCase(),
          sale.gangName.toLowerCase(),
          sale.notes.toLowerCase(),
          sellerName,
        ].join(' ');
        if (!haystack.includes(query)) {
          return false;
        }
      }

      return true;
    })
    .sort((a, b) => b.soldAt.localeCompare(a.soldAt));
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function salesToCsv(
  sales: readonly Sale[],
  sellersById: ReadonlyMap<string, Seller>,
): string {
  const headers = [
    'Date & Time',
    'Seller',
    'Customer',
    'Customer Type',
    'Gang Name',
    'Packets Sold',
    'Money Received',
    'Cost per Packet',
    'Total Cost',
    'Profit',
    'Notes',
  ];

  const rows = sales.map((sale) => {
    const sellerName = sellersById.get(sale.sellerId)?.name ?? 'Unknown';
    const totalCost = calculateSaleCost(sale.packetsSold, sale.costPerPacket);
    const profit = roundMoney(sale.totalReceived - totalCost);

    return [
      sale.soldAt,
      sellerName,
      sale.customerName,
      sale.customerType === 'gang' ? 'Gang' : 'Civilian',
      sale.customerType === 'gang' ? sale.gangName : '',
      sale.packetsSold,
      sale.totalReceived.toFixed(2),
      sale.costPerPacket.toFixed(2),
      totalCost.toFixed(2),
      profit.toFixed(2),
      sale.notes,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

export function formatCurrency(value: number): string {
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  return `${sign}$${abs.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: abs % 1 === 0 ? 0 : 2,
  })}`;
}

export function formatNumber(value: number): string {
  return value.toLocaleString('en-US');
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function toDateTimeLocalInputValue(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}
