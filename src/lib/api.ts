import type { DataSourceMode, Sale, Seller, Settings } from '../types';
import { DEFAULT_SETTINGS, INITIAL_SALES, INITIAL_SELLERS } from './seedData';

const STORAGE_KEYS = {
  sellers: 'greenline_ledger_sellers_v1',
  sales: 'greenline_ledger_sales_v1',
  settings: 'greenline_ledger_settings_v1',
  activeSeller: 'greenline_ledger_active_seller_v1',
};

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

function ensureLocalSeed(): { sellers: Seller[]; sales: Sale[]; settings: Settings } {
  const hasSellers = window.localStorage.getItem(STORAGE_KEYS.sellers);
  const hasSales = window.localStorage.getItem(STORAGE_KEYS.sales);
  const hasSettings = window.localStorage.getItem(STORAGE_KEYS.settings);

  const sellers = hasSellers
    ? readLocal<Seller[]>(STORAGE_KEYS.sellers, INITIAL_SELLERS)
    : INITIAL_SELLERS;
  const sales = hasSales
    ? readLocal<Sale[]>(STORAGE_KEYS.sales, INITIAL_SALES)
    : INITIAL_SALES;
  const settings = hasSettings
    ? { ...DEFAULT_SETTINGS, ...readLocal<Partial<Settings>>(STORAGE_KEYS.settings, {}) }
    : DEFAULT_SETTINGS;

  if (!hasSellers) writeLocal(STORAGE_KEYS.sellers, sellers);
  if (!hasSales) writeLocal(STORAGE_KEYS.sales, sales);
  if (!hasSettings) writeLocal(STORAGE_KEYS.settings, settings);

  return { sellers, sales, settings };
}

export function getStoredActiveSellerId(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.activeSeller);
  } catch {
    return null;
  }
}

export function setStoredActiveSellerId(sellerId: string | null): void {
  try {
    if (sellerId) {
      window.localStorage.setItem(STORAGE_KEYS.activeSeller, sellerId);
    } else {
      window.localStorage.removeItem(STORAGE_KEYS.activeSeller);
    }
  } catch {
    // Ignore storage errors
  }
}

async function tryApiFetch<T>(url: string, init?: RequestInit): Promise<T | null> {
  try {
    const response = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });

    if (!response.ok) {
      return null;
    }

    const contentType = response.headers.get('content-type') ?? '';
    // Vite SPA dev/preview returns index.html with 200 for unknown /api routes.
    if (!contentType.includes('application/json')) {
      return null;
    }

    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export interface BootstrapPayload {
  sellers: Seller[];
  sales: Sale[];
  settings: Settings;
  mode: DataSourceMode;
}

export async function loadInitialData(): Promise<BootstrapPayload> {
  const [sellersRes, salesRes, settingsRes] = await Promise.all([
    tryApiFetch<Seller[]>('/api/sellers'),
    tryApiFetch<Sale[]>('/api/sales'),
    tryApiFetch<Settings>('/api/settings'),
  ]);

  if (sellersRes !== null && salesRes !== null && settingsRes !== null) {
    return {
      sellers: sellersRes,
      sales: salesRes,
      settings: { ...DEFAULT_SETTINGS, ...settingsRes },
      mode: 'api',
    };
  }

  const local = ensureLocalSeed();
  return { ...local, mode: 'local' };
}

export type CreateSellerInput = Omit<Seller, 'id' | 'createdAt'>;
export type UpdateSellerInput = Partial<Omit<Seller, 'id' | 'createdAt'>> & { id: string };
export type CreateSaleInput = Omit<Sale, 'id'>;
export type UpdateSaleInput = Sale;

