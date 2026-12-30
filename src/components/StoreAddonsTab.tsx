import { useMemo, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  CreditCard,
  Globe,
  Mail,
  MessageCircle,
  Plus,
  Search,
  Settings2,
  ShieldOff,
  ShoppingBag,
  Trash2,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import type { AppLanguage, StoreProject } from '../types/store';
import { getEffectiveCommerceConfig } from '../utils/commerce';
import {
  filterStoreAddons,
  STORE_ADDONS,
  toggleStoreAddonList,
  type StoreAddonDefinition,
} from '../utils/storeAddons';

interface StoreAddonsTabProps {
  project: StoreProject;
  subdomainUrl: string;
  lang: AppLanguage;
  onUpdateProject: (updated: StoreProject) => void;
  onNotify: (msg: string) => void;
}

const ADDON_ICONS: Record<StoreAddonDefinition['id'], typeof Wallet> = {
  instapay_wallet: Wallet,
  online_payments: CreditCard,
  bosta_shipping: Truck,
  custom_domain: Globe,
  manual_orders: ShoppingBag,
  customer_order_email: Mail,
  merchant_order_email: Mail,
  merchant_order_whatsapp: MessageCircle,
  remove_branding: ShieldOff,
  ai_assistants_mcp: Bot,
};

const ADDON_ACCENTS: Record<StoreAddonDefinition['category'], string> = {
  payments: 'bg-blue-50 text-[#2563EB] border-blue-100',
  shipping: 'bg-amber-50 text-amber-700 border-amber-100',
  domain: 'bg-indigo-50 text-[#4F46E5] border-indigo-100',
  orders: 'bg-violet-50 text-[#6D28D9] border-violet-100',
  notifications: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  branding: 'bg-slate-100 text-[#0B1120] border-slate-200',
  ai: 'bg-purple-50 text-[#6D28D9] border-purple-100',
};

export function StoreAddonsTab({
  project,
  subdomainUrl,
  lang,
  onUpdateProject,
  onNotify,
}: StoreAddonsTabProps) {
  const isAr = lang === 'ar';
  const commerce = getEffectiveCommerceConfig(project);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'enabled' | 'free'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [configModalAddon, setConfigModalAddon] = useState<StoreAddonDefinition | null>(null);
  const [draftConfig, setDraftConfig] = useState<Record<string, string | boolean>>({});
  const [copiedMcp, setCopiedMcp] = useState(false);

  const enabledAddons = useMemo(() => {
    const base = new Set(commerce.enabledAddons || []);
    if (commerce.removeBranding) base.add('remove_branding');
    if (commerce.customDomain) base.add('custom_domain');
    return Array.from(base);
  }, [commerce.enabledAddons, commerce.removeBranding, commerce.customDomain]);

  const savedConfigs = commerce.addonsConfig || {};

  const filtered = useMemo(() => {
    const searched = filterStoreAddons(STORE_ADDONS, query);
    if (statusFilter === 'enabled') return searched.filter((a) => enabledAddons.includes(a.id));
    if (statusFilter === 'free') return searched.filter((a) => a.isFree);
    return searched;
  }, [query, statusFilter, enabledAddons]);

  const persistAddons = async (
    nextEnabled: string[],
    nextConfigs: Record<string, Record<string, string | boolean>>,
    extraPayload: Record<string, unknown> = {},
    toastMessage: string
  ) => {
    const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/commerce`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        enabledAddons: nextEnabled,
        addonsConfig: nextConfigs,
        removeBranding: nextEnabled.includes('remove_branding'),
        ...extraPayload,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.project) {
        onUpdateProject(data.project);
        onNotify(toastMessage);
      }
    }
  };

  const handleToggleAddon = async (addon: StoreAddonDefinition) => {
    setBusyId(addon.id);
    try {
      const { nextEnabled, added } = toggleStoreAddonList(enabledAddons, addon.id);
      const nextConfigs = { ...savedConfigs };
      await persistAddons(
        nextEnabled,
        nextConfigs,
        {},
        added
          ? isAr
            ? `تم إضافة «${addon.titleAr}» لمتجرك.`
            : `Added "${addon.titleEn}".`
          : isAr
            ? `تم إزالة «${addon.titleAr}» مع حفظ إعداداتك.`
            : `Removed "${addon.titleEn}". Your settings stay saved.`
      );
    } finally {
      setBusyId(null);
    }
  };

  const openConfigModal = (addon: StoreAddonDefinition) => {
    const existing = savedConfigs[addon.id] || {};
    const initial: Record<string, string | boolean> = {};
    for (const field of addon.fields) {
      if (addon.id === 'custom_domain' && field.key === 'domain') {
        initial[field.key] = String(existing[field.key] ?? commerce.customDomain ?? '');
      } else if (addon.id === 'merchant_order_whatsapp' && field.key === 'notifyPhone') {
        initial[field.key] = String(existing[field.key] ?? project.pages.whatsappNumber ?? '');
      } else if (addon.id === 'customer_order_email' && field.key === 'senderName') {
        initial[field.key] = String(existing[field.key] ?? project.analysis.brandName ?? '');
      } else {
        initial[field.key] = existing[field.key] !== undefined ? existing[field.key] : field.defaultValue;
      }
    }
    setDraftConfig(initial);
    setConfigModalAddon(addon);
  };

  const handleSaveConfig = async () => {
    if (!configModalAddon) return;
    setBusyId(configModalAddon.id);
    try {
      const nextConfigs = {
        ...savedConfigs,
        [configModalAddon.id]: { ...draftConfig },
      };
      const nextEnabled = enabledAddons.includes(configModalAddon.id)
        ? enabledAddons
        : [...enabledAddons, configModalAddon.id];
      const extraPayload: Record<string, unknown> = {};
      if (configModalAddon.id === 'custom_domain') {
        extraPayload.customDomain = String(draftConfig.domain || '').trim();
      }
      await persistAddons(
        nextEnabled,
        nextConfigs,
        extraPayload,
        isAr
          ? `تم حفظ إعدادات «${configModalAddon.titleAr}».`
          : `Saved settings for "${configModalAddon.titleEn}".`
      );
      setConfigModalAddon(null);
    } finally {
      setBusyId(null);
    }
  };

  const mcpEndpoint = `${subdomainUrl}/api/mcp`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1120]">
            {isAr ? 'الإضافات' : 'Add-ons'}
          </h1>
          <p className="text-sm text-[#475569] max-w-2xl leading-relaxed">
            {isAr
              ? 'مميزات إضافية تختارها لمتجرك. أضف ما تحتاجه وأزله في أي وقت، وما ضبطته فيها يبقى محفوظًا.'
              : 'Optional store extensions. Add what you need, remove anytime — your configuration stays saved.'}
          </p>
        </div>
        <div className="inline-flex items-center gap-2 text-xs font-bold text-[#0B1120] bg-white border border-[#E2E8F0] rounded-xl px-3.5 py-2 shrink-0">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          {isAr ? `مفعّل الآن: ${enabledAddons.length} من ${STORE_ADDONS.length}` : `Active: ${enabledAddons.length} / ${STORE_ADDONS.length}`}
        </div>
      </div>

      {/* Search + Filter */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <label htmlFor="store-addons-search" className="sr-only">
            {isAr ? 'ابحث في الإضافات' : 'Search add-ons'}
          </label>
          <Search className="w-4 h-4 text-[#64748B] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="store-addons-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isAr ? 'ابحث: دفع، شحن، بريد…' : 'Search: payments, shipping, email…'}
            className="w-full bg-white border border-[#CBD5E1] focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 rounded-xl ps-10 pe-4 py-3 text-sm text-[#0B1120] placeholder:text-[#94A3B8] focus:outline-none transition-shadow"
          />
        </div>

        <div className="flex items-center gap-1.5 bg-white border border-[#E2E8F0] rounded-xl p-1 shrink-0">
          {(
            [
              { id: 'all', label: isAr ? 'الكل' : 'All' },
              { id: 'enabled', label: isAr ? `المفعّلة (${enabledAddons.length})` : `Active (${enabledAddons.length})` },
              { id: 'free', label: isAr ? 'مجانية' : 'Free' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setStatusFilter(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                statusFilter === item.id
                  ? 'bg-[#0B1120] text-white'
                  : 'text-[#475569] hover:text-[#0B1120] hover:bg-[#F6F7FB]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Add-ons Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm font-bold text-[#0B1120]">
            {isAr ? 'مفيش إضافة مطابقة للبحث ده.' : 'No add-ons match your search.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setStatusFilter('all');
            }}
            className="text-xs font-bold text-[#2563EB] hover:underline"
          >
            {isAr ? 'عرض كل الإضافات' : 'Show all add-ons'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((addon) => {
            const Icon = ADDON_ICONS[addon.id];
            const isEnabled = enabledAddons.includes(addon.id);
            const hasSavedConfig = Boolean(savedConfigs[addon.id] && Object.keys(savedConfigs[addon.id]).length > 0);
            const busy = busyId === addon.id;

            return (
              <article
                key={addon.id}
                className={`bg-white rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-all ${
                  isEnabled
                    ? 'border-[#2563EB] shadow-[0_10px_28px_-18px_rgba(37,99,235,0.45)]'
                    : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${ADDON_ACCENTS[addon.category]}`}
                      >
                        <Icon className="w-5 h-5" strokeWidth={1.8} />
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-base font-extrabold text-[#0B1120] leading-snug">
                          {isAr ? addon.titleAr : addon.titleEn}
                        </h2>
                        {isEnabled && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 mt-0.5">
                            <Check className="w-3 h-3" />
                            {isAr ? 'مضافة لمتجرك' : 'Active'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-[#475569] leading-relaxed">
                    {isAr ? addon.descriptionAr : addon.descriptionEn}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-[#F1F5F9]">
                  <div>
                    <p
                      className={`text-sm font-extrabold ${
                        addon.isFree ? 'text-emerald-700' : 'text-[#0B1120]'
                      }`}
                    >
                      {isAr ? addon.pricingAr : addon.pricingEn}
                    </p>
                    {(isAr ? addon.billingNoteAr : addon.billingNoteEn) && (
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        {isAr ? addon.billingNoteAr : addon.billingNoteEn}
                      </p>
                    )}
                    {!isEnabled && hasSavedConfig && (
                      <p className="text-[11px] font-semibold text-[#2563EB] mt-1">
                        {isAr ? 'إعداداتك السابقة محفوظة وجاهزة عند إعادة التفعيل.' : 'Previous settings are preserved.'}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleToggleAddon(addon)}
                      className={`flex-1 min-w-[120px] px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all disabled:opacity-60 ${
                        isEnabled
                          ? 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100'
                          : 'bg-[#0B1120] text-white hover:bg-[#1E293B]'
                      }`}
                    >
                      {isEnabled ? (
                        <>
                          <Trash2 className="w-3.5 h-3.5" />
                          {isAr ? 'إزالة الإضافة' : 'Remove'}
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          {isAr ? 'إضافة للمتجر' : 'Add to Store'}
                        </>
                      )}
                    </button>

                    {(addon.fields.length > 0 || addon.id === 'ai_assistants_mcp') && (
                      <button
                        type="button"
                        onClick={() => openConfigModal(addon)}
                        className="px-3.5 py-2.5 rounded-xl text-xs font-bold text-[#334155] bg-[#F8FAFC] border border-[#CBD5E1] hover:border-[#2563EB] hover:text-[#2563EB] inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Settings2 className="w-3.5 h-3.5" />
                        {isAr ? 'إعدادات' : 'Configure'}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Per-Add-on Settings Modal */}
      {configModalAddon && (
        <div
          className="fixed inset-0 z-50 bg-[#0B1120]/60 flex items-center justify-center p-4"
          onClick={() => setConfigModalAddon(null)}
        >
          <div
            dir={isAr ? 'rtl' : 'ltr'}
            className="w-full max-w-md bg-white rounded-2xl p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-[#0B1120]">
                  {isAr ? `إعدادات: ${configModalAddon.titleAr}` : `Settings: ${configModalAddon.titleEn}`}
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {isAr
                    ? 'بياناتك بتتحفظ تلقائياً حتى لو أزلت الإضافة مؤقتاً.'
                    : 'Settings remain preserved even if you temporarily remove this add-on.'}
                </p>
              </div>
              <button
                type="button"
                aria-label={isAr ? 'إغلاق' : 'Close'}
                onClick={() => setConfigModalAddon(null)}
                className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F1F5F9]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              {configModalAddon.fields.map((field) => {
                if (field.type === 'toggle') {
                  const checked = Boolean(draftConfig[field.key]);
                  return (
                    <div
                      key={field.key}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]"
                    >
                      <span className="text-xs font-bold text-[#0B1120]">
                        {isAr ? field.labelAr : field.labelEn}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={checked}
                        onClick={() =>
                          setDraftConfig((prev) => ({ ...prev, [field.key]: !prev[field.key] }))
                        }
                        className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
                          checked ? 'bg-[#2563EB]' : 'bg-[#CBD5E1]'
                        }`}
                      >
                        <span
                          className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                            checked ? (isAr ? '-translate-x-5' : 'translate-x-5') : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  );
                }

                if (field.type === 'select' && field.options) {
                  return (
                    <label key={field.key} className="block space-y-1.5">
                      <span className="text-xs font-bold text-[#334155]">
                        {isAr ? field.labelAr : field.labelEn}
                      </span>
                      <select
                        value={String(draftConfig[field.key] ?? field.defaultValue)}
                        onChange={(e) =>
                          setDraftConfig((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl bg-white focus:outline-none focus:border-[#2563EB]"
                      >
                        {field.options.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {isAr ? opt.labelAr : opt.labelEn}
                          </option>
                        ))}
                      </select>
                    </label>
                  );
                }

                return (
                  <label key={field.key} className="block space-y-1.5">
                    <span className="text-xs font-bold text-[#334155]">
                      {isAr ? field.labelAr : field.labelEn}
                    </span>
                    <input
                      type={field.type}
                      dir={field.dir}
                      value={String(draftConfig[field.key] ?? '')}
                      placeholder={field.placeholder}
                      onChange={(e) =>
                        setDraftConfig((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#2563EB] text-start"
                    />
                  </label>
                );
              })}

              {configModalAddon.id === 'ai_assistants_mcp' && (
                <div className="p-3.5 rounded-xl bg-[#0B1120] text-white space-y-2 text-xs">
                  <p className="font-bold text-[#93C5FD]">
                    {isAr ? 'رابط ربط المتجر (MCP Connector URL)' : 'Store MCP Connector URL'}
                  </p>
                  <div className="flex items-center justify-between gap-2 bg-white/10 rounded-lg px-3 py-2">
                    <span dir="ltr" className="font-mono text-[11px] truncate text-emerald-300">
                      {mcpEndpoint}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(mcpEndpoint).catch(() => {});
                        setCopiedMcp(true);
                        window.setTimeout(() => setCopiedMcp(false), 1800);
                      }}
                      className="shrink-0 text-white hover:text-[#93C5FD]"
                    >
                      {copiedMcp ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={busyId === configModalAddon.id}
                onClick={() => void handleSaveConfig()}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white text-xs font-bold hover:opacity-95 disabled:opacity-60"
              >
                {isAr ? 'حفظ وتفعيل الإضافة' : 'Save & Enable'}
              </button>
              <button
                type="button"
                onClick={() => setConfigModalAddon(null)}
                className="px-4 py-2.5 rounded-xl border border-[#CBD5E1] text-xs font-bold text-[#475569] hover:bg-[#F8FAFC]"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
