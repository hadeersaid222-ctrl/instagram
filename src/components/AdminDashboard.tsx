import { useEffect, useState, type FormEvent } from 'react';
import {
  Copy,
  Download,
  ExternalLink,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  AdminAppState,
  AppLanguage,
  AppRoute,
  Lead,
  LeadStatus,
  StoreProject,
  TemplateId,
} from '../types/store';
import {
  LEAD_STATUS_OPTIONS,
  TEMPLATE_META,
  buildWhatsAppHref,
  computeAgencyKpis,
  computePilotMetrics,
  isValidEmail,
} from '../utils/storeLogic';
import { LEAD_STATUS_AR, PROJECT_STATUS_AR, TEMPLATE_META_AR } from '../utils/arabicLocale';
import { formatLastViewed } from '../utils/outreach';
import { buildReferralShareUrl, PARTNER_COMMISSION_PERCENT } from '../utils/marketingGrowth';
import {
  buildCustomersCsv,
  buildLeadsCsv,
  buildUnifiedCustomerBase,
  computeCustomerBaseStats,
  filterCustomerBase,
  type CustomerSource,
} from '../utils/customerBase';
import { OutreachModal } from './OutreachModal';
import { AdminMarketplacePanel } from './AdminMarketplacePanel';

interface AdminDashboardProps {
  lang?: AppLanguage;
  adminToken: string | null;
  adminConfigured: boolean;
  onAdminAuth: (token: string) => void;
  onAdminLogout: () => void;
  onNavigate: (route: AppRoute) => void;
  onProjectsChanged: () => void;
}

type AdminTab = 'overview' | 'clients' | 'projects' | 'leads' | 'partners' | 'analytics' | 'marketplace' | 'settings';

