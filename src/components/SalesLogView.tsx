import { useMemo, useState } from 'react';
import { Download, Pencil, Search, Trash2, X } from 'lucide-react';
import type { CustomerType, Sale, SalesFilter, Seller } from '../types';
import {
  calculateSaleProfit,
  computeSellerStats,
  filterSales,
  formatCurrency,
  formatDateTime,
  formatNumber,
  salesToCsv,
} from '../lib/analytics';
import { CustomerTypeBadge } from './CustomerTypeBadge';

interface SalesLogViewProps {
  sellers: Seller[];
  sales: Sale[];
  onEditSale: (sale: Sale) => void;
  onDeleteSale: (saleId: string) => Promise<void>;
  onOpenLogSale: () => void;
}

const DEFAULT_FILTER: SalesFilter = {
  search: '',
  sellerId: 'all',
  customerType: 'all',
  dateFrom: '',
  dateTo: '',
};

export function SalesLogView({
  sellers,
  sales,
  onEditSale,
  onDeleteSale,
  onOpenLogSale,
}: SalesLogViewProps) {
  const [filter, setFilter] = useState<SalesFilter>(DEFAULT_FILTER);
  const [pendingDelete, setPendingDelete] = useState<Sale | null>(null);
  const [deleting, setDeleting] = useState(false);

  const sellersById = useMemo(
    () => new Map(sellers.map((s) => [s.id, s])),
    [sellers],
  );

  const filtered = useMemo(
    () => filterSales(sales, filter, sellersById),
    [sales, filter, sellersById],
  );

  const summary = useMemo(() => computeSellerStats(filtered), [filtered]);

  const hasActiveFilters =
    filter.search !== '' ||
    filter.sellerId !== 'all' ||
    filter.customerType !== 'all' ||
    filter.dateFrom !== '' ||
    filter.dateTo !== '';

  const handleExportCsv = () => {
    const csv = salesToCsv(filtered, sellersById);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `greenline-sales-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await onDeleteSale(pendingDelete.id);
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#8B99A8]">
            {filtered.length} of {sales.length} entries shown
            {filtered.length > 0 ? (
              <>
                {' · '}
                <span className="font-mono tabular-nums text-[#E6EDF3]">
                  {formatCurrency(summary.totalRevenue)}
                </span>{' '}
                rev
                {' · '}
                <span className="font-mono tabular-nums text-emerald-400">
                  {formatCurrency(summary.totalProfit)}
                </span>{' '}
                profit
              </>
            ) : null}
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-[#E6EDF3] mt-1">
            Sales ledger
          </h2>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filtered.length === 0}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#11161C] hover:bg-[#161D25] disabled:opacity-50 border border-[#1F2933] text-sm font-medium text-[#E6EDF3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          Export CSV
        </button>
      </div>

      {/* Filters Toolbar */}
      <section
        aria-label="Filter sales"
        className="bg-[#11161C] border border-[#1F2933] rounded-xl p-4 space-y-3"
      >
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1 min-w-0">
            <Search
              className="w-4 h-4 text-[#5C6B7A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="sales-search" className="sr-only">
              Search by customer, gang, seller, or notes
            </label>
            <input
              id="sales-search"
              type="search"
              value={filter.search}
              onChange={(e) => setFilter((f) => ({ ...f, search: e.target.value }))}
              placeholder="Search customer, gang, seller, or notes..."
              className="w-full pl-9 pr-3 py-2 bg-[#090B0E] border border-[#1F2933] rounded-lg text-sm text-[#E6EDF3] placeholder:text-[#5C6B7A] focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div
            role="group"
            aria-label="Filter by customer type"
            className="inline-flex p-1 bg-[#090B0E] border border-[#1F2933] rounded-lg shrink-0 self-start"
          >
            {(['all', 'gang', 'civilian'] as const).map((type) => {
              const active = filter.customerType === type;
              const label =
                type === 'all' ? 'All' : type === 'gang' ? 'Gang' : 'Civilian';
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() =>
                    setFilter((f) => ({
                      ...f,
                      customerType: type as 'all' | CustomerType,
                    }))
                  }
                  aria-pressed={active}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#161D25] text-[#E6EDF3]'
                      : 'text-[#8B99A8] hover:text-[#E6EDF3]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex lg:flex-wrap lg:items-center gap-3">
          <div className="flex items-center gap-2">
            <label
              htmlFor="filter-seller"
              className="text-xs text-[#8B99A8] whitespace-nowrap w-11 shrink-0 lg:w-auto"
            >
              Seller
            </label>
            <select
              id="filter-seller"
              value={filter.sellerId}
              onChange={(e) => setFilter((f) => ({ ...f, sellerId: e.target.value }))}
              className="flex-1 lg:w-44 px-3 py-1.5 bg-[#090B0E] border border-[#1F2933] rounded-lg text-xs text-[#E6EDF3] focus:outline-none focus:border-emerald-500"
            >
              <option value="all">All sellers</option>
              {sellers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="filter-from"
              className="text-xs text-[#8B99A8] whitespace-nowrap w-11 shrink-0 lg:w-auto"
            >
              From
            </label>
            <input
              id="filter-from"
              type="date"
              value={filter.dateFrom}
              onChange={(e) => setFilter((f) => ({ ...f, dateFrom: e.target.value }))}
              className="flex-1 px-2.5 py-1.5 bg-[#090B0E] border border-[#1F2933] rounded-lg text-xs font-mono text-[#E6EDF3] focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="filter-to"
              className="text-xs text-[#8B99A8] whitespace-nowrap w-11 shrink-0 lg:w-auto"
            >
              To
            </label>
            <input
              id="filter-to"
              type="date"
              value={filter.dateTo}
              onChange={(e) => setFilter((f) => ({ ...f, dateTo: e.target.value }))}
              className="flex-1 px-2.5 py-1.5 bg-[#090B0E] border border-[#1F2933] rounded-lg text-xs font-mono text-[#E6EDF3] focus:outline-none focus:border-emerald-500"
            />
          </div>

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={() => setFilter(DEFAULT_FILTER)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#8B99A8] hover:text-[#E6EDF3] lg:ml-auto cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              Clear filters
            </button>
          ) : null}
        </div>
      </section>

      {/* Content */}
      {filtered.length === 0 ? (
        <div className="bg-[#11161C] border border-[#1F2933] rounded-xl px-5 py-14 text-center">
          <p className="text-sm font-medium text-[#E6EDF3]">
            {sales.length === 0
              ? 'No sales recorded yet'
              : 'No sales match your current filters'}
          </p>
          <p className="text-xs text-[#8B99A8] mt-1">
            {sales.length === 0
              ? 'Start logging team sales to build your searchable ledger.'
              : 'Try clearing search terms or expanding the date range.'}
          </p>
          {sales.length === 0 ? (
            <button
              type="button"
              onClick={onOpenLogSale}
              className="mt-4 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Log First Sale
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setFilter(DEFAULT_FILTER)}
              className="mt-4 px-4 py-2 rounded-lg bg-[#161D25] hover:bg-[#1F2933] border border-[#2D3B48] text-sm font-medium text-[#E6EDF3] transition-colors cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-[#11161C] border border-[#1F2933] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#1F2933] text-left text-xs font-medium text-[#8B99A8]">
                    <th className="py-3 px-4">Date &amp; time</th>
                    <th className="py-3 px-4">Seller</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-3 text-right">Packets</th>
                    <th className="py-3 px-3 text-right">Received</th>
                    <th className="py-3 px-3 text-right">Profit</th>
                    <th className="py-3 px-4">Notes</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F2933]">
                  {filtered.map((sale) => {
                    const sellerName =
                      sellersById.get(sale.sellerId)?.name ?? 'Removed seller';
                    const profit = calculateSaleProfit(
                      sale.totalReceived,
                      sale.packetsSold,
                      sale.costPerPacket,
                    );
                    return (
                      <tr
                        key={sale.id}
                        className="hover:bg-[#161D25] transition-colors"
                      >
                        <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#8B99A8] whitespace-nowrap">
                          {formatDateTime(sale.soldAt)}
                        </td>
                        <td className="py-3 px-4 text-[#E6EDF3] whitespace-nowrap">
                          {sellerName}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#E6EDF3] whitespace-nowrap">
                          {sale.customerName}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <CustomerTypeBadge
                            customerType={sale.customerType}
                            gangName={sale.gangName}
                          />
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-[#E6EDF3]">
                          {formatNumber(sale.packetsSold)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-[#E6EDF3]">
                          {formatCurrency(sale.totalReceived)}
                        </td>
                        <td
                          className={`py-3 px-3 text-right font-mono tabular-nums font-medium ${
                            profit < 0 ? 'text-rose-400' : 'text-emerald-400'
                          }`}
                        >
                          {formatCurrency(profit)}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#8B99A8] max-w-[180px] truncate">
                          {sale.notes || '—'}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditSale(sale)}
                              aria-label={`Edit sale to ${sale.customerName}`}
                              className="p-1.5 rounded-md text-[#8B99A8] hover:text-[#E6EDF3] hover:bg-[#1F2933] transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDelete(sale)}
                              aria-label={`Delete sale to ${sale.customerName}`}
                              className="p-1.5 rounded-md text-[#8B99A8] hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {filtered.map((sale) => {
              const sellerName =
                sellersById.get(sale.sellerId)?.name ?? 'Removed seller';
              const profit = calculateSaleProfit(
                sale.totalReceived,
                sale.packetsSold,
                sale.costPerPacket,
              );
              return (
                <article
                  key={sale.id}
                  className="bg-[#11161C] border border-[#1F2933] rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#E6EDF3] truncate">
                        {sale.customerName}
                      </h3>
                      <p className="text-xs text-[#8B99A8] mt-0.5">
                        {sellerName} ·{' '}
                        <span className="font-mono tabular-nums">
                          {formatDateTime(sale.soldAt)}
                        </span>
                      </p>
                    </div>
                    <CustomerTypeBadge
                      customerType={sale.customerType}
                      gangName={sale.gangName}
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#1F2933] text-xs">
                    <div>
                      <span className="text-[#8B99A8] block">Packets</span>
                      <span className="font-mono tabular-nums font-medium text-[#E6EDF3]">
                        {formatNumber(sale.packetsSold)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#8B99A8] block">Received</span>
                      <span className="font-mono tabular-nums font-medium text-[#E6EDF3]">
                        {formatCurrency(sale.totalReceived)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[#8B99A8] block">Profit</span>
                      <span
                        className={`font-mono tabular-nums font-semibold ${
                          profit < 0 ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      >
                        {formatCurrency(profit)}
                      </span>
                    </div>
                  </div>

                  {sale.notes ? (
                    <p className="text-xs text-[#8B99A8]">{sale.notes}</p>
                  ) : null}

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onEditSale(sale)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#E6EDF3] bg-[#161D25] hover:bg-[#1F2933] border border-[#2D3B48] cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(sale)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-400 bg-rose-500/10 hover:bg-rose-500/15 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* Delete Confirmation Modal */}
      {pendingDelete ? (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-sale-title"
        >
          <div className="w-full max-w-sm bg-[#11161C] border border-[#1F2933] rounded-xl p-6">
            <h3
              id="delete-sale-title"
              className="text-base font-semibold text-[#E6EDF3]"
            >
              Delete this sale?
            </h3>
            <p className="text-sm text-[#8B99A8] mt-2 leading-relaxed">
              This will remove the {formatNumber(pendingDelete.packetsSold)}-packet sale
              to <span className="text-[#E6EDF3]">{pendingDelete.customerName}</span> (
              {formatCurrency(pendingDelete.totalReceived)}). This action cannot be
              undone.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-[#8B99A8] hover:text-[#E6EDF3] hover:bg-[#161D25] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                {deleting ? 'Deleting...' : 'Delete sale'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
