import { useState } from 'react';
import { Eye, ExternalLink, LayoutGrid, MessageCircle, Package, Pencil, Plus, Store, Trash2 } from 'lucide-react';
import type { AppLanguage, AppRoute, ProjectStatus, StoreProject } from '../types/store';
import { TEMPLATE_META } from '../utils/storeLogic';
import {
  PROJECT_STATUS_AR,
  TEMPLATE_META_AR,
  localizeCountryToArabic,
} from '../utils/arabicLocale';
import { buildStoreSubdomainUrl } from '../utils/merchantPortal';
import { formatLastViewed } from '../utils/outreach';
import { OutreachModal } from './OutreachModal';
import { StoreOrdersPanel } from './StoreOrdersPanel';

interface UserDashboardProps {
  lang?: AppLanguage;
  agencyName?: string;
  previewDomain?: string;
  projects: StoreProject[];
  onNavigate: (route: AppRoute) => void;
  onSelectProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onUpdateProject?: (updated: StoreProject) => void;
}

export function UserDashboard({
  lang = 'ar',
  agencyName = 'Swift Mynd',
  previewDomain = 'preview.swiftmynd.com',
  projects,
  onNavigate,
  onSelectProject,
  onDeleteProject,
  onUpdateProject,
}: UserDashboardProps) {
  const isAr = lang === 'ar';
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectStatus>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [outreachProject, setOutreachProject] = useState<StoreProject | null>(null);
  const [ordersProject, setOrdersProject] = useState<StoreProject | null>(null);

  const generatedCount = projects.filter((p) => p.status === 'generated').length;
  const publishedCount = projects.filter((p) => p.status === 'published').length;
  const draftCount = projects.filter((p) => p.status === 'draft').length;

  const filtered = projects.filter((p) => statusFilter === 'all' || p.status === statusFilter);

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0B1120]">
            {isAr ? 'مشاريعك ومواقعك' : 'Your Store Projects'}
          </h2>
          <p className="text-sm text-[#334155] mt-1">
            {isAr
              ? 'إدارة كل براند، رابط المعاينة بتاعه، والمنتجات والخدمات من مكان واحد.'
              : 'Manage independent client brands, preview links, and catalogs from one workspace.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'create-store' })}
          className="px-4 py-2.5 text-sm font-semibold text-white bg-[#4F46E5] hover:bg-[#3730A3] rounded-lg inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" />
          {isAr ? 'اعمل موقع أو متجر جديد' : 'Create New Store'}
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: isAr ? 'إجمالي المشاريع' : 'Total Projects', value: projects.length },
          { label: isAr ? 'مواقع اتعملت' : 'Generated Websites', value: generatedCount + publishedCount },
          { label: isAr ? 'مسودات' : 'Draft Websites', value: draftCount },
          { label: isAr ? 'منشورة' : 'Published Websites', value: publishedCount },
        ].map((stat) => (
          <div key={stat.label} className="bg-white border border-[#E2E8F0] rounded-2xl p-5">
            <p className="text-xs font-medium text-[#64748B]">{stat.label}</p>
            <p className="text-3xl font-bold text-[#0B1120] font-mono tabular-nums mt-2">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div
        className="flex flex-wrap items-center gap-1.5"
        role="tablist"
        aria-label={isAr ? 'تصفية المشاريع حسب الحالة' : 'Filter projects by status'}
      >
        {([
          { id: 'all', label: isAr ? 'كل المشاريع' : 'All Projects' },
          { id: 'published', label: isAr ? 'منشور' : 'Published' },
          { id: 'generated', label: isAr ? 'تم الإنشاء' : 'Generated' },
          { id: 'draft', label: isAr ? 'مسودة' : 'Draft' },
        ] as const).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={statusFilter === tab.id}
            onClick={() => setStatusFilter(tab.id)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              statusFilter === tab.id
                ? 'bg-[#4F46E5] text-white'
                : 'bg-white border border-[#E2E8F0] text-[#334155] hover:text-[#0B1120]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead className="bg-[#F6F7FB] border-b border-[#E2E8F0] text-xs font-semibold text-[#334155]">
              <tr>
                <th className="px-4 py-3 text-start">{isAr ? 'البراند' : 'Brand'}</th>
                <th className="px-2.5 py-3 text-start">{isAr ? 'القالب' : 'Template'}</th>
                <th className="px-2.5 py-3 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                <th className="px-2.5 py-3 text-start">{isAr ? 'رابط المعاينة' : 'Preview Link'}</th>
                <th className="px-2.5 py-3 text-start">{isAr ? 'المشاهدات' : 'Views'}</th>
                <th className="px-2.5 py-3 text-center">{isAr ? 'العناصر' : 'Items'}</th>
                <th className="px-4 py-3 text-end">{isAr ? 'إجراءات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-[#64748B]">
                    {isAr ? 'مفيش مشاريع في الفلتر ده لسه.' : 'No projects in this filter yet.'}
                  </td>
                </tr>
              ) : (
                filtered.map((proj) => (
                  <tr key={proj.id} className="hover:bg-[#F6F7FB] transition-colors">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#0B1120] whitespace-nowrap">{proj.analysis.brandName}</p>
                      <div className="text-[11px] text-[#64748B] mt-0.5 flex items-center gap-1 max-w-[180px]">
                        {proj.socialUrl ? (
                          <span dir="ltr" className="truncate min-w-0">
                            {proj.socialUrl.replace(/^https?:\/\/(www\.)?/, '')}
                          </span>
                        ) : (
                          <span className="truncate">
                            {isAr ? localizeCountryToArabic(proj.country) : proj.country}
                          </span>
                        )}
                        {proj.isSampleShowcase && (
                          <span className="shrink-0 whitespace-nowrap">
                            {isAr ? '· تجريبي' : '· Sample'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-2.5 py-3.5 text-xs text-[#334155] whitespace-nowrap">
                      {(isAr && TEMPLATE_META_AR[proj.templateId]?.name) || TEMPLATE_META[proj.templateId].name}
                    </td>
                    <td className="px-2.5 py-3.5 text-xs font-medium whitespace-nowrap">
                      <span
                        className={
                          proj.status === 'published'
                            ? 'text-emerald-700'
                            : proj.status === 'generated'
                              ? 'text-[#4F46E5]'
                              : 'text-[#64748B]'
                        }
                      >
                        {isAr ? PROJECT_STATUS_AR[proj.status] || proj.status : proj.status}
                      </span>
                    </td>
                    <td className="px-2.5 py-3.5 font-mono text-[11px] text-[#334155] whitespace-nowrap">
                      <span dir="ltr" className="block text-[#2563EB] font-semibold">
                        {buildStoreSubdomainUrl(proj.preview.slug, previewDomain).replace(/^https?:\/\//, '')}
                      </span>
                      <span dir="ltr" className="block text-[10px] text-[#94A3B8]">
                        /preview/{proj.preview.slug}
                      </span>
                    </td>
                    <td className="px-2.5 py-3.5 text-xs whitespace-nowrap">
                      <div className="inline-flex items-center gap-1 font-semibold text-[#0B1120] tabular-nums">
                        <Eye className="w-3.5 h-3.5 text-[#4F46E5]" />
                        {proj.preview.viewsCount || 0}
                      </div>
                      <p className="text-[10.5px] text-[#64748B] mt-0.5">
                        {formatLastViewed(proj.preview.lastViewedAt, lang)}
                      </p>
                    </td>
                    <td className="px-2.5 py-3.5 text-center font-mono text-xs tabular-nums text-[#0B1120]">
                      {proj.products.length}
                    </td>
                    <td className="px-4 py-3.5 text-end whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectProject(proj.id);
                            onNavigate({
                              page: 'merchant-admin',
                              projectId: proj.id,
                              slug: proj.preview.slug,
                              tab: 'products_new',
                              welcome: proj.products.length === 0,
                            });
                          }}
                          aria-label={isAr ? `لوحة إدارة متجر ${proj.analysis.brandName}` : `Admin portal for ${proj.analysis.brandName}`}
                          title={isAr ? 'لوحة الإدارة الكاملة وإضافة منتج' : 'Full Merchant Admin Portal'}
                          className="px-2 py-1.5 text-[11px] font-semibold text-white bg-gradient-to-l from-[#2563EB] to-[#6D28D9] hover:opacity-95 rounded-lg inline-flex items-center gap-1"
                        >
                          <Store className="w-3.5 h-3.5" />
                          {isAr ? 'إدارة المتجر' : 'Admin'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setOrdersProject(proj)}
                          aria-label={isAr ? `الطلبات وإعدادات البيع لـ ${proj.analysis.brandName}` : `Orders & settings for ${proj.analysis.brandName}`}
                          title={isAr ? 'الطلبات والشحن والكوبونات' : 'Orders, shipping & coupons'}
                          className="px-2 py-1.5 text-[11px] font-semibold text-[#4F46E5] bg-[#EEF2FF] border border-[#C7D2FE] hover:bg-[#E0E7FF] rounded-lg inline-flex items-center gap-1"
                        >
                          <Package className="w-3.5 h-3.5" />
                          {isAr ? 'الطلبات' : 'Orders'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setOutreachProject(proj)}
                          aria-label={isAr ? `رسالة بيع لـ ${proj.analysis.brandName}` : `Sales outreach for ${proj.analysis.brandName}`}
                          title={isAr ? 'رسالة بيع جاهزة' : 'Outreach message'}
                          className="px-2 py-1.5 text-[11px] font-semibold text-[#15803D] bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg inline-flex items-center gap-1"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          {isAr ? 'رسالة' : 'Pitch'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectProject(proj.id);
                            onNavigate({ page: 'design-gallery', projectId: proj.id });
                          }}
                          aria-label={isAr ? `معرض التصاميم لـ ${proj.analysis.brandName}` : `Open 3-Design Gallery for ${proj.analysis.brandName}`}
                          title={isAr ? 'معرض التصاميم وخطة الإطلاق' : '3-Design Gallery & Checkout Plan'}
                          className="p-1.5 text-[#4F46E5] hover:bg-[#EEF2FF] rounded-lg"
                        >
                          <LayoutGrid className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectProject(proj.id);
                            onNavigate({ page: 'preview', slug: proj.preview.slug });
                          }}
                          aria-label={isAr ? `معاينة ${proj.analysis.brandName}` : `Preview ${proj.analysis.brandName}`}
                          className="p-1.5 text-[#64748B] hover:text-[#4F46E5] hover:bg-[#EEF2FF] rounded-lg"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectProject(proj.id);
                            onNavigate({ page: 'website-builder', projectId: proj.id });
                          }}
                          aria-label={isAr ? `تعديل ${proj.analysis.brandName}` : `Edit ${proj.analysis.brandName}`}
                          className="p-1.5 text-[#64748B] hover:text-[#0B1120] hover:bg-[#EEF2F7] rounded-lg"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteId === proj.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteProject(proj.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2 py-1 text-[11px] font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md"
                          >
                            {isAr ? 'تأكيد' : 'Confirm'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(proj.id)}
                            aria-label={isAr ? `حذف ${proj.analysis.brandName}` : `Delete ${proj.analysis.brandName}`}
                            className="p-1.5 text-[#64748B] hover:text-red-600 hover:bg-red-50 rounded-lg"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <OutreachModal
        project={outreachProject}
        agencyName={agencyName}
        previewDomain={previewDomain}
        lang={lang}
        onClose={() => setOutreachProject(null)}
      />

      <StoreOrdersPanel
        project={ordersProject}
        lang={lang}
        onClose={() => setOrdersProject(null)}
        onProjectUpdated={(updated) => {
          setOrdersProject(updated);
          onUpdateProject?.(updated);
        }}
      />
    </div>
  );
}