export function AdminDashboard({
  lang = 'ar',
  adminToken,
  adminConfigured: initialConfigured,
  onAdminAuth,
  onAdminLogout,
  onNavigate,
  onProjectsChanged,
}: AdminDashboardProps) {
  const isAr = lang === 'ar';
  const [adminConfigured, setAdminConfigured] = useState(initialConfigured);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [state, setState] = useState<AdminAppState | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [leadFilter, setLeadFilter] = useState<'all' | LeadStatus>('all');
  const [leadSearch, setLeadSearch] = useState('');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [noteInput, setNoteInput] = useState('');

  const [customerSearch, setCustomerSearch] = useState('');
  const [customerSourceFilter, setCustomerSourceFilter] = useState<'all' | CustomerSource>('all');
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustEmail, setNewCustEmail] = useState('');
  const [newCustCompany, setNewCustCompany] = useState('');
  const [newCustError, setNewCustError] = useState('');
  const [newCustSaving, setNewCustSaving] = useState(false);
  const [customerFeedback, setCustomerFeedback] = useState('');

  const [settingsAgencyName, setSettingsAgencyName] = useState('Swift Mynd');
  const [settingsPreviewDomain, setSettingsPreviewDomain] = useState('preview.swiftmynd.com');
  const [settingsDays, setSettingsDays] = useState(14);
  const [settingsEmail, setSettingsEmail] = useState('');
  const [settingsWhatsApp, setSettingsWhatsApp] = useState('');
  const [settingsPartnerMode, setSettingsPartnerMode] = useState(false);
  const [settingsPartnerTagline, setSettingsPartnerTagline] = useState('');
  const [settingsSaved, setSettingsSaved] = useState('');
  const [outreachProject, setOutreachProject] = useState<StoreProject | null>(null);

  const fetchAdminState = async (token: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/state', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          onAdminLogout();
        }
        setError(data.error || (isAr ? 'ما قدرناش نحمّل لوحة الإدارة.' : 'Could not load admin dashboard.'));
        return;
      }
      setState(data);
      setAdminConfigured(Boolean(data.adminConfigured));
      setSettingsAgencyName(data.settings.agencyName || 'Swift Mynd');
      setSettingsPreviewDomain(data.settings.previewDomain || 'preview.swiftmynd.com');
      setSettingsDays(data.settings.defaultPreviewDays);
      setSettingsEmail(data.settings.agencyEmail);
      setSettingsWhatsApp(data.settings.agencyWhatsApp);
      setSettingsPartnerMode(Boolean(data.settings.partnerModeEnabled));
      setSettingsPartnerTagline(data.settings.partnerTagline || '');
    } catch {
      setError(isAr ? 'مشكلة في الشبكة وقت تحميل لوحة الإدارة.' : 'Network error loading agency dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (adminToken) {
      fetchAdminState(adminToken);
    }
  }, [adminToken]);

  useEffect(() => {
    setAdminConfigured(initialConfigured);
  }, [initialConfigured]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (password.length < 6) {
      setAuthError(isAr ? 'كلمة المرور لازم تكون 6 حروف أو أكتر.' : 'Password must be at least 6 characters.');
      return;
    }
    setAuthLoading(true);
    try {
      const endpoint = adminConfigured ? '/api/auth/admin-login' : '/api/auth/claim-admin';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || (isAr ? 'فشل تسجيل الدخول.' : 'Authentication failed.'));
        return;
      }
      setPassword('');
      onAdminAuth(data.token);
    } catch {
      setAuthError(isAr ? 'مشكلة في التواصل مع السيرفر.' : 'Network error communicating with server.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLeadUpdate = async (
    leadId: string,
    updates: { status?: LeadStatus; assignedRep?: string; activityNote?: string }
  ) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/leads/${leadId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(updates),
    });
    if (res.ok) {
      const data = await res.json();
      setState((prev) =>
        prev
          ? {
              ...prev,
              leads: prev.leads.map((l) => (l.id === leadId ? data.lead : l)),
            }
          : prev
      );
      if (selectedLead?.id === leadId) setSelectedLead(data.lead);
      setNoteInput('');
    }
  };

  const handleProjectAdminUpdate = async (
    projectId: string,
    updates: { enabled?: boolean; status?: StoreProject['status']; assignedSalesRep?: string; assignedDeveloper?: string }
  ) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/projects/${projectId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(updates),
    });
    if (res.ok) {
      const data = await res.json();
      setState((prev) =>
        prev
          ? {
              ...prev,
              projects: prev.projects.map((p) => (p.id === projectId ? data.project : p)),
            }
          : prev
      );
      onProjectsChanged();
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setSettingsSaved('');
    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        agencyName: settingsAgencyName,
        previewDomain: settingsPreviewDomain,
        defaultPreviewDays: settingsDays,
        agencyEmail: settingsEmail,
        agencyWhatsApp: settingsWhatsApp,
        partnerModeEnabled: settingsPartnerMode,
        partnerTagline: settingsPartnerTagline,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setState((prev) => (prev ? { ...prev, settings: data.settings } : prev));
      setSettingsAgencyName(data.settings.agencyName || 'Swift Mynd');
      setSettingsPreviewDomain(data.settings.previewDomain || 'preview.swiftmynd.com');
      setSettingsSaved(
        isAr ? 'تم حفظ إعدادات الهوية والوكالة بنجاح.' : 'White-label branding & agency defaults saved.'
      );
      onProjectsChanged();
    }
  };

  const leadStatusLabel = (status: string) =>
    isAr ? LEAD_STATUS_AR[status] || status : status.replace('_', ' ');

  const triggerCsvDownload = (csvContent: string, filename: string) => {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleAddCustomer = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setNewCustError('');
    setCustomerFeedback('');
    setNewCustSaving(true);
    try {
      const res = await fetch('/api/admin/customers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          name: newCustName,
          phone: newCustPhone,
          email: newCustEmail,
          company: newCustCompany,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNewCustError(
          data.error || (isAr ? 'راجع الاسم ورقم الهاتف والبريد الإلكتروني.' : 'Check name, phone, and email.')
        );
        return;
      }
      setState((prev) => {
        if (!prev) return prev;
        const exists = prev.users.some((u) => u.id === data.user.id);
        return {
          ...prev,
          users: exists
            ? prev.users.map((u) => (u.id === data.user.id ? data.user : u))
            : [data.user, ...prev.users],
        };
      });
      setCustomerFeedback(
        isAr
          ? data.updated
            ? 'تم تحديث بيانات العميل في قاعدة العملاء بنجاح.'
            : 'تمت إضافة العميل إلى قاعدة العملاء وحفظه بنجاح.'
          : data.updated
            ? 'Customer record updated.'
            : 'Customer added to the database.'
      );
      setNewCustName('');
      setNewCustPhone('');
      setNewCustEmail('');
      setNewCustCompany('');
      setShowAddCustomer(false);
    } catch {
      setNewCustError(isAr ? 'مشكلة في الاتصال بالسيرفر.' : 'Network error.');
    } finally {
      setNewCustSaving(false);
    }
  };

  // Inline first-run Admin claim / login gate
  if (!adminToken) {
    return (
      <div dir={isAr ? 'rtl' : 'ltr'} className="max-w-md mx-auto mt-10 bg-white border border-[#E2E8F0] rounded-2xl p-8">
        <div className="w-10 h-10 rounded-xl bg-[#4F46E5] text-white flex items-center justify-center mb-5">
          {adminConfigured ? <Lock className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
        </div>
        <h2 className="text-xl font-bold text-[#0B1120]">
          {isAr
            ? adminConfigured
              ? 'دخول إدارة الوكالة'
              : 'إعداد كلمة مرور الإدارة'
            : adminConfigured
              ? 'Agency Admin Sign In'
              : 'Claim Agency Admin Access'}
        </h2>
        <p className="text-sm text-[#334155] mt-2 leading-relaxed">
          {isAr
            ? adminConfigured
              ? 'ادخل كلمة مرور الأدمن عشان تدير المشاريع، روابط المعاينة، طلبات العملاء، وإعدادات الوكالة.'
              : 'لسه مفيش كلمة مرور للأدمن. اعمل كلمة مرور دلوقتي عشان تفتح لوحة الإدارة.'
            : adminConfigured
              ? 'Enter your agency admin password to manage client projects, preview links, pilot validation, leads, and white-label settings.'
              : 'No admin password has been set yet. Create your first-run agency admin password to unlock the console.'}
        </p>

        <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
          {authError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {authError}
            </div>
          )}
          <div>
            <label htmlFor="admin-password" className="block text-xs font-medium text-[#334155] mb-1">
              {isAr
                ? adminConfigured
                  ? 'كلمة مرور الأدمن'
                  : 'اعمل كلمة مرور جديدة (6 حروف على الأقل)'
                : adminConfigured
                  ? 'Admin Password'
                  : 'Create Admin Password (min 6 characters)'}
            </label>
            <input
              id="admin-password"
              type="password"
              dir="ltr"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl text-start focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
            />
          </div>
          <button
            type="submit"
            disabled={authLoading}
            className="w-full py-2.5 text-sm font-semibold text-white bg-[#0B1120] hover:bg-[#4F46E5] disabled:opacity-60 rounded-xl transition-colors"
          >
            {authLoading
              ? isAr
                ? 'جاري التحقق...'
                : 'Verifying...'
              : isAr
                ? adminConfigured
                  ? 'دخول للإدارة'
                  : 'تفعيل حساب الأدمن'
                : adminConfigured
                  ? 'Sign In to Admin'
                  : 'Claim Admin Account'}
          </button>
        </form>
      </div>
    );
  }

  if (loading && !state) {
    return (
      <p className="text-sm text-[#64748B] py-10">
        {isAr ? 'جاري تحميل لوحة الإدارة...' : 'Loading Swift Mynd agency console...'}
      </p>
    );
  }

  if (error && !state) {
    return <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>;
  }

  if (!state) return null;

  const kpis = computeAgencyKpis(state.projects, state.leads);
  const pilot = computePilotMetrics(state.projects, state.leads, 10);
  const customerBase = buildUnifiedCustomerBase(state.users, state.leads, state.orders || []);
  const customerStats = computeCustomerBaseStats(customerBase);
  const filteredCustomers = filterCustomerBase(customerBase, customerSearch, customerSourceFilter);
  const normalizedLeadSearch = leadSearch.trim().toLowerCase();
  const filteredLeads = state.leads.filter((l) => {
    if (leadFilter !== 'all' && l.status !== leadFilter) return false;
    if (!normalizedLeadSearch) return true;
    return (
      l.name.toLowerCase().includes(normalizedLeadSearch) ||
      l.brandName.toLowerCase().includes(normalizedLeadSearch) ||
      l.email.toLowerCase().includes(normalizedLeadSearch) ||
      l.phone.toLowerCase().includes(normalizedLeadSearch)
    );
  });

  const templateCounts = (Object.keys(TEMPLATE_META) as TemplateId[]).map((id) => ({
    id,
    name: (isAr && TEMPLATE_META_AR[id]?.name) || TEMPLATE_META[id].name,
    count: state.projects.filter((p) => p.templateId === id).length,
  }));

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0B1120]">
            {isAr ? `لوحة إدارة ${settingsAgencyName}` : `${settingsAgencyName} Agency Console`}
          </h2>
          <p className="text-sm text-[#334155] mt-0.5">
            {isAr
              ? 'تحكم كامل في براندات العملاء، المواقع المولّدة، روابط المعاينة، وطلبات العملاء.'
              : 'Centralized control across client brands, generated storefronts, preview access, and CRM leads.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fetchAdminState(adminToken)}
            className="px-3.5 py-2 text-xs font-medium text-[#0B1120] bg-white border border-[#CBD5E1] hover:bg-[#F6F7FB] rounded-lg inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {isAr ? 'تحديث' : 'Refresh'}
          </button>
          <button
            type="button"
            onClick={onAdminLogout}
            className="px-3.5 py-2 text-xs font-medium text-[#0B1120] bg-white border border-[#CBD5E1] hover:bg-[#F6F7FB] rounded-lg inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            {isAr ? 'قفل الإدارة' : 'Lock Admin'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#E2E8F0] pb-3" role="tablist">
        {([
          { id: 'overview', label: isAr ? 'نظرة عامة' : 'Overview' },
          { id: 'clients', label: isAr ? `قاعدة العملاء (${customerBase.length})` : `Customer Base (${customerBase.length})` },
          { id: 'projects', label: isAr ? 'المشاريع' : 'Projects' },
          { id: 'leads', label: isAr ? `طلبات العملاء (${state.leads.length})` : `Leads (${state.leads.length})` },
          { id: 'partners', label: isAr ? `الشركاء والإحالات (${(state.referrals || []).length})` : `Partners (${(state.referrals || []).length})` },
          { id: 'analytics', label: isAr ? 'الإحصائيات والذكاء الاصطناعي' : 'AI & Analytics' },
          { id: 'marketplace', label: isAr ? 'الثيمات والمطورين' : 'Marketplace & Devs' },
          { id: 'settings', label: isAr ? 'الإعدادات' : 'Settings' },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              tab === t.id
                ? 'bg-[#4F46E5] text-white'
                : 'text-[#334155] hover:text-[#0B1120] hover:bg-[#EEF2F7]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* MARKETPLACE & DEVELOPERS CONTROL PANEL */}
      {tab === 'marketplace' && (
        <AdminMarketplacePanel adminToken={adminToken} lang={lang} />
      )}

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          {/* 10-Brand Pilot Validation Tracker */}
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#0B1120]">
                  {isAr ? 'مؤشر اختبار أول 10 براندات حقيقية' : '10-Brand Pilot Validation Tracker'}
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {isAr
                    ? `بيحسب البراندات الحقيقية بس (ومش بيحسب ${pilot.sampleBrandsCount} نماذج تجريبية).`
                    : `Tracks real client brands tested toward the 10-brand market pilot (excludes ${pilot.sampleBrandsCount} sample showcase stores).`}
                </p>
              </div>
              <span className="font-mono text-sm font-bold tabular-nums text-[#4F46E5]">
                {pilot.realBrandsTested} / {pilot.targetBrands} {isAr ? 'براند حقيقي' : 'real brands'}
              </span>
            </div>

            <div
              className="w-full h-2.5 bg-[#EEF2F7] rounded-full overflow-hidden"
              role="progressbar"
              aria-valuenow={pilot.progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={isAr ? 'تقدم اختبار الـ 10 براندات' : '10-brand pilot validation progress'}
            >
              <div
                className="h-full bg-[#4F46E5] rounded-full transition-all duration-300"
                style={{ width: `${pilot.progressPct}%` }}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1 text-xs">
              <div>
                <p className="text-[#64748B]">{isAr ? 'نسبة الإنجاز' : 'Pilot Progress'}</p>
                <p className="font-mono font-bold text-sm text-[#0B1120] tabular-nums mt-0.5">{pilot.progressPct}%</p>
              </div>
              <div>
                <p className="text-[#64748B]">{isAr ? 'طلبات الاختبار' : 'Pilot Leads'}</p>
                <p className="font-mono font-bold text-sm text-[#0B1120] tabular-nums mt-0.5">{pilot.pilotLeadsCount}</p>
              </div>
              <div>
                <p className="text-[#64748B]">{isAr ? 'صفقات اتقفلت' : 'Pilot Won'}</p>
                <p className="font-mono font-bold text-sm text-[#0B1120] tabular-nums mt-0.5">{pilot.pilotWonCount}</p>
              </div>
              <div>
                <p className="text-[#64748B]">{isAr ? 'معدل التحويل' : 'Pilot Conversion'}</p>
                <p className="font-mono font-bold text-sm text-[#0B1120] tabular-nums mt-0.5">{pilot.pilotConversionPct}%</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: isAr ? 'إجمالي البراندات' : 'Total Brands', value: kpis.totalBrands },
              { label: isAr ? 'مواقع اتعملت' : 'Generated Websites', value: kpis.generatedWebsites },
              { label: isAr ? 'عملاء مهتمين' : 'Interested Leads', value: kpis.interestedLeads },
              { label: isAr ? 'عملاء اتفقوا' : 'Converted Clients', value: kpis.convertedClients },
            ].map((s) => (
              <div key={s.label} className="bg-white border border-[#E2E8F0] rounded-2xl p-5">
                <p className="text-xs font-medium text-[#64748B]">{s.label}</p>
                <p className="text-3xl font-bold font-mono tabular-nums text-[#0B1120] mt-2">{s.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4">
              <h3 className="text-sm font-bold text-[#0B1120]">
                {isAr ? 'ملخص المبيعات والمعاينات' : 'Lead Pipeline Summary'}
              </h3>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#334155]">{isAr ? 'إجمالي مشاهدات المعاينة' : 'Total Preview Views'}</span>
                  <span className="font-mono font-semibold tabular-nums">{kpis.previewViews}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#334155]">{isAr ? 'معاينات شغالة' : 'Active Pending Previews'}</span>
                  <span className="font-mono font-semibold tabular-nums">{kpis.pendingPreviews}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#334155]">{isAr ? 'نسبة التحويل لعميل' : 'Lead-to-Client Conversion Rate'}</span>
                  <span className="font-mono font-semibold tabular-nums">{kpis.conversionRate}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#334155]">{isAr ? 'عمليات الذكاء الاصطناعي' : 'AI Workflow Calls Logged'}</span>
                  <span className="font-mono font-semibold tabular-nums">{state.aiLogs.length}</span>
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-3">
              <h3 className="text-sm font-bold text-[#0B1120]">
                {isAr ? 'أحدث طلبات العملاء' : 'Recent Leads'}
              </h3>
              {state.leads.slice(0, 4).map((lead) => (
                <div key={lead.id} className="flex items-center justify-between gap-3 py-2 border-b border-[#E2E8F0] last:border-0">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0B1120] truncate">{lead.brandName}</p>
                    <p className="text-xs text-[#64748B] truncate">{lead.name} · {lead.preferredPackage}</p>
                  </div>
                  <span className="text-xs font-medium text-[#4F46E5] whitespace-nowrap">
                    {leadStatusLabel(lead.status)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* UNIFIED CUSTOMER DATABASE */}
      {tab === 'clients' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: isAr ? 'إجمالي قاعدة العملاء' : 'Total Records', value: customerStats.total },
              { label: isAr ? 'حسابات مسجلة' : 'Registered Accounts', value: customerStats.accounts },
              { label: isAr ? 'طلبات تواصل ومهتمين' : 'Inquiry Leads', value: customerStats.leads },
              { label: isAr ? 'مشترين من المتاجر' : 'Store Buyers', value: customerStats.buyers },
            ].map((s) => (
              <div key={s.label} className="bg-white border border-[#E2E8F0] rounded-2xl p-4">
                <p className="text-xs font-medium text-[#64748B]">{s.label}</p>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#0B1120] mt-1">{s.value}</p>
              </div>
            ))}
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#64748B] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                <input
                  type="text"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder={isAr ? 'ابحث بالاسم، رقم التليفون، الإيميل، أو البراند...' : 'Search name, phone, email, or brand...'}
                  className="w-full ps-9 pe-3 py-2 text-xs border border-[#CBD5E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setNewCustError('');
                    setShowAddCustomer((v) => !v);
                  }}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-[#4F46E5] hover:bg-[#3730A3] rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  {showAddCustomer ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  {isAr ? (showAddCustomer ? 'إلغاء' : 'إضافة عميل') : showAddCustomer ? 'Cancel' : 'Add Customer'}
                </button>
                <button
                  type="button"
                  onClick={() => triggerCsvDownload(buildCustomersCsv(filteredCustomers, lang), 'swift-store-customers.csv')}
                  className="px-3.5 py-2 text-xs font-semibold text-[#0B1120] bg-[#F6F7FB] border border-[#CBD5E1] hover:bg-[#EEF2F7] rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  {isAr ? 'تصدير Excel (CSV)' : 'Export CSV'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {([
                  { id: 'all', label: isAr ? `الكل (${customerBase.length})` : `All (${customerBase.length})` },
                  { id: 'account', label: isAr ? 'حسابات مسجلة' : 'Accounts' },
                  { id: 'lead', label: isAr ? 'طلبات تواصل' : 'Leads' },
                  { id: 'order', label: isAr ? 'مشترين' : 'Buyers' },
                ] as const).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setCustomerSourceFilter(f.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg ${
                      customerSourceFilter === f.id
                        ? 'bg-[#0B1120] text-white'
                        : 'bg-[#F6F7FB] border border-[#E2E8F0] text-[#334155] hover:bg-[#EEF2F7]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[#64748B]">
                {isAr
                  ? 'بيتم تجميع الاسم ورقم التليفون والإيميل تلقائيًا من الحسابات والطلبات والمبيعات.'
                  : 'Automatically merges Name, Phone, and Email from accounts, leads, and orders.'}
              </p>
            </div>

            {customerFeedback && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
                {customerFeedback}
              </div>
            )}

            {showAddCustomer && (
              <form onSubmit={handleAddCustomer} className="p-4 rounded-xl bg-[#F6F7FB] border border-[#E2E8F0] space-y-3">
                <p className="text-xs font-bold text-[#0B1120]">
                  {isAr ? 'إضافة عميل جديد لقاعدة البيانات' : 'Add Customer to Database'}
                </p>
                {newCustError && (
                  <div className="p-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{newCustError}</div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label htmlFor="nc-name" className="block text-[11px] font-medium text-[#334155] mb-1">
                      {isAr ? 'الاسم بالكامل *' : 'Full Name *'}
                    </label>
                    <input
                      id="nc-name"
                      type="text"
                      required
                      value={newCustName}
                      onChange={(e) => setNewCustName(e.target.value)}
                      placeholder={isAr ? 'أحمد محمود' : 'Ahmed Mahmoud'}
                      className="w-full px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="nc-phone" className="block text-[11px] font-medium text-[#334155] mb-1">
                      {isAr ? 'رقم التليفون / واتساب *' : 'Phone / WhatsApp *'}
                    </label>
                    <input
                      id="nc-phone"
                      type="tel"
                      dir="ltr"
                      required
                      value={newCustPhone}
                      onChange={(e) => setNewCustPhone(e.target.value)}
                      placeholder="01012345678"
                      className="w-full px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg text-start"
                    />
                  </div>
                  <div>
                    <label htmlFor="nc-email" className="block text-[11px] font-medium text-[#334155] mb-1">
                      {isAr ? 'البريد الإلكتروني *' : 'Email *'}
                    </label>
                    <input
                      id="nc-email"
                      type="email"
                      dir="ltr"
                      required
                      value={newCustEmail}
                      onChange={(e) => setNewCustEmail(e.target.value)}
                      placeholder="client@brand.com"
                      className="w-full px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg text-start"
                    />
                  </div>
                  <div>
                    <label htmlFor="nc-company" className="block text-[11px] font-medium text-[#334155] mb-1">
                      {isAr ? 'البراند / الشركة' : 'Brand / Company'}
                    </label>
                    <input
                      id="nc-company"
                      type="text"
                      value={newCustCompany}
                      onChange={(e) => setNewCustCompany(e.target.value)}
                      placeholder={isAr ? 'اختياري' : 'Optional'}
                      className="w-full px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={newCustSaving}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1120] hover:bg-[#4F46E5] disabled:opacity-60 rounded-lg"
                  >
                    {newCustSaving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ العميل' : 'Save Customer'}
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead className="bg-[#F6F7FB] border-b border-[#E2E8F0] text-xs font-semibold text-[#334155]">
                  <tr>
                    <th className="px-5 py-3.5 text-start">{isAr ? 'الاسم' : 'Name'}</th>
                    <th className="px-4 py-3.5 text-start">{isAr ? 'رقم التليفون' : 'Phone'}</th>
                    <th className="px-4 py-3.5 text-start">{isAr ? 'البريد الإلكتروني' : 'Email'}</th>
                    <th className="px-4 py-3.5 text-start">{isAr ? 'البراند / الشركة' : 'Brand / Company'}</th>
                    <th className="px-4 py-3.5 text-start">{isAr ? 'المصدر' : 'Source'}</th>
                    <th className="px-5 py-3.5 text-end">{isAr ? 'آخر نشاط' : 'Last Activity'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {filteredCustomers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-xs text-[#64748B]">
                        {isAr ? 'لا توجد نتائج مطابقة للبحث.' : 'No matching customer records found.'}
                      </td>
                    </tr>
                  ) : (
                    filteredCustomers.map((c) => {
                      const waHref = c.phone
                        ? buildWhatsAppHref(c.phone, isAr ? `أهلاً ${c.name}، بنكلمك من ${settingsAgencyName}` : `Hi ${c.name}, reaching out from ${settingsAgencyName}`)
                        : null;
                      return (
                        <tr key={c.id} className="hover:bg-[#F6F7FB]/60">
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-[#0B1120]">{c.name}</p>
                            {c.role === 'admin' && (
                              <span className="text-[10px] font-semibold text-[#4F46E5]">
                                {isAr ? 'حساب أدمن' : 'Admin'}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs text-[#334155] whitespace-nowrap">
                            {c.phone ? (
                              <div className="inline-flex items-center gap-1.5">
                                <span dir="ltr" className="inline-block">{c.phone}</span>
                                {waHref && (
                                  <a
                                    href={waHref}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={isAr ? `واتساب ${c.name}` : `WhatsApp ${c.name}`}
                                    className="p-1 text-emerald-700 hover:bg-emerald-50 rounded-md"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                  </a>
                                )}
                              </div>
                            ) : (
                              <span className="text-[#94A3B8]">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs text-[#334155] whitespace-nowrap">
                            {c.email && isValidEmail(c.email) ? (
                              <a
                                href={`mailto:${c.email}`}
                                className="inline-flex items-center gap-1 hover:text-[#4F46E5]"
                              >
                                <span dir="ltr" className="inline-block">{c.email}</span>
                                <Mail className="w-3 h-3 text-[#94A3B8]" />
                              </a>
                            ) : (
                              <span className="text-[#94A3B8]">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[#334155]">{c.brandOrCompany || '—'}</td>
                          <td className="px-4 py-3.5">
                            <div className="flex flex-wrap gap-1">
                              {c.sources.map((src) => (
                                <span
                                  key={src}
                                  className={`px-2 py-0.5 text-[10px] font-semibold rounded-md border ${
                                    src === 'account'
                                      ? 'bg-[#EEF2FF] border-[#C7D2FE] text-[#4F46E5]'
                                      : src === 'lead'
                                        ? 'bg-amber-50 border-amber-200 text-amber-800'
                                        : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                  }`}
                                >
                                  {isAr
                                    ? src === 'account'
                                      ? 'حساب'
                                      : src === 'lead'
                                        ? 'طلب'
                                        : 'مشتري'
                                    : src === 'account'
                                      ? 'Account'
                                      : src === 'lead'
                                        ? 'Lead'
                                        : 'Buyer'}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-end font-mono text-xs text-[#64748B] whitespace-nowrap">
                            {new Date(c.lastActivityAt).toLocaleDateString(isAr ? 'ar-EG' : 'en-US')}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* PROJECTS */}
      {tab === 'projects' && (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead className="bg-[#F6F7FB] border-b border-[#E2E8F0] text-xs font-semibold text-[#334155]">
                <tr>
                  <th className="px-5 py-3.5 text-start">{isAr ? 'البراند' : 'Brand'}</th>
                  <th className="px-4 py-3.5 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                  <th className="px-4 py-3.5 text-start">{isAr ? 'صلاحية المعاينة' : 'Preview Access'}</th>
                  <th className="px-4 py-3.5 text-start">{isAr ? 'مسؤول المبيعات' : 'Sales Rep'}</th>
                  <th className="px-4 py-3.5 text-end">{isAr ? 'المشاهدات' : 'Views'}</th>
                  <th className="px-5 py-3.5 text-end">{isAr ? 'فتح' : 'Open'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {state.projects.map((p) => (
                  <tr key={p.id}>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#0B1120]">{p.analysis.brandName}</p>
                      <p dir="ltr" className="text-xs font-mono text-[#64748B] inline-block">/preview/{p.preview.slug}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        aria-label={isAr ? `حالة ${p.analysis.brandName}` : `Status for ${p.analysis.brandName}`}
                        value={p.status}
                        onChange={(e) =>
                          handleProjectAdminUpdate(p.id, { status: e.target.value as StoreProject['status'] })
                        }
                        className="px-2.5 py-1 text-xs border border-[#CBD5E1] rounded-md bg-white"
                      >
                        <option value="draft">{isAr ? PROJECT_STATUS_AR.draft : 'Draft'}</option>
                        <option value="generated">{isAr ? PROJECT_STATUS_AR.generated : 'Generated'}</option>
                        <option value="published">{isAr ? PROJECT_STATUS_AR.published : 'Published'}</option>
                      </select>
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleProjectAdminUpdate(p.id, { enabled: !p.preview.enabled })}
                        className={`px-3 py-1 text-xs font-semibold rounded-md border transition-colors ${
                          p.preview.enabled
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-red-200 bg-red-50 text-red-700'
                        }`}
                      >
                        {isAr ? (p.preview.enabled ? 'شغال' : 'متوقف') : p.preview.enabled ? 'Enabled' : 'Disabled'}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#334155]">{p.assignedSalesRep}</td>
                    <td className="px-4 py-3.5 text-end text-xs whitespace-nowrap">
                      <p className="font-mono font-semibold tabular-nums text-[#0B1120]">{p.preview.viewsCount || 0}</p>
                      <p className="text-[11px] text-[#64748B]">{formatLastViewed(p.preview.lastViewedAt, lang)}</p>
                    </td>
                    <td className="px-5 py-3.5 text-end whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setOutreachProject(p)}
                          aria-label={isAr ? `رسالة بيع لـ ${p.analysis.brandName}` : `Pitch message for ${p.analysis.brandName}`}
                          title={isAr ? 'رسالة بيع جاهزة' : 'Outreach message'}
                          className="p-2 text-emerald-700 hover:bg-emerald-50 rounded-lg"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate({ page: 'preview', slug: p.preview.slug })}
                          aria-label={isAr ? `فتح معاينة ${p.analysis.brandName}` : `Open preview for ${p.analysis.brandName}`}
                          className="p-2 text-[#4F46E5] hover:bg-[#EEF2FF] rounded-lg"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* LEADS CRM */}
      {tab === 'leads' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#64748B] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="text"
                value={leadSearch}
                onChange={(e) => setLeadSearch(e.target.value)}
                placeholder={isAr ? 'ابحث في الطلبات بالاسم أو التليفون أو الإيميل...' : 'Search leads by name, phone, or email...'}
                className="w-full ps-9 pe-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
              />
            </div>
            <button
              type="button"
              onClick={() => triggerCsvDownload(buildLeadsCsv(filteredLeads, lang), 'swift-store-leads.csv')}
              className="px-3.5 py-2 text-xs font-semibold text-[#0B1120] bg-white border border-[#CBD5E1] hover:bg-[#EEF2F7] rounded-xl inline-flex items-center gap-1.5 self-start md:self-auto"
            >
              <Download className="w-3.5 h-3.5" />
              {isAr ? 'تصدير الطلبات (CSV)' : 'Export Leads CSV'}
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setLeadFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg ${
                leadFilter === 'all' ? 'bg-[#4F46E5] text-white' : 'bg-white border border-[#E2E8F0] text-[#334155]'
              }`}
            >
              {isAr ? 'الكل' : 'All'}
            </button>
            {LEAD_STATUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setLeadFilter(opt.value)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg ${
                  leadFilter === opt.value ? 'bg-[#4F46E5] text-white' : 'bg-white border border-[#E2E8F0] text-[#334155]'
                }`}
              >
                {isAr ? LEAD_STATUS_AR[opt.value] || opt.label : opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            <div className="lg:col-span-2 bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-start text-sm">
                  <thead className="bg-[#F6F7FB] border-b border-[#E2E8F0] text-xs font-semibold text-[#334155]">
                    <tr>
                      <th className="px-4 py-3 text-start">{isAr ? 'البراند / العميل' : 'Brand / Contact'}</th>
                      <th className="px-4 py-3 text-start">{isAr ? 'الباقة' : 'Package'}</th>
                      <th className="px-4 py-3 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {filteredLeads.map((lead) => (
                      <tr
                        key={lead.id}
                        onClick={() => setSelectedLead(lead)}
                        className={`cursor-pointer hover:bg-[#F6F7FB] ${selectedLead?.id === lead.id ? 'bg-[#EEF2FF]/60' : ''}`}
                      >
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-[#0B1120]">{lead.brandName}</p>
                          <p className="text-xs text-[#64748B]">
                            {lead.name} · <span dir="ltr" className="inline-block">{lead.phone}</span>
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#334155]">{lead.preferredPackage}</td>
                        <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                          <select
                            aria-label={isAr ? `حالة طلب ${lead.brandName}` : `Lead status for ${lead.brandName}`}
                            value={lead.status}
                            onChange={(e) => handleLeadUpdate(lead.id, { status: e.target.value as LeadStatus })}
                            className="px-2.5 py-1 text-xs border border-[#CBD5E1] rounded-md bg-white"
                          >
                            {LEAD_STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {isAr ? LEAD_STATUS_AR[opt.value] || opt.label : opt.label}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-4">
              {selectedLead ? (
                <>
                  <div>
                    <h3 className="text-base font-bold text-[#0B1120]">{selectedLead.brandName}</h3>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      <span dir="ltr" className="inline-block">{selectedLead.email}</span> ·{' '}
                      <span dir="ltr" className="inline-block">{selectedLead.phone}</span>
                    </p>
                  </div>
                  <p className="text-xs text-[#334155] leading-relaxed bg-[#F6F7FB] p-3 rounded-lg">
                    {selectedLead.requirements || (isAr ? 'مفيش ملاحظات إضافية.' : 'No additional requirements provided.')}
                  </p>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (noteInput.trim()) handleLeadUpdate(selectedLead.id, { activityNote: noteInput });
                    }}
                    className="space-y-2"
                  >
                    <label htmlFor="lead-note" className="block text-xs font-medium text-[#334155]">
                      {isAr ? 'أضف ملاحظة متابعة' : 'Add CRM Note'}
                    </label>
                    <input
                      id="lead-note"
                      type="text"
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder={isAr ? 'تم تحديد مكالمة، بعتنا عرض السعر...' : 'Scheduled call, sent pricing...'}
                      className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                    />
                    <button type="submit" className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0B1120] hover:bg-[#4F46E5] rounded-lg">
                      {isAr ? 'حفظ الملاحظة' : 'Log Activity'}
                    </button>
                  </form>
                  <div className="border-t border-[#E2E8F0] pt-3 space-y-2">
                    <p className="text-xs font-semibold text-[#0B1120]">
                      {isAr ? 'سجل المتابعة' : 'Activity Timeline'}
                    </p>
                    {selectedLead.activities.map((a) => (
                      <div key={a.id} className="text-xs text-[#334155]">
                        <p className="font-medium text-[#0B1120]">{a.note}</p>
                        <p className="text-[11px] text-[#64748B]">
                          {a.author} · {new Date(a.timestamp).toLocaleString(isAr ? 'ar-EG' : 'en-US')}
                        </p>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-xs text-[#64748B]">
                  {isAr
                    ? 'اختار أي طلب من الجدول عشان تشوف التفاصيل الكاملة وملاحظات المتابعة.'
                    : 'Select a lead row to view full requirements and activity notes.'}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ANALYTICS & AI USAGE */}
      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6">
            <h3 className="text-sm font-bold text-[#0B1120] mb-4">
              {isAr ? 'المشاريع حسب القالب' : 'Stores by Template'}
            </h3>
            <div className="space-y-3">
              {templateCounts.map((tc) => {
                const pct = state.projects.length > 0 ? Math.round((tc.count / state.projects.length) * 100) : 0;
                return (
                  <div key={tc.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-[#334155]">{tc.name}</span>
                      <span className="font-mono tabular-nums text-[#64748B]">{tc.count} ({pct}%)</span>
                    </div>
                    <div className="h-2 bg-[#EEF2F7] rounded-full overflow-hidden">
                      <div className="h-full bg-[#4F46E5] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0]">
              <h3 className="text-sm font-bold text-[#0B1120]">
                {isAr ? 'أحدث عمليات الذكاء الاصطناعي' : 'Recent AI Generation Logs'}
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs">
                <thead className="bg-[#F6F7FB] border-b border-[#E2E8F0] text-[#334155]">
                  <tr>
                    <th className="px-4 py-3 text-start">{isAr ? 'البراند' : 'Brand'}</th>
                    <th className="px-4 py-3 text-start">{isAr ? 'العملية' : 'Workflow'}</th>
                    <th className="px-4 py-3 text-start">{isAr ? 'الموديل' : 'Model'}</th>
                    <th className="px-4 py-3 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                    <th className="px-4 py-3 text-end">{isAr ? 'الوقت' : 'Duration'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {state.aiLogs.slice(0, 20).map((log) => (
                    <tr key={log.id}>
                      <td className="px-4 py-3 font-medium text-[#0B1120]">{log.brandName}</td>
                      <td className="px-4 py-3 font-mono text-[#334155]">{log.workflow}</td>
                      <td className="px-4 py-3 font-mono text-[#334155]">{log.model}</td>
                      <td className="px-4 py-3 capitalize">{log.status.replace('_', ' ')}</td>
                      <td className="px-4 py-3 text-end font-mono tabular-nums">{log.durationMs} ms</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS */}
      {tab === 'settings' && (
        <div className="max-w-xl bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-6">
          <form onSubmit={handleSaveSettings} className="space-y-4">
            <h3 className="text-base font-bold text-[#0B1120]">
              {isAr ? 'إعدادات الهوية والوكالة' : 'White-Label Branding & Agency Defaults'}
            </h3>
            {settingsSaved && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">{settingsSaved}</div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="st-agency-name" className="block text-xs font-medium text-[#334155] mb-1">
                  {isAr ? 'اسم الوكالة' : 'Agency Name'}
                </label>
                <input
                  id="st-agency-name"
                  type="text"
                  maxLength={80}
                  value={settingsAgencyName}
                  onChange={(e) => setSettingsAgencyName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                />
              </div>
              <div>
                <label htmlFor="st-preview-domain" className="block text-xs font-medium text-[#334155] mb-1">
                  {isAr ? 'دومين المعاينة' : 'Preview Domain'}
                </label>
                <input
                  id="st-preview-domain"
                  type="text"
                  dir="ltr"
                  maxLength={120}
                  value={settingsPreviewDomain}
                  onChange={(e) => setSettingsPreviewDomain(e.target.value)}
                  placeholder="preview.youragency.com"
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg font-mono text-start focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                />
              </div>
            </div>
            <div>
              <label htmlFor="st-days" className="block text-xs font-medium text-[#334155] mb-1">
                {isAr ? 'صلاحية رابط المعاينة الافتراضية (بالأيام)' : 'Default Preview Link Expiration (Days)'}
              </label>
              <input
                id="st-days"
                type="number"
                dir="ltr"
                min={1}
                max={365}
                value={settingsDays}
                onChange={(e) => setSettingsDays(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg font-mono text-start focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
              />
            </div>
            <div>
              <label htmlFor="st-email" className="block text-xs font-medium text-[#334155] mb-1">
                {isAr ? 'إيميل التواصل للوكالة' : 'Agency Contact Email'}
              </label>
              <input
                id="st-email"
                type="email"
                dir="ltr"
                value={settingsEmail}
                onChange={(e) => setSettingsEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg text-start focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
              />
            </div>
            <div>
              <label htmlFor="st-wa" className="block text-xs font-medium text-[#334155] mb-1">
                {isAr ? 'واتساب الوكالة' : 'Agency WhatsApp'}
              </label>
              <input
                id="st-wa"
                type="text"
                dir="ltr"
                value={settingsWhatsApp}
                onChange={(e) => setSettingsWhatsApp(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg text-start focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
              />
            </div>
            <div className="pt-4 border-t border-[#E2E8F0] space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-[#0B1120]">
                    {isAr ? 'وضع الشريك / White-Label' : 'Partner White-Label Mode'}
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5 leading-relaxed">
                    {isAr
                      ? 'اعرض المنصة لعملائك باسم وكالتك بالكامل بدون ظهور اسم Swift Store في الفوتر.'
                      : 'Present the platform under your own agency brand without default platform branding in the footer.'}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settingsPartnerMode}
                  onClick={() => setSettingsPartnerMode((v) => !v)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    settingsPartnerMode ? 'bg-[#4F46E5]' : 'bg-[#CBD5E1]'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                      settingsPartnerMode
                        ? isAr
                          ? '-translate-x-5'
                          : 'translate-x-5'
                        : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
              {settingsPartnerMode && (
                <div>
                  <label htmlFor="st-partner-tagline" className="block text-xs font-medium text-[#334155] mb-1">
                    {isAr ? 'جملة الفوتر الخاصة بوكالتك' : 'Custom footer attribution'}
                  </label>
                  <input
                    id="st-partner-tagline"
                    type="text"
                    maxLength={120}
                    value={settingsPartnerTagline}
                    onChange={(e) => setSettingsPartnerTagline(e.target.value)}
                    placeholder={isAr ? `جميع الحقوق محفوظة © ${settingsAgencyName}` : `Crafted by ${settingsAgencyName}`}
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  />
                </div>
              )}
              <div className="px-3.5 py-2.5 rounded-lg bg-[#F6F7FB] border border-[#E2E8F0] text-xs text-[#334155]">
                <span className="font-semibold text-[#0B1120]">
                  {isAr ? 'معاينة الفوتر: ' : 'Footer preview: '}
                </span>
                {settingsPartnerMode
                  ? settingsPartnerTagline.trim() || (isAr ? `تنفيذ وتطوير ${settingsAgencyName}` : `Powered by ${settingsAgencyName}`)
                  : isAr
                    ? `Swift Store · من تطوير ${settingsAgencyName}`
                    : `Swift Store · Powered by ${settingsAgencyName}`}
              </div>
            </div>
            <button type="submit" className="px-5 py-2.5 text-sm font-semibold text-white bg-[#4F46E5] hover:bg-[#3730A3] rounded-lg transition-colors">
              {isAr ? 'حفظ الإعدادات' : 'Save Defaults'}
            </button>
          </form>

          <div className="pt-5 border-t border-[#E2E8F0] space-y-2 text-xs text-[#64748B]">
            <h4 className="font-semibold text-[#0B1120]">
              {isAr ? 'حالة الربط الخارجي' : 'External Integrations Status'}
            </h4>
            <p>
              {isAr
                ? 'Meta Instagram OAuth API: غير متصل حالياً (يحتاج تطبيق Meta موثق؛ الاستيراد العام ورفع الصور شغالين عادي).'
                : 'Meta Instagram OAuth API: Not connected (requires verified Meta App credentials; manual photo upload active).'}
            </p>
            <p>
              {isAr
                ? 'WooCommerce REST API: جاهز للربط (تقدر توصل مفاتيح متجر ووردبريس قبل الإطلاق النهائي).'
                : 'WooCommerce REST API: Architecture ready (connect WordPress store keys before publishing live).'}
            </p>
          </div>
        </div>
      )}

      {tab === 'partners' && (() => {
        const partners = state.referrals || [];
        const totalClicks = partners.reduce((sum, p) => sum + (p.clicks || 0), 0);
        const totalSignups = partners.reduce((sum, p) => sum + (p.signups || 0), 0);
        const origin = typeof window !== 'undefined' ? window.location.origin : 'https://swiftstore.site';
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4">
                <p className="text-xs text-[#64748B] font-semibold">{isAr ? 'إجمالي الشركاء' : 'Total Partners'}</p>
                <p className="text-2xl font-extrabold text-[#0B1120] mt-1 tabular-nums">{partners.length}</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4">
                <p className="text-xs text-[#64748B] font-semibold">{isAr ? 'إجمالي النقرات' : 'Referral Clicks'}</p>
                <p className="text-2xl font-extrabold text-[#2563EB] mt-1 tabular-nums">{totalClicks}</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4">
                <p className="text-xs text-[#64748B] font-semibold">{isAr ? 'تسجيلات عبر الإحالة' : 'Signups'}</p>
                <p className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">{totalSignups}</p>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4">
                <p className="text-xs text-[#64748B] font-semibold">{isAr ? 'نسبة العمولة' : 'Commission Rate'}</p>
                <p className="text-2xl font-extrabold text-[#6D28D9] mt-1 tabular-nums">{PARTNER_COMMISSION_PERCENT}%</p>
              </div>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
              {partners.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#64748B]">
                  {isAr
                    ? 'لسه مفيش شركاء أو ميديا بايرز سجلوا كود إحالة. أول ما حد يسجل من قسم الشركاء في الصفحة الرئيسية هيظهر هنا فورًا.'
                    : 'No referral partners yet. New signups from the landing page partner section appear here.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-start text-sm">
                    <thead className="bg-[#F6F7FB] border-b border-[#E2E8F0] text-xs font-semibold text-[#334155]">
                      <tr>
                        <th className="px-4 py-3 text-start">{isAr ? 'الشريك / الوكالة' : 'Partner'}</th>
                        <th className="px-4 py-3 text-start">{isAr ? 'الكود' : 'Code'}</th>
                        <th className="px-4 py-3 text-start">{isAr ? 'النقرات' : 'Clicks'}</th>
                        <th className="px-4 py-3 text-start">{isAr ? 'التسجيلات' : 'Signups'}</th>
                        <th className="px-4 py-3 text-start">{isAr ? 'إجراءات' : 'Actions'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {partners.map((p) => {
                        const refLink = buildReferralShareUrl(origin, p.code);
                        const wa = buildWhatsAppHref(
                          p.phone,
                          isAr
                            ? `أهلاً ${p.name}، ده رابط الإحالة الخاص بيك في Swift Store:\n${refLink}`
                            : `Hi ${p.name}, here is your Swift Store referral link:\n${refLink}`
                        );
                        return (
                          <tr key={p.id}>
                            <td className="px-4 py-3">
                              <p className="font-bold text-[#0B1120]">{p.name}</p>
                              <p dir="ltr" className="text-xs text-[#64748B] text-start">{p.phone}</p>
                            </td>
                            <td className="px-4 py-3">
                              <span dir="ltr" className="px-2 py-1 rounded-md bg-[#0B1120] text-[#93C5FD] text-xs font-mono font-bold">
                                {p.code}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-bold tabular-nums">{p.clicks}</td>
                            <td className="px-4 py-3 font-bold text-emerald-700 tabular-nums">{p.signups}</td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => navigator.clipboard?.writeText(refLink).catch(() => {})}
                                  className="px-2.5 py-1.5 rounded-lg bg-[#F1F5F9] hover:bg-[#E2E8F0] text-xs font-semibold inline-flex items-center gap-1"
                                >
                                  <Copy className="w-3 h-3" />
                                  {isAr ? 'نسخ الرابط' : 'Copy'}
                                </button>
                                {wa && (
                                  <a
                                    href={wa}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold inline-flex items-center gap-1"
                                  >
                                    <MessageCircle className="w-3 h-3" />
                                    {isAr ? 'واتساب' : 'WhatsApp'}
                                  </a>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      <OutreachModal
        project={outreachProject}
        agencyName={settingsAgencyName}
        previewDomain={settingsPreviewDomain}
        lang={lang}
        onClose={() => setOutreachProject(null)}
      />
    </div>
  );
}
