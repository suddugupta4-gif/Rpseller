import { useEffect, useState } from 'react';
import type {
  DataSourceMode,
  NavTab,
  Sale,
  Seller,
  SellerColorKey,
  Settings,
} from './types';
import {
  clearAllLocalSales,
  createSale,
  createSeller,
  deleteSale,
  deleteSeller,
  getStoredActiveSellerId,
  loadInitialData,
  resetDemoData,
  saveSettings,
  setStoredActiveSellerId,
  updateSale,
  updateSeller,
} from './lib/api';
import { DEFAULT_SETTINGS } from './lib/seedData';
import { ProfileSelector } from './components/ProfileSelector';
import { AppShell } from './components/AppShell';
import { MyDashboardView } from './components/MyDashboardView';
import { TeamDashboardView } from './components/TeamDashboardView';
import { SalesLogView } from './components/SalesLogView';
import { SettingsView } from './components/SettingsView';
import { LogSaleModal } from './components/LogSaleModal';
import { PinGateModal } from './components/PinGateModal';

const PIN_UNLOCK_SESSION_KEY = 'greenline_ledger_pin_unlocked';

export default function App() {
  const [loading, setLoading] = useState(true);
  const [dataMode, setDataMode] = useState<DataSourceMode>('local');
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  const [activeSellerId, setActiveSellerId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('my-dashboard');
  const [pinUnlocked, setPinUnlocked] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(PIN_UNLOCK_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [logModalOpen, setLogModalOpen] = useState(false);
  const [editingSale, setEditingSale] = useState<Sale | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadInitialData().then((payload) => {
      if (cancelled) return;
      setSellers(payload.sellers);
      setSales(payload.sales);
      setSettings(payload.settings);
      setDataMode(payload.mode);

      const stored = getStoredActiveSellerId();
      if (stored && payload.sellers.some((s) => s.id === stored)) {
        setActiveSellerId(stored);
      } else {
        const params = new URLSearchParams(window.location.search);
        if (params.get('autostart') === '1' && payload.sellers.length > 0) {
          setActiveSellerId(payload.sellers[0].id);
        }
      }

      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const activeSeller = sellers.find((s) => s.id === activeSellerId) ?? null;

  const handleSelectSeller = (sellerId: string) => {
    setActiveSellerId(sellerId);
    setStoredActiveSellerId(sellerId);
    setActiveTab('my-dashboard');
  };

  const handleSwitchProfile = () => {
    setActiveSellerId(null);
    setStoredActiveSellerId(null);
  };

  const handleCreateSeller = async (
    input: { name: string; role: string; color: SellerColorKey },
    autoEnter: boolean,
  ) => {
    const created = await createSeller(input, dataMode);
    setSellers((prev) => [...prev, created]);
    if (autoEnter) {
      setActiveSellerId(created.id);
      setStoredActiveSellerId(created.id);
      setActiveTab('my-dashboard');
    }
  };

  const handleUpdateSeller = async (input: {
    id: string;
    name: string;
    role: string;
    color: SellerColorKey;
  }) => {
    const updated = await updateSeller(input, dataMode);
    setSellers((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  const handleDeleteSeller = async (id: string) => {
    await deleteSeller(id, dataMode);
    setSellers((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (activeSellerId === id) {
        const fallback = next[0]?.id ?? null;
        setActiveSellerId(fallback);
        setStoredActiveSellerId(fallback);
      }
      return next;
    });
  };

  const handleSaveSale = async (payload: Omit<Sale, 'id'> & { id?: string }) => {
    if (payload.id) {
      const updated = await updateSale(payload as Sale, dataMode);
      setSales((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    } else {
      const created = await createSale(payload, dataMode);
      setSales((prev) => [created, ...prev]);
    }
    setEditingSale(null);
  };

  const handleDeleteSale = async (saleId: string) => {
    await deleteSale(saleId, dataMode);
    setSales((prev) => prev.filter((s) => s.id !== saleId));
  };

  const handleSaveSettings = async (next: Settings) => {
    const saved = await saveSettings(next, dataMode);
    setSettings(saved);
    if (saved.teamPin) {
      setPinUnlocked(true);
      try {
        window.sessionStorage.setItem(PIN_UNLOCK_SESSION_KEY, '1');
      } catch {
        // ignore
      }
    }
  };

  const handleUnlockPin = () => {
    setPinUnlocked(true);
    try {
      window.sessionStorage.setItem(PIN_UNLOCK_SESSION_KEY, '1');
    } catch {
      // ignore
    }
  };

  const handleResetDemoData = async () => {
    const payload = await resetDemoData(dataMode);
    setSellers(payload.sellers);
    setSales(payload.sales);
    setSettings(payload.settings);
    if (payload.sellers.length > 0) {
      setActiveSellerId(payload.sellers[0].id);
      setStoredActiveSellerId(payload.sellers[0].id);
    }
  };

  const handleClearSales = async () => {
    const nextSales = await clearAllLocalSales(dataMode);
    setSales(nextSales);
  };

  const openNewSaleModal = () => {
    setEditingSale(null);
    setLogModalOpen(true);
  };

  const openEditSaleModal = (sale: Sale) => {
    setEditingSale(sale);
    setLogModalOpen(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#090B0E] flex items-center justify-center px-6">
        <div className="w-full max-w-md space-y-4 animate-pulse">
          <div className="h-6 w-40 bg-[#11161C] rounded" />
          <div className="h-24 bg-[#11161C] border border-[#1F2933] rounded-xl" />
          <div className="grid grid-cols-2 gap-4">
            <div className="h-28 bg-[#11161C] border border-[#1F2933] rounded-xl" />
            <div className="h-28 bg-[#11161C] border border-[#1F2933] rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (settings.teamPin && !pinUnlocked) {
    return (
      <PinGateModal expectedPin={settings.teamPin} onUnlock={handleUnlockPin} />
    );
  }

  if (!activeSeller) {
    return (
      <ProfileSelector
        sellers={sellers}
        sales={sales}
        onSelectSeller={handleSelectSeller}
        onCreateSeller={(input) => handleCreateSeller(input, true)}
      />
    );
  }

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      activeSeller={activeSeller}
      onSwitchProfile={handleSwitchProfile}
      onOpenLogSale={openNewSaleModal}
    >
      {activeTab === 'my-dashboard' ? (
        <MyDashboardView
          seller={activeSeller}
          sales={sales}
          onOpenLogSale={openNewSaleModal}
          onViewAllSales={() => setActiveTab('sales-log')}
          onEditSale={openEditSaleModal}
        />
      ) : null}

      {activeTab === 'team-dashboard' ? (
        <TeamDashboardView sellers={sellers} sales={sales} />
      ) : null}

      {activeTab === 'sales-log' ? (
        <SalesLogView
          sellers={sellers}
          sales={sales}
          onEditSale={openEditSaleModal}
          onDeleteSale={handleDeleteSale}
          onOpenLogSale={openNewSaleModal}
        />
      ) : null}

      {activeTab === 'settings' ? (
        <SettingsView
          settings={settings}
          sellers={sellers}
          activeSellerId={activeSeller.id}
          dataMode={dataMode}
          onSaveSettings={handleSaveSettings}
          onCreateSeller={(input) => handleCreateSeller(input, false)}
          onUpdateSeller={handleUpdateSeller}
          onDeleteSeller={handleDeleteSeller}
          onResetDemoData={handleResetDemoData}
          onClearSales={handleClearSales}
        />
      ) : null}

      {logModalOpen ? (
        <LogSaleModal
          sellers={sellers}
          sales={sales}
          activeSellerId={activeSeller.id}
          settings={settings}
          editingSale={editingSale}
          onClose={() => {
            setLogModalOpen(false);
            setEditingSale(null);
          }}
          onSave={handleSaveSale}
        />
      ) : null}
    </AppShell>
  );
}
