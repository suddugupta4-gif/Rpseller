import { useState, type FormEvent } from 'react';
import { ArrowRight, Plus, X } from 'lucide-react';
import {
  SELLER_COLOR_OPTIONS,
  getInitials,
  getSellerColorStyle,
  type Sale,
  type Seller,
  type SellerColorKey,
} from '../types';
import { computeSellerStats, formatCurrency, formatNumber } from '../lib/analytics';

interface ProfileSelectorProps {
  sellers: Seller[];
  sales: Sale[];
  onSelectSeller: (sellerId: string) => void;
  onCreateSeller: (input: {
    name: string;
    role: string;
    color: SellerColorKey;
  }) => Promise<void>;
}

export function ProfileSelector({
  sellers,
  sales,
  onSelectSeller,
  onCreateSeller,
}: ProfileSelectorProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [color, setColor] = useState<SellerColorKey>('emerald');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const teamStats = computeSellerStats(sales);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter your RP name to create a profile.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await onCreateSeller({
        name: trimmed,
        role: role.trim(),
        color,
      });
      setName('');
      setRole('');
      setColor('emerald');
      setIsAdding(false);
    } catch {
      setError('Could not create profile. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090B0E] flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-6 py-6 flex items-center justify-between gap-6">
        <span className="text-lg font-semibold tracking-tight text-[#E6EDF3] whitespace-nowrap shrink-0">
          Greenline Ledger
        </span>
        <button
          type="button"
          onClick={() => setIsAdding(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Add Yourself
        </button>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-8 lg:py-14 flex flex-col justify-center">
        <div className="max-w-2xl">
          <h1
            className="text-3xl sm:text-5xl font-semibold tracking-tight text-[#E6EDF3] leading-[1.12]"
            style={{ textWrap: 'balance' }}
          >
            Who are you selling as today?
          </h1>
          <p className="mt-3 text-base text-[#8B99A8] leading-relaxed">
            Pick your RP seller profile to log drops, track profits, and compare results
            with the crew. Strictly a fictional video game RP business tracker.
          </p>
        </div>

        <div className="mt-8 pb-6 border-b border-[#1F2933] flex flex-wrap items-center gap-x-8 gap-y-3 text-sm">
          <div className="flex items-baseline gap-2">
            <span className="text-[#8B99A8]">Team profit</span>
            <span className="font-mono tabular-nums font-semibold text-emerald-400">
              {formatCurrency(teamStats.totalProfit)}
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-[#8B99A8]">Revenue</span>
            <span className="font-mono tabular-nums font-medium text-[#E6EDF3]">
              {formatCurrency(teamStats.totalRevenue)}
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-[#8B99A8]">Packets sold</span>
            <span className="font-mono tabular-nums font-medium text-[#E6EDF3]">
              {formatNumber(teamStats.totalPackets)}
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-[#8B99A8]">Active sellers</span>
            <span className="font-mono tabular-nums font-medium text-[#E6EDF3]">
              {sellers.length}
            </span>
          </div>
        </div>

        <section
          aria-label="Seller profiles"
          className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {sellers.map((seller) => {
            const stats = computeSellerStats(sales, seller.id);
            const colorStyle = getSellerColorStyle(seller.color);

            return (
              <button
                key={seller.id}
                type="button"
                onClick={() => onSelectSeller(seller.id)}
                className="group text-left bg-[#11161C] hover:bg-[#161D25] border border-[#1F2933] hover:border-[#2D3B48] rounded-xl p-5 transition-colors flex flex-col justify-between min-h-[168px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-lg ${colorStyle.avatarBg} ${colorStyle.avatarText} flex items-center justify-center text-sm font-semibold font-mono shrink-0`}
                    >
                      {getInitials(seller.name)}
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold text-[#E6EDF3] truncate">
                        {seller.name}
                      </h2>
                      <p className="text-xs text-[#8B99A8] truncate mt-0.5">
                        {seller.role || 'Team seller'}
                      </p>
                    </div>
                  </div>
                  <ArrowRight
                    className="w-4 h-4 text-[#5C6B7A] group-hover:text-emerald-400 transition-colors shrink-0 mt-1"
                    aria-hidden="true"
                  />
                </div>

                <div className="mt-6 pt-4 border-t border-[#1F2933] grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-[#8B99A8]">Packets sold</p>
                    <p className="font-mono tabular-nums text-sm font-semibold text-[#E6EDF3] mt-0.5">
                      {formatNumber(stats.totalPackets)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#8B99A8]">Revenue</p>
                    <p className="font-mono tabular-nums text-sm font-semibold text-emerald-400 mt-0.5">
                      {formatCurrency(stats.totalRevenue)}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setIsAdding(true)}
            className="text-left bg-transparent hover:bg-[#11161C] border border-dashed border-[#2D3B48] hover:border-emerald-500/60 rounded-xl p-5 transition-colors flex flex-col items-center justify-center min-h-[168px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-lg bg-emerald-500/12 text-emerald-400 flex items-center justify-center mb-3">
              <Plus className="w-5 h-5" aria-hidden="true" />
            </div>
            <span className="text-sm font-semibold text-[#E6EDF3]">Add Yourself</span>
            <span className="text-xs text-[#8B99A8] mt-1">
              Create your seller profile
            </span>
          </button>
        </section>
      </main>

      {isAdding ? (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-seller-title"
        >
          <div className="w-full max-w-md bg-[#11161C] border border-[#1F2933] rounded-xl p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="add-seller-title"
                  className="text-lg font-semibold text-[#E6EDF3]"
                >
                  Create your seller profile
                </h2>
                <p className="text-xs text-[#8B99A8] mt-1">
                  You will be added to the team list and signed right in.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                aria-label="Close add profile dialog"
                className="p-1.5 rounded-lg text-[#8B99A8] hover:text-[#E6EDF3] hover:bg-[#161D25] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="new-seller-name"
                  className="block text-xs font-medium text-[#8B99A8] mb-1.5"
                >
                  RP name
                </label>
                <input
                  id="new-seller-name"
                  type="text"
                  autoFocus
                  required
                  maxLength={60}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="e.g. Kai Mercer"
                  className="w-full px-3.5 py-2.5 bg-[#090B0E] border border-[#1F2933] rounded-lg text-sm text-[#E6EDF3] placeholder:text-[#5C6B7A] focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label
                  htmlFor="new-seller-role"
                  className="block text-xs font-medium text-[#8B99A8] mb-1.5"
                >
                  Role (optional)
                </label>
                <input
                  id="new-seller-role"
                  type="text"
                  maxLength={40}
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. Night Runner, Gang Liaison"
                  className="w-full px-3.5 py-2.5 bg-[#090B0E] border border-[#1F2933] rounded-lg text-sm text-[#E6EDF3] placeholder:text-[#5C6B7A] focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-[#8B99A8] mb-2">
                  Badge color
                </span>
                <div className="flex flex-wrap gap-2">
                  {SELLER_COLOR_OPTIONS.map((opt) => {
                    const selected = color === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setColor(opt.key)}
                        aria-label={`Select ${opt.label} badge color`}
                        aria-pressed={selected}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#161D25] border-emerald-500 text-[#E6EDF3]'
                            : 'bg-[#090B0E] border-[#1F2933] text-[#8B99A8] hover:text-[#E6EDF3]'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: opt.swatch }}
                          aria-hidden="true"
                        />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {error ? (
                <p role="alert" className="text-xs text-rose-400">
                  {error}
                </p>
              ) : null}

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-[#8B99A8] hover:text-[#E6EDF3] hover:bg-[#161D25] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  {submitting ? 'Creating...' : 'Create & enter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
