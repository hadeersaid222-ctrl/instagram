import { useEffect, useState } from 'react';
import type { AgencySettings, AppLanguage, AppRoute, StoreProject } from './types/store';
import { INITIAL_SETTINGS } from './utils/seedData';
import { AppShell } from './components/AppShell';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthPage } from './components/AuthPage';
import { BrandAnalysisPanel } from './components/BrandAnalysisPanel';
import { CreateStoreWizard } from './components/CreateStoreWizard';
import { DesignGallery } from './components/DesignGallery';
import { DiyBuilderPage } from './components/DiyBuilderPage';
import { GrowthSuitePage } from './components/GrowthSuitePage';
import { LandingPage } from './components/LandingPage';
import { LeadModal } from './components/LeadModal';
import { MerchantAdminPortal } from './components/MerchantAdminPortal';
import { ProductsManager } from './components/ProductsManager';
import { SingleProductLandingView } from './components/SingleProductLandingView';
import { StoreCustomPageView } from './components/StoreCustomPageView';
import { StorePreview } from './components/StorePreview';
import { getEffectiveStorePages } from './utils/storePages';
import { SwiftDeveloperHub } from './components/SwiftDeveloperHub';
import { ThemeMarketplacePanel } from './components/ThemeMarketplacePanel';
import { UserDashboard } from './components/UserDashboard';
import { WebsiteBuilder } from './components/WebsiteBuilder';

function parseAdminTabFromPath(pathname: string): string | undefined {
  const cleaned = pathname.replace(/\/+$/, '');
  if (cleaned === '/admin/products/new' || cleaned.endsWith('/admin/products/new')) return 'products_new';
  if (cleaned.endsWith('/admin/theme-editor')) return 'theme_editor';
  if (cleaned.endsWith('/admin/theme-marketplace')) return 'theme_marketplace';
  const match = cleaned.match(/\/admin(?:\/([a-z0-9_-]+))?$/i);
  if (!match) return undefined;
  const raw = (match[1] || 'overview').toLowerCase();
  return raw;
}

