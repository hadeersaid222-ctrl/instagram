import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  Copy,
  Eye,
  GripVertical,
  HelpCircle,
  Image as ImageIcon,
  Instagram,
  LayoutGrid,
  ListOrdered,
  Megaphone,
  MessageCircle,
  MoreHorizontal,
  Palette,
  Pencil,
  Plus,
  Save,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  StorefrontFaqEntry,
  StorefrontProductSource,
  StorefrontReviewEntry,
  StorefrontSection,
  StorefrontSectionAlign,
  StorefrontSectionBg,
  StorefrontSectionSpacing,
  StorefrontSectionType,
  StorefrontStepItem,
  StorefrontTrustEntry,
  StoreProject,
} from '../types/store';
import {
  createSectionFromType,
  getEffectiveStorefrontSections,
  getSectionSummaryLine,
  insertSectionAt,
  reorderSections,
  SECTION_META_BY_TYPE,
  STOREFRONT_SECTION_LIBRARY,
} from '../utils/storefrontSections';
import { SectionMiniPreview } from './SectionMiniPreview';

interface StorefrontSectionsBuilderProps {
  project: StoreProject;
  lang: AppLanguage;
  onUpdateProject: (updated: StoreProject) => void;
  onOpenDesignStudio: () => void;
  onOpenThemeCode: () => void;
  onOpenPreview: () => void;
  onNotify?: (message: string) => void;
}

const ANNOUNCEMENT_PRESETS = [
  'شحن مجاني للطلبات فوق 500 جنيه.',
  'الدفع عند الاستلام • الشحن لكل محافظات مصر.',
  'خصم 15% على أول طلب — الكمية محدودة.',
];

function getLibraryIcon(type: StorefrontSectionType) {
  switch (type) {
    case 'hero_slides':
      return ImageIcon;
    case 'categories':
      return LayoutGrid;
    case 'products_auto':
      return ShoppingBag;
    case 'how_to_order':
      return ListOrdered;
    case 'faq':
      return HelpCircle;
    case 'trust_badges':
      return ShieldCheck;
    case 'promo_banner':
      return Megaphone;
    case 'countdown_offer':
      return Clock;
    case 'reviews':
      return Star;
    case 'brand_story':
      return Sparkles;
    case 'instagram_gallery':
      return Instagram;
    case 'whatsapp_cta':
      return MessageCircle;
  }
}

