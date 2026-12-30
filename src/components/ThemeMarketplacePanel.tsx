import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  Layers,
  Puzzle,
  Search,
  Settings2,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { AppLanguage, AppRoute, StoreProject } from '../types/store';
import type {
  InstalledMarketplaceApp,
  MarketplaceApp,
  MarketplaceCategory,
  MarketplaceTheme,
} from '../types/themeSystem';
import { MARKETPLACE_CATEGORIES } from '../utils/themeSystem';

interface ThemeMarketplacePanelProps {
  project?: StoreProject;
  lang: AppLanguage;
  initialSubtab?: 'themes' | 'apps';
  onNavigate?: (route: AppRoute) => void;
  onThemeInstalled?: () => void;
}

export function ThemeMarketplacePanel({
  project,
  lang,
  initialSubtab = 'themes',
  onNavigate,
  onThemeInstalled,
}: ThemeMarketplacePanelProps) {
  const isAr = lang === 'ar';
  const [subtab, setSubtab] = useState<'themes' | 'apps'>(initialSubtab);
  const [themes, setThemes] = useState<MarketplaceTheme[]>([]);
  const [apps, setApps] = useState<MarketplaceApp[]>([]);
  const [installedApps, setInstalledApps] = useState<InstalledMarketplaceApp[]>([]);
  const [commissionPct, setCommissionPct] = useState(20);
  const [category, setCategory] = useState<MarketplaceCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [toast, setToast] = useState('');

  const [selectedTheme, setSelectedTheme] = useState<MarketplaceTheme | null>(null);
  const [selectedApp, setSelectedApp] = useState<MarketplaceApp | null>(null);
  const [appConfigDraft, setAppConfigDraft] = useState<Record<string, string>>({});

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3200);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [tRes, aRes] = await Promise.all([
        fetch('/api/marketplace/themes'),
        fetch('/api/marketplace/apps'),
      ]);
      const tData = await tRes.json();
      const aData = await aRes.json();
      setThemes(Array.isArray(tData.themes) ? tData.themes : []);
      setCommissionPct(Number(tData.commissionPercent) || 20);
      setApps(Array.isArray(aData.apps) ? aData.apps : []);

      if (project) {
        const wsRes = await fetch(`/api/projects/${encodeURIComponent(project.id)}/theme`);
        if (wsRes.ok) {
          const wsData = await wsRes.json();
          setInstalledApps(wsData.workspace?.installedApps || []);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, [project?.id]);

  const filteredThemes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return themes.filter((t) => {
      if (category !== 'all' && t.category !== category) return false;
      if (q && !`${t.nameAr} ${t.nameEn} ${t.descriptionAr} ${t.developerName}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [themes, category, search]);

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return apps.filter((a) => !q || `${a.nameAr} ${a.nameEn} ${a.summaryAr} ${a.developerName}`.toLowerCase().includes(q));
  }, [apps, search]);

  const handleInstallTheme = async (theme: MarketplaceTheme) => {
    if (!project) {
      flash(isAr ? 'اختر متجرًا أولًا لتثبيت الثيم.' : 'Select a store first to install a theme.');
      return;
    }
    setBusyId(theme.id);
    try {
      const res = await fetch(`/api/marketplace/themes/${encodeURIComponent(theme.id)}/install`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: project.id, actor: project.analysis.brandName }),
      });
      const data = await res.json();
      if (res.ok) {
        setSelectedTheme(null);
        await loadAll();
        flash(
          isAr
            ? `تم تثبيت «${theme.nameAr}» داخل المسودة مع حفظ نسخة احتياطية!`
            : `Installed "${theme.nameEn}" into draft with backup!`
        );
        onThemeInstalled?.();
      } else {
        flash(data.error || 'Install failed');
      }
    } finally {
      setBusyId('');
    }
  };

  const handleInstallApp = async (mktApp: MarketplaceApp) => {
    if (!project) {
      flash(isAr ? 'اختر متجرًا أولًا لتثبيت التطبيق.' : 'Select a store first.');
      return;
    }
    setBusyId(mktApp.id);
    try {
      const res = await fetch(`/api/marketplace/apps/${encodeURIComponent(mktApp.id)}/install`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: project.id, config: appConfigDraft, actor: project.analysis.brandName }),
      });
      if (res.ok) {
        const data = await res.json();
        setInstalledApps(data.workspace?.installedApps || []);
        setSelectedApp(null);
        await loadAll();
        flash(isAr ? `تم تفعيل «${mktApp.nameAr}» بنجاح!` : `Installed "${mktApp.nameEn}"!`);
      }
    } finally {
      setBusyId('');
    }
  };

  const handleRemoveApp = async (appId: string) => {
    if (!project) return;
    setBusyId(appId);
    try {
      const res = await fetch(
        `/api/marketplace/apps/${encodeURIComponent(appId)}/install?projectId=${encodeURIComponent(project.id)}`,
        { method: 'DELETE' }
      );
      if (res.ok) {
        const data = await res.json();
        setInstalledApps(data.workspace?.installedApps || []);
        flash(isAr ? 'تم إزالة التطبيق.' : 'App removed.');
      }
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-5">
      {toast && (
        <div className="fixed bottom-5 start-5 z-50 px-4 py-2.5 rounded-xl bg-[#0B1120] text-white text-xs font-bold shadow-xl inline-flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold text-[#2563EB]">
              {isAr ? `منظومة Swift Store · حصة المطور ${100 - commissionPct}% / عمولة المنصة ${commissionPct}%` : `Swift Marketplace · ${100 - commissionPct}/${commissionPct} Revenue Share`}
            </p>
            <h1 className="text-2xl font-extrabold text-[#0B1120] mt-0.5">
              {subtab === 'themes' ? (isAr ? 'متجر الثيمات (Theme Marketplace)' : 'Theme Marketplace') : (isAr ? 'متجر التطبيقات والإضافات' : 'Apps & Extensions Marketplace')}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex p-1 rounded-xl bg-[#F6F7FB] border border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setSubtab('themes')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
                  subtab === 'themes' ? 'bg-[#0B1120] text-white' : 'text-[#475569]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                {isAr ? 'الثيمات' : 'Themes'} ({themes.length})
              </button>
              <button
                type="button"
                onClick={() => setSubtab('apps')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
                  subtab === 'apps' ? 'bg-[#0B1120] text-white' : 'text-[#475569]'
                }`}
              >
                <Puzzle className="w-3.5 h-3.5" />
                {isAr ? 'التطبيقات' : 'Apps'} ({apps.length})
              </button>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate({ page: 'developer-hub' })}
                className="px-3.5 py-2 rounded-xl bg-[#EEF2FF] border border-[#C7D2FE] text-[#2563EB] text-xs font-bold"
              >
                {isAr ? 'بع ثيماتك في Developer Hub' : 'Sell on Developer Hub'}
              </button>
            )}
          </div>
        </div>

        {/* Search & Categories */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#94A3B8] absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? 'ابحث باسم الثيم أو التطبيق أو المطور...' : 'Search themes, apps, or developers...'}
              className="w-full ps-10 pe-4 py-2 text-xs sm:text-sm bg-[#F6F7FB] border border-[#E2E8F0] rounded-xl"
            />
          </div>
        </div>

        {subtab === 'themes' && (
          <div className="flex flex-wrap gap-1.5">
            {MARKETPLACE_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                  category === c.id
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-[#F6F7FB] text-[#475569] hover:bg-[#EEF2FF]'
                }`}
              >
                {isAr ? c.labelAr : c.labelEn}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-10 text-center text-sm text-[#64748B]">
          {isAr ? 'جاري تحميل المتجر...' : 'Loading marketplace...'}
        </div>
      ) : subtab === 'themes' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredThemes.map((t) => (
            <article key={t.id} className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden flex flex-col hover:border-[#2563EB] transition-colors">
              <div className="relative h-44 bg-[#0B1120] overflow-hidden">
                <img src={t.previewImage} alt={t.nameEn} className="w-full h-full object-cover opacity-90" />
                <span className="absolute top-3 start-3 px-2.5 py-1 rounded-full bg-white/95 text-[#0B1120] text-[11px] font-extrabold">
                  {t.priceEgp === 0 ? (isAr ? 'مجاني' : 'Free') : `${t.priceEgp} ${isAr ? 'ج.م.' : 'EGP'}`}
                </span>
                <span className="absolute bottom-3 end-3 px-2 py-0.5 rounded-full bg-[#0B1120]/80 text-white text-[10.5px] font-bold">
                  v{t.version}
                </span>
              </div>
              <div className="p-4 flex-1 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-[#0B1120]">{isAr ? t.nameAr : t.nameEn}</h3>
                  <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-600 shrink-0">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {t.rating}
                  </span>
                </div>
                <p className="text-[11px] font-semibold text-[#2563EB]">{t.developerName}</p>
                <p className="text-xs text-[#475569] leading-relaxed flex-1">{isAr ? t.descriptionAr : t.descriptionEn}</p>
                <div className="pt-2 border-t border-[#F1F5F9] flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
                  <span className="inline-flex items-center gap-1">
                    <Download className="w-3.5 h-3.5" />
                    {t.downloadsCount}
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedTheme(t)}
                      className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-[#0B1120] font-bold"
                    >
                      {isAr ? 'التفاصيل' : 'Details'}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === t.id}
                      onClick={() => void handleInstallTheme(t)}
                      className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white font-bold disabled:opacity-50"
                    >
                      {busyId === t.id ? '...' : t.priceEgp === 0 ? (isAr ? 'تثبيت' : 'Install') : (isAr ? 'شراء وتثبيت' : 'Buy & Install')}
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredApps.map((a) => {
            const installed = installedApps.find((ia) => ia.appId === a.id);
            return (
              <article key={a.id} className={`bg-white rounded-2xl border p-4 flex flex-col gap-3 ${installed ? 'border-[#2563EB]' : 'border-[#E2E8F0]'}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#0B1120]">{isAr ? a.nameAr : a.nameEn}</h3>
                    <p className="text-[11px] text-[#2563EB] font-semibold">{a.developerName} · v{a.version}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#F6F7FB] text-[10.5px] font-bold text-[#0B1120] shrink-0">
                    {a.priceEgp === 0 ? (isAr ? 'مجاني' : 'Free') : `${a.priceEgp} ${isAr ? 'ج.م.' : 'EGP'}${a.billingCycle === 'monthly' ? (isAr ? '/شهر' : '/mo') : ''}`}
                  </span>
                </div>
                <p className="text-xs text-[#475569] leading-relaxed flex-1">{isAr ? a.summaryAr : a.summaryEn}</p>
                <div className="flex flex-wrap gap-1">
                  {a.permissions.map((perm) => (
                    <span key={perm} dir="ltr" className="px-2 py-0.5 rounded bg-[#F1F5F9] text-[10px] font-mono text-[#475569]">
                      {perm}
                    </span>
                  ))}
                </div>
                <div className="pt-2 border-t border-[#F1F5F9] flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {a.rating} ({a.installsCount})
                  </span>
                  <div className="flex gap-1.5">
                    {installed ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedApp(a);
                            setAppConfigDraft(installed.config || {});
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-bold inline-flex items-center gap-1"
                        >
                          <Settings2 className="w-3.5 h-3.5" />
                          {isAr ? 'إعدادات' : 'Config'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRemoveApp(a.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold"
                          aria-label="Remove app"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedApp(a);
                          setAppConfigDraft({});
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-[#0B1120] text-white text-xs font-bold"
                      >
                        {isAr ? 'تفاصيل وتثبيت' : 'Details & Install'}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Theme Detail Modal */}
      {selectedTheme && (
        <div className="fixed inset-0 z-50 bg-[#0B1120]/60 flex items-center justify-center p-4" onClick={() => setSelectedTheme(null)}>
          <div className="w-full max-w-xl rounded-2xl bg-white overflow-hidden shadow-2xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="relative h-48 bg-[#0B1120] shrink-0">
              <img src={selectedTheme.previewImage} alt={selectedTheme.nameEn} className="w-full h-full object-cover" />
              <button type="button" onClick={() => setSelectedTheme(null)} className="absolute top-3 end-3 p-1.5 rounded-full bg-white/90 text-[#0B1120]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-[#0B1120]">{isAr ? selectedTheme.nameAr : selectedTheme.nameEn}</h2>
                  <p className="text-xs font-semibold text-[#2563EB]">{selectedTheme.developerName} · v{selectedTheme.version}</p>
                </div>
                <span className="text-lg font-extrabold text-[#0B1120]">
                  {selectedTheme.priceEgp === 0 ? (isAr ? 'مجاني' : 'Free') : `${selectedTheme.priceEgp} ${isAr ? 'ج.م.' : 'EGP'}`}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#475569]">{isAr ? selectedTheme.descriptionAr : selectedTheme.descriptionEn}</p>
              <div className="grid grid-cols-2 gap-2">
                {(isAr ? selectedTheme.featuresAr : selectedTheme.featuresEn).map((f) => (
                  <p key={f} className="text-xs font-semibold text-[#0B1120] inline-flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#2563EB]" />
                    {f}
                  </p>
                ))}
              </div>
              <div className="pt-3 border-t border-[#E2E8F0] space-y-1.5">
                <p className="text-xs font-bold text-[#64748B]">{isAr ? 'سجل الإصدارات والتحديثات' : 'Version History'}</p>
                {selectedTheme.changelog.map((c) => (
                  <p key={c.version} className="text-xs text-[#334155]">
                    <strong>v{c.version}</strong> ({c.date}) — {isAr ? c.noteAr : c.noteEn}
                  </p>
                ))}
              </div>
              <div className="flex flex-wrap justify-between gap-2 pt-3 border-t border-[#E2E8F0]">
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTheme(null);
                      onNavigate({ page: 'preview', slug: selectedTheme.demoSlug });
                    }}
                    className="px-4 py-2 rounded-xl border border-[#CBD5E1] text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Demo Store
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleInstallTheme(selectedTheme)}
                  className="px-5 py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-extrabold"
                >
                  {isAr ? 'شراء وتثبيت داخل المسودة (مع نسخة احتياطية)' : 'Buy & Install to Draft'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* App Detail / Install / Config Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 bg-[#0B1120]/60 flex items-center justify-center p-4" onClick={() => setSelectedApp(null)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-extrabold text-[#0B1120]">{isAr ? selectedApp.nameAr : selectedApp.nameEn}</h3>
                <p className="text-xs text-[#2563EB] font-semibold">{selectedApp.developerName}</p>
              </div>
              <button type="button" onClick={() => setSelectedApp(null)}><X className="w-5 h-5 text-[#64748B]" /></button>
            </div>
            <p className="text-xs text-[#475569]">{isAr ? selectedApp.descriptionAr : selectedApp.descriptionEn}</p>
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
              <p className="text-[11px] font-bold text-[#0B1120] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                {isAr ? 'الصلاحيات المطلوبة (محدودة ومعزولة):' : 'Scoped Permissions:'}
              </p>
              <div className="flex flex-wrap gap-1">
                {selectedApp.permissions.map((perm) => (
                  <span key={perm} dir="ltr" className="px-2 py-0.5 rounded bg-white border border-[#E2E8F0] text-[10px] font-mono text-[#334155]">
                    {perm}
                  </span>
                ))}
              </div>
            </div>
            {selectedApp.configFields.map((field) => (
              <label key={field.key} className="block space-y-1">
                <span className="text-xs font-bold text-[#334155]">{isAr ? field.labelAr : field.labelEn}</span>
                <input
                  value={appConfigDraft[field.key] || ''}
                  onChange={(e) => setAppConfigDraft((prev) => ({ ...prev, [field.key]: e.target.value }))}
                  placeholder={field.placeholder}
                  className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-xl"
                />
              </label>
            ))}
            <button
              type="button"
              onClick={() => void handleInstallApp(selectedApp)}
              className="w-full py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-extrabold"
            >
              {installedApps.some((a) => a.appId === selectedApp.id)
                ? (isAr ? 'حفظ الإعدادات' : 'Save Settings')
                : (isAr ? 'تثبيت وتفعيل التطبيق' : 'Install & Enable App')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
