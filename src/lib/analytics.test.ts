import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDefaultTotal,
  calculateSaleCost,
  calculateSaleProfit,
  computeCustomerBreakdown,
  computeDailyTrend,
  computeLeaderboard,
  computeSellerStats,
  filterSales,
  formatCurrency,
  salesToCsv,
} from './analytics';
import type { Sale, Seller } from '../types';

const sellers: Seller[] = [
  {
    id: 's1',
    name: 'Marcus Vance',
    role: 'Lead Distributor',
    color: 'emerald',
    createdAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 's2',
    name: 'Elena Rios',
    role: 'Street Runner',
    color: 'amber',
    createdAt: '2026-12-01T10:00:00.000Z',
  },
];

const sales: Sale[] = [
  {
    id: 't1',
    sellerId: 's1',
    customerName: 'Darnell Cole',
    customerType: 'gang',
    gangName: 'Ballas',
    packetsSold: 10,
    totalReceived: 2800,
    costPerPacket: 150,
    notes: 'Mirror Park drop, "rush"',
    soldAt: '2026-12-17T18:30:00.000Z',
  },
  {
    id: 't2',
    sellerId: 's1',
    customerName: 'Jamie Wu',
    customerType: 'civilian',
    gangName: '',
    packetsSold: 4,
    totalReceived: 1400,
    costPerPacket: 150,
    notes: '',
    soldAt: '2026-12-18T12:00:00.000Z',
  },
  {
    id: 't3',
    sellerId: 's2',
    customerName: 'Darnell Cole',
    customerType: 'gang',
    gangName: 'Ballas',
    packetsSold: 5,
    totalReceived: 1300,
    costPerPacket: 150,
    notes: 'Regular repeat order',
    soldAt: '2026-12-18T14:00:00.000Z',
  },
];

test('cost and profit calculations handle normal and negative margins', () => {
  assert.equal(calculateSaleCost(10, 150), 1500);
  assert.equal(calculateSaleProfit(2800, 10, 150), 1300);
  assert.equal(calculateSaleProfit(1000, 10, 150), -500);
  assert.equal(calculateSaleProfit(0, -5, 150), 0);
});

test('default pricing switches between gang and civilian rates', () => {
  const settings = { civilianPricePerPacket: 350, gangPricePerPacket: 280 };
  assert.equal(calculateDefaultTotal(10, 'gang', settings), 2800);
  assert.equal(calculateDefaultTotal(4, 'civilian', settings), 1400);
});

test('computeSellerStats calculates scoped and overall totals accurately', () => {
  const marcus = computeSellerStats(sales, 's1');
  assert.equal(marcus.salesCount, 2);
  assert.equal(marcus.totalPackets, 14);
  assert.equal(marcus.totalRevenue, 4200);
  assert.equal(marcus.totalProfit, 2100);
  assert.equal(marcus.gangSalesCount, 1);
  assert.equal(marcus.civilianSalesCount, 1);

  const all = computeSellerStats(sales);
  assert.equal(all.salesCount, 3);
  assert.equal(all.totalPackets, 19);
  assert.equal(all.totalRevenue, 5500);
  assert.equal(all.totalProfit, 2650);
});

test('computeLeaderboard sorts sellers by profit descending', () => {
  const board = computeLeaderboard(sellers, sales);
  assert.equal(board[0].seller.id, 's1');
  assert.equal(board[0].totalProfit, 2100);
  assert.equal(board[1].seller.id, 's2');
  assert.equal(board[1].totalProfit, 550);
});

test('computeCustomerBreakdown groups repeat buyers case-insensitively', () => {
  const customers = computeCustomerBreakdown(sales);
  assert.equal(customers.length, 2);
  assert.equal(customers[0].customerName, 'Darnell Cole');
  assert.equal(customers[0].totalPackets, 15);
  assert.equal(customers[0].totalSpent, 4100);
  assert.equal(customers[0].salesCount, 2);
});

test('filterSales filters by search, seller, type, and date range', () => {
  const map = new Map(sellers.map((s) => [s.id, s]));
  const byGang = filterSales(
    sales,
    { search: 'ballas', sellerId: 'all', customerType: 'gang', dateFrom: '', dateTo: '' },
    map,
  );
  assert.equal(byGang.length, 2);

  const bySeller = filterSales(
    sales,
    { search: '', sellerId: 's2', customerType: 'all', dateFrom: '', dateTo: '' },
    map,
  );
  assert.equal(bySeller.length, 1);
  assert.equal(bySeller[0].id, 't3');
});

test('computeDailyTrend aggregates into fixed day buckets', () => {
  const trend = computeDailyTrend(sales, 3, new Date('2026-12-18T16:00:00.000Z'));
  assert.equal(trend.length, 3);
  assert.equal(trend[2].packets, 9);
  assert.equal(trend[2].revenue, 2700);
});

test('salesToCsv properly escapes commas and quotes', () => {
  const map = new Map(sellers.map((s) => [s.id, s]));
  const csv = salesToCsv([sales[0]], map);
  assert.ok(csv.includes('"Mirror Park drop, ""rush"""'));
  assert.ok(csv.includes('Marcus Vance'));
  assert.ok(csv.includes('1300.00'));
});

test('formatCurrency formats positive and negative amounts', () => {
  assert.equal(formatCurrency(2800), '$2,800');
  assert.equal(formatCurrency(-450.5), '-$450.5');
});
