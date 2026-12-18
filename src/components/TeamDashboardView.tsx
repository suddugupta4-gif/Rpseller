import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  getInitials,
  getSellerColorStyle,
  type Sale,
  type Seller,
} from '../types';
import {
  computeCustomerBreakdown,
  computeDailyTrend,
  computeLeaderboard,
  computeSellerStats,
  computeUniqueCustomerCount,
  formatCurrency,
  formatNumber,
} from '../lib/analytics';
import { CustomerTypeBadge } from './CustomerTypeBadge';

interface TeamDashboardViewProps {
  sellers: Seller[];
  sales: Sale[];
}

export function TeamDashboardView({ sellers, sales }: TeamDashboardViewProps) {
  const overall = useMemo(() => computeSellerStats(sales), [sales]);
  const uniqueCustomers = useMemo(() => computeUniqueCustomerCount(sales), [sales]);
  const leaderboard = useMemo(
    () => computeLeaderboard(sellers, sales),
    [sellers, sales],
  );
  const customers = useMemo(() => computeCustomerBreakdown(sales), [sales]);
  const dailyTrend = useMemo(() => computeDailyTrend(sales, 10), [sales]);

  const sellerChartData = useMemo(
    () =>
      leaderboard.map((entry) => ({
        name: entry.seller.name.split(' ')[0],
        fullName: entry.seller.name,
        revenue: entry.totalRevenue,
        profit: entry.totalProfit,
      })),
    [leaderboard],
  );

  const splitChartData = useMemo(
    () => [
      { name: 'Gang', value: overall.gangRevenue, color: '#D97706' },
      { name: 'Civilian', value: overall.civilianRevenue, color: '#64748B' },
    ],
    [overall.gangRevenue, overall.civilianRevenue],
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-[#8B99A8]">All {sellers.length} sellers combined</p>
        <h2 className="text-2xl font-semibold tracking-tight text-[#E6EDF3] mt-1">
          Team performance overview
        </h2>
      </div>

      {/* KPI Cards */}
      <section
        aria-label="Team totals"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="bg-[#11161C] border border-[#1F2933] rounded-xl p-4 sm:p-5">
          <p className="text-xs text-[#8B99A8]">Total Profit</p>
          <p className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-emerald-400 mt-1.5">
            {formatCurrency(overall.totalProfit)}
          </p>
          <p className="text-xs text-[#5C6B7A] mt-1">From all customers</p>
        </div>

        <div className="bg-[#11161C] border border-[#1F2933] rounded-xl p-4 sm:p-5">
          <p className="text-xs text-[#8B99A8]">Total Revenue</p>
          <p className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-[#E6EDF3] mt-1.5">
            {formatCurrency(overall.totalRevenue)}
          </p>
          <p className="text-xs text-[#5C6B7A] mt-1">
            Cost: {formatCurrency(overall.totalCost)}
          </p>
        </div>

        <div className="bg-[#11161C] border border-[#1F2933] rounded-xl p-4 sm:p-5">
          <p className="text-xs text-[#8B99A8]">Total Packets Sold</p>
          <p className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-[#E6EDF3] mt-1.5">
            {formatNumber(overall.totalPackets)}
          </p>
          <p className="text-xs text-[#5C6B7A] mt-1">
            {formatNumber(overall.gangPackets)} gang ·{' '}
            {formatNumber(overall.civilianPackets)} civ
          </p>
        </div>

        <div className="bg-[#11161C] border border-[#1F2933] rounded-xl p-4 sm:p-5">
          <p className="text-xs text-[#8B99A8]">Customers &amp; Sales</p>
          <p className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-[#E6EDF3] mt-1.5">
            {uniqueCustomers}{' '}
            <span className="text-base font-normal text-[#8B99A8]">
              / {overall.salesCount}
            </span>
          </p>
          <p className="text-xs text-[#5C6B7A] mt-1">Unique buyers / transactions</p>
        </div>
      </section>

      {/* Charts Row 1: Revenue & Profit by Seller + Gang vs Civilian Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        <section className="lg:col-span-2 bg-[#11161C] border border-[#1F2933] rounded-xl p-5">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h3 className="text-sm font-semibold text-[#E6EDF3]">
              Revenue &amp; profit by seller
            </h3>
            <div className="flex items-center gap-4 text-xs text-[#8B99A8]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#334155]" aria-hidden="true" />
                Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" aria-hidden="true" />
                Profit
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={sellerChartData}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid stroke="#1F2933" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="name"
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
                  labelFormatter={(_, payload) =>
                    payload?.[0]?.payload?.fullName ?? ''
                  }
                />
                <Bar
                  dataKey="revenue"
                  fill="#334155"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="profit"
                  fill="#10B981"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-[#11161C] border border-[#1F2933] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[#E6EDF3]">
              Gang vs civilian revenue
            </h3>
            <p className="text-xs text-[#8B99A8] mt-1">All recorded transactions</p>
          </div>

          <div className="h-44 w-full my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={
                    overall.totalRevenue > 0
                      ? splitChartData
                      : [{ name: 'No sales', value: 1, color: '#1F2933' }]
                  }
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={76}
                  paddingAngle={overall.totalRevenue > 0 ? 3 : 0}
                  stroke="none"
                  isAnimationActive={false}
                >
                  {(overall.totalRevenue > 0
                    ? splitChartData
                    : [{ name: 'No sales', value: 1, color: '#1F2933' }]
                  ).map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#161D25',
                    border: '1px solid #2D3B48',
                    borderRadius: '8px',
                    color: '#E6EDF3',
                    fontSize: '12px',
                  }}
                  itemStyle={{ color: '#E6EDF3' }}
                  formatter={(value) => formatCurrency(Number(value ?? 0))}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2.5 text-xs font-mono tabular-nums">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-[#E6EDF3] font-sans">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" aria-hidden="true" />
                Gang ({overall.gangSalesCount})
              </span>
              <span className="text-[#E6EDF3]">
                {formatCurrency(overall.gangRevenue)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-[#E6EDF3] font-sans">
                <span className="w-2.5 h-2.5 rounded-sm bg-slate-500" aria-hidden="true" />
                Civilian ({overall.civilianSalesCount})
              </span>
              <span className="text-[#E6EDF3]">
                {formatCurrency(overall.civilianRevenue)}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Daily Sales Trend */}
      <section className="bg-[#11161C] border border-[#1F2933] rounded-xl p-5">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h3 className="text-sm font-semibold text-[#E6EDF3]">
            10-day sales trend
          </h3>
          <span className="text-xs text-[#8B99A8]">Revenue &amp; net profit</span>
        </div>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={dailyTrend}
              margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="emeraldProfitFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="slateRevenueFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#64748B" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#64748B" stopOpacity={0} />
                </linearGradient>
              </defs>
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
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#64748B"
                strokeWidth={2}
                fill="url(#slateRevenueFill)"
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="profit"
                stroke="#10B981"
                strokeWidth={2}
                fill="url(#emeraldProfitFill)"
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Seller Leaderboard Table */}
      <section className="bg-[#11161C] border border-[#1F2933] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1F2933]">
          <h3 className="text-sm font-semibold text-[#E6EDF3]">
            Seller leaderboard
          </h3>
          <p className="text-xs text-[#8B99A8] mt-0.5">
            Ranked by total profit generated
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#1F2933] text-left text-xs font-medium text-[#8B99A8]">
                <th className="py-3 px-5">Rank</th>
                <th className="py-3 px-4">Seller</th>
                <th className="py-3 px-4 text-right">Packets</th>
                <th className="py-3 px-4 text-right">Revenue</th>
                <th className="py-3 px-4 text-right">Profit</th>
                <th className="py-3 px-4 text-right">Gang / Civ</th>
                <th className="py-3 px-5 text-right">Sales</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2933]">
              {leaderboard.map((entry, idx) => {
                const colorStyle = getSellerColorStyle(entry.seller.color);
                return (
                  <tr
                    key={entry.seller.id}
                    className="hover:bg-[#161D25] transition-colors"
                  >
                    <td className="py-3 px-5 font-mono tabular-nums text-xs text-[#8B99A8]">
                      #{idx + 1}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-7 h-7 rounded-md ${colorStyle.avatarBg} ${colorStyle.avatarText} flex items-center justify-center text-[11px] font-semibold font-mono shrink-0`}
                        >
                          {getInitials(entry.seller.name)}
                        </span>
                        <span className="font-medium text-[#E6EDF3]">
                          {entry.seller.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#E6EDF3]">
                      {formatNumber(entry.totalPackets)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#E6EDF3]">
                      {formatCurrency(entry.totalRevenue)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-400">
                      {formatCurrency(entry.totalProfit)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-[#8B99A8] whitespace-nowrap">
                      <span className="text-amber-400">{entry.gangSalesCount}</span>
                      {' / '}
                      <span className="text-slate-300">
                        {entry.civilianSalesCount}
                      </span>
                    </td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums text-[#E6EDF3]">
                      {entry.salesCount}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Customer Breakdown Table */}
      <section className="bg-[#11161C] border border-[#1F2933] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1F2933]">
          <h3 className="text-sm font-semibold text-[#E6EDF3]">
            Top customers
          </h3>
          <p className="text-xs text-[#8B99A8] mt-0.5">
            Grouped by buyer name across the entire team
          </p>
        </div>
        {customers.length === 0 ? (
          <div className="px-5 py-10 text-center text-xs text-[#8B99A8]">
            No customer history yet. Log sales to see top buyers.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#1F2933] text-left text-xs font-medium text-[#8B99A8]">
                  <th className="py-3 px-5">Customer</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4 text-right">Orders</th>
                  <th className="py-3 px-4 text-right">Packets</th>
                  <th className="py-3 px-4 text-right">Total spent</th>
                  <th className="py-3 px-5 text-right">Profit generated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F2933]">
                {customers.slice(0, 12).map((customer) => (
                  <tr
                    key={customer.customerName}
                    className="hover:bg-[#161D25] transition-colors"
                  >
                    <td className="py-3 px-5 font-medium text-[#E6EDF3] whitespace-nowrap">
                      {customer.customerName}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <CustomerTypeBadge
                        customerType={customer.customerType}
                        gangName={customer.gangName}
                      />
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#8B99A8]">
                      {customer.salesCount}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#E6EDF3]">
                      {formatNumber(customer.totalPackets)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#E6EDF3]">
                      {formatCurrency(customer.totalSpent)}
                    </td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums font-medium text-emerald-400">
                      {formatCurrency(customer.totalProfit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
