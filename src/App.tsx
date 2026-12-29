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
import { ProductsManager } from './components/ProductsManager';
import { StorePreview } from './components/StorePreview';
import { UserDashboard } from './components/UserDashboard';
import { WebsiteBuilder } from './components/WebsiteBuilder';

function parseInitialRoute(): AppRoute {
  const params = new URLSearchParams(window.location.search);
  const preview = params.get('preview');
  if (preview) return { page: 'preview', slug: preview };
  const page = params.get('page');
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
      const res = await fetch('/api/state');
      if (res.ok) {
        const data = await res.json();
        setProjects(data.projects || []);
        if (data.settings) {
          setSettings({ ...INITIAL_SETTINGS, ...data.settings });
        }
        setAdminConfigured(Boolean(data.adminConfigured));
        setActiveProjectId((prev) => prev || data.projects?.[0]?.id || '');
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
    projects.find((p) =>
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
