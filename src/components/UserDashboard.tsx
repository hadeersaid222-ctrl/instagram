import { useState } from 'react';
import { Eye, ExternalLink, LayoutGrid, MessageCircle, Pencil, Plus, Trash2 } from 'lucide-react';
import type { AppLanguage, AppRoute, ProjectStatus, StoreProject } from '../types/store';
import { TEMPLATE_META } from '../utils/storeLogic';
import {
  PROJECT_STATUS_AR,
  TEMPLATE_META_AR,
  localizeCountryToArabic,
} from '../utils/arabicLocale';
import { formatLastViewed } from '../utils/outreach';
import { OutreachModal } from './OutreachModal';

interface UserDashboardProps {
  lang?: AppLanguage;
  agencyName?: string;
  previewDomain?: string;
  projects: StoreProject[];
  onNavigate: (route: AppRoute) => void;
  onSelectProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
}

export function UserDashboard({
  lang = 'ar',
  agencyName = 'Swift Mynd',
  previewDomain = 'preview.swiftmynd.com',
  projects,
  onNavigate,
  onSelectProject,
  onDeleteProject,
}: UserDashboardProps) {
  const isAr = lang === 'ar';
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectStatus>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [outreachProject, setOutreachProject] = useState<StoreProject | null>(null);

  const generatedCount = projects.filter((p) => p.status === 'generated').length;
  const publishedCount = projects.filter((p) => p.status === 'published').length;
  const draftCount = projects.filter((p) => p.status === 'draft').length;

  const filtered = projects.filter((p) => statusFilter === 'all' || p.status === statusFilter);

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#1B1023]">
            {isAr ? 'مشاريعك ومواقعك' : 'Your Store Projects'}
          </h2>
          <p className="text-sm text-[#4A3F55] mt-1">
            {isAr
              ? 'إدارة كل براند، رابط المعاينة بتاعه، والمنتجات والخدمات من مكان واحد.'
              : 'Manage independent client brands, preview links, and catalogs from one workspace.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'create-store' })}
          className="px-4 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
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
          <div key={stat.label} className="bg-white border border-[#E6DFF0] rounded-2xl p-5">
            <p className="text-xs font-medium text-[#6B5F78]">{stat.label}</p>
            <p className="text-3xl font-bold text-[#1B1023] font-mono tabular-nums mt-2">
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
                ? 'bg-[#6D28D9] text-white'
                : 'bg-white border border-[#E6DFF0] text-[#4A3F55] hover:text-[#1B1023]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white border border-[#E6DFF0] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead className="bg-[#F8F6FB] border-b border-[#E6DFF0] text-xs font-semibold text-[#4A3F55]">
              <tr>
                <th className="px-5 py-3.5 text-start">{isAr ? 'البراند' : 'Brand'}</th>
                <th className="px-4 py-3.5 text-start">{isAr ? 'القالب' : 'Template'}</th>
                <th className="px-4 py-3.5 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                <th className="px-4 py-3.5 text-start">{isAr ? 'رابط المعاينة' : 'Preview Link'}</th>
                <th className="px-4 py-3.5 text-start">{isAr ? 'المشاهدات' : 'Views'}</th>
                <th className="px-4 py-3.5 text-end">{isAr ? 'العناصر' : 'Products'}</th>
                <th className="px-5 py-3.5 text-end">{isAr ? 'إجراءات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAF6]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-[#6B5F78]">
                    {isAr ? 'مفيش مشاريع في الفلتر ده لسه.' : 'No projects in this filter yet.'}
                  </td>
                </tr>
              ) : (
                filtered.map((proj) => (
                  <tr key={proj.id} className="hover:bg-[#FAF8FD] transition-colors">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#1B1023]">{proj.analysis.brandName}</p>
                      <div className="text-xs text-[#6B5F78] mt-0.5 flex items-center gap-1.5 max-w-[260px]">
                        {proj.socialUrl ? (
                          <span dir="ltr" className="truncate min-w-0">
                            {proj.socialUrl}
                          </span>
                        ) : (
                          <span className="truncate">
                            {isAr ? localizeCountryToArabic(proj.country) : proj.country}
                          </span>
                        )}
                        {proj.isSampleShowcase && (
                          <span className="shrink-0 whitespace-nowrap">
                            {isAr ? '· نموذج تجريبي' : '· Sample'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-xs text-[#4A3F55] whitespace-nowrap">
                      {(isAr && TEMPLATE_META_AR[proj.templateId]?.name) || TEMPLATE_META[proj.templateId].name}
                    </td>
                    <td className="px-4 py-4 text-xs font-medium whitespace-nowrap">
                      <span
                        className={
                          proj.status === 'published'
                            ? 'text-emerald-700'
                            : proj.status === 'generated'
                              ? 'text-[#6D28D9]'
                              : 'text-[#6B5F78]'
                        }
                      >
                        {isAr ? PROJECT_STATUS_AR[proj.status] || proj.status : proj.status}
                      </span>
                    </td>
                    <td className="px-4 py-4 font-mono text-xs text-[#4A3F55] whitespace-nowrap">
                      <span dir="ltr" className="inline-block">/preview/{proj.preview.slug}</span>
                    </td>
                    <td className="px-4 py-4 text-xs whitespace-nowrap">
                      <div className="inline-flex items-center gap-1 font-semibold text-[#1B1023] tabular-nums">
                        <Eye className="w-3.5 h-3.5 text-[#6D28D9]" />
                        {proj.preview.viewsCount || 0}
                      </div>
                      <p className="text-[11px] text-[#6B5F78] mt-0.5">
                        {formatLastViewed(proj.preview.lastViewedAt, lang)}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-end font-mono text-xs tabular-nums text-[#1B1023]">
                      {proj.products.length}
                    </td>
                    <td className="px-5 py-4 text-end whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setOutreachProject(proj)}
                          aria-label={isAr ? `رسالة بيع لـ ${proj.analysis.brandName}` : `Sales outreach for ${proj.analysis.brandName}`}
                          title={isAr ? 'رسالة بيع جاهزة' : 'Outreach message'}
                          className="px-2.5 py-1.5 text-xs font-semibold text-[#15803D] bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg inline-flex items-center gap-1"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          {isAr ? 'رسالة بيع' : 'Pitch'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectProject(proj.id);
                            onNavigate({ page: 'design-gallery', projectId: proj.id });
                          }}
                          aria-label={isAr ? `معرض التصاميم لـ ${proj.analysis.brandName}` : `Open 3-Design Gallery for ${proj.analysis.brandName}`}
                          title={isAr ? 'معرض التصاميم وخطة الإطلاق' : '3-Design Gallery & Checkout Plan'}
                          className="p-2 text-[#6D28D9] hover:bg-[#F3EEFF] rounded-lg"
                        >
                          <LayoutGrid className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectProject(proj.id);
                            onNavigate({ page: 'preview', slug: proj.preview.slug });
                          }}
                          aria-label={isAr ? `معاينة ${proj.analysis.brandName}` : `Preview ${proj.analysis.brandName}`}
                          className="p-2 text-[#6B5F78] hover:text-[#6D28D9] hover:bg-[#F3EEFF] rounded-lg"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectProject(proj.id);
                            onNavigate({ page: 'website-builder', projectId: proj.id });
                          }}
                          aria-label={isAr ? `تعديل ${proj.analysis.brandName}` : `Edit ${proj.analysis.brandName}`}
                          className="p-2 text-[#6B5F78] hover:text-[#1B1023] hover:bg-[#F1ECF8] rounded-lg"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        {confirmDeleteId === proj.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteProject(proj.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2.5 py-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md"
                          >
                            {isAr ? 'تأكيد الحذف' : 'Confirm'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(proj.id)}
                            aria-label={isAr ? `حذف ${proj.analysis.brandName}` : `Delete ${proj.analysis.brandName}`}
                            className="p-2 text-[#6B5F78] hover:text-red-600 hover:bg-red-50 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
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
    </div>
  );
}