export function StorefrontSectionsBuilder({
  project,
  lang,
  onUpdateProject,
  onOpenDesignStudio,
  onOpenThemeCode,
  onOpenPreview,
  onNotify,
}: StorefrontSectionsBuilderProps) {
  const isAr = lang === 'ar';
  const brandColor =
    project.commerce?.storeDesign?.primaryColor ||
    project.analysis?.colors?.primary ||
    '#0F5144';

  const savedSections = useMemo(
    () => getEffectiveStorefrontSections(project),
    [project.commerce?.storefrontSections, project.id]
  );

  const [sections, setSections] = useState<StorefrontSection[]>(savedSections);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Announcement Bar state
  const [announcementModalOpen, setAnnouncementModalOpen] = useState(false);
  const [announcementDraft, setAnnouncementDraft] = useState(project.pages?.announcementText || '');
  const [savingAnnouncement, setSavingAnnouncement] = useState(false);

  // Add Section Library modal
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [insertIndex, setInsertIndex] = useState<number>(0);

  // Section Editor modal
  const [editingSection, setEditingSection] = useState<StorefrontSection | null>(null);
  const [editorTab, setEditorTab] = useState<'content' | 'design'>('content');

  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSections(savedSections);
  }, [savedSections]);

  useEffect(() => {
    setAnnouncementDraft(project.pages?.announcementText || '');
  }, [project.pages?.announcementText]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    if (openMenuId) document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [openMenuId]);

  const persistSections = async (next: StorefrontSection[], msg?: string) => {
    setSaving(true);
    setErrorMsg('');
    setSections(next);
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/commerce`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storefrontSections: next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || (isAr ? 'تعذر حفظ ترتيب الأجزاء.' : 'Failed to save sections.'));
      }
      if (data.project) onUpdateProject(data.project);
      onNotify?.(msg || (isAr ? 'تم حفظ واجهة المتجر' : 'Storefront saved'));
      return true;
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : isAr ? 'حدث خطأ أثناء الحفظ.' : 'Error saving.'
      );
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAnnouncement = async (textOverride?: string) => {
    const nextText = (textOverride !== undefined ? textOverride : announcementDraft).trim();
    setSavingAnnouncement(true);
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pages: {
            ...project.pages,
            announcementText: nextText,
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to save announcement');
      if (data.project) onUpdateProject(data.project);
      setAnnouncementDraft(nextText);
      setAnnouncementModalOpen(false);
      onNotify?.(
        nextText
          ? isAr
            ? 'تم حفظ رسالة أعلى المتجر'
            : 'Announcement saved'
          : isAr
            ? 'تم إخفاء رسالة أعلى المتجر'
            : 'Announcement cleared'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error saving announcement');
    } finally {
      setSavingAnnouncement(false);
    }
  };

  const openLibraryAt = (index: number) => {
    setInsertIndex(index);
    setLibraryOpen(true);
  };

  const handleAddSectionType = async (type: StorefrontSectionType) => {
    const newSec = createSectionFromType(type, project);
    const next = insertSectionAt(sections, insertIndex, newSec);
    setLibraryOpen(false);
    await persistSections(
      next,
      isAr ? `تم إضافة «${newSec.title}» إلى واجهة المتجر` : `Added "${newSec.title}"`
    );
    setEditingSection(newSec);
    setEditorTab('content');
  };

  const handleToggleVisible = async (id: string) => {
    const next = sections.map((s) =>
      s.id === id ? { ...s, visible: !s.visible, updatedAt: new Date().toISOString() } : s
    );
    await persistSections(next);
  };

  const handleMove = async (from: number, to: number) => {
    if (to < 0 || to >= sections.length || from === to) return;
    const next = reorderSections(sections, from, to);
    await persistSections(next, isAr ? 'تم تحديث ترتيب الأجزاء' : 'Order updated');
  };

  const handleDuplicate = async (sec: StorefrontSection, idx: number) => {
    setOpenMenuId(null);
    const copy: StorefrontSection = {
      ...sec,
      id: `sec-${sec.type}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: `${sec.title} ${isAr ? '(نسخة)' : '(Copy)'}`.slice(0, 90),
      updatedAt: new Date().toISOString(),
    };
    const next = insertSectionAt(sections, idx + 1, copy);
    await persistSections(next, isAr ? 'تم تكرار الجزء' : 'Section duplicated');
  };

  const handleDelete = async (sec: StorefrontSection) => {
    setOpenMenuId(null);
    const next = sections.filter((s) => s.id !== sec.id);
    await persistSections(next, isAr ? `تم حذف «${sec.title}»` : `Deleted "${sec.title}"`);
  };

  const handleSaveEditor = async () => {
    if (!editingSection) return;
    const cleaned = {
      ...editingSection,
      title: editingSection.title.trim() || SECTION_META_BY_TYPE[editingSection.type].labelAr,
      updatedAt: new Date().toISOString(),
    };
    const next = sections.map((s) => (s.id === cleaned.id ? cleaned : s));
    const ok = await persistSections(
      next,
      isAr ? `تم حفظ تعديلات «${cleaned.title}»` : `Updated "${cleaned.title}"`
    );
    if (ok) setEditingSection(null);
  };

  const visibleCount = sections.filter((s) => s.visible).length;
  const activeAnnouncement = (project.pages?.announcementText || '').trim();
  const storeCategories = (project.analysis?.productCategories || []).filter(Boolean);
  const storeImages = Array.from(
    new Set(
      [
        project.pages?.heroImage,
        project.pages?.aboutImage,
        ...(project.products || []).flatMap((p) => p.images || []),
      ].filter(Boolean) as string[]
    )
  ).slice(0, 12);

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="max-w-4xl min-w-0 space-y-5 pb-16">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
        <span>{isAr ? 'المتجر الإلكتروني' : 'Online Store'}</span>
        <span>‹</span>
        <span className="text-[#0B1120] font-bold">{isAr ? 'واجهة المتجر' : 'Storefront'}</span>
      </div>

      {/* Header matching reference screenshot */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="text-[28px] sm:text-[32px] font-black text-[#0F2D27] leading-tight">
            {isAr ? 'واجهة المتجر' : 'Storefront'}
          </h1>
          <p className="text-sm text-[#475569] leading-relaxed">
            {isAr
              ? 'تظهر الأجزاء لعملائك بنفس الترتيب من الأعلى إلى الأسفل. الألوان والخطوط تتبع تصميم متجرك.'
              : 'Sections appear to shoppers in this exact top-to-bottom order. Colors and fonts follow your Store Design.'}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-0.5">
            <button
              type="button"
              onClick={onOpenDesignStudio}
              className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0F5144] hover:underline"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>{isAr ? 'تعديل الألوان والخطوط' : 'Colors & Fonts'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenPreview}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#475569] hover:text-[#0B1120]"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{isAr ? 'معاينة المتجر' : 'Preview Store'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenThemeCode}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#64748B] hover:text-[#0B1120]"
            >
              <span>{isAr ? 'كود الثيم المتقدم' : 'Theme Code'}</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => openLibraryAt(sections.length)}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F59E0B] hover:bg-[#D97706] text-[#0B1120] text-sm font-extrabold shadow-sm transition-colors shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>{isAr ? 'إضافة جزء' : 'Add Section'}</span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Announcement Bar Card matching reference screenshot */}
      <div className="space-y-2">
        <p className="text-xs font-extrabold text-[#334155]">
          {isAr ? 'رسالة أعلى المتجر — تظهر في كل الصفحات' : 'Top Announcement Bar — visible on all pages'}
        </p>
        <button
          type="button"
          onClick={() => setAnnouncementModalOpen(true)}
          className="w-full rounded-[20px] bg-white border border-[#E2E8F0] hover:border-[#0F5144] px-5 py-4 flex items-center justify-between gap-4 shadow-xs transition-colors text-start group"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#EEF2FF] text-[#6366F1] flex items-center justify-center shrink-0">
              <Megaphone className="w-5 h-5" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-extrabold text-[#0B1120] truncate">
                {activeAnnouncement || (isAr ? 'إضافة رسالة أعلى المتجر' : 'Add announcement message')}
              </p>
              <p className="text-xs text-[#64748B] truncate sm:whitespace-normal">
                {activeAnnouncement
                  ? isAr
                    ? 'اضغط للتعديل أو الإخفاء · يظهر أعلى كل صفحات متجرك.'
                    : 'Click to edit or hide · shown at the top of every page.'
                  : isAr
                    ? 'سطر قصير يظهر أعلى كل صفحات المتجر. مثال: «شحن مجاني للطلبات فوق 500 جنيه».'
                    : 'A short bar at the top of every page, e.g. Free shipping over 500 EGP.'}
              </p>
            </div>
          </div>
          <span className="text-[#475569] group-hover:text-[#0F5144] text-xs font-extrabold shrink-0 flex items-center gap-1">
            {activeAnnouncement ? <Pencil className="w-4 h-4" /> : <Plus className="w-5 h-5" />}
          </span>
        </button>
      </div>

      {/* Sections List Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <h2 className="text-sm font-extrabold text-[#0F2D27]">
          {isAr ? 'أجزاء الصفحة الرئيسية' : 'Homepage Sections'}
        </h2>
        <p className="text-[11.5px] font-semibold text-[#64748B]">
          {isAr
            ? `${sections.length} أجزاء · الظاهر منها: ${visibleCount} · اسحب الجزء أو استخدم الأسهم لتغيير ترتيبه`
            : `${sections.length} sections · ${visibleCount} visible · drag or use arrows to reorder`}
        </p>
      </div>

      {/* Stacked Section Cards with + أضف هنا dashed insert dividers */}
      <div className="space-y-1">
        {sections.map((section, idx) => {
          const meta = SECTION_META_BY_TYPE[section.type];
          const isDragging = dragIndex === idx;
          const isOver = dragOverIndex === idx && dragIndex !== null && dragIndex !== idx;

          return (
            <div key={section.id} className="space-y-1">
              <div
                draggable
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverIndex !== idx) setDragOverIndex(idx);
                }}
                onDragLeave={() => {
                  if (dragOverIndex === idx) setDragOverIndex(null);
                }}
                onDrop={async (e) => {
                  e.preventDefault();
                  const from = dragIndex;
                  setDragIndex(null);
                  setDragOverIndex(null);
                  if (from !== null && from !== idx) {
                    await handleMove(from, idx);
                  }
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
                className={`rounded-[22px] bg-white border overflow-visible shadow-xs transition-all ${
                  isDragging
                    ? 'opacity-50 scale-[0.99] border-[#0F5144]'
                    : isOver
                      ? 'border-[#F59E0B] ring-2 ring-[#FDE68A]'
                      : 'border-[#E2E8F0]'
                } ${!section.visible ? 'opacity-75' : ''}`}
              >
                {/* Live Mini Preview Strip matching reference screenshot */}
                <div className="relative bg-[#F1F5F4] rounded-t-[21px] px-4 py-5 border-b border-[#E2E8F0] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSection({ ...section });
                      setEditorTab('content');
                    }}
                    className="absolute top-3 end-3 z-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0F3D34] hover:bg-[#0B2D26] text-white text-[11px] font-extrabold shadow-sm transition-colors"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>{isAr ? 'تعديل' : 'Edit'}</span>
                  </button>

                  <SectionMiniPreview
                    section={section}
                    project={project}
                    brandColor={brandColor}
                  />
                </div>

                {/* Card Footer Controls matching reference screenshot */}
                <div className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <div
                      title={isAr ? 'اسحب لتغيير الترتيب' : 'Drag to reorder'}
                      className="flex items-center gap-1.5 pt-0.5 text-[#94A3B8] cursor-grab active:cursor-grabbing shrink-0"
                    >
                      <GripVertical className="w-4 h-4" />
                      <span className="w-5 h-5 rounded-md bg-[#F1F5F9] text-[#475569] text-[10.5px] font-black inline-flex items-center justify-center">
                        {idx + 1}
                      </span>
                    </div>

                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-extrabold text-[#0B1120] leading-snug">
                        {section.title}
                      </p>
                      <p className="text-[11px] font-semibold text-[#64748B]">{meta.kindAr}</p>
                      <p dir="auto" className="text-[11px] text-[#475569] line-clamp-1">
                        {getSectionSummaryLine(section, project)}
                      </p>
                    </div>
                  </div>

                  {/* Right Actions: Visible toggle, Arrows, Edit pill, Menu */}
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleToggleVisible(section.id)}
                      className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#334155]"
                    >
                      <span>{section.visible ? (isAr ? 'ظاهر' : 'Visible') : isAr ? 'مخفي' : 'Hidden'}</span>
                      <span
                        className={`w-10 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                          section.visible
                            ? 'bg-[#0F5144] justify-start'
                            : 'bg-[#CBD5E1] justify-end'
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-white shadow-xs block" />
                      </span>
                    </button>

                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        disabled={idx === 0 || saving}
                        onClick={() => handleMove(idx, idx - 1)}
                        aria-label={isAr ? 'نقل للأعلى' : 'Move up'}
                        className="p-1.5 rounded-lg text-[#475569] hover:bg-[#F1F5F9] disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === sections.length - 1 || saving}
                        onClick={() => handleMove(idx, idx + 1)}
                        aria-label={isAr ? 'نقل للأسفل' : 'Move down'}
                        className="p-1.5 rounded-lg text-[#475569] hover:bg-[#F1F5F9] disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingSection({ ...section });
                        setEditorTab('content');
                      }}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white border border-[#CBD5E1] hover:border-[#0F5144] hover:text-[#0F5144] text-xs font-extrabold text-[#0B1120] transition-colors"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>{isAr ? 'تعديل' : 'Edit'}</span>
                    </button>

                    <div className="relative" ref={openMenuId === section.id ? menuRef : undefined}>
                      <button
                        type="button"
                        onClick={() =>
                          setOpenMenuId((prev) => (prev === section.id ? null : section.id))
                        }
                        className="w-8 h-8 rounded-full hover:bg-[#F1F5F9] text-[#475569] flex items-center justify-center"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>
                      {openMenuId === section.id && (
                        <div className="absolute end-0 top-full mt-1.5 w-44 rounded-xl bg-white border border-[#E2E8F0] shadow-lg z-30 py-1">
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              setEditingSection({ ...section });
                              setEditorTab('design');
                            }}
                            className="w-full px-3.5 py-2 text-xs font-bold text-[#0B1120] hover:bg-[#F8FAFC] flex items-center gap-2 text-start"
                          >
                            <Palette className="w-3.5 h-3.5 text-[#64748B]" />
                            <span>{isAr ? 'تعديل التصميم' : 'Edit design'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicate(section, idx)}
                            className="w-full px-3.5 py-2 text-xs font-bold text-[#0B1120] hover:bg-[#F8FAFC] flex items-center gap-2 text-start"
                          >
                            <Copy className="w-3.5 h-3.5 text-[#64748B]" />
                            <span>{isAr ? 'تكرار الجزء' : 'Duplicate'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(section)}
                            className="w-full px-3.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2 text-start"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{isAr ? 'حذف الجزء' : 'Delete'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Dashed "+ أضف هنا" insert divider between cards */}
              {idx < sections.length - 1 && (
                <div className="relative flex items-center justify-center py-2">
                  <div className="w-full border-t border-dashed border-[#CBD5E1]" />
                  <button
                    type="button"
                    onClick={() => openLibraryAt(idx + 1)}
                    className="absolute px-3.5 py-1 rounded-full bg-white border border-[#CBD5E1] hover:border-[#0F5144] hover:text-[#0F5144] text-[11px] font-extrabold text-[#334155] shadow-2xs inline-flex items-center gap-1 transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{isAr ? 'أضف هنا' : 'Add here'}</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom full-width button matching reference screenshot */}
      <button
        type="button"
        onClick={() => openLibraryAt(sections.length)}
        className="w-full py-3 rounded-2xl bg-white border border-[#CBD5E1] hover:border-[#0F5144] hover:text-[#0F5144] text-xs font-extrabold text-[#0B1120] inline-flex items-center justify-center gap-1.5 transition-colors shadow-xs"
      >
        <Plus className="w-4 h-4" />
        <span>{isAr ? 'إضافة جزء في آخر الصفحة' : 'Add section at bottom'}</span>
      </button>

      {/* === MODAL: ANNOUNCEMENT BAR EDITOR === */}
      {announcementModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0B1120]/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-[#F1F5F9] flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#0B1120]">
                {isAr ? 'رسالة أعلى المتجر' : 'Announcement Bar'}
              </h3>
              <button
                type="button"
                onClick={() => setAnnouncementModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#F1F5F9] text-[#475569]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <input
                type="text"
                maxLength={140}
                value={announcementDraft}
                onChange={(e) => setAnnouncementDraft(e.target.value)}
                placeholder={isAr ? 'مثال: شحن مجاني للطلبات فوق 500 جنيه.' : 'e.g. Free shipping over 500 EGP'}
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#0F5144]"
              />
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-[#64748B]">
                  {isAr ? 'اقتراحات جاهزة:' : 'Quick presets:'}
                </p>
                <div className="flex flex-col gap-1.5">
                  {ANNOUNCEMENT_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAnnouncementDraft(preset)}
                      className="text-start px-3 py-2 rounded-xl bg-[#F8FAFC] hover:bg-[#ECFDF5] border border-[#E2E8F0] text-xs font-semibold text-[#334155]"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  disabled={savingAnnouncement}
                  onClick={() => handleSaveAnnouncement('')}
                  className="text-xs font-bold text-rose-600 hover:underline"
                >
                  {isAr ? 'إخفاء الشريط' : 'Hide bar'}
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAnnouncementModalOpen(false)}
                    className="px-4 py-2 rounded-full border border-[#CBD5E1] text-xs font-bold text-[#334155]"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    disabled={savingAnnouncement}
                    onClick={() => handleSaveAnnouncement()}
                    className="px-5 py-2 rounded-full bg-[#F59E0B] hover:bg-[#D97706] text-[#0B1120] text-xs font-extrabold"
                  >
                    {savingAnnouncement ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ' : 'Save'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === MODAL: ADD SECTION LIBRARY === */}
      {libraryOpen && (
        <div className="fixed inset-0 z-50 bg-[#0B1120]/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-2xl w-full max-w-3xl max-h-[85vh] overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-[#F1F5F9] flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-[#0B1120]">
                  {isAr ? 'اختر جزءًا لإضافته إلى واجهة المتجر' : 'Add a storefront section'}
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {isAr
                    ? `سيتم الإدراج في الترتيب رقم ${insertIndex + 1} — وتقدر تسحبه أو تعدّل تصميمه في أي وقت.`
                    : `Inserts at position ${insertIndex + 1}.`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLibraryOpen(false)}
                className="p-2 rounded-full hover:bg-[#F1F5F9] text-[#475569]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {STOREFRONT_SECTION_LIBRARY.map((meta) => {
                const Icon = getLibraryIcon(meta.type);
                return (
                  <button
                    key={meta.type}
                    type="button"
                    onClick={() => handleAddSectionType(meta.type)}
                    className="p-4 rounded-2xl border border-[#E2E8F0] hover:border-[#0F5144] hover:bg-[#FAFDFC] text-start space-y-2 transition-colors group"
                  >
                    <div className="w-9 h-9 rounded-xl bg-[#F0F7F5] group-hover:bg-[#0F5144] group-hover:text-white text-[#0F5144] flex items-center justify-center transition-colors">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-extrabold text-[#0B1120]">{meta.labelAr}</p>
                      <p className="text-[10.5px] font-bold text-[#0F766E]">{meta.kindAr}</p>
                      <p className="text-[11px] text-[#64748B] mt-1 leading-relaxed">{meta.descAr}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* === MODAL: EDIT SECTION CONTENT & DESIGN === */}
      {editingSection && (
        <div className="fixed inset-0 z-50 bg-[#0B1120]/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-[#F1F5F9] flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-[#0B1120]">
                  {isAr ? `تعديل «${editingSection.title}»` : `Edit "${editingSection.title}"`}
                </h3>
                <p className="text-[11px] font-semibold text-[#64748B]">
                  {SECTION_META_BY_TYPE[editingSection.type].kindAr}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingSection(null)}
                className="p-2 rounded-full hover:bg-[#F1F5F9] text-[#475569]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Live mini preview inside modal */}
            <div className="px-6 py-4 bg-[#F1F5F4] border-b border-[#E2E8F0]">
              <SectionMiniPreview
                section={editingSection}
                project={project}
                brandColor={brandColor}
              />
            </div>

            {/* Tabs: Content vs Design */}
            <div className="px-6 pt-3 border-b border-[#F1F5F9] flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditorTab('content')}
                className={`px-4 py-2 text-xs font-extrabold border-b-2 transition-colors ${
                  editorTab === 'content'
                    ? 'border-[#0F5144] text-[#0F5144]'
                    : 'border-transparent text-[#64748B]'
                }`}
              >
                {isAr ? 'المحتوى' : 'Content'}
              </button>
              <button
                type="button"
                onClick={() => setEditorTab('design')}
                className={`px-4 py-2 text-xs font-extrabold border-b-2 transition-colors ${
                  editorTab === 'design'
                    ? 'border-[#0F5144] text-[#0F5144]'
                    : 'border-transparent text-[#64748B]'
                }`}
              >
                {isAr ? 'تصميم الجزء' : 'Section Design'}
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              {editorTab === 'content' ? (
                <>
                  <label className="block space-y-1">
                    <span className="text-xs font-extrabold text-[#0B1120]">
                      {isAr ? 'عنوان الجزء' : 'Section Title'}
                    </span>
                    <input
                      type="text"
                      maxLength={90}
                      value={editingSection.title}
                      onChange={(e) =>
                        setEditingSection({ ...editingSection, title: e.target.value })
                      }
                      className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-xl"
                    />
                  </label>

                  {(editingSection.type === 'hero_slides' ||
                    editingSection.type === 'promo_banner' ||
                    editingSection.type === 'countdown_offer') && (
                    <label className="block space-y-1">
                      <span className="text-xs font-extrabold text-[#0B1120]">
                        {editingSection.type === 'hero_slides'
                          ? isAr
                            ? 'العنوان الرئيسي على الصورة'
                            : 'Headline on image'
                          : isAr
                            ? 'نص الشارة الصغيرة'
                            : 'Badge text'}
                      </span>
                      <input
                        type="text"
                        maxLength={80}
                        value={editingSection.badgeText || ''}
                        onChange={(e) =>
                          setEditingSection({ ...editingSection, badgeText: e.target.value })
                        }
                        className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-xl"
                      />
                    </label>
                  )}

                  <label className="block space-y-1">
                    <span className="text-xs font-extrabold text-[#0B1120]">
                      {isAr ? 'الوصف / السطر المساعد' : 'Subtitle'}
                    </span>
                    <input
                      type="text"
                      maxLength={280}
                      value={editingSection.subtitle || ''}
                      onChange={(e) =>
                        setEditingSection({ ...editingSection, subtitle: e.target.value })
                      }
                      className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-xl"
                    />
                  </label>

                  {(editingSection.type === 'hero_slides' ||
                    editingSection.type === 'promo_banner' ||
                    editingSection.type === 'countdown_offer' ||
                    editingSection.type === 'brand_story' ||
                    editingSection.type === 'whatsapp_cta') && (
                    <label className="block space-y-1">
                      <span className="text-xs font-extrabold text-[#0B1120]">
                        {isAr ? 'نص الزر (CTA)' : 'Button Label'}
                      </span>
                      <input
                        type="text"
                        maxLength={50}
                        value={editingSection.ctaText || ''}
                        onChange={(e) =>
                          setEditingSection({ ...editingSection, ctaText: e.target.value })
                        }
                        className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-xl"
                      />
                    </label>
                  )}

                  {(editingSection.type === 'hero_slides' ||
                    editingSection.type === 'brand_story') && (
                    <div className="space-y-2">
                      <span className="block text-xs font-extrabold text-[#0B1120]">
                        {isAr ? 'صورة الجزء' : 'Section Image'}
                      </span>
                      <input
                        type="url"
                        dir="ltr"
                        value={editingSection.imageUrl || ''}
                        onChange={(e) =>
                          setEditingSection({ ...editingSection, imageUrl: e.target.value })
                        }
                        placeholder="https://..."
                        className="w-full px-3.5 py-2 text-xs border border-[#CBD5E1] rounded-xl text-start"
                      />
                      {storeImages.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {storeImages.map((img) => (
                            <button
                              key={img}
                              type="button"
                              onClick={() =>
                                setEditingSection({ ...editingSection, imageUrl: img })
                              }
                              className={`w-12 h-12 rounded-lg overflow-hidden border-2 ${
                                editingSection.imageUrl === img
                                  ? 'border-[#0F5144]'
                                  : 'border-transparent'
                              }`}
                            >
                              <img src={img} alt="" className="w-full h-full object-cover" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {editingSection.type === 'products_auto' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="block space-y-1">
                        <span className="text-xs font-extrabold text-[#0B1120]">
                          {isAr ? 'مصدر المنتجات' : 'Product Source'}
                        </span>
                        <select
                          value={editingSection.productSource || 'newest'}
                          onChange={(e) =>
                            setEditingSection({
                              ...editingSection,
                              productSource: e.target.value as StorefrontProductSource,
                            })
                          }
                          className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-xl bg-white"
                        >
                          <option value="newest">{isAr ? 'أحدث المنتجات' : 'Newest'}</option>
                          <option value="bestsellers">{isAr ? 'الأكثر مبيعًا' : 'Bestsellers'}</option>
                          <option value="on_sale">{isAr ? 'المنتجات المخفضة' : 'On Sale'}</option>
                          <option value="category">{isAr ? 'قسم محدد' : 'Specific Category'}</option>
                        </select>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-extrabold text-[#0B1120]">
                          {isAr ? 'عدد المنتجات الظاهرة' : 'Number of products'}
                        </span>
                        <select
                          value={editingSection.productLimit || 8}
                          onChange={(e) =>
                            setEditingSection({
                              ...editingSection,
                              productLimit: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-xl bg-white"
                        >
                          {[4, 6, 8, 12, 16].map((n) => (
                            <option key={n} value={n}>
                              {n} {isAr ? 'منتجات' : 'items'}
                            </option>
                          ))}
                        </select>
                      </label>
                      {editingSection.productSource === 'category' && storeCategories.length > 0 && (
                        <label className="block space-y-1 sm:col-span-2">
                          <span className="text-xs font-extrabold text-[#0B1120]">
                            {isAr ? 'القسم المختار' : 'Category'}
                          </span>
                          <select
                            value={editingSection.targetCategory || storeCategories[0]}
                            onChange={(e) =>
                              setEditingSection({
                                ...editingSection,
                                targetCategory: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-xl bg-white"
                          >
                            {storeCategories.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                    </div>
                  )}

                  {editingSection.type === 'countdown_offer' && (
                    <label className="block space-y-1">
                      <span className="text-xs font-extrabold text-[#0B1120]">
                        {isAr ? 'مدة العدّاد (بالساعات)' : 'Countdown hours'}
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={168}
                        value={editingSection.countdownHours || 24}
                        onChange={(e) =>
                          setEditingSection({
                            ...editingSection,
                            countdownHours: Number(e.target.value) || 24,
                          })
                        }
                        className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-xl"
                      />
                    </label>
                  )}

                  {/* Dynamic Steps Editor */}
                  {editingSection.type === 'how_to_order' && (
                    <div className="space-y-2">
                      <span className="text-xs font-extrabold text-[#0B1120]">
                        {isAr ? 'الخطوات' : 'Steps'}
                      </span>
                      {(editingSection.steps || []).map((st: StorefrontStepItem, i: number) => (
                        <div key={st.id} className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                          <input
                            value={st.title}
                            onChange={(e) => {
                              const nextSteps = [...(editingSection.steps || [])];
                              nextSteps[i] = { ...st, title: e.target.value };
                              setEditingSection({ ...editingSection, steps: nextSteps });
                            }}
                            placeholder={`خطوة ${i + 1}`}
                            className="px-2.5 py-1.5 text-xs border border-[#CBD5E1] rounded-lg bg-white"
                          />
                          <input
                            value={st.desc}
                            onChange={(e) => {
                              const nextSteps = [...(editingSection.steps || [])];
                              nextSteps[i] = { ...st, desc: e.target.value };
                              setEditingSection({ ...editingSection, steps: nextSteps });
                            }}
                            placeholder="الشرح المختصر"
                            className="px-2.5 py-1.5 text-xs border border-[#CBD5E1] rounded-lg bg-white"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Dynamic FAQs Editor */}
                  {editingSection.type === 'faq' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#0B1120]">
                          {isAr ? 'الأسئلة والإجابات' : 'Questions & Answers'}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingSection({
                              ...editingSection,
                              faqs: [
                                ...(editingSection.faqs || []),
                                {
                                  id: `faq-${Date.now()}`,
                                  question: 'سؤال جديد؟',
                                  answer: 'اكتب الإجابة هنا.',
                                },
                              ],
                            })
                          }
                          className="text-[11px] font-extrabold text-[#0F5144] hover:underline"
                        >
                          + {isAr ? 'إضافة سؤال' : 'Add FAQ'}
                        </button>
                      </div>
                      {(editingSection.faqs || []).map((fq: StorefrontFaqEntry, i: number) => (
                        <div key={fq.id} className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
                          <div className="flex items-center gap-2">
                            <input
                              value={fq.question}
                              onChange={(e) => {
                                const next = [...(editingSection.faqs || [])];
                                next[i] = { ...fq, question: e.target.value };
                                setEditingSection({ ...editingSection, faqs: next });
                              }}
                              className="flex-1 px-2.5 py-1.5 text-xs font-bold border border-[#CBD5E1] rounded-lg bg-white"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setEditingSection({
                                  ...editingSection,
                                  faqs: (editingSection.faqs || []).filter((x) => x.id !== fq.id),
                                })
                              }
                              className="p-1.5 text-rose-500 hover:text-rose-700"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <input
                            value={fq.answer}
                            onChange={(e) => {
                              const next = [...(editingSection.faqs || [])];
                              next[i] = { ...fq, answer: e.target.value };
                              setEditingSection({ ...editingSection, faqs: next });
                            }}
                            className="w-full px-2.5 py-1.5 text-xs border border-[#CBD5E1] rounded-lg bg-white"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Dynamic Reviews Editor */}
                  {editingSection.type === 'reviews' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#0B1120]">
                          {isAr ? 'تقييمات العملاء' : 'Reviews'}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingSection({
                              ...editingSection,
                              reviews: [
                                ...(editingSection.reviews || []),
                                { id: `rv-${Date.now()}`, name: 'عميل جديد', text: 'منتج رائع!', rating: 5 },
                              ],
                            })
                          }
                          className="text-[11px] font-extrabold text-[#0F5144] hover:underline"
                        >
                          + {isAr ? 'إضافة رأي' : 'Add Review'}
                        </button>
                      </div>
                      {(editingSection.reviews || []).map((rv: StorefrontReviewEntry, i: number) => (
                        <div key={rv.id} className="p-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
                          <div className="flex items-center gap-2">
                            <input
                              value={rv.name}
                              onChange={(e) => {
                                const next = [...(editingSection.reviews || [])];
                                next[i] = { ...rv, name: e.target.value };
                                setEditingSection({ ...editingSection, reviews: next });
                              }}
                              className="flex-1 px-2.5 py-1.5 text-xs font-bold border border-[#CBD5E1] rounded-lg bg-white"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setEditingSection({
                                  ...editingSection,
                                  reviews: (editingSection.reviews || []).filter((x) => x.id !== rv.id),
                                })
                              }
                              className="p-1.5 text-rose-500"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <input
                            value={rv.text}
                            onChange={(e) => {
                              const next = [...(editingSection.reviews || [])];
                              next[i] = { ...rv, text: e.target.value };
                              setEditingSection({ ...editingSection, reviews: next });
                            }}
                            className="w-full px-2.5 py-1.5 text-xs border border-[#CBD5E1] rounded-lg bg-white"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Dynamic Trust Badges Editor */}
                  {editingSection.type === 'trust_badges' && (
                    <div className="space-y-2">
                      {(editingSection.trustItems || []).map((tr: StorefrontTrustEntry, i: number) => (
                        <div key={tr.id} className="grid grid-cols-2 gap-2 p-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                          <input
                            value={tr.title}
                            onChange={(e) => {
                              const next = [...(editingSection.trustItems || [])];
                              next[i] = { ...tr, title: e.target.value };
                              setEditingSection({ ...editingSection, trustItems: next });
                            }}
                            className="px-2.5 py-1.5 text-xs font-bold border border-[#CBD5E1] rounded-lg bg-white"
                          />
                          <input
                            value={tr.desc}
                            onChange={(e) => {
                              const next = [...(editingSection.trustItems || [])];
                              next[i] = { ...tr, desc: e.target.value };
                              setEditingSection({ ...editingSection, trustItems: next });
                            }}
                            className="px-2.5 py-1.5 text-xs border border-[#CBD5E1] rounded-lg bg-white"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                /* === TAB: PER-SECTION DESIGN CONTROLS === */
                <div className="space-y-4">
                  <div className="space-y-2">
                    <span className="text-xs font-extrabold text-[#0B1120]">
                      {isAr ? 'خلفية الجزء' : 'Section Background'}
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {(
                        [
                          { id: 'white', label: isAr ? 'أبيض' : 'White', dot: '#FFFFFF' },
                          { id: 'soft', label: isAr ? 'رمادي هادئ' : 'Soft', dot: '#F1F5F9' },
                          { id: 'brand_tint', label: isAr ? 'لون فاتح' : 'Tint', dot: '#ECFDF5' },
                          { id: 'brand', label: isAr ? 'لون متجرك' : 'Brand', dot: brandColor },
                          { id: 'dark', label: isAr ? 'داكن' : 'Dark', dot: '#0F172A' },
                        ] as Array<{ id: StorefrontSectionBg; label: string; dot: string }>
                      ).map((bg) => (
                        <button
                          key={bg.id}
                          type="button"
                          onClick={() =>
                            setEditingSection({ ...editingSection, bgTone: bg.id })
                          }
                          className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 ${
                            editingSection.bgTone === bg.id
                              ? 'border-[#0F5144] bg-[#ECFDF5] text-[#0F5144]'
                              : 'border-[#E2E8F0] text-[#475569]'
                          }`}
                        >
                          <span
                            className="w-6 h-6 rounded-full border border-black/15"
                            style={{ backgroundColor: bg.dot }}
                          />
                          <span>{bg.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <span className="text-xs font-extrabold text-[#0B1120]">
                        {isAr ? 'المسافات الداخلية' : 'Vertical Spacing'}
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { id: 'compact', label: isAr ? 'مضغوط' : 'Compact' },
                            { id: 'normal', label: isAr ? 'عادي' : 'Normal' },
                            { id: 'spacious', label: isAr ? 'واسع' : 'Spacious' },
                          ] as Array<{ id: StorefrontSectionSpacing; label: string }>
                        ).map((sp) => (
                          <button
                            key={sp.id}
                            type="button"
                            onClick={() =>
                              setEditingSection({ ...editingSection, spacing: sp.id })
                            }
                            className={`py-2 rounded-xl border text-xs font-bold ${
                              editingSection.spacing === sp.id
                                ? 'border-[#0F5144] bg-[#ECFDF5] text-[#0F5144]'
                                : 'border-[#E2E8F0] text-[#475569]'
                            }`}
                          >
                            {sp.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="text-xs font-extrabold text-[#0B1120]">
                        {isAr ? 'محاذاة العنوان' : 'Text Alignment'}
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            { id: 'start', label: isAr ? 'على الجانب' : 'Side' },
                            { id: 'center', label: isAr ? 'في المنتصف' : 'Center' },
                          ] as Array<{ id: StorefrontSectionAlign; label: string }>
                        ).map((al) => (
                          <button
                            key={al.id}
                            type="button"
                            onClick={() =>
                              setEditingSection({ ...editingSection, align: al.id })
                            }
                            className={`py-2 rounded-xl border text-xs font-bold ${
                              editingSection.align === al.id
                                ? 'border-[#0F5144] bg-[#ECFDF5] text-[#0F5144]'
                                : 'border-[#E2E8F0] text-[#475569]'
                            }`}
                          >
                            {al.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {editingSection.type === 'categories' && (
                    <div className="space-y-2">
                      <span className="text-xs font-extrabold text-[#0B1120]">
                        {isAr ? 'شكل الأقسام' : 'Category Layout'}
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingSection({ ...editingSection, layoutVariant: 'grid' })
                          }
                          className={`py-2 rounded-xl border text-xs font-bold ${
                            editingSection.layoutVariant !== 'circles'
                              ? 'border-[#0F5144] bg-[#ECFDF5] text-[#0F5144]'
                              : 'border-[#E2E8F0] text-[#475569]'
                          }`}
                        >
                          {isAr ? 'بطاقات مربعة' : 'Square Cards'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingSection({ ...editingSection, layoutVariant: 'circles' })
                          }
                          className={`py-2 rounded-xl border text-xs font-bold ${
                            editingSection.layoutVariant === 'circles'
                              ? 'border-[#0F5144] bg-[#ECFDF5] text-[#0F5144]'
                              : 'border-[#E2E8F0] text-[#475569]'
                          }`}
                        >
                          {isAr ? 'دوائر أنيقة' : 'Circles'}
                        </button>
                      </div>
                    </div>
                  )}

                  {(editingSection.type === 'products_auto' ||
                    editingSection.type === 'categories' ||
                    editingSection.type === 'instagram_gallery' ||
                    editingSection.type === 'trust_badges') && (
                    <div className="space-y-2">
                      <span className="text-xs font-extrabold text-[#0B1120]">
                        {isAr ? 'عدد الأعمدة على الكمبيوتر' : 'Desktop Columns'}
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        {([2, 3, 4] as const).map((col) => (
                          <button
                            key={col}
                            type="button"
                            onClick={() =>
                              setEditingSection({ ...editingSection, columns: col })
                            }
                            className={`py-2 rounded-xl border text-xs font-bold ${
                              (editingSection.columns || 4) === col
                                ? 'border-[#0F5144] bg-[#ECFDF5] text-[#0F5144]'
                                : 'border-[#E2E8F0] text-[#475569]'
                            }`}
                          >
                            {col} {isAr ? 'أعمدة' : 'cols'}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-[#F1F5F9] bg-[#F8FAFC] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingSection(null)}
                className="px-4 py-2 rounded-full border border-[#CBD5E1] bg-white text-xs font-bold text-[#334155]"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveEditor}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#F59E0B] hover:bg-[#D97706] text-[#0B1120] text-xs font-extrabold disabled:opacity-60"
              >
                {saving ? <Save className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                <span>{saving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ التعديلات' : 'Save Section'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
