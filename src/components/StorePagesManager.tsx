import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FilePlus2,
  FileText,
  Heading2,
  LayoutList,
  Link2,
  List,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  FooterCustomLink,
  FooterLinkGroup,
  FooterLinkGroupId,
  StorePageItem,
  StoreProject,
} from '../types/store';
import {
  buildStorePageShareUrl,
  buildTemplateContext,
  createUniquePageSlug,
  EXTRA_PAGE_TEMPLATES,
  getEffectiveFooterGroups,
  getEffectiveStorePages,
  resolveFooterGroupLinks,
  sanitizePageSlug,
  sanitizeSafeLinkUrl,
  SYSTEM_PAGE_TEMPLATES,
  type StorePageTemplateDef,
} from '../utils/storePages';

interface StorePagesManagerProps {
  project: StoreProject;
  lang: AppLanguage;
  onUpdateProject: (next: StoreProject) => void;
  onNotify: (msg: string) => void;
  onOpenPagePreview: (pageSlug: string) => void;
}

type ManagerSubTab = 'pages' | 'footer';

export function StorePagesManager({
  project,
  lang,
  onUpdateProject,
  onNotify,
  onOpenPagePreview,
}: StorePagesManagerProps) {
  const isAr = lang === 'ar';
  const [subTab, setSubTab] = useState<ManagerSubTab>('pages');
  const [pages, setPages] = useState<StorePageItem[]>(() => getEffectiveStorePages(project));
  const [groups, setGroups] = useState<FooterLinkGroup[]>(() => getEffectiveFooterGroups(project));
  const [search, setSearch] = useState('');
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [editingPage, setEditingPage] = useState<StorePageItem | null>(null);
  const [editorMode, setEditorMode] = useState<'edit' | 'preview'>('edit');
  const [seoOpen, setSeoOpen] = useState(false);
  const [editingGroupId, setEditingGroupId] = useState<FooterLinkGroupId | null>(null);
  const [newCustomLabel, setNewCustomLabel] = useState('');
  const [newCustomUrl, setNewCustomUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setPages(getEffectiveStorePages(project));
    setGroups(getEffectiveFooterGroups(project));
    setDirty(false);
    setMenuOpenId(null);
  }, [project.id]);

  useEffect(() => {
    if (!menuOpenId) return;
    const close = () => setMenuOpenId(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [menuOpenId]);

  const filteredPages = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return pages;
    return pages.filter(
      (p) => p.title.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q)
    );
  }, [pages, search]);

  const syncPageIntoGroups = (
    nextPages: StorePageItem[],
    prevGroups: FooterLinkGroup[],
    targetPage: StorePageItem
  ): FooterLinkGroup[] =>
    prevGroups.map((g) => {
      const filtered = g.orderedPageSlugs.filter((s) => s !== targetPage.slug);
      if (targetPage.footerGroup === g.id) {
        return { ...g, orderedPageSlugs: [...filtered, targetPage.slug] };
      }
      return {
        ...g,
        orderedPageSlugs: filtered.filter((s) => nextPages.some((p) => p.slug === s)),
      };
    });

  const persistAll = async (nextPages: StorePageItem[], nextGroups: FooterLinkGroup[]) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/commerce`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storePages: nextPages,
          footerLinkGroups: nextGroups,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || (isAr ? 'تعذر حفظ الصفحات.' : 'Could not save pages.'));
        return;
      }
      if (data.project) {
        onUpdateProject(data.project);
        setPages(getEffectiveStorePages(data.project));
        setGroups(getEffectiveFooterGroups(data.project));
      }
      setDirty(false);
      onNotify(isAr ? 'تم حفظ صفحات المتجر وروابط أسفل المتجر!' : 'Store pages & footer saved!');
    } catch {
      onNotify(isAr ? 'تعذر الاتصال بالسيرفر.' : 'Network error.');
    } finally {
      setSaving(false);
    }
  };

  const handleOpenTemplate = (tpl?: StorePageTemplateDef) => {
    const ctx = buildTemplateContext(project);
    const slug = createUniquePageSlug(tpl ? tpl.slug : 'new-page', pages);
    const fresh: StorePageItem = {
      id: `sp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      slug,
      title: tpl ? tpl.titleAr : isAr ? 'صفحة جديدة' : 'New Page',
      content: tpl ? tpl.buildContent(ctx) : '',
      visible: true,
      isSystem: false,
      footerGroup: tpl ? tpl.defaultGroup : 'none',
      seoTitle: '',
      seoDescription: '',
      updatedAt: new Date().toISOString(),
    };
    setTemplateModalOpen(false);
    setEditorMode('edit');
    setSeoOpen(false);
    setEditingPage(fresh);
  };

  const handleCommitPageDraft = () => {
    if (!editingPage) return;
    const title = editingPage.title.trim();
    if (!title) {
      onNotify(isAr ? 'اكتب عنوان الصفحة أولاً.' : 'Please enter a page title.');
      return;
    }
    const cleanSlug = createUniquePageSlug(editingPage.slug || title, pages, editingPage.id);
    const finalPage: StorePageItem = {
      ...editingPage,
      title,
      slug: cleanSlug,
      updatedAt: new Date().toISOString(),
    };
    const exists = pages.some((p) => p.id === finalPage.id);
    const prevSlug = exists ? pages.find((p) => p.id === finalPage.id)?.slug : undefined;
    const nextPages = exists
      ? pages.map((p) => (p.id === finalPage.id ? finalPage : p))
      : [...pages, finalPage];

    let nextGroups = groups;
    if (prevSlug && prevSlug !== cleanSlug) {
      nextGroups = nextGroups.map((g) => ({
        ...g,
        orderedPageSlugs: g.orderedPageSlugs.map((s) => (s === prevSlug ? cleanSlug : s)),
      }));
    }
    nextGroups = syncPageIntoGroups(nextPages, nextGroups, finalPage);

    setPages(nextPages);
    setGroups(nextGroups);
    setEditingPage(null);
    setDirty(true);
    void persistAll(nextPages, nextGroups);
  };

  const handleToggleVisibility = (pageId: string) => {
    const nextPages = pages.map((p) =>
      p.id === pageId ? { ...p, visible: !p.visible, updatedAt: new Date().toISOString() } : p
    );
    setPages(nextPages);
    setDirty(true);
    setMenuOpenId(null);
  };

  const handleDuplicatePage = (page: StorePageItem) => {
    const newSlug = createUniquePageSlug(`${page.slug}-copy`, pages);
    const copy: StorePageItem = {
      ...page,
      id: `sp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      slug: newSlug,
      title: `${page.title} (نسخة)`,
      isSystem: false,
      visible: false,
      updatedAt: new Date().toISOString(),
    };
    setPages((prev) => [...prev, copy]);
    setDirty(true);
    setMenuOpenId(null);
    onNotify(isAr ? 'تم إنشاء نسخة مخفية من الصفحة.' : 'Draft copy created.');
  };

  const handleDeletePage = (page: StorePageItem) => {
    const nextPages = pages.filter((p) => p.id !== page.id);
    const nextGroups = groups.map((g) => ({
      ...g,
      orderedPageSlugs: g.orderedPageSlugs.filter((s) => s !== page.slug),
    }));
    setPages(nextPages);
    setGroups(nextGroups);
    setDirty(true);
    setMenuOpenId(null);
  };

  const handleCopyShareUrl = (slug: string) => {
    const url = buildStorePageShareUrl(project.preview.slug, slug);
    navigator.clipboard?.writeText(url).catch(() => {});
    onNotify(isAr ? 'تم نسخ رابط الصفحة!' : 'Page link copied!');
    setMenuOpenId(null);
  };

  const handleRegenerateTemplate = () => {
    if (!editingPage) return;
    const allTemplates = [...SYSTEM_PAGE_TEMPLATES, ...EXTRA_PAGE_TEMPLATES];
    const match = allTemplates.find((t) => t.slug === editingPage.slug);
    const ctx = buildTemplateContext(project);
    const nextContent = match
      ? match.buildContent(ctx)
      : `${editingPage.title} — ${ctx.brandName}\n\n## تفاصيل هامة\n- نعمل على خدمتك من ${ctx.location}.\n- للاستفسار السريع راسلنا على واتساب: ${ctx.whatsapp}.`;
    setEditingPage({ ...editingPage, content: nextContent });
    onNotify(isAr ? 'تم تحديث النص ببيانات متجرك الحالية!' : 'Content updated from store profile!');
  };

  const editingGroup = editingGroupId ? groups.find((g) => g.id === editingGroupId) || null : null;

  const updateGroup = (id: FooterLinkGroupId, patch: Partial<FooterLinkGroup>) => {
    setGroups((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)));
    setDirty(true);
  };

  const moveSlugInGroup = (groupId: FooterLinkGroupId, slug: string, dir: -1 | 1) => {
    const g = groups.find((x) => x.id === groupId);
    if (!g) return;
    const current = resolveFooterGroupLinks(g, pages)
      .filter((x) => x.kind === 'page' && x.slug)
      .map((x) => x.slug!);
    const idx = current.indexOf(slug);
    const nextIdx = idx + dir;
    if (idx === -1 || nextIdx < 0 || nextIdx >= current.length) return;
    const copy = [...current];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    updateGroup(groupId, { orderedPageSlugs: copy });
  };

  const assignPageToGroup = (pageId: string, groupId: FooterLinkGroupId | 'none') => {
    const target = pages.find((p) => p.id === pageId);
    if (!target) return;
    const updatedPage: StorePageItem = { ...target, footerGroup: groupId };
    const nextPages = pages.map((p) => (p.id === pageId ? updatedPage : p));
    const nextGroups = syncPageIntoGroups(nextPages, groups, updatedPage);
    setPages(nextPages);
    setGroups(nextGroups);
    setDirty(true);
  };

  const handleAddCustomLink = () => {
    if (!editingGroup) return;
    const label = newCustomLabel.trim();
    const url = sanitizeSafeLinkUrl(newCustomUrl);
    if (!label || !url) {
      onNotify(
        isAr
          ? 'اكتب عنوان الرابط ورابط صحيح يبدأ بـ https://'
          : 'Enter a label and a valid https:// URL.'
      );
      return;
    }
    const entry: FooterCustomLink = {
      id: `cl-${Date.now()}`,
      label,
      url,
      isExternal: /^https?:\/\//i.test(url),
    };
    updateGroup(editingGroup.id, {
      customLinks: [...editingGroup.customLinks, entry],
    });
    setNewCustomLabel('');
    setNewCustomUrl('');
  };

  const renderMarkdownLite = (content: string) =>
    content.split('\n').map((line, i) => {
      const t = line.trim();
      if (!t) return <div key={i} className="h-2" />;
      if (t.startsWith('## ')) {
        return (
          <h3 key={i} className="text-sm font-extrabold text-[#0B1120] pt-2">
            {t.slice(3)}
          </h3>
        );
      }
      if (t.startsWith('- ')) {
        return (
          <li key={i} className="text-xs text-[#334155] ms-4 list-disc leading-relaxed">
            {t.slice(2)}
          </li>
        );
      }
      return (
        <p key={i} className="text-xs text-[#334155] leading-relaxed">
          {t}
        </p>
      );
    });

  return (
    <div className="max-w-5xl space-y-5 pb-24">
      {/* Header matching user screenshot */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1120]">
            {isAr ? 'صفحات المتجر' : 'Store Pages'}
          </h1>
          <p className="text-sm text-[#64748B]">
            {subTab === 'pages'
              ? isAr
                ? 'سياسة الشحن والاسترجاع وباقي المعلومات التي يحتاجها عميلك.'
                : 'Shipping, returns, privacy, and info pages for your shoppers.'
              : isAr
                ? 'الروابط التي تظهر أسفل كل صفحات المتجر، في مجموعتين. رتّبها كما تحب ثم احفظ.'
                : 'Manage the two link groups displayed in your store footer.'}
          </p>
        </div>

        {subTab === 'pages' && (
          <button
            type="button"
            onClick={() => setTemplateModalOpen(true)}
            className="px-5 py-2.5 rounded-full bg-amber-500 hover:bg-amber-600 text-[#0B1120] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            {isAr ? 'إضافة صفحة' : 'Add Page'}
          </button>
        )}
      </div>

      {/* Segmented Switch: الصفحات | روابط أسفل المتجر */}
      <div className="inline-flex rounded-full bg-white border border-[#E2E8F0] p-1 gap-1 shadow-xs">
        <button
          type="button"
          onClick={() => setSubTab('pages')}
          className={`px-4 py-2 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            subTab === 'pages'
              ? 'bg-[#064E3B] text-white shadow-sm'
              : 'text-[#334155] hover:bg-[#F1F5F9]'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          {isAr ? 'الصفحات' : 'Pages'}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('footer')}
          className={`px-4 py-2 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            subTab === 'footer'
              ? 'bg-[#064E3B] text-white shadow-sm'
              : 'text-[#334155] hover:bg-[#F1F5F9]'
          }`}
        >
          <LayoutList className="w-3.5 h-3.5" />
          {isAr ? 'روابط أسفل المتجر' : 'Footer Links'}
        </button>
      </div>

      {/* === SUBTAB 1: الصفحات === */}
      {subTab === 'pages' && (
        <div className="space-y-3">
          {pages.length > 5 && (
            <div className="relative max-w-sm">
              <Search className="w-4 h-4 text-[#94A3B8] absolute top-1/2 -translate-y-1/2 start-3.5" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isAr ? 'ابحث باسم الصفحة أو الرابط...' : 'Search pages...'}
                className="w-full ps-9 pe-3 py-2 text-xs bg-white border border-[#E2E8F0] rounded-xl focus:outline-none focus:border-[#047857]"
              />
            </div>
          )}

          <div className="bg-white rounded-3xl border border-[#E2E8F0] divide-y divide-[#F1F5F9] overflow-visible shadow-xs">
            {filteredPages.map((p) => (
              <div
                key={p.id}
                className="px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#F8FAFC]/80 transition-colors first:rounded-t-3xl last:rounded-b-3xl"
              >
                <button
                  type="button"
                  onClick={() => {
                    setEditorMode('edit');
                    setSeoOpen(false);
                    setEditingPage({ ...p });
                  }}
                  className="flex items-center gap-3.5 min-w-0 flex-1 text-start"
                >
                  <div className="w-11 h-11 rounded-2xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-[#0B1120] truncate">{p.title}</p>
                    <p dir="ltr" className="text-xs text-[#64748B] truncate text-start mt-0.5">
                      /{p.slug}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`px-3 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 ${
                      p.visible
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                        : 'bg-[#F1F5F9] text-[#64748B] border border-[#E2E8F0]'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        p.visible ? 'bg-emerald-500' : 'bg-[#94A3B8]'
                      }`}
                    />
                    {p.visible ? (isAr ? 'ظاهرة' : 'Visible') : (isAr ? 'مخفية' : 'Hidden')}
                  </span>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuOpenId(menuOpenId === p.id ? null : p.id);
                      }}
                      className="w-8 h-8 rounded-full hover:bg-[#E2E8F0]/70 flex items-center justify-center text-[#475569]"
                      aria-label={isAr ? `خيارات ${p.title}` : `Options for ${p.title}`}
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>

                    {menuOpenId === p.id && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="absolute end-0 top-9 z-30 w-48 rounded-2xl bg-white border border-[#E2E8F0] shadow-xl py-1.5 text-xs font-bold text-[#0B1120]"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setEditorMode('edit');
                            setSeoOpen(false);
                            setEditingPage({ ...p });
                            setMenuOpenId(null);
                          }}
                          className="w-full px-3.5 py-2 hover:bg-[#F8FAFC] flex items-center gap-2 text-start"
                        >
                          <Pencil className="w-3.5 h-3.5 text-[#2563EB]" />
                          {isAr ? 'تعديل الصفحة' : 'Edit Page'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onOpenPagePreview(p.slug);
                            setMenuOpenId(null);
                          }}
                          className="w-full px-3.5 py-2 hover:bg-[#F8FAFC] flex items-center gap-2 text-start"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-[#047857]" />
                          {isAr ? 'فتح الصفحة الحيّة' : 'Open Live Page'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyShareUrl(p.slug)}
                          className="w-full px-3.5 py-2 hover:bg-[#F8FAFC] flex items-center gap-2 text-start"
                        >
                          <Copy className="w-3.5 h-3.5 text-[#64748B]" />
                          {isAr ? 'نسخ الرابط المباشر' : 'Copy Link'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleVisibility(p.id)}
                          className="w-full px-3.5 py-2 hover:bg-[#F8FAFC] flex items-center gap-2 text-start"
                        >
                          {p.visible ? (
                            <EyeOff className="w-3.5 h-3.5 text-amber-600" />
                          ) : (
                            <Eye className="w-3.5 h-3.5 text-emerald-600" />
                          )}
                          {p.visible
                            ? isAr ? 'إخفاء الصفحة' : 'Hide Page'
                            : isAr ? 'إظهار الصفحة' : 'Show Page'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicatePage(p)}
                          className="w-full px-3.5 py-2 hover:bg-[#F8FAFC] flex items-center gap-2 text-start"
                        >
                          <FilePlus2 className="w-3.5 h-3.5 text-[#6D28D9]" />
                          {isAr ? 'تكرار الصفحة' : 'Duplicate'}
                        </button>
                        <div className="my-1 border-t border-[#F1F5F9]" />
                        <button
                          type="button"
                          onClick={() => handleDeletePage(p)}
                          className="w-full px-3.5 py-2 hover:bg-rose-50 text-rose-600 flex items-center gap-2 text-start"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {isAr ? 'حذف' : 'Delete'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {filteredPages.length === 0 && (
              <div className="py-12 px-4 text-center space-y-2">
                <p className="text-sm font-bold text-[#334155]">
                  {isAr ? 'لا توجد صفحات مطابقة للبحث.' : 'No matching pages.'}
                </p>
              </div>
            )}
          </div>

          {/* Quick Ready-to-Add Suggestions Strip */}
          <div className="pt-2 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-[#64748B]">
              {isAr ? 'إضافة سريعة:' : 'Quick add:'}
            </span>
            {EXTRA_PAGE_TEMPLATES.filter((t) => !pages.some((p) => p.slug === t.slug))
              .slice(0, 4)
              .map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleOpenTemplate(tpl)}
                  className="px-3 py-1.5 rounded-full bg-white hover:bg-[#ECFDF5] border border-[#E2E8F0] hover:border-[#047857] text-[11px] font-bold text-[#334155] hover:text-[#065F46] inline-flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  {tpl.titleAr}
                </button>
              ))}
          </div>
        </div>
      )}

      {/* === SUBTAB 2: روابط أسفل المتجر === */}
      {subTab === 'footer' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {groups.map((g) => {
              const resolved = resolveFooterGroupLinks(g, pages);
              return (
                <div
                  key={g.id}
                  className="bg-white rounded-3xl border border-[#E2E8F0] overflow-hidden flex flex-col shadow-xs"
                >
                  <div className="p-5 flex-1 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-lg font-extrabold text-[#0B1120]">{g.title}</h2>
                      <span
                        className={`px-3 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 shrink-0 ${
                          g.visible
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                            : 'bg-[#F1F5F9] text-[#64748B] border border-[#E2E8F0]'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            g.visible ? 'bg-emerald-500' : 'bg-[#94A3B8]'
                          }`}
                        />
                        {g.visible ? (isAr ? 'ظاهرة' : 'Visible') : (isAr ? 'مخفية' : 'Hidden')}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B]">{g.subtitle}</p>
                    <div className="space-y-2 pt-2">
                      {resolved.map((item) => (
                        <div key={item.key} className="flex items-center gap-2 text-sm font-bold text-[#0B1120]">
                          <span>{item.label}</span>
                          {item.kind === 'custom' && (
                            <Link2 className="w-3.5 h-3.5 text-[#2563EB]" />
                          )}
                        </div>
                      ))}
                      {resolved.length === 0 && (
                        <p className="text-xs text-[#94A3B8]">
                          {isAr ? 'لا توجد روابط ظاهرة في هذه المجموعة بعد.' : 'No visible links in this group yet.'}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="px-5 py-4 bg-[#F8FAFC]/80 border-t border-[#F1F5F9]">
                    <button
                      type="button"
                      onClick={() => setEditingGroupId(g.id)}
                      className="px-4 py-2 rounded-full bg-white hover:bg-[#ECFDF5] border border-[#CBD5E1] hover:border-[#047857] text-xs font-extrabold text-[#0B1120] inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      {isAr ? `تعديل روابط ${g.title}` : `Edit ${g.title} links`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-xs text-[#64748B] leading-relaxed">
            {isAr
              ? 'لإضافة صفحة إلى مجموعة روابط، افتح الصفحة من «الصفحات» واختر مكان رابطها — أو أضفها مباشرة من زر «تعديل روابط». الصفحة الظاهرة بدون رابط هنا تبقى متاحة برابطها المباشر.'
              : 'Assign pages to either footer group from the page editor or directly inside Edit links.'}
          </p>

          {/* Mini Live Footer Preview */}
          <div className="rounded-3xl bg-[#0B1120] text-white p-6 space-y-4">
            <p className="text-[11px] font-bold text-slate-400">
              {isAr ? 'معاينة شكل الروابط أسفل متجرك' : 'Live Footer Links Preview'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="space-y-1">
                <p className="text-base font-extrabold">{project.analysis.brandName}</p>
                <p className="text-xs text-slate-400">{project.pages.location || 'مصر'}</p>
              </div>
              {groups
                .filter((g) => g.visible)
                .map((g) => (
                  <div key={g.id} className="space-y-2">
                    <p className="text-xs font-extrabold text-white">{g.title}</p>
                    <div className="space-y-1.5">
                      {resolveFooterGroupLinks(g, pages).map((item) => (
                        <p key={item.key} className="text-xs text-slate-300 hover:text-white">
                          {item.label}
                        </p>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* === MODAL: ADD PAGE TEMPLATES === */}
      {templateModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0B1120]/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setTemplateModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-white rounded-3xl border border-[#E2E8F0] shadow-2xl p-6 space-y-5 max-h-[88vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-[#0B1120]">
                  {isAr ? 'اختر قالب الصفحة' : 'Choose a Page Template'}
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {isAr
                    ? 'قوالب مكتوبة جاهزة ببيانات متجرك، أو ابدأ صفحة فاضية.'
                    : 'Start from a ready template or create a blank page.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTemplateModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-[#F1F5F9] flex items-center justify-center text-[#64748B]"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {EXTRA_PAGE_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleOpenTemplate(tpl)}
                  className="p-4 rounded-2xl border border-[#E2E8F0] hover:border-[#047857] hover:bg-[#ECFDF5]/40 text-start space-y-1 transition-all"
                >
                  <p className="text-sm font-extrabold text-[#0B1120]">{tpl.titleAr}</p>
                  <p className="text-xs text-[#64748B] leading-relaxed">{tpl.descAr}</p>
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleOpenTemplate(undefined)}
                className="p-4 rounded-2xl border-2 border-dashed border-[#CBD5E1] hover:border-[#2563EB] hover:bg-[#EEF2FF]/40 text-start space-y-1 transition-all"
              >
                <p className="text-sm font-extrabold text-[#2563EB]">
                  {isAr ? '+ صفحة فاضية مخصصة' : '+ Blank Custom Page'}
                </p>
                <p className="text-xs text-[#64748B]">
                  {isAr ? 'اكتب أي محتوى خاص بمتجرك بحرية كاملة.' : 'Write any custom content you need.'}
                </p>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === MODAL: PAGE EDITOR === */}
      {editingPage && (
        <div
          className="fixed inset-0 z-50 bg-[#0B1120]/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingPage(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl bg-white rounded-3xl border border-[#E2E8F0] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-[#0B1120]">
                  {pages.some((p) => p.id === editingPage.id)
                    ? isAr ? 'تعديل الصفحة' : 'Edit Page'
                    : isAr ? 'صفحة جديدة' : 'New Page'}
                </h2>
                <p dir="ltr" className="text-[11px] text-[#64748B] text-start">
                  /{sanitizePageSlug(editingPage.slug || 'page')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingPage(null)}
                className="w-8 h-8 rounded-full hover:bg-[#F1F5F9] flex items-center justify-center text-[#64748B]"
                aria-label="Close editor"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-[#334155]">
                    {isAr ? 'عنوان الصفحة' : 'Page Title'}
                  </span>
                  <input
                    type="text"
                    value={editingPage.title}
                    onChange={(e) => setEditingPage({ ...editingPage, title: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#047857]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-[#334155]">
                    {isAr ? 'رابط الصفحة (Slug)' : 'URL Slug'}
                  </span>
                  <input
                    type="text"
                    dir="ltr"
                    value={editingPage.slug}
                    onChange={(e) => setEditingPage({ ...editingPage, slug: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl text-start font-mono"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-[#334155]">
                    {isAr ? 'مكان الرابط في أسفل المتجر' : 'Footer Group Placement'}
                  </span>
                  <select
                    value={editingPage.footerGroup}
                    onChange={(e) =>
                      setEditingPage({
                        ...editingPage,
                        footerGroup: e.target.value as FooterLinkGroupId | 'none',
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-xs font-bold border border-[#CBD5E1] rounded-xl bg-white"
                  >
                    <option value="support">{isAr ? 'خدمة العملاء' : 'Customer Support'}</option>
                    <option value="about">{isAr ? 'عن المتجر' : 'About Store'}</option>
                    <option value="none">{isAr ? 'لا تظهر في أسفل المتجر (رابط مباشر فقط)' : 'Not in footer'}</option>
                  </select>
                </label>

                <div className="flex items-end justify-between p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-xs font-bold text-[#334155]">
                    {isAr ? 'حالة الصفحة' : 'Visibility'}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={editingPage.visible}
                    onClick={() => setEditingPage({ ...editingPage, visible: !editingPage.visible })}
                    className={`px-3 py-1 rounded-full text-xs font-bold border ${
                      editingPage.visible
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                        : 'bg-white border-[#CBD5E1] text-[#64748B]'
                    }`}
                  >
                    {editingPage.visible ? (isAr ? 'ظاهرة' : 'Visible') : (isAr ? 'مخفية' : 'Hidden')}
                  </button>
                </div>
              </div>

              {/* Content editor toolbar + mode switch */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="inline-flex rounded-lg bg-[#F1F5F9] p-0.5 gap-0.5">
                      <button
                        type="button"
                        onClick={() => setEditorMode('edit')}
                        className={`px-3 py-1 rounded-md text-[11px] font-bold ${
                          editorMode === 'edit' ? 'bg-white text-[#0B1120] shadow-xs' : 'text-[#64748B]'
                        }`}
                      >
                        {isAr ? 'تحرير' : 'Edit'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditorMode('preview')}
                        className={`px-3 py-1 rounded-md text-[11px] font-bold ${
                          editorMode === 'preview' ? 'bg-white text-[#0B1120] shadow-xs' : 'text-[#64748B]'
                        }`}
                      >
                        {isAr ? 'معاينة' : 'Preview'}
                      </button>
                    </div>
                    {editorMode === 'edit' && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingPage({
                              ...editingPage,
                              content: `${editingPage.content}\n\n## عنوان جديد\n`,
                            })
                          }
                          className="px-2 py-1 rounded-lg border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[11px] font-bold text-[#334155] inline-flex items-center gap-1"
                        >
                          <Heading2 className="w-3.5 h-3.5" />
                          {isAr ? 'عنوان' : 'Heading'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingPage({
                              ...editingPage,
                              content: `${editingPage.content}\n- نقطة جديدة`,
                            })
                          }
                          className="px-2 py-1 rounded-lg border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[11px] font-bold text-[#334155] inline-flex items-center gap-1"
                        >
                          <List className="w-3.5 h-3.5" />
                          {isAr ? 'نقطة' : 'Bullet'}
                        </button>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleRegenerateTemplate}
                    className="px-3 py-1 rounded-lg bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#2563EB] text-[11px] font-bold inline-flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" />
                    {isAr ? 'توليد تلقائي ببيانات متجرك' : 'Auto-fill from store'}
                  </button>
                </div>

                {editorMode === 'edit' ? (
                  <textarea
                    rows={9}
                    dir={isAr ? 'rtl' : 'ltr'}
                    value={editingPage.content}
                    onChange={(e) => setEditingPage({ ...editingPage, content: e.target.value })}
                    placeholder={isAr ? 'اكتب محتوى الصفحة هنا... استخدم ## للعناوين الفرعية و - للنقاط.' : 'Write page content...'}
                    className="w-full px-4 py-3 text-xs leading-relaxed border border-[#CBD5E1] rounded-2xl focus:outline-none focus:border-[#047857] text-start"
                  />
                ) : (
                  <div className="min-h-[210px] p-5 rounded-2xl border border-[#E2E8F0] bg-[#FAFAFA] space-y-2">
                    <h2 className="text-lg font-extrabold text-[#0B1120]">{editingPage.title}</h2>
                    {renderMarkdownLite(editingPage.content)}
                  </div>
                )}
              </div>

              {/* Optional SEO fields for this page */}
              <div className="rounded-xl border border-[#E2E8F0] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setSeoOpen((v) => !v)}
                  className="w-full px-4 py-2.5 bg-[#F8FAFC] flex items-center justify-between text-xs font-bold text-[#334155]"
                >
                  <span>{isAr ? 'الظهور في جوجل لهذه الصفحة (اختياري)' : 'Page Google SEO (optional)'}</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${seoOpen ? 'rotate-180' : ''}`} />
                </button>
                {seoOpen && (
                  <div className="p-4 space-y-2.5 border-t border-[#E2E8F0]">
                    <input
                      type="text"
                      maxLength={70}
                      value={editingPage.seoTitle || ''}
                      onChange={(e) => setEditingPage({ ...editingPage, seoTitle: e.target.value })}
                      placeholder={isAr ? 'عنوان الصفحة في جوجل' : 'SEO title'}
                      className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                    />
                    <textarea
                      rows={2}
                      maxLength={170}
                      value={editingPage.seoDescription || ''}
                      onChange={(e) =>
                        setEditingPage({ ...editingPage, seoDescription: e.target.value })
                      }
                      placeholder={isAr ? 'وصف الصفحة في نتائج البحث' : 'Meta description'}
                      className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {pages.some((p) => p.id === editingPage.id) && (
                  <button
                    type="button"
                    onClick={() => handleCopyShareUrl(editingPage.slug)}
                    className="px-3 py-2 rounded-xl bg-white border border-[#CBD5E1] text-xs font-bold text-[#334155] inline-flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {isAr ? 'نسخ الرابط' : 'Copy URL'}
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPage(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-[#475569] hover:bg-[#E2E8F0]"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleCommitPageDraft}
                  className="px-5 py-2 rounded-xl bg-[#064E3B] hover:bg-[#047857] text-white text-xs font-extrabold"
                >
                  {saving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : (isAr ? 'حفظ الصفحة' : 'Save Page')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === MODAL: FOOTER GROUP EDITOR === */}
      {editingGroup && (
        <div
          className="fixed inset-0 z-50 bg-[#0B1120]/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingGroupId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-white rounded-3xl border border-[#E2E8F0] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
          >
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-[#0B1120]">
                {isAr ? `تعديل روابط ${editingGroup.title}` : `Edit ${editingGroup.title}`}
              </h2>
              <button
                type="button"
                onClick={() => setEditingGroupId(null)}
                className="w-8 h-8 rounded-full hover:bg-[#F1F5F9] flex items-center justify-center text-[#64748B]"
                aria-label="Close group editor"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-[#334155]">{isAr ? 'اسم المجموعة' : 'Group Title'}</span>
                  <input
                    type="text"
                    value={editingGroup.title}
                    onChange={(e) => updateGroup(editingGroup.id, { title: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-xl"
                  />
                </label>
                <div className="flex items-end justify-between p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-xs font-bold text-[#334155]">{isAr ? 'إظهار المجموعة' : 'Visible'}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={editingGroup.visible}
                    onClick={() => updateGroup(editingGroup.id, { visible: !editingGroup.visible })}
                    className={`px-3 py-1 rounded-full text-xs font-bold border ${
                      editingGroup.visible
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                        : 'bg-white border-[#CBD5E1] text-[#64748B]'
                    }`}
                  >
                    {editingGroup.visible ? (isAr ? 'ظاهرة' : 'On') : (isAr ? 'مخفية' : 'Off')}
                  </button>
                </div>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-bold text-[#334155]">{isAr ? 'وصف قصير' : 'Short Description'}</span>
                <input
                  type="text"
                  value={editingGroup.subtitle}
                  onChange={(e) => updateGroup(editingGroup.id, { subtitle: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-xl"
                />
              </label>

              {/* Reorder current pages */}
              <div className="space-y-2">
                <p className="text-xs font-extrabold text-[#0B1120]">
                  {isAr ? 'ترتيب الصفحات داخل المجموعة' : 'Order pages in this group'}
                </p>
                <div className="space-y-1.5">
                  {resolveFooterGroupLinks(editingGroup, pages)
                    .filter((x) => x.kind === 'page' && x.slug)
                    .map((item, idx, arr) => (
                      <div
                        key={item.key}
                        className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#FAFAFA] flex items-center justify-between gap-2"
                      >
                        <span className="text-xs font-bold text-[#0B1120]">{item.label}</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveSlugInGroup(editingGroup.id, item.slug!, -1)}
                            className="p-1 rounded-lg hover:bg-white border border-transparent hover:border-[#CBD5E1] disabled:opacity-30"
                            aria-label="Move up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === arr.length - 1}
                            onClick={() => moveSlugInGroup(editingGroup.id, item.slug!, 1)}
                            className="p-1 rounded-lg hover:bg-white border border-transparent hover:border-[#CBD5E1] disabled:opacity-30"
                            aria-label="Move down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const p = pages.find((x) => x.slug === item.slug);
                              if (p) assignPageToGroup(p.id, 'none');
                            }}
                            className="p-1 rounded-lg text-rose-600 hover:bg-rose-50"
                            aria-label="Remove from group"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Add existing page into this group */}
              {pages.some((p) => p.footerGroup !== editingGroup.id) && (
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-[#475569]">
                    {isAr ? 'أضف صفحة موجودة لهذه المجموعة:' : 'Add an existing page:'}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {pages
                      .filter((p) => p.footerGroup !== editingGroup.id)
                      .map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => assignPageToGroup(p.id, editingGroup.id)}
                          className="px-2.5 py-1 rounded-full border border-[#CBD5E1] hover:border-[#047857] text-[11px] font-bold text-[#334155] inline-flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" />
                          {p.title}
                        </button>
                      ))}
                  </div>
                </div>
              )}

              {/* Custom external links */}
              <div className="space-y-2 pt-2 border-t border-[#E2E8F0]">
                <p className="text-xs font-extrabold text-[#0B1120]">
                  {isAr ? 'روابط خارجية مخصصة (مثل إنستجرام أو خريطة الفرع)' : 'Custom External Links'}
                </p>
                {editingGroup.customLinks.map((cl) => (
                  <div
                    key={cl.id}
                    className="px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[#0B1120]">{cl.label}</p>
                      <p dir="ltr" className="text-[11px] text-[#64748B] truncate text-start">
                        {cl.url}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateGroup(editingGroup.id, {
                          customLinks: editingGroup.customLinks.filter((x) => x.id !== cl.id),
                        })
                      }
                      className="text-rose-600 p-1 hover:bg-rose-50 rounded-lg shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={newCustomLabel}
                    onChange={(e) => setNewCustomLabel(e.target.value)}
                    placeholder={isAr ? 'اسم الرابط (مثال: موقعنا على الخريطة)' : 'Link label'}
                    className="flex-1 min-w-[140px] px-3 py-2 text-xs border border-[#CBD5E1] rounded-xl"
                  />
                  <input
                    type="url"
                    dir="ltr"
                    value={newCustomUrl}
                    onChange={(e) => setNewCustomUrl(e.target.value)}
                    placeholder="https://..."
                    className="flex-1 min-w-[160px] px-3 py-2 text-xs border border-[#CBD5E1] rounded-xl text-start"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomLink}
                    className="px-3.5 py-2 rounded-xl bg-[#0B1120] text-white text-xs font-bold shrink-0"
                  >
                    {isAr ? 'إضافة' : 'Add'}
                  </button>
                </div>
              </div>
            </div>

            <div className="px-6 py-3.5 bg-[#F8FAFC] border-t border-[#E2E8F0] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingGroupId(null);
                  void persistAll(pages, groups);
                }}
                className="px-5 py-2 rounded-xl bg-[#064E3B] hover:bg-[#047857] text-white text-xs font-extrabold"
              >
                {isAr ? 'حفظ المجموعة' : 'Save Group'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Sticky Save Bar */}
      <div className="sticky bottom-3 z-20 rounded-2xl bg-white/95 backdrop-blur border border-[#E2E8F0] shadow-lg px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold">
          <span className={`w-2.5 h-2.5 rounded-full ${dirty ? 'bg-amber-500' : 'bg-emerald-500'}`} />
          <span className={dirty ? 'text-amber-700' : 'text-[#475569]'}>
            {dirty
              ? isAr ? 'لديك تغييرات غير محفوظة' : 'Unsaved changes'
              : isAr ? 'كل التغييرات محفوظة' : 'All changes saved'}
          </span>
        </div>
        <button
          type="button"
          disabled={saving || !dirty}
          onClick={() => void persistAll(pages, groups)}
          className={`px-6 py-2.5 rounded-xl text-xs font-extrabold transition-all ${
            dirty && !saving
              ? 'bg-[#064E3B] hover:bg-[#047857] text-white shadow-sm'
              : 'bg-[#E2E8F0] text-[#64748B] cursor-not-allowed'
          }`}
        >
          {saving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : (isAr ? 'حفظ التغييرات' : 'Save Changes')}
        </button>
      </div>
    </div>
  );
}
