import { useState, type ReactNode } from 'react';
import {
  Compass,
  ExternalLink,
  Globe,
  Home,
  LayoutDashboard,
  LayoutGrid,
  LayoutTemplate,
  Menu,
  Palette,
  Package,
  PlusCircle,
  Shield,
  Store,
  TrendingUp,
  X,
} from 'lucide-react';
import type { AppLanguage, AppRoute, StoreProject } from '../types/store';
import { COPY } from '../utils/i18n';
import { BrandLogo } from './BrandLogo';

interface AppShellProps {
  route: AppRoute;
  lang: AppLanguage;
  onToggleLang: () => void;
  projects: StoreProject[];
  activeProject?: StoreProject;
  agencyName: string;
  onSelectProject: (projectId: string) => void;
  onNavigate: (route: AppRoute) => void;
  title: string;
  children: ReactNode;
}

export function AppShell({
  route,
  lang,
  onToggleLang,
  projects,
  activeProject,
  agencyName,
  onSelectProject,
  onNavigate,
  title,
  children,
}: AppShellProps) {
  const isAr = lang === 'ar';
  const t = COPY[lang];
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems: Array<{ label: string; icon: typeof LayoutDashboard; target: AppRoute; match: AppRoute['page'] }> = [
    { label: t.dashboard, icon: LayoutDashboard, target: { page: 'dashboard' }, match: 'dashboard' },
    { label: t.createStore, icon: PlusCircle, target: { page: 'create-store' }, match: 'create-store' },
    ...(activeProject
      ? [
          {
            label: isAr ? 'لوحة إدارة المتجر' : 'Store Admin Portal',
            icon: Store,
            target: {
              page: 'merchant-admin' as const,
              projectId: activeProject.id,
              slug: activeProject.preview.slug,
              tab: 'products_new',
              welcome: activeProject.products.length === 0,
            },
            match: 'merchant-admin' as const,
          },
        ]
      : []),
    {
      label: isAr ? 'معرض التصاميم' : 'Design Gallery',
      icon: LayoutGrid,
      target: { page: 'design-gallery', projectId: activeProject?.id },
      match: 'design-gallery',
    },
    {
      label: t.brandAnalysis,
      icon: Compass,
      target: { page: 'brand-analysis', projectId: activeProject?.id },
      match: 'brand-analysis',
    },
    {
      label: t.products,
      icon: Package,
      target: { page: 'products', projectId: activeProject?.id },
      match: 'products',
    },
    {
      label: t.websiteBuilder,
      icon: Palette,
      target: { page: 'website-builder', projectId: activeProject?.id },
      match: 'website-builder',
    },
    {
      label: isAr ? 'ابني موقعي بنفسي' : 'DIY Builder',
      icon: LayoutTemplate,
      target: { page: 'diy-builder', projectId: activeProject?.id },
      match: 'diy-builder',
    },
    {
      label: isAr ? 'أدوات النمو والمنافسة' : 'Growth Suite',
      icon: TrendingUp,
      target: { page: 'growth-suite', projectId: activeProject?.id },
      match: 'growth-suite',
    },
    { label: t.adminConsole, icon: Shield, target: { page: 'admin' }, match: 'admin' },
  ];

  const handleNavClick = (target: AppRoute) => {
    setSidebarOpen(false);
    onNavigate(target);
  };

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="min-h-screen bg-[#F6F7FB] flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#070B14]/55 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 start-0 z-50 w-64 bg-[#0B1120] text-[#E2E8F0] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full rtl:translate-x-full lg:rtl:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#1E293B]">
          <button
            type="button"
            onClick={() => handleNavClick({ page: 'landing' })}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93C5FD] rounded-lg"
          >
            <BrandLogo tone="dark" size="sm" label="Swift Store" />
          </button>
          <button
            type="button"
            aria-label={isAr ? 'اقفل القائمة' : 'Close navigation menu'}
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 text-[#94A3B8] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Brand switcher */}
        {projects.length > 0 && activeProject && (
          <div className="px-4 py-4 border-b border-[#1E293B]">
            <label htmlFor="active-brand-select" className="block text-[11px] font-medium text-[#94A3B8] mb-1.5">
              {isAr ? 'المشروع الحالي' : 'Active Brand Workspace'}
            </label>
            <select
              id="active-brand-select"
              value={activeProject.id}
              onChange={(e) => onSelectProject(e.target.value)}
              className="w-full px-3 py-2 text-xs font-medium bg-[#111827] border border-[#334155] rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.analysis.brandName}
                </option>
              ))}
            </select>
          </div>
        )}

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = route.page === item.match;
            return (
              <button
                key={item.match}
                type="button"
                onClick={() => handleNavClick(item.target)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white shadow-[0_8px_20px_-8px_rgba(79,70,229,0.65)]'
                    : 'text-[#CBD5E1] hover:text-white hover:bg-[#162033]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.7} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#1E293B] space-y-2">
          <button
            type="button"
            onClick={() => handleNavClick({ page: 'landing' })}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-white bg-[#162033] hover:bg-[#1E293B] border border-[#334155] transition-colors"
          >
            <Home className="w-3.5 h-3.5 shrink-0" />
            {isAr ? 'العودة للمنصة' : 'Back to Platform'}
          </button>
          <button
            type="button"
            onClick={onToggleLang}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#CBD5E1] hover:text-white hover:bg-[#162033] transition-colors"
          >
            <Globe className="w-3.5 h-3.5" />
            {t.switchLangLabel}
          </button>
          <p className="px-3 text-[11px] text-[#94A3B8]">
            {isAr ? `من تطوير ${agencyName}` : `Powered by ${agencyName}`}
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label={isAr ? 'افتح القائمة' : 'Open navigation menu'}
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-[#334155] hover:text-[#0B1120] rounded-lg hover:bg-[#EEF2F7]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="truncate">
              <h1 className="text-base sm:text-lg font-bold text-[#0B1120] truncate">{title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'landing' })}
              className="px-3 py-2 text-xs sm:text-sm font-semibold text-[#0B1120] bg-white hover:bg-[#F1F5F9] border border-[#CBD5E1] rounded-lg transition-colors whitespace-nowrap inline-flex items-center gap-1.5"
            >
              <Home className="w-3.5 h-3.5 shrink-0" />
              <span>{isAr ? 'العودة للمنصة' : 'Back to Platform'}</span>
            </button>
            {activeProject && (
              <button
                type="button"
                onClick={() => onNavigate({ page: 'preview', slug: activeProject.preview.slug })}
                className="px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#4F46E5] hover:bg-[#3730A3] rounded-lg transition-colors whitespace-nowrap inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {t.livePreview}
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
