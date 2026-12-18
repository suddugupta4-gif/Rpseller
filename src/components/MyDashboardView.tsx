import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus } from 'lucide-react';
import type { Sale, Seller } from '../types';
import {
  calculateSaleProfit,
  computeDailyTrend,
  computeSellerStats,
  formatCurrency,
  formatDateTime,
  formatNumber,
} from '../lib/analytics';
import { CustomerTypeBadge } from './CustomerTypeBadge';

interface MyDashboardViewProps {
  seller: Seller;
  sales: Sale[];
  onOpenLogSale: () => void;
  onViewAllSales: () => void;
  onEditSale: (sale: Sale) => void;
}

export function MyDashboardView({
  seller,
  sales,
  onOpenLogSale,
  onViewAllSales,
  onEditSale,
}: MyDashboardViewProps) {
  const mySales = useMemo(
    () =>
      sales
        .filter((s) => s.sellerId === seller.id)
        .sort((a, b) => b.soldAt.localeCompare(a.soldAt)),
    [sales, seller.id],
  );

  const stats = useMemo(() => computeSellerStats(mySales), [mySales]);
  const trend = useMemo(() => computeDailyTrend(mySales, 7), [mySales]);

  const gangPct =
    stats.totalRevenue > 0
      ? Math.round((stats.gangRevenue / stats.totalRevenue) * 100)
      : 0;
  const civilianPct = stats.totalRevenue > 0 ? 100 - gangPct : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#8B99A8]">
            {seller.role || 'Team seller'} · Personal overview
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-[#E6EDF3] mt-1">
            Welcome back, {seller.name.split(' ')[0]}
          </h2>
        </div>
        <p className="text-xs text-[#8B99A8]">
          Showing your recorded sales and profit
        </p>
      </div>

      {/* KPI Strip */}
      <section
        aria-label="Personal metrics"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="bg-[#11161C] border border-[#1F2933] rounded-xl p-4 sm:p-5">
          <p className="text-xs text-[#8B99A8]">Total Profit</p>
          <p className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-emerald-400 mt-1.5">
            {formatCurrency(stats.totalProfit)}
          </p>
          <p className="text-xs text-[#5C6B7A] mt-1">
            After {formatCurrency(stats.totalCost)} packet cost
          </p>
        </div>

        <div className="bg-[#11161C] border border-[#1F2933] rounded-xl p-4 sm:p-5">
          <p className="text-xs text-[#8B99A8]">Total Revenue</p>
          <p className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-[#E6EDF3] mt-1.5">
            {formatCurrency(stats.totalRevenue)}
          </p>
          <p className="text-xs text-[#5C6B7A] mt-1">
            {stats.salesCount} {stats.salesCount === 1 ? 'sale' : 'sales'} recorded
          </p>
        </div>

        <div className="bg-[#11161C] border border-[#1F2933] rounded-xl p-4 sm:p-5">
          <p className="text-xs text-[#8B99A8]">Packets Sold</p>
          <p className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-[#E6EDF3] mt-1.5">
            {formatNumber(stats.totalPackets)}
          </p>
          <p className="text-xs text-[#5C6B7A] mt-1">
            Avg{' '}
            {stats.salesCount > 0
              ? Math.round((stats.totalPackets / stats.salesCount) * 10) / 10
              : 0}{' '}
            per sale
          </p>
        </div>

        <div className="bg-[#11161C] border border-[#1F2933] rounded-xl p-4 sm:p-5">
          <p className="text-xs text-[#8B99A8]">Sales Count</p>
          <p className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-[#E6EDF3] mt-1.5">
            {stats.salesCount}
          </p>
          <p className="text-xs text-[#5C6B7A] mt-1">
            {stats.gangSalesCount} gang · {stats.civilianSalesCount} civilian
          </p>
        </div>
      </section>

      {/* Split: 7-Day Activity + Gang vs Civilian Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        <section className="lg:col-span-2 bg-[#11161C] border border-[#1F2933] rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h3 className="text-sm font-semibold text-[#E6EDF3]">
              Last 7 days profit &amp; revenue
            </h3>
            <span className="text-xs text-[#8B99A8]">Daily totals</span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trend} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#1F2933" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="#5C6B7A"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  width={52}
                  stroke="#5C6B7A"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => {
                    const n = Number(v);
                    if (n >= 1000) return `$${n % 1000 === 0 ? n / 1000 : (n / 1000).toFixed(1)}k`;
                    return `$${n}`;
                  }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }}
                  contentStyle={{
                    backgroundColor: '#161D25',
                    border: '1px solid #2D3B48',
                    borderRadius: '8px',
                    color: '#E6EDF3',
                    fontSize: '12px',
                  }}
                  labelStyle={{ color: '#8B99A8', marginBottom: '4px' }}
                  itemStyle={{ color: '#E6EDF3' }}
                  formatter={(value, name) => [
                    formatCurrency(Number(value ?? 0)),
                    name === 'profit' ? 'Profit' : 'Revenue',
                  ]}
                />
                <Bar
                  dataKey="revenue"
                  fill="#334155"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="profit"
                  fill="#10B981"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-[#11161C] border border-[#1F2933] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[#E6EDF3]">
              Gang vs civilian split
            </h3>
            <p className="text-xs text-[#8B99A8] mt-1">
              Share of your total revenue
            </p>

            {/* Clean horizontal proportion bar */}
            <div className="mt-5 h-2.5 w-full rounded bg-[#090B0E] overflow-hidden flex">
              {gangPct > 0 ? (
                <div
                  className="bg-amber-500 h-full"
                  style={{ width: `${gangPct}%` }}
                  aria-label={`Gang revenue ${gangPct}%`}
                />
              ) : null}
              {civilianPct > 0 ? (
                <div
                  className="bg-slate-500 h-full"
                  style={{ width: `${civilianPct}%` }}
                  aria-label={`Civilian revenue ${civilianPct}%`}
                />
              ) : null}
            </div>

            <div className="mt-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-amber-400">Gang buyers</p>
                  <p className="text-xs text-[#8B99A8] mt-0.5 font-mono tabular-nums">
                    {stats.gangSalesCount}{' '}
                    {stats.gangSalesCount === 1 ? 'sale' : 'sales'} ·{' '}
                    {formatNumber(stats.gangPackets)} pkts
                  </p>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <p className="text-sm font-semibold text-[#E6EDF3]">
                    {formatCurrency(stats.gangRevenue)}
                  </p>
                  <p className="text-xs text-[#8B99A8]">{gangPct}%</p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#1F2933] flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-300">Civilian buyers</p>
                  <p className="text-xs text-[#8B99A8] mt-0.5 font-mono tabular-nums">
                    {stats.civilianSalesCount}{' '}
                    {stats.civilianSalesCount === 1 ? 'sale' : 'sales'} ·{' '}
                    {formatNumber(stats.civilianPackets)} pkts
                  </p>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <p className="text-sm font-semibold text-[#E6EDF3]">
                    {formatCurrency(stats.civilianRevenue)}
                  </p>
                  <p className="text-xs text-[#8B99A8]">{civilianPct}%</p>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenLogSale}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#161D25] hover:bg-[#1F2933] border border-[#2D3B48] text-sm font-medium text-[#E6EDF3] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            Log another sale
          </button>
        </section>
      </div>

      {/* Recent Sales */}
      <section className="bg-[#11161C] border border-[#1F2933] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1F2933] flex items-center justify-between gap-4">
          <h3 className="text-sm font-semibold text-[#E6EDF3]">Your recent sales</h3>
          {mySales.length > 0 ? (
            <button
              type="button"
              onClick={onViewAllSales}
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300 cursor-pointer"
            >
              View full log
            </button>
          ) : null}
        </div>

        {mySales.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-sm font-medium text-[#E6EDF3]">No sales logged yet</p>
            <p className="text-xs text-[#8B99A8] mt-1">
              Record your first drop to populate your personal profit dashboard.
            </p>
            <button
              type="button"
              onClick={onOpenLogSale}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Log First Sale
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#1F2933] text-left text-xs font-medium text-[#8B99A8]">
                  <th className="py-3 px-5">Date &amp; time</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4 text-right">Packets</th>
                  <th className="py-3 px-4 text-right">Received</th>
                  <th className="py-3 px-5 text-right">Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F2933]">
                {mySales.slice(0, 8).map((sale) => {
                  const profit = calculateSaleProfit(
                    sale.totalReceived,
                    sale.packetsSold,
                    sale.costPerPacket,
                  );
                  return (
                    <tr
                      key={sale.id}
                      onClick={() => onEditSale(sale)}
                      className="hover:bg-[#161D25] transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-5 font-mono tabular-nums text-xs text-[#8B99A8] whitespace-nowrap">
                        {formatDateTime(sale.soldAt)}
                      </td>
                      <td className="py-3 px-4 text-[#E6EDF3] font-medium whitespace-nowrap">
                        {sale.customerName}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <CustomerTypeBadge
                          customerType={sale.customerType}
                          gangName={sale.gangName}
                        />
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#E6EDF3]">
                        {formatNumber(sale.packetsSold)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#E6EDF3]">
                        {formatCurrency(sale.totalReceived)}
                      </td>
                      <td
                        className={`py-3 px-5 text-right font-mono tabular-nums font-medium ${
                          profit < 0 ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      >
                        {formatCurrency(profit)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