function parseInitialRoute(): AppRoute {
  const params = new URLSearchParams(window.location.search);
  const pathname = window.location.pathname || '/';
  const preview = params.get('preview');
  const landingSlug = params.get('lp') || undefined;
  const storePageSlug = params.get('sp') || undefined;
  if (preview) return { page: 'preview', slug: preview, landingSlug, storePageSlug };

  if (pathname === '/developer-hub' || params.get('page') === 'developer-hub') {
    return { page: 'developer-hub' };
  }
  if (pathname === '/marketplace' || params.get('page') === 'theme-marketplace') {
    return {
      page: 'theme-marketplace',
      projectId: params.get('projectId') || undefined,
      subtab: params.get('subtab') === 'apps' ? 'apps' : 'themes',
    };
  }
  // Support direct URLs like /admin/products/new?welcome=1 or /store/:slug/admin/products/new
  const storeAdminMatch = pathname.match(/^\/store\/([^/]+)\/admin(?:\/.*)?$/i);
  if (storeAdminMatch || pathname === '/admin/products/new' || /^\/admin\/[a-z0-9_-]+/i.test(pathname)) {
    const tab = parseAdminTabFromPath(pathname) || 'products_new';
    const slug = storeAdminMatch?.[1] || params.get('store') || params.get('slug') || undefined;
    return {
      page: 'merchant-admin',
      slug,
      projectId: params.get('projectId') || undefined,
      tab,
      welcome: params.get('welcome') === '1',
    };
  }

  const page = params.get('page');
  if (page === 'merchant-admin') {
    return {
      page: 'merchant-admin',
      slug: params.get('store') || params.get('slug') || undefined,
      projectId: params.get('projectId') || undefined,
      tab: params.get('tab') || 'products_new',
      welcome: params.get('welcome') === '1',
    };
  }
  if (params.get('autostart') === '1' || page === 'dashboard') return { page: 'dashboard' };
  if (page === 'create-store') return { page: 'create-store' };
  if (page === 'design-gallery') return { page: 'design-gallery', projectId: params.get('projectId') || undefined };
  if (page === 'diy-builder') return { page: 'diy-builder', projectId: params.get('projectId') || undefined };
  if (page === 'growth-suite') return { page: 'growth-suite', projectId: params.get('projectId') || undefined };
  if (page === 'admin') return { page: 'admin' };
  if (page === 'login') return { page: 'login' };
  if (page === 'register') return { page: 'register' };
  return { page: 'landing' };
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(parseInitialRoute);
  const [lang, setLang] = useState<AppLanguage>('ar');
  const [projects, setProjects] = useState<StoreProject[]>([]);
  const [settings, setSettings] = useState<AgencySettings>(INITIAL_SETTINGS);
  const [activeProjectId, setActiveProjectId] = useState<string>('');
  const [adminConfigured, setAdminConfigured] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [leadBrandName, setLeadBrandName] = useState('');
  const [leadProjectId, setLeadProjectId] = useState<string | undefined>(undefined);

  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    document.title =
      lang === 'ar'
        ? 'Swift Store — حوّل حسابك على إنستجرام لموقع أو متجر إلكتروني احترافي'
        : 'Swift Store — Turn Your Instagram Into a Professional Online Store';
  }, [lang]);

  const isAr = lang === 'ar';

  const loadState = async () => {
    try {
      const [stateRes, hostRes] = await Promise.all([
        fetch('/api/state'),
        fetch('/api/resolve-host').catch(() => null),
      ]);
      if (stateRes.ok) {
        const data = await stateRes.json();
        const loadedProjects: StoreProject[] = data.projects || [];
        setProjects(loadedProjects);
        if (data.settings) {
          setSettings({ ...INITIAL_SETTINGS, ...data.settings });
        }
        setAdminConfigured(Boolean(data.adminConfigured));
        setActiveProjectId((prev) => prev || loadedProjects[0]?.id || '');

        // Auto-route real wildcard subdomains (e.g. highclass85.matgarko.com)
        if (hostRes && hostRes.ok) {
          const hostData = await hostRes.json();
          if (hostData?.subdomainSlug && hostData?.matchedSlug) {
            const pathname = window.location.pathname || '/';
            const params = new URLSearchParams(window.location.search);
            const tabFromPath = parseAdminTabFromPath(pathname);
            if (tabFromPath) {
              setRoute({
                page: 'merchant-admin',
                slug: hostData.matchedSlug,
                projectId: hostData.matchedProjectId || undefined,
                tab: tabFromPath,
                welcome: params.get('welcome') === '1',
              });
            } else if (pathname === '/' && !params.get('page') && !params.get('preview')) {
              setRoute({ page: 'preview', slug: hostData.matchedSlug });
            }
          }
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadState();
  }, []);

  const navigate = (next: AppRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const activeProject =
    route.page === 'merchant-admin'
      ? projects.find((p) => (route.projectId ? p.id === route.projectId : false)) ||
        projects.find((p) => (route.slug ? p.preview.slug.toLowerCase() === route.slug.toLowerCase() : false)) ||
        projects.find((p) => p.id === activeProjectId) ||
        projects[0]
      : projects.find((p) =>
          p.id === (
            route.page === 'design-gallery' ||
            route.page === 'brand-analysis' ||
            route.page === 'products' ||
            route.page === 'website-builder' ||
            route.page === 'diy-builder' ||
            route.page === 'growth-suite'
              ? route.projectId || activeProjectId
              : activeProjectId
          )
        ) || projects[0];

  const handleProjectCreated = (project: StoreProject) => {
    setProjects((prev) => [project, ...prev]);
    setActiveProjectId(project.id);
    navigate({ page: 'design-gallery', projectId: project.id });
  };

  const handleUpdateProject = (updated: StoreProject) => {
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleDeleteProject = async (projectId: string) => {
    const res = await fetch(`/api/projects/${projectId}`, { method: 'DELETE' });
    if (res.ok) {
      setProjects((prev) => {
        const next = prev.filter((p) => p.id !== projectId);
        if (activeProjectId === projectId) setActiveProjectId(next[0]?.id || '');
        return next;
      });
    }
  };

  const openLeadModal = (brandName = '', projectId?: string) => {
    setLeadBrandName(brandName);
    setLeadProjectId(projectId);
    setLeadModalOpen(true);
  };

  const toggleLang = () => setLang((prev) => (prev === 'en' ? 'ar' : 'en'));

  if (route.page === 'preview') {
    const matched = projects.find((p) => p.preview.slug === route.slug);
    const matchedLandingPage =
      route.landingSlug && matched
        ? matched.commerce?.landingPages?.find((lp) => lp.slug === route.landingSlug)
        : undefined;
    if (matched && matchedLandingPage) {
      return (
        <SingleProductLandingView
          project={matched}
          page={matchedLandingPage}
          lang={lang}
          onNavigate={navigate}
        />
      );
    }
    const matchedStorePage =
      route.storePageSlug && matched
        ? getEffectiveStorePages(matched).find((sp) => sp.slug === route.storePageSlug)
        : undefined;
    if (matched && matchedStorePage) {
      return (
        <StoreCustomPageView
          project={matched}
          pageItem={matchedStorePage}
          lang={lang}
          onBackToStore={() => navigate({ page: 'preview', slug: matched.preview.slug })}
          onOpenStorePage={(pageSlug) =>
            navigate({ page: 'preview', slug: matched.preview.slug, storePageSlug: pageSlug })
          }
        />
      );
    }
    return (
      <>
        <StorePreview
          slug={route.slug}
          initialProject={matched}
          agencyName={settings.agencyName}
          previewDomain={settings.previewDomain}
          lang={lang}
          onNavigate={navigate}
          onOpenLeadModal={(b, id) => openLeadModal(b, id)}
        />
        <LeadModal
          open={leadModalOpen}
          onClose={() => setLeadModalOpen(false)}
          defaultBrandName={leadBrandName}
          projectId={leadProjectId}
          agencyName={settings.agencyName}
          lang={lang}
        />
      </>
    );
  }

  if (route.page === 'merchant-admin') {
    if (loading) {
      return (
        <div className="min-h-screen bg-[#F6F7FB] flex items-center justify-center text-sm text-[#64748B]">
          {isAr ? 'جاري تحميل لوحة إدارة المتجر...' : 'Loading Merchant Admin Portal...'}
        </div>
      );
    }
    if (!activeProject) {
      return (
        <div className="min-h-screen bg-[#F6F7FB] flex flex-col items-center justify-center gap-4 p-6 text-center">
          <p className="text-sm text-[#334155]">
            {isAr
              ? 'اعمل أول متجر ليك عشان تفتح لوحة إدارة المتجر الكاملة.'
              : 'Create your first store to open the full Merchant Admin Portal.'}
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'create-store' })}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-l from-[#2563EB] to-[#6D28D9] rounded-xl"
          >
            {isAr ? 'إنشاء متجر جديد' : 'Create Store'}
          </button>
        </div>
      );
    }
    return (
      <MerchantAdminPortal
        project={activeProject}
        projects={projects}
        previewDomain={settings.previewDomain}
        lang={lang}
        initialTab={route.tab}
        welcome={route.welcome}
        onUpdateProject={handleUpdateProject}
        onSelectProject={(projectId) => {
          setActiveProjectId(projectId);
          navigate({ page: 'merchant-admin', projectId, tab: route.tab });
        }}
        onNavigate={navigate}
      />
    );
  }

  if (route.page === 'developer-hub') {
    return <SwiftDeveloperHub lang={lang} onNavigate={navigate} />;
  }

  if (route.page === 'theme-marketplace') {
    return (
      <div dir={isAr ? 'rtl' : 'ltr'} className="min-h-screen bg-[#F6F7FB]">
        <header className="bg-[#0B1120] text-white h-16 px-4 sm:px-8 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate({ page: 'landing' })}
            className="text-sm font-extrabold"
          >
            Swift Store <span className="text-[#60A5FA]">Marketplace</span>
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate({ page: 'developer-hub' })}
              className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-xs font-bold"
            >
              Swift Developer Hub
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'dashboard' })}
              className="px-3 py-1.5 rounded-lg bg-white/10 text-xs font-bold"
            >
              {isAr ? 'لوحة التحكم' : 'Dashboard'}
            </button>
          </div>
        </header>
        <main className="max-w-7xl mx-auto p-4 sm:p-8">
          <ThemeMarketplacePanel
            project={activeProject}
            lang={lang}
            initialSubtab={route.subtab}
            onNavigate={navigate}
            onThemeInstalled={() => {
              if (activeProject) {
                navigate({ page: 'merchant-admin', projectId: activeProject.id, tab: 'theme_editor' });
              }
            }}
          />
        </main>
      </div>
    );
  }

  if (route.page === 'create-store') {
    return (
      <CreateStoreWizard
        prefillUrl={route.prefillUrl}
        prefillPlatform={route.prefillPlatform}
        prefillTemplate={route.prefillTemplate}
        prefillSiteType={route.prefillSiteType}
        prefillVertical={route.prefillVertical}
        prefillTemplateName={route.prefillTemplateName}
        prefillDirectionHint={route.prefillDirectionHint}
        lang={lang}
        onToggleLang={toggleLang}
        onNavigate={navigate}
        onProjectCreated={handleProjectCreated}
      />
    );
  }

  if (route.page === 'design-gallery') {
    if (loading) {
      return (
        <div className="min-h-screen bg-[#F6F7FB] flex items-center justify-center text-sm text-[#64748B]">
          {isAr ? 'جاري تحميل معرض التصاميم...' : 'Loading Design Gallery...'}
        </div>
      );
    }
    if (!activeProject) {
      return (
        <div className="min-h-screen bg-[#F6F7FB] flex flex-col items-center justify-center gap-4 p-6 text-center">
          <p className="text-sm text-[#334155]">
            {isAr
              ? 'اعمل أول مشروع ليك عشان تفتح معرض الـ 3 تصاميم.'
              : 'Create your first store project to open the 3-Design Gallery.'}
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'create-store' })}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#4F46E5] rounded-xl"
          >
            {isAr ? 'ابدأ مشروع جديد' : 'Create Store'}
          </button>
        </div>
      );
    }
    return (
      <DesignGallery
        project={activeProject}
        agencyName={settings.agencyName}
        previewDomain={settings.previewDomain}
        lang={lang}
        onUpdateProject={handleUpdateProject}
        onNavigate={navigate}
      />
    );
  }

  if (route.page === 'login' || route.page === 'register') {
    return (
      <AuthPage
        mode={route.page}
        lang={lang}
        onNavigate={navigate}
        onAuthenticated={(token, user) => {
          if (user.role === 'admin') setAdminToken(token);
        }}
      />
    );
  }

  if (route.page === 'landing') {
    return (
      <>
        <LandingPage
          lang={lang}
          onToggleLang={toggleLang}
          projects={projects}
          agencyName={settings.agencyName}
          partnerModeEnabled={settings.partnerModeEnabled}
          partnerTagline={settings.partnerTagline}
          onNavigate={navigate}
          onOpenLeadModal={() => openLeadModal()}
        />
        <LeadModal
          open={leadModalOpen}
          onClose={() => setLeadModalOpen(false)}
          defaultBrandName={leadBrandName}
          projectId={leadProjectId}
          agencyName={settings.agencyName}
          lang={lang}
        />
      </>
    );
  }

  const pageTitle =
    route.page === 'dashboard'
      ? isAr
        ? 'لوحة التحكم'
        : 'Dashboard'
      : route.page === 'brand-analysis'
        ? activeProject
          ? isAr
            ? `تحليل البراند — ${activeProject.analysis.brandName}`
            : `Brand Analysis — ${activeProject.analysis.brandName}`
          : isAr
            ? 'تحليل البراند'
            : 'Brand Analysis'
        : route.page === 'products'
          ? activeProject
            ? isAr
              ? `المنتجات والخدمات — ${activeProject.analysis.brandName}`
              : `Products — ${activeProject.analysis.brandName}`
            : isAr
              ? 'المنتجات والخدمات'
              : 'Products'
          : route.page === 'website-builder'
            ? activeProject
              ? isAr
                ? `محرر الموقع — ${activeProject.analysis.brandName}`
                : `Website Builder — ${activeProject.analysis.brandName}`
              : isAr
                ? 'محرر الموقع'
                : 'Website Builder'
              : route.page === 'diy-builder'
                ? isAr
                  ? 'ابني موقعي بنفسي'
                  : 'DIY Store Builder'
                : route.page === 'growth-suite'
                  ? activeProject
                    ? isAr
                      ? `أدوات النمو — ${activeProject.analysis.brandName}`
                      : `Growth Suite — ${activeProject.analysis.brandName}`
                    : isAr
                      ? 'أدوات النمو والمنافسة'
                      : 'Growth Suite'
                  : isAr
                    ? `إدارة ${settings.agencyName}`
                    : `${settings.agencyName} Admin`;

  return (
    <>
      <AppShell
        route={route}
        lang={lang}
        onToggleLang={toggleLang}
        projects={projects}
        activeProject={activeProject}
        agencyName={settings.agencyName}
        onSelectProject={setActiveProjectId}
        onNavigate={navigate}
        title={pageTitle}
      >
        {loading ? (
          <div className="py-12 text-sm text-[#64748B]">
            {isAr ? 'جاري تحميل مساحة العمل...' : 'Loading workspace...'}
          </div>
        ) : route.page === 'dashboard' ? (
          <UserDashboard
            projects={projects}
            agencyName={settings.agencyName}
            previewDomain={settings.previewDomain}
            lang={lang}
            onNavigate={navigate}
            onSelectProject={setActiveProjectId}
            onDeleteProject={handleDeleteProject}
            onUpdateProject={handleUpdateProject}
          />
        ) : route.page === 'brand-analysis' ? (
          activeProject ? (
            <BrandAnalysisPanel
              project={activeProject}
              lang={lang}
              onUpdateProject={handleUpdateProject}
              onNavigate={navigate}
            />
          ) : (
            <div className="py-12 text-center text-sm text-[#334155]">
              {isAr
                ? 'اعمل أول مشروع ليك الأول عشان تحلل هوية البراند.'
                : 'Create your first store project to analyze its brand identity.'}
            </div>
          )
        ) : route.page === 'products' ? (
          activeProject ? (
            <ProductsManager
              project={activeProject}
              lang={lang}
              onUpdateProject={handleUpdateProject}
            />
          ) : (
            <div className="py-12 text-center text-sm text-[#334155]">
              {isAr
                ? 'اعمل مشروع الأول قبل ما تضيف منتجات أو خدمات.'
                : 'Create a store project before managing products.'}
            </div>
          )
        ) : route.page === 'website-builder' ? (
          activeProject ? (
            <WebsiteBuilder
              project={activeProject}
              lang={lang}
              onUpdateProject={handleUpdateProject}
              onNavigate={navigate}
            />
          ) : (
            <div className="py-12 text-center text-sm text-[#334155]">
              {isAr
                ? 'اعمل مشروع الأول عشان تفتح محرر الموقع.'
                : 'Create a store project to open the website builder.'}
            </div>
          )
        ) : route.page === 'diy-builder' ? (
          activeProject ? (
            <DiyBuilderPage
              project={activeProject}
              lang={lang}
              onUpdateProject={handleUpdateProject}
              onNavigate={navigate}
              onOpenDoneForYou={(b, id) => openLeadModal(b, id)}
            />
          ) : (
            <div className="py-12 text-center text-sm text-[#334155]">
              {isAr
                ? 'اعمل مشروع الأول عشان تفتح منشئ المواقع الذاتي.'
                : 'Create a store project to open the DIY Builder.'}
            </div>
          )
        ) : route.page === 'growth-suite' ? (
          activeProject ? (
            <GrowthSuitePage
              project={activeProject}
              lang={lang}
              onUpdateProject={handleUpdateProject}
              onNavigate={navigate}
            />
          ) : (
            <div className="py-12 text-center text-sm text-[#334155]">
              {isAr
                ? 'اعمل مشروع الأول عشان تفتح أدوات النمو.'
                : 'Create a store project to open the Growth Suite.'}
            </div>
          )
        ) : (
          <AdminDashboard
            adminToken={adminToken}
            adminConfigured={adminConfigured}
            lang={lang}
            onAdminAuth={(tok) => setAdminToken(tok)}
            onAdminLogout={() => setAdminToken(null)}
            onNavigate={navigate}
            onProjectsChanged={loadState}
          />
        )}
      </AppShell>

      <LeadModal
        open={leadModalOpen}
        onClose={() => setLeadModalOpen(false)}
        defaultBrandName={leadBrandName}
        projectId={leadProjectId}
        agencyName={settings.agencyName}
        lang={lang}
      />
    </>
  );
}
