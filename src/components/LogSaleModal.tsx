import { useMemo, useState, type FormEvent } from 'react';
import { Calculator, X } from 'lucide-react';
import type { CustomerType, Sale, Seller, Settings } from '../types';
import {
  calculateDefaultTotal,
  calculateSaleCost,
  calculateSaleProfit,
  formatCurrency,
  getUniqueCustomerSuggestions,
  toDateTimeLocalInputValue,
} from '../lib/analytics';

interface LogSaleModalProps {
  sellers: Seller[];
  sales: Sale[];
  activeSellerId: string;
  settings: Settings;
  editingSale?: Sale | null;
  onClose: () => void;
  onSave: (
    payload: Omit<Sale, 'id'> & { id?: string },
  ) => Promise<void>;
}

export function LogSaleModal({
  sellers,
  sales,
  activeSellerId,
  settings,
  editingSale,
  onClose,
  onSave,
}: LogSaleModalProps) {
  const isEditing = Boolean(editingSale);

  const [sellerId, setSellerId] = useState(editingSale?.sellerId ?? activeSellerId);
  const [customerName, setCustomerName] = useState(editingSale?.customerName ?? '');
  const [customerType, setCustomerType] = useState<CustomerType>(
    editingSale?.customerType ?? 'gang',
  );
  const [gangName, setGangName] = useState(editingSale?.gangName ?? '');
  const [packetsStr, setPacketsStr] = useState(
    editingSale ? String(editingSale.packetsSold) : '',
  );
  const [autoPrice, setAutoPrice] = useState(!isEditing);
  const [totalStr, setTotalStr] = useState(
    editingSale ? String(editingSale.totalReceived) : '',
  );
  const [costStr, setCostStr] = useState(
    editingSale
      ? String(editingSale.costPerPacket)
      : String(settings.costPerPacket),
  );
  const [soldAtStr, setSoldAtStr] = useState(
    toDateTimeLocalInputValue(editingSale?.soldAt ?? new Date().toISOString()),
  );
  const [notes, setNotes] = useState(editingSale?.notes ?? '');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const suggestions = useMemo(() => getUniqueCustomerSuggestions(sales), [sales]);

  const filteredSuggestions = useMemo(() => {
    const q = customerName.trim().toLowerCase();
    if (!q) return suggestions.slice(0, 6);
    return suggestions
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.gangName.toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [customerName, suggestions]);

  const gangSuggestions = useMemo(() => {
    const set = new Set<string>();
    for (const s of sales) {
      if (s.customerType === 'gang' && s.gangName.trim()) {
        set.add(s.gangName.trim());
      }
    }
    return Array.from(set).sort();
  }, [sales]);

  const packetsNum = Number(packetsStr);
  const costNum = Number(costStr);
  const totalNum = Number(totalStr);

  const effectiveTotal = Number.isFinite(totalNum) && totalStr !== '' ? totalNum : 0;
  const effectivePackets =
    Number.isFinite(packetsNum) && packetsNum > 0 ? packetsNum : 0;
  const effectiveCost = Number.isFinite(costNum) && costNum >= 0 ? costNum : 0;

  const totalCost = calculateSaleCost(effectivePackets, effectiveCost);
  const liveProfit = calculateSaleProfit(
    effectiveTotal,
    effectivePackets,
    effectiveCost,
  );
  const marginPct =
    effectiveTotal > 0 ? Math.round((liveProfit / effectiveTotal) * 100) : 0;

  const applyAutoPrice = (packetsValue: string, typeValue: CustomerType) => {
    const qty = Number(packetsValue);
    if (!Number.isFinite(qty) || qty <= 0) {
      setTotalStr('');
      return;
    }
    const suggested = calculateDefaultTotal(qty, typeValue, settings);
    setTotalStr(String(suggested));
  };

  const handlePacketsChange = (nextVal: string) => {
    setPacketsStr(nextVal);
    if (autoPrice) {
      applyAutoPrice(nextVal, customerType);
    }
    if (error) setError('');
  };

  const handleCustomerTypeChange = (nextType: CustomerType) => {
    setCustomerType(nextType);
    if (autoPrice && packetsStr) {
      applyAutoPrice(packetsStr, nextType);
    }
    if (nextType === 'civilian') {
      setGangName('');
    }
  };

  const handlePickSuggestion = (name: string, type: CustomerType, gang: string) => {
    setCustomerName(name);
    setCustomerType(type);
    setGangName(type === 'gang' ? gang : '');
    if (autoPrice && packetsStr) {
      applyAutoPrice(packetsStr, type);
    }
    setShowSuggestions(false);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!sellerId) {
      setError('Select who made this sale.');
      return;
    }
    if (!customerName.trim()) {
      setError('Enter a customer name.');
      return;
    }
    if (!Number.isFinite(packetsNum) || packetsNum <= 0) {
      setError('Packets sold must be greater than zero.');
      return;
    }
    if (totalStr === '' || !Number.isFinite(totalNum) || totalNum < 0) {
      setError('Enter the total money received.');
      return;
    }
    if (costStr === '' || !Number.isFinite(costNum) || costNum < 0) {
      setError('Cost per packet cannot be negative.');
      return;
    }

    const parsedDate = soldAtStr ? new Date(soldAtStr) : new Date();
    const soldAtIso = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    setSaving(true);
    setError('');
    try {
      await onSave({
        ...(editingSale ? { id: editingSale.id } : {}),
        sellerId,
        customerName: customerName.trim(),
        customerType,
        gangName: customerType === 'gang' ? gangName.trim() : '',
        packetsSold: packetsNum,
        totalReceived: totalNum,
        costPerPacket: costNum,
        notes: notes.trim(),
        soldAt: soldAtIso,
      });
      onClose();
    } catch {
      setError('Failed to save sale. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const defaultRate =
    customerType === 'gang'
      ? settings.gangPricePerPacket
      : settings.civilianPricePerPacket;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-sale-title"
    >
      <div className="w-full sm:max-w-xl bg-[#11161C] border-t sm:border border-[#1F2933] rounded-t-2xl sm:rounded-xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 z-10 bg-[#11161C] px-5 sm:px-6 py-4 border-b border-[#1F2933] flex items-center justify-between gap-4">
          <div>
            <h2
              id="log-sale-title"
              className="text-lg font-semibold text-[#E6EDF3]"
            >
              {isEditing ? 'Edit sale' : 'Log a sale'}
            </h2>
            <p className="text-xs text-[#8B99A8] mt-0.5">
              Profit calculates live from your packets and cost per packet.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sale form"
            className="p-2 rounded-lg text-[#8B99A8] hover:text-[#E6EDF3] hover:bg-[#161D25] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">
          {/* Sold By & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="sale-seller"
                className="block text-xs font-medium text-[#8B99A8] mb-1.5"
              >
                Sold by
              </label>
              <select
                id="sale-seller"
                value={sellerId}
                onChange={(e) => setSellerId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#090B0E] border border-[#1F2933] rounded-lg text-sm text-[#E6EDF3] focus:outline-none focus:border-emerald-500"
              >
                {sellers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="sale-datetime"
                className="block text-xs font-medium text-[#8B99A8] mb-1.5"
              >
                Date &amp; time
              </label>
              <input
                id="sale-datetime"
                type="datetime-local"
                value={soldAtStr}
                onChange={(e) => setSoldAtStr(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#090B0E] border border-[#1F2933] rounded-lg text-sm font-mono text-[#E6EDF3] focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Customer Name with autocomplete */}
          <div className="relative">
            <label
              htmlFor="sale-customer"
              className="block text-xs font-medium text-[#8B99A8] mb-1.5"
            >
              Customer name
            </label>
            <input
              id="sale-customer"
              type="text"
              required
              autoFocus={!isEditing}
              autoComplete="off"
              value={customerName}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 140)}
              onChange={(e) => {
                setCustomerName(e.target.value);
                setShowSuggestions(true);
                if (error) setError('');
              }}
              placeholder="Start typing a buyer name..."
              className="w-full px-3.5 py-2.5 bg-[#090B0E] border border-[#1F2933] rounded-lg text-sm text-[#E6EDF3] placeholder:text-[#5C6B7A] focus:outline-none focus:border-emerald-500"
            />
            {showSuggestions && filteredSuggestions.length > 0 ? (
              <div
                role="listbox"
                aria-label="Previous customers"
                className="absolute z-20 mt-1 w-full bg-[#161D25] border border-[#2D3B48] rounded-lg overflow-hidden shadow-xl max-h-48 overflow-y-auto"
              >
                {filteredSuggestions.map((s) => (
                  <button
                    key={s.name}
                    type="button"
                    role="option"
                    aria-selected="false"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handlePickSuggestion(s.name, s.customerType, s.gangName);
                    }}
                    className="w-full px-3.5 py-2 text-left text-sm flex items-center justify-between gap-2 hover:bg-[#1F2933] transition-colors cursor-pointer"
                  >
                    <span className="text-[#E6EDF3] truncate">{s.name}</span>
                    <span className="text-xs text-[#8B99A8] whitespace-nowrap">
                      {s.customerType === 'gang'
                        ? s.gangName
                          ? `Gang · ${s.gangName}`
                          : 'Gang'
                        : 'Civilian'}
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* Customer Type Toggle + Gang Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <span className="block text-xs font-medium text-[#8B99A8] mb-1.5">
                Customer type
              </span>
              <div
                role="group"
                aria-label="Customer type"
                className="grid grid-cols-2 gap-1 p-1 bg-[#090B0E] border border-[#1F2933] rounded-lg"
              >
                <button
                  type="button"
                  onClick={() => handleCustomerTypeChange('gang')}
                  aria-pressed={customerType === 'gang'}
                  className={`py-2 px-3 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                    customerType === 'gang'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'text-[#8B99A8] hover:text-[#E6EDF3]'
                  }`}
                >
                  Gang
                </button>
                <button
                  type="button"
                  onClick={() => handleCustomerTypeChange('civilian')}
                  aria-pressed={customerType === 'civilian'}
                  className={`py-2 px-3 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                    customerType === 'civilian'
                      ? 'bg-slate-600/35 text-[#E6EDF3]'
                      : 'text-[#8B99A8] hover:text-[#E6EDF3]'
                  }`}
                >
                  Civilian
                </button>
              </div>
            </div>

            {customerType === 'gang' ? (
              <div>
                <label
                  htmlFor="sale-gang-name"
                  className="block text-xs font-medium text-[#8B99A8] mb-1.5"
                >
                  Gang name (optional)
                </label>
                <input
                  id="sale-gang-name"
                  type="text"
                  list="known-gangs-list"
                  value={gangName}
                  onChange={(e) => setGangName(e.target.value)}
                  placeholder="e.g. Ballas, Vagos"
                  className="w-full px-3.5 py-2.5 bg-[#090B0E] border border-[#1F2933] rounded-lg text-sm text-[#E6EDF3] placeholder:text-[#5C6B7A] focus:outline-none focus:border-emerald-500"
                />
                <datalist id="known-gangs-list">
                  {gangSuggestions.map((g) => (
                    <option key={g} value={g} />
                  ))}
                </datalist>
              </div>
            ) : (
              <div className="hidden sm:block text-xs text-[#5C6B7A] pb-3">
                Default civilian rate: {formatCurrency(settings.civilianPricePerPacket)} / packet
              </div>
            )}
          </div>

          {/* Numbers Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="sale-packets"
                className="block text-xs font-medium text-[#8B99A8] mb-1.5"
              >
                Weed packets sold
              </label>
              <input
                id="sale-packets"
                type="number"
                inputMode="decimal"
                min="0.01"
                step="any"
                required
                value={packetsStr}
                onChange={(e) => handlePacketsChange(e.target.value)}
                placeholder="10"
                className="w-full px-3.5 py-2.5 bg-[#090B0E] border border-[#1F2933] rounded-lg text-sm font-mono tabular-nums text-[#E6EDF3] placeholder:text-[#5C6B7A] focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="sale-total"
                  className="text-xs font-medium text-[#8B99A8]"
                >
                  Money received ($)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setAutoPrice(true);
                    applyAutoPrice(packetsStr, customerType);
                  }}
                  title={`Auto-calculate at $${defaultRate}/packet`}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 hover:text-emerald-300 cursor-pointer"
                >
                  <Calculator className="w-3 h-3" aria-hidden="true" />
                  Auto
                </button>
              </div>
              <input
                id="sale-total"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                required
                value={totalStr}
                onChange={(e) => {
                  setAutoPrice(false);
                  setTotalStr(e.target.value);
                  if (error) setError('');
                }}
                placeholder="2800"
                className="w-full px-3.5 py-2.5 bg-[#090B0E] border border-[#1F2933] rounded-lg text-sm font-mono tabular-nums text-[#E6EDF3] placeholder:text-[#5C6B7A] focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label
                htmlFor="sale-cost"
                className="block text-xs font-medium text-[#8B99A8] mb-1.5"
              >
                Cost / packet ($)
              </label>
              <input
                id="sale-cost"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                required
                value={costStr}
                onChange={(e) => {
                  setCostStr(e.target.value);
                  if (error) setError('');
                }}
                className="w-full px-3.5 py-2.5 bg-[#090B0E] border border-[#1F2933] rounded-lg text-sm font-mono tabular-nums text-[#E6EDF3] focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Live Profit Preview */}
          <div className="bg-[#090B0E] border border-[#1F2933] rounded-lg px-4 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs text-[#8B99A8]">Estimated profit</p>
              <p
                data-testid="live-profit-preview"
                className={`text-2xl font-mono tabular-nums font-semibold mt-0.5 ${
                  liveProfit < 0 ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {formatCurrency(liveProfit)}
              </p>
            </div>
            <div className="text-right text-xs text-[#8B99A8] font-mono tabular-nums space-y-0.5">
              <p>Cost: {formatCurrency(totalCost)}</p>
              <p>Margin: {effectiveTotal > 0 ? `${marginPct}%` : '—'}</p>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label
              htmlFor="sale-notes"
              className="block text-xs font-medium text-[#8B99A8] mb-1.5"
            >
              Notes (optional)
            </label>
            <textarea
              id="sale-notes"
              rows={2}
              maxLength={300}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Location, discount, or meetup detail..."
              className="w-full px-3.5 py-2.5 bg-[#090B0E] border border-[#1F2933] rounded-lg text-sm text-[#E6EDF3] placeholder:text-[#5C6B7A] focus:outline-none focus:border-emerald-500 resize-none"
            />
          </div>

          {error ? (
            <p role="alert" className="text-xs text-rose-400">
              {error}
            </p>
          ) : null}

          <div className="pt-1 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg text-sm font-medium text-[#8B99A8] hover:text-[#E6EDF3] hover:bg-[#161D25] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {saving ? 'Saving...' : isEditing ? 'Save changes' : 'Save sale'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
