import { useState, type FormEvent } from 'react';
import { Check, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import {
  SELLER_COLOR_OPTIONS,
  getInitials,
  getSellerColorStyle,
  type DataSourceMode,
  type Seller,
  type SellerColorKey,
  type Settings,
} from '../types';
import { formatCurrency } from '../lib/analytics';

interface SettingsViewProps {
  settings: Settings;
  sellers: Seller[];
  activeSellerId: string;
  dataMode: DataSourceMode;
  onSaveSettings: (next: Settings) => Promise<void>;
  onCreateSeller: (input: {
    name: string;
    role: string;
    color: SellerColorKey;
  }) => Promise<void>;
  onUpdateSeller: (input: {
    id: string;
    name: string;
    role: string;
    color: SellerColorKey;
  }) => Promise<void>;
  onDeleteSeller: (id: string) => Promise<void>;
  onResetDemoData: () => Promise<void>;
  onClearSales: () => Promise<void>;
}

export function SettingsView({
  settings,
  sellers,
  activeSellerId,
  dataMode,
  onSaveSettings,
  onCreateSeller,
  onUpdateSeller,
  onDeleteSeller,
  onResetDemoData,
  onClearSales,
}: SettingsViewProps) {
  const [costStr, setCostStr] = useState(String(settings.costPerPacket));
  const [civPriceStr, setCivPriceStr] = useState(
    String(settings.civilianPricePerPacket),
  );
  const [gangPriceStr, setGangPriceStr] = useState(String(settings.gangPricePerPacket));
  const [teamPin, setTeamPin] = useState(settings.teamPin);
  const [settingsStatus, setSettingsStatus] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  const [editingSellerId, setEditingSellerId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState('');
  const [editColor, setEditColor] = useState<SellerColorKey>('emerald');

  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newColor, setNewColor] = useState<SellerColorKey>('emerald');
  const [sellerError, setSellerError] = useState('');

  const [confirmDeleteSeller, setConfirmDeleteSeller] = useState<Seller | null>(null);
  const [confirmReset, setConfirmReset] = useState<'reset' | 'clear' | null>(null);

  const costNum = Number(costStr) || 0;
  const civNum = Number(civPriceStr) || 0;
  const gangNum = Number(gangPriceStr) || 0;

  const handleSavePricing = async (event: FormEvent) => {
    event.preventDefault();
    const cost = Number(costStr);
    const civ = Number(civPriceStr);
    const gang = Number(gangPriceStr);
    if (
      !Number.isFinite(cost) ||
      cost < 0 ||
      !Number.isFinite(civ) ||
      civ < 0 ||
      !Number.isFinite(gang) ||
      gang < 0
    ) {
      setSettingsStatus('Prices and costs must be zero or higher.');
      return;
    }

    setSavingSettings(true);
    try {
      await onSaveSettings({
        costPerPacket: cost,
        civilianPricePerPacket: civ,
        gangPricePerPacket: gang,
        teamPin: teamPin.trim().slice(0, 12),
      });
      setSettingsStatus('Saved');
      setTimeout(() => setSettingsStatus(''), 2500);
    } finally {
      setSavingSettings(false);
    }
  };

  const startEditSeller = (seller: Seller) => {
    setEditingSellerId(seller.id);
    setEditName(seller.name);
    setEditRole(seller.role);
    setEditColor(seller.color);
  };

  const handleSaveSellerEdit = async (id: string) => {
    if (!editName.trim()) return;
    await onUpdateSeller({
      id,
      name: editName.trim(),
      role: editRole.trim(),
      color: editColor,
    });
    setEditingSellerId(null);
  };

  const handleAddSeller = async (event: FormEvent) => {
    event.preventDefault();
    if (!newName.trim()) {
      setSellerError('Enter a seller name.');
      return;
    }
    setSellerError('');
    await onCreateSeller({
      name: newName.trim(),
      role: newRole.trim(),
      color: newColor,
    });
    setNewName('');
    setNewRole('');
    setNewColor('emerald');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <p className="text-xs text-[#8B99A8]">
          {dataMode === 'api'
            ? 'Connected to Cloudflare D1 database'
            : 'Preview mode using local browser storage'}
        </p>
        <h2 className="text-2xl font-semibold tracking-tight text-[#E6EDF3] mt-1">
          Business settings
        </h2>
      </div>

      {/* Pricing & Team PIN Form */}
      <form
        onSubmit={handleSavePricing}
        className="bg-[#11161C] border border-[#1F2933] rounded-xl p-5 sm:p-6 space-y-5"
      >
        <div>
          <h3 className="text-base font-semibold text-[#E6EDF3]">
            Default pricing &amp; passcode
          </h3>
          <p className="text-xs text-[#8B99A8] mt-1">
            Used to auto-fill Cost per Packet and calculate suggested totals when logging
            a sale.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="settings-cost"
              className="block text-xs font-medium text-[#8B99A8] mb-1.5"
            >
              Cost per packet ($)
            </label>
            <input
              id="settings-cost"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={costStr}
              onChange={(e) => setCostStr(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#090B0E] border border-[#1F2933] rounded-lg text-sm font-mono tabular-nums text-[#E6EDF3] focus:outline-none focus:border-emerald-500"
            />
            <p className="text-[11px] text-[#5C6B7A] mt-1">
              Baseline supply cost
            </p>
          </div>

          <div>
            <label
              htmlFor="settings-civ-price"
              className="block text-xs font-medium text-[#8B99A8] mb-1.5"
            >
              Civilian price ($)
            </label>
            <input
              id="settings-civ-price"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={civPriceStr}
              onChange={(e) => setCivPriceStr(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#090B0E] border border-[#1F2933] rounded-lg text-sm font-mono tabular-nums text-[#E6EDF3] focus:outline-none focus:border-emerald-500"
            />
            <p className="text-[11px] text-[#5C6B7A] mt-1 font-mono tabular-nums">
              Margin: {formatCurrency(civNum - costNum)} / pkt
            </p>
          </div>

          <div>
            <label
              htmlFor="settings-gang-price"
              className="block text-xs font-medium text-[#8B99A8] mb-1.5"
            >
              Gang price ($)
            </label>
            <input
              id="settings-gang-price"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={gangPriceStr}
              onChange={(e) => setGangPriceStr(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#090B0E] border border-[#1F2933] rounded-lg text-sm font-mono tabular-nums text-[#E6EDF3] focus:outline-none focus:border-emerald-500"
            />
            <p className="text-[11px] text-[#5C6B7A] mt-1 font-mono tabular-nums">
              Margin: {formatCurrency(gangNum - costNum)} / pkt
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-[#1F2933] grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div>
            <label
              htmlFor="settings-pin"
              className="block text-xs font-medium text-[#8B99A8] mb-1.5"
            >
              Shared team PIN (optional)
            </label>
            <input
              id="settings-pin"
              type="text"
              maxLength={12}
              value={teamPin}
              onChange={(e) => setTeamPin(e.target.value)}
              placeholder="Leave blank to disable lock"
              className="w-full px-3.5 py-2.5 bg-[#090B0E] border border-[#1F2933] rounded-lg text-sm font-mono text-[#E6EDF3] placeholder:text-[#5C6B7A] focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center sm:justify-end gap-3">
            {settingsStatus ? (
              <span
                role="status"
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                {settingsStatus}
              </span>
            ) : null}
            <button
              type="submit"
              disabled={savingSettings}
              className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {savingSettings ? 'Saving...' : 'Save settings'}
            </button>
          </div>
        </div>
      </form>

      {/* Manage Sellers */}
      <section className="bg-[#11161C] border border-[#1F2933] rounded-xl p-5 sm:p-6 space-y-5">
        <div>
          <h3 className="text-base font-semibold text-[#E6EDF3]">
            Team sellers ({sellers.length})
          </h3>
          <p className="text-xs text-[#8B99A8] mt-1">
            Rename sellers, update their badge color or role, or remove inactive profiles.
          </p>
        </div>

        <div className="divide-y divide-[#1F2933] border-t border-b border-[#1F2933]">
          {sellers.map((seller) => {
            const colorStyle = getSellerColorStyle(seller.color);
            const isEditing = editingSellerId === seller.id;
            const isCurrent = seller.id === activeSellerId;

            if (isEditing) {
              return (
                <div
                  key={seller.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center gap-3"
                >
                  <input
                    type="text"
                    aria-label="Edit seller name"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="flex-1 px-3 py-2 bg-[#090B0E] border border-[#1F2933] rounded-lg text-sm text-[#E6EDF3] focus:outline-none focus:border-emerald-500"
                  />
                  <input
                    type="text"
                    aria-label="Edit seller role"
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value)}
                    placeholder="Role"
                    className="sm:w-40 px-3 py-2 bg-[#090B0E] border border-[#1F2933] rounded-lg text-sm text-[#E6EDF3] focus:outline-none focus:border-emerald-500"
                  />
                  <select
                    aria-label="Edit seller color"
                    value={editColor}
                    onChange={(e) => setEditColor(e.target.value as SellerColorKey)}
                    className="sm:w-32 px-2.5 py-2 bg-[#090B0E] border border-[#1F2933] rounded-lg text-sm text-[#E6EDF3] focus:outline-none focus:border-emerald-500"
                  >
                    {SELLER_COLOR_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSaveSellerEdit(seller.id)}
                      aria-label="Save seller changes"
                      className="p-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                    >
                      <Check className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingSellerId(null)}
                      aria-label="Cancel editing seller"
                      className="p-2 rounded-lg text-[#8B99A8] hover:text-[#E6EDF3] hover:bg-[#161D25] cursor-pointer"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={seller.id}
                className="py-3.5 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-lg ${colorStyle.avatarBg} ${colorStyle.avatarText} flex items-center justify-center text-xs font-semibold font-mono shrink-0`}
                  >
                    {getInitials(seller.name)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#E6EDF3] truncate">
                      {seller.name}
                      {isCurrent ? (
                        <span className="ml-2 text-xs font-normal text-emerald-400">
                          You
                        </span>
                      ) : null}
                    </p>
                    <p className="text-xs text-[#8B99A8] truncate">
                      {seller.role || 'Team seller'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEditSeller(seller)}
                    aria-label={`Edit ${seller.name}`}
                    className="p-2 rounded-lg text-[#8B99A8] hover:text-[#E6EDF3] hover:bg-[#161D25] transition-colors cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={sellers.length <= 1}
                    onClick={() => setConfirmDeleteSeller(seller)}
                    aria-label={`Remove ${seller.name}`}
                    title={
                      sellers.length <= 1
                        ? 'At least one seller is required'
                        : `Remove ${seller.name}`
                    }
                    className="p-2 rounded-lg text-[#8B99A8] hover:text-rose-400 hover:bg-rose-500/10 disabled:opacity-30 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Add Seller Inline */}
        <form onSubmit={handleAddSeller} className="space-y-2.5">
          <p className="text-xs font-medium text-[#8B99A8]">Add another seller</p>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              placeholder="RP name"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                if (sellerError) setSellerError('');
              }}
              className="flex-1 px-3.5 py-2 bg-[#090B0E] border border-[#1F2933] rounded-lg text-sm text-[#E6EDF3] placeholder:text-[#5C6B7A] focus:outline-none focus:border-emerald-500"
            />
            <input
              type="text"
              placeholder="Role (optional)"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              className="sm:w-40 px-3.5 py-2 bg-[#090B0E] border border-[#1F2933] rounded-lg text-sm text-[#E6EDF3] placeholder:text-[#5C6B7A] focus:outline-none focus:border-emerald-500"
            />
            <select
              aria-label="New seller color"
              value={newColor}
              onChange={(e) => setNewColor(e.target.value as SellerColorKey)}
              className="sm:w-32 px-2.5 py-2 bg-[#090B0E] border border-[#1F2933] rounded-lg text-sm text-[#E6EDF3] focus:outline-none focus:border-emerald-500"
            >
              {SELLER_COLOR_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#161D25] hover:bg-[#1F2933] border border-[#2D3B48] text-sm font-medium text-[#E6EDF3] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              Add
            </button>
          </div>
          {sellerError ? (
            <p role="alert" className="text-xs text-rose-400">
              {sellerError}
            </p>
          ) : null}
        </form>
      </section>

      {/* Local Data Controls */}
      {dataMode === 'local' ? (
        <section className="bg-[#11161C] border border-[#1F2933] rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-[#E6EDF3]">
              Local demo data
            </h3>
            <p className="text-xs text-[#8B99A8] mt-1">
              Restore the starter crew and sample sales, or clear sales to start fresh.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmReset('reset')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#161D25] hover:bg-[#1F2933] border border-[#2D3B48] text-xs font-medium text-[#E6EDF3] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset demo data
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset('clear')}
              className="px-3.5 py-2 rounded-lg text-xs font-medium text-rose-400 bg-rose-500/10 hover:bg-rose-500/15 transition-colors cursor-pointer"
            >
              Clear all sales
            </button>
          </div>
        </section>
      ) : null}

      {/* Confirm Delete Seller */}
      {confirmDeleteSeller ? (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-seller-title"
        >
          <div className="w-full max-w-sm bg-[#11161C] border border-[#1F2933] rounded-xl p-6">
            <h3
              id="delete-seller-title"
              className="text-base font-semibold text-[#E6EDF3]"
            >
              Remove {confirmDeleteSeller.name}?
            </h3>
            <p className="text-sm text-[#8B99A8] mt-2 leading-relaxed">
              Their profile will be removed from the team selector. Existing historical
              sales will remain in the ledger.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteSeller(null)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-[#8B99A8] hover:text-[#E6EDF3] hover:bg-[#161D25] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onDeleteSeller(confirmDeleteSeller.id);
                  setConfirmDeleteSeller(null);
                }}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium cursor-pointer"
              >
                Remove seller
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Confirm Reset / Clear */}
      {confirmReset ? (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-data-action-title"
        >
          <div className="w-full max-w-sm bg-[#11161C] border border-[#1F2933] rounded-xl p-6">
            <h3
              id="confirm-data-action-title"
              className="text-base font-semibold text-[#E6EDF3]"
            >
              {confirmReset === 'reset' ? 'Reset demo data?' : 'Clear all sales?'}
            </h3>
            <p className="text-sm text-[#8B99A8] mt-2 leading-relaxed">
              {confirmReset === 'reset'
                ? 'This replaces your local sellers, sales, and settings with the original sample dataset.'
                : 'This deletes every recorded sale from your local browser storage. Seller profiles will be kept.'}
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmReset(null)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-[#8B99A8] hover:text-[#E6EDF3] hover:bg-[#161D25] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (confirmReset === 'reset') {
                    await onResetDemoData();
                  } else {
                    await onClearSales();
                  }
                  setConfirmReset(null);
                }}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium cursor-pointer"
              >
                {confirmReset === 'reset' ? 'Reset data' : 'Clear sales'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