export async function createSeller(
  input: CreateSellerInput,
  mode: DataSourceMode,
): Promise<Seller> {
  if (mode === 'api') {
    const created = await tryApiFetch<Seller>('/api/sellers', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    if (created) return created;
  }

  const seller: Seller = {
    id: generateId('seller'),
    name: input.name.trim(),
    role: input.role.trim(),
    color: input.color,
    createdAt: new Date().toISOString(),
  };

  const current = ensureLocalSeed().sellers;
  writeLocal(STORAGE_KEYS.sellers, [...current, seller]);
  return seller;
}

export async function updateSeller(
  input: UpdateSellerInput,
  mode: DataSourceMode,
): Promise<Seller> {
  if (mode === 'api') {
    const updated = await tryApiFetch<Seller>('/api/sellers', {
      method: 'PUT',
      body: JSON.stringify(input),
    });
    if (updated) return updated;
  }

  const current = ensureLocalSeed().sellers;
  let result: Seller | null = null;
  const next = current.map((item) => {
    if (item.id !== input.id) return item;
    result = {
      ...item,
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.role !== undefined ? { role: input.role.trim() } : {}),
      ...(input.color !== undefined ? { color: input.color } : {}),
    };
    return result;
  });
  writeLocal(STORAGE_KEYS.sellers, next);
  if (!result) throw new Error('Seller not found');
  return result;
}

export async function deleteSeller(id: string, mode: DataSourceMode): Promise<void> {
  if (mode === 'api') {
    const res = await tryApiFetch<{ ok: boolean }>(
      `/api/sellers?id=${encodeURIComponent(id)}`,
      { method: 'DELETE' },
    );
    if (res?.ok) return;
  }

  const current = ensureLocalSeed().sellers;
  writeLocal(
    STORAGE_KEYS.sellers,
    current.filter((item) => item.id !== id),
  );
}

export async function createSale(
  input: CreateSaleInput,
  mode: DataSourceMode,
): Promise<Sale> {
  if (mode === 'api') {
    const created = await tryApiFetch<Sale>('/api/sales', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    if (created) return created;
  }

  const sale: Sale = {
    ...input,
    id: generateId('sale'),
    customerName: input.customerName.trim(),
    gangName: input.customerType === 'gang' ? input.gangName.trim() : '',
    notes: input.notes.trim(),
  };

  const current = ensureLocalSeed().sales;
  writeLocal(STORAGE_KEYS.sales, [sale, ...current]);
  return sale;
}

export async function updateSale(
  input: UpdateSaleInput,
  mode: DataSourceMode,
): Promise<Sale> {
  if (mode === 'api') {
    const updated = await tryApiFetch<Sale>('/api/sales', {
      method: 'PUT',
      body: JSON.stringify(input),
    });
    if (updated) return updated;
  }

  const normalized: Sale = {
    ...input,
    customerName: input.customerName.trim(),
    gangName: input.customerType === 'gang' ? input.gangName.trim() : '',
    notes: input.notes.trim(),
  };

  const current = ensureLocalSeed().sales;
  writeLocal(
    STORAGE_KEYS.sales,
    current.map((item) => (item.id === normalized.id ? normalized : item)),
  );
  return normalized;
}

export async function deleteSale(id: string, mode: DataSourceMode): Promise<void> {
  if (mode === 'api') {
    const res = await tryApiFetch<{ ok: boolean }>(
      `/api/sales?id=${encodeURIComponent(id)}`,
      { method: 'DELETE' },
    );
    if (res?.ok) return;
  }

  const current = ensureLocalSeed().sales;
  writeLocal(
    STORAGE_KEYS.sales,
    current.filter((item) => item.id !== id),
  );
}

export async function saveSettings(
  input: Settings,
  mode: DataSourceMode,
): Promise<Settings> {
  if (mode === 'api') {
    const saved = await tryApiFetch<Settings>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(input),
    });
    if (saved) return saved;
  }

  writeLocal(STORAGE_KEYS.settings, input);
  return input;
}

export async function resetDemoData(mode: DataSourceMode): Promise<BootstrapPayload> {
  if (mode === 'api') {
    // In API mode, reload fresh server state instead of overwriting shared D1 data.
    return loadInitialData();
  }

  writeLocal(STORAGE_KEYS.sellers, INITIAL_SELLERS);
  writeLocal(STORAGE_KEYS.sales, INITIAL_SALES);
  writeLocal(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
  return {
    sellers: INITIAL_SELLERS,
    sales: INITIAL_SALES,
    settings: DEFAULT_SETTINGS,
    mode: 'local',
  };
}

export async function clearAllLocalSales(mode: DataSourceMode): Promise<Sale[]> {
  if (mode === 'api') {
    return (await tryApiFetch<Sale[]>('/api/sales')) ?? [];
  }
  writeLocal(STORAGE_KEYS.sales, []);
  return [];
}
