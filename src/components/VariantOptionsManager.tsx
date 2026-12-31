import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Layers,
  MoreHorizontal,
  Palette,
  Pencil,
  PlayCircle,
  Plus,
  Ruler,
  Save,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  ProductVariantDisplayType,
  ProductVariantOption,
  StoreProject,
  VariantOptionValue,
} from '../types/store';
import {
  countProductsUsingOption,
  DEFAULT_COLOR_SWATCHES,
  getEffectiveVariantOptions,
  parseBulkOptionValues,
  sanitizeHexColor,
  VARIANT_OPTION_TEMPLATES,
  type VariantOptionTemplate,
} from '../utils/variantOptions';

interface VariantOptionsManagerProps {
  project: StoreProject;
  lang: AppLanguage;
  onUpdateProject: (updated: StoreProject) => void;
  onNotify?: (message: string) => void;
}

const DISPLAY_TYPE_LABELS: Record<
  ProductVariantDisplayType,
  { ar: string; en: string; descAr: string }
> = {
  color: {
    ar: 'دوائر ألوان',
    en: 'Color Swatches',
    descAr: 'دوائر ملونة تظهر للعميل ليختار اللون بسهولة.',
  },
  buttons: {
    ar: 'أزرار',
    en: 'Buttons',
    descAr: 'أزرار واضحة للمقاسات أو الأحجام (S, M, L).',
  },
  dropdown: {
    ar: 'قائمة منسدلة',
    en: 'Dropdown',
    descAr: 'مناسبة لما يكون عندك خيارات كتير مثل الخامة أو الوزن.',
  },
};

function cloneOptions(options: ProductVariantOption[]): ProductVariantOption[] {
  return options.map((opt) => ({
    ...opt,
    values: opt.values.map((v) => ({ ...v })),
  }));
}

export function VariantOptionsManager({
  project,
  lang,
  onUpdateProject,
  onNotify,
}: VariantOptionsManagerProps) {
  const isAr = lang === 'ar';

  const savedOptions = useMemo(
    () => getEffectiveVariantOptions(project),
    [project.commerce?.variantOptions]
  );

  const [draftOptions, setDraftOptions] = useState<ProductVariantOption[]>(() =>
    cloneOptions(savedOptions)
  );
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [guideOpen, setGuideOpen] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Modals
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingOptionId, setEditingOptionId] = useState<string | null>(null);

  // Editor form state
  const [formName, setFormName] = useState('');
  const [formDisplayType, setFormDisplayType] = useState<ProductVariantDisplayType>('buttons');
  const [formValues, setFormValues] = useState<VariantOptionValue[]>([]);
  const [singleLabel, setSingleLabel] = useState('');
  const [singleHex, setSingleHex] = useState('#262626');
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [formError, setFormError] = useState('');

  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!dirty) {
      setDraftOptions(cloneOptions(savedOptions));
    }
  }, [savedOptions, dirty]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    if (openMenuId) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [openMenuId]);

  const persistOptions = async (nextOptions: ProductVariantOption[], toastMsg?: string) => {
    setSaving(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/commerce`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variantOptions: nextOptions }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || (isAr ? 'تعذر حفظ الخيارات.' : 'Failed to save options.'));
      }
      if (data.project) {
        onUpdateProject(data.project);
      } else {
        onUpdateProject({
          ...project,
          commerce: {
            ...(project.commerce as NonNullable<StoreProject['commerce']>),
            variantOptions: nextOptions,
          },
        });
      }
      setDraftOptions(cloneOptions(nextOptions));
      setDirty(false);
      onNotify?.(
        toastMsg || (isAr ? 'تم حفظ المقاسات والألوان بنجاح' : 'Variant options saved')
      );
      return true;
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isAr
            ? 'حدث خطأ أثناء الحفظ.'
            : 'Error saving options.'
      );
      return false;
    } finally {
      setSaving(false);
    }
  };

  const openEditorForNew = (template?: VariantOptionTemplate) => {
    setTemplateModalOpen(false);
    setEditingOptionId(null);
    setFormError('');
    setSingleLabel('');
    setBulkText('');
    setBulkMode(false);
    if (template) {
      setFormName(template.nameAr);
      setFormDisplayType(template.displayType);
      setFormValues(
        template.values.map((v, i) => ({
          id: `val-${Date.now()}-${i}`,
          label: v.label,
          ...(v.colorHex ? { colorHex: v.colorHex } : {}),
        }))
      );
      setSingleHex(template.displayType === 'color' ? '#2563EB' : '#262626');
    } else {
      setFormName('');
      setFormDisplayType('buttons');
      setFormValues([]);
      setSingleHex('#262626');
    }
    setEditorOpen(true);
  };

  const openEditorForExisting = (option: ProductVariantOption) => {
    setOpenMenuId(null);
    setEditingOptionId(option.id);
    setFormName(option.name);
    setFormDisplayType(option.displayType);
    setFormValues(option.values.map((v) => ({ ...v })));
    setSingleLabel('');
    setSingleHex('#262626');
    setBulkText('');
    setBulkMode(false);
    setFormError('');
    setEditorOpen(true);
  };

  const handleAddSingleValue = () => {
    const label = singleLabel.trim().slice(0, 40);
    if (!label) return;
    if (formValues.some((v) => v.label.toLowerCase() === label.toLowerCase())) {
      setFormError(isAr ? 'القيمة دي موجودة بالفعل.' : 'This value already exists.');
      return;
    }
    if (formValues.length >= 40) {
      setFormError(isAr ? 'الحد الأقصى 40 قيمة لكل خيار.' : 'Maximum 40 values per option.');
      return;
    }
    const autoColor =
      formDisplayType === 'color'
        ? sanitizeHexColor(singleHex) ||
          DEFAULT_COLOR_SWATCHES.find((c) => c.label === label)?.colorHex ||
          '#262626'
        : undefined;
    setFormValues((prev) => [
      ...prev,
      {
        id: `val-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label,
        ...(autoColor ? { colorHex: autoColor } : {}),
      },
    ]);
    setSingleLabel('');
    setFormError('');
  };

  const handleBulkApply = () => {
    if (!bulkText.trim()) return;
    const merged = parseBulkOptionValues(bulkText, formDisplayType, formValues);
    setFormValues(merged);
    setBulkText('');
    setBulkMode(false);
    setFormError('');
  };

  const handleMoveValue = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= formValues.length) return;
    setFormValues((prev) => {
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleDisplayTypeChange = (nextType: ProductVariantDisplayType) => {
    setFormDisplayType(nextType);
    if (nextType === 'color') {
      setFormValues((prev) =>
        prev.map((v) => ({
          ...v,
          colorHex:
            sanitizeHexColor(v.colorHex) ||
            DEFAULT_COLOR_SWATCHES.find((c) => c.label === v.label)?.colorHex ||
            '#262626',
        }))
      );
    }
  };

  const handleSaveEditorModal = async () => {
    const cleanName = formName.trim().slice(0, 50);
    if (!cleanName) {
      setFormError(isAr ? 'اكتب اسم الخيار الأول (مثل: المقاس أو الخامة).' : 'Enter an option name.');
      return;
    }
    const duplicate = draftOptions.some(
      (opt) =>
        opt.id !== editingOptionId && opt.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (duplicate) {
      setFormError(isAr ? 'فيه خيار بنفس الاسم بالفعل.' : 'An option with this name already exists.');
      return;
    }

    const now = new Date().toISOString();
    const cleanedValues = formValues.map((v) => ({
      id: v.id,
      label: v.label.trim().slice(0, 40),
      ...(formDisplayType === 'color'
        ? { colorHex: sanitizeHexColor(v.colorHex) || '#262626' }
        : {}),
    }));

    let nextOptions: ProductVariantOption[];
    if (editingOptionId) {
      nextOptions = draftOptions.map((opt) =>
        opt.id === editingOptionId
          ? {
              ...opt,
              name: cleanName,
              displayType: formDisplayType,
              values: cleanedValues,
              updatedAt: now,
            }
          : opt
      );
    } else {
      if (draftOptions.length >= 20) {
        setFormError(isAr ? 'وصلت للحد الأقصى (20 خيار).' : 'Maximum 20 options reached.');
        return;
      }
      nextOptions = [
        ...draftOptions,
        {
          id: `opt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: cleanName,
          displayType: formDisplayType,
          values: cleanedValues,
          isSystem: false,
          updatedAt: now,
        },
      ];
    }

    const ok = await persistOptions(
      nextOptions,
      editingOptionId
        ? isAr
          ? `تم تحديث خيار «${cleanName}»`
          : `Updated "${cleanName}"`
        : isAr
          ? `تم إضافة خيار «${cleanName}»`
          : `Added "${cleanName}"`
    );
    if (ok) {
      setEditorOpen(false);
    }
  };

  const handleDuplicateOption = async (option: ProductVariantOption) => {
    setOpenMenuId(null);
    const suffix = isAr ? ' (نسخة)' : ' (Copy)';
    const baseName = `${option.name}${suffix}`.slice(0, 50);
    let candidate = baseName;
    let n = 2;
    while (draftOptions.some((o) => o.name.toLowerCase() === candidate.toLowerCase())) {
      candidate = `${option.name} (${n})`.slice(0, 50);
      n += 1;
    }
    const copy: ProductVariantOption = {
      id: `opt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: candidate,
      displayType: option.displayType,
      isSystem: false,
      values: option.values.map((v, idx) => ({
        ...v,
        id: `val-${Date.now()}-${idx}`,
      })),
      updatedAt: new Date().toISOString(),
    };
    await persistOptions(
      [...draftOptions, copy],
      isAr ? `تم تكرار «${option.name}»` : `Duplicated "${option.name}"`
    );
  };

  const handleDeleteOption = async (option: ProductVariantOption) => {
    setOpenMenuId(null);
    const nextOptions = draftOptions.filter((o) => o.id !== option.id);
    await persistOptions(
      nextOptions,
      isAr ? `تم حذف خيار «${option.name}»` : `Deleted "${option.name}"`
    );
  };

  const getOptionIcon = (displayType: ProductVariantDisplayType) => {
    if (displayType === 'color') return Palette;
    if (displayType === 'dropdown') return SlidersHorizontal;
    return Ruler;
  };

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="max-w-4xl min-w-0 space-y-5 pb-20">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
        <span>{isAr ? 'تنظيم المنتجات' : 'Catalog Setup'}</span>
        <span>‹</span>
        <span className="text-[#0B1120] font-bold">
          {isAr ? 'المقاسات والألوان' : 'Sizes & Colors'}
        </span>
      </div>

      {/* Header matching reference screenshot */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5 min-w-0 max-w-2xl">
          <h1 className="text-[28px] sm:text-[32px] font-black text-[#0F2D27] leading-tight">
            {isAr ? 'المقاسات والألوان' : 'Sizes & Colors'}
          </h1>
          <p className="text-sm text-[#475569] leading-relaxed">
            {isAr
              ? 'الخيارات التي تصنع منها أصناف المنتج، كالمقاس واللون. تكتب قيمها (مثل: صغير، كبير، أحمر) في صفحة كل منتج.'
              : 'Reusable option groups like Size and Color. Their preset values appear as 1-click chips when adding products.'}
          </p>
          <button
            type="button"
            onClick={() => setGuideOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0F5144] hover:text-[#0B3B31] pt-1 transition-colors"
          >
            <PlayCircle className="w-4 h-4" />
            <span>{isAr ? 'شاهد الشرح في دقيقة' : '1-minute quick guide'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setTemplateModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F59E0B] hover:bg-[#D97706] text-[#0B1120] text-sm font-extrabold shadow-sm transition-colors shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>{isAr ? 'إضافة خيار' : 'Add Option'}</span>
        </button>
      </div>

      {/* Expandable 3-step quick guide */}
      {guideOpen && (
        <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-[#064E3B]">
              {isAr ? 'إزاي تستفيد من المقاسات والألوان في متجرك؟' : 'How to use variant options'}
            </h2>
            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="p-1 text-[#065F46] hover:bg-[#D1FAE5] rounded-lg"
              aria-label="Close guide"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                num: '1',
                title: isAr ? 'جهّز الخيارات هنا مرة واحدة' : 'Define options once',
                desc: isAr
                  ? 'زي اللون، المقاس، حجم العطر، أو الخامة — وحدد شكل عرضها (دوائر ألوان أو أزرار).'
                  : 'Create Color, Size, Volume, or Material and pick swatch, button, or dropdown display.',
              },
              {
                num: '2',
                title: isAr ? 'اختارها بضغطة في المنتج' : '1-click pick per product',
                desc: isAr
                  ? 'وأنت بتضيف أي منتج جديد هتلاقي القيم جاهزة كأزرار سريعة تضغط عليها فتتضاف فوراً.'
                  : 'Every value you save appears as a quick toggle chip inside Add Product.',
              },
              {
                num: '3',
                title: isAr ? 'طلب أوضح ومرتجعات أقل' : 'Clearer orders & fewer returns',
                desc: isAr
                  ? 'العميل يختار مقاسه ولونه بدقة قبل الطلب فتقل الأخطاء ومرتجعات الشحن.'
                  : 'Customers choose exact size/color before checkout, lowering return rates.',
              },
            ].map((step) => (
              <div
                key={step.num}
                className="bg-white/90 rounded-xl border border-[#A7F3D0] p-3.5 space-y-1"
              >
                <span className="inline-flex w-6 h-6 items-center justify-center rounded-full bg-[#065F46] text-white text-xs font-extrabold">
                  {step.num}
                </span>
                <p className="text-xs font-extrabold text-[#0B1120] pt-1">{step.title}</p>
                <p className="text-[11.5px] text-[#475569] leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Main Options Card matching screenshot */}
      <section className="bg-white rounded-[22px] border border-[#E2E8F0] shadow-xs overflow-visible">
        <div className="px-6 py-5 border-b border-[#F1F5F9]">
          <h2 className="text-base font-extrabold text-[#0F2D27]">
            {isAr ? 'الخيارات' : 'Options'}
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            {isAr ? 'مثل المقاس واللون والخامة' : 'Such as size, color, and material'}
          </p>
        </div>

        {draftOptions.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#ECFDF5] text-[#0F5144] flex items-center justify-center mx-auto">
              <Layers className="w-6 h-6" />
            </div>
            <p className="text-sm font-extrabold text-[#0B1120]">
              {isAr ? 'لسه مفيش خيارات مضافة' : 'No variant options yet'}
            </p>
            <p className="text-xs text-[#64748B] max-w-sm mx-auto">
              {isAr
                ? 'ابدأ بإضافة المقاس أو اللون أو اختار من القوالب الجاهزة.'
                : 'Add Color, Size, or choose from ready-made templates.'}
            </p>
            <button
              type="button"
              onClick={() => setTemplateModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F59E0B] text-[#0B1120] text-xs font-extrabold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAr ? 'إضافة أول خيار' : 'Add first option'}</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#F1F5F9]">
            {draftOptions.map((option) => {
              const Icon = getOptionIcon(option.displayType);
              const usedCount = countProductsUsingOption(option, project.products || []);
              const typeMeta = DISPLAY_TYPE_LABELS[option.displayType];

              return (
                <div
                  key={option.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAFDFC] transition-colors"
                >
                  <div className="min-w-0 space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-[#F0F7F5] text-[#0F5144] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <p className="text-[15px] font-extrabold text-[#0B1120]">{option.name}</p>
                      <span className="px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#475569] text-[10.5px] font-bold">
                        {isAr ? typeMeta.ar : typeMeta.en}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 ps-10">
                      <span
                        className={`text-xs font-semibold ${
                          usedCount > 0 ? 'text-[#0F766E]' : 'text-[#64748B]'
                        }`}
                      >
                        {usedCount > 0
                          ? isAr
                            ? usedCount === 1
                              ? 'مستخدم في منتج واحد'
                              : usedCount === 2
                                ? 'مستخدم في منتجين'
                                : usedCount <= 10
                                  ? `مستخدم في ${usedCount} منتجات`
                                  : `مستخدم في ${usedCount} منتجًا`
                            : `Used in ${usedCount} product${usedCount === 1 ? '' : 's'}`
                          : isAr
                            ? 'غير مستخدم في أي منتج'
                            : 'Not used in any product'}
                      </span>

                      {option.values.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {option.displayType === 'color' ? (
                            <>
                              {option.values.slice(0, 7).map((val) => (
                                <span
                                  key={val.id}
                                  title={val.label}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-[#E2E8F0] text-[10.5px] font-semibold text-[#334155]"
                                >
                                  <span
                                    className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                                    style={{ backgroundColor: val.colorHex || '#262626' }}
                                  />
                                  <span>{val.label}</span>
                                </span>
                              ))}
                              {option.values.length > 7 && (
                                <span className="text-[10.5px] font-bold text-[#64748B]">
                                  +{option.values.length - 7}
                                </span>
                              )}
                            </>
                          ) : (
                            <>
                              {option.values.slice(0, 6).map((val) => (
                                <span
                                  key={val.id}
                                  className="px-2 py-0.5 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-[10.5px] font-bold text-[#334155]"
                                >
                                  {val.label}
                                </span>
                              ))}
                              {option.values.length > 6 && (
                                <span className="text-[10.5px] font-bold text-[#64748B]">
                                  +{option.values.length - 6}
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons: Edit pill + More menu */}
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => openEditorForExisting(option)}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white border border-[#CBD5E1] hover:border-[#0F5144] hover:text-[#0F5144] text-xs font-extrabold text-[#0B1120] transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{isAr ? 'تعديل' : 'Edit'}</span>
                    </button>

                    <div className="relative" ref={openMenuId === option.id ? menuRef : undefined}>
                      <button
                        type="button"
                        onClick={() =>
                          setOpenMenuId((prev) => (prev === option.id ? null : option.id))
                        }
                        aria-label={isAr ? 'خيارات إضافية' : 'More actions'}
                        className="w-8 h-8 rounded-full hover:bg-[#F1F5F9] text-[#475569] flex items-center justify-center transition-colors"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>

                      {openMenuId === option.id && (
                        <div className="absolute end-0 top-full mt-1.5 w-40 rounded-xl bg-white border border-[#E2E8F0] shadow-lg z-30 py-1">
                          <button
                            type="button"
                            onClick={() => openEditorForExisting(option)}
                            className="w-full px-3.5 py-2 text-xs font-bold text-[#0B1120] hover:bg-[#F8FAFC] flex items-center gap-2 text-start"
                          >
                            <Pencil className="w-3.5 h-3.5 text-[#64748B]" />
                            <span>{isAr ? 'تعديل' : 'Edit'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateOption(option)}
                            className="w-full px-3.5 py-2 text-xs font-bold text-[#0B1120] hover:bg-[#F8FAFC] flex items-center gap-2 text-start"
                          >
                            <Copy className="w-3.5 h-3.5 text-[#64748B]" />
                            <span>{isAr ? 'تكرار' : 'Duplicate'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteOption(option)}
                            className="w-full px-3.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2 text-start"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{isAr ? 'حذف' : 'Delete'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom Sticky Status Bar */}
      <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white/95 backdrop-blur border border-[#E2E8F0] shadow-sm">
        <div className="flex items-center gap-2 text-xs font-bold text-[#334155]">
          <span
            className={`w-2 h-2 rounded-full ${
              dirty ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'
            }`}
          />
          <span>
            {dirty
              ? isAr
                ? 'لديك تغييرات غير محفوظة'
                : 'You have unsaved changes'
              : isAr
                ? 'كل التغييرات محفوظة'
                : 'All changes saved'}
          </span>
        </div>

        <button
          type="button"
          disabled={!dirty || saving}
          onClick={() => persistOptions(draftOptions)}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold transition-colors ${
            dirty && !saving
              ? 'bg-[#0F5144] text-white hover:bg-[#0B3B31]'
              : 'bg-[#E2E8F0] text-[#64748B] cursor-not-allowed'
          }`}
        >
          <Save className="w-3.5 h-3.5" />
          <span>
            {saving
              ? isAr
                ? 'جاري الحفظ...'
                : 'Saving...'
              : isAr
                ? 'حفظ التغييرات'
                : 'Save changes'}
          </span>
        </button>
      </div>

      {/* === MODAL: TEMPLATE PICKER === */}
      {templateModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0B1120]/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-[#F1F5F9] flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-[#0B1120]">
                  {isAr ? 'إضافة خيار جديد' : 'Add New Option'}
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {isAr
                    ? 'اختار قالب جاهز بضغطة واحدة أو اعمل خيار مخصص.'
                    : 'Pick a ready-made preset or start from scratch.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTemplateModalOpen(false)}
                className="p-2 rounded-full hover:bg-[#F1F5F9] text-[#475569]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => openEditorForNew()}
                className="p-4 rounded-2xl border-2 border-dashed border-[#CBD5E1] hover:border-[#0F5144] hover:bg-[#F0FDF9] text-start transition-colors flex flex-col justify-between gap-2"
              >
                <div className="w-9 h-9 rounded-xl bg-[#ECFDF5] text-[#0F5144] flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-[#0B1120]">
                    {isAr ? 'خيار مخصص' : 'Custom Option'}
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {isAr ? 'اكتب أي اسم وقيم تناسب منتجاتك.' : 'Create any option name and values.'}
                  </p>
                </div>
              </button>

              {VARIANT_OPTION_TEMPLATES.map((tpl) => {
                const Icon = getOptionIcon(tpl.displayType);
                const exists = draftOptions.some(
                  (o) => o.name.toLowerCase() === tpl.nameAr.toLowerCase()
                );
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => openEditorForNew(tpl)}
                    className="p-4 rounded-2xl border border-[#E2E8F0] hover:border-[#0F5144] hover:bg-[#FAFDFC] text-start transition-colors space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="w-9 h-9 rounded-xl bg-[#F0F7F5] text-[#0F5144] flex items-center justify-center">
                        <Icon className="w-4 h-4" />
                      </div>
                      {exists && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                          {isAr ? 'مضاف' : 'Added'}
                        </span>
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-extrabold text-[#0B1120]">{tpl.nameAr}</p>
                      <p className="text-[11.5px] text-[#64748B] mt-0.5">{tpl.descAr}</p>
                    </div>
                    {tpl.displayType === 'color' && (
                      <div className="flex items-center gap-1 pt-0.5">
                        {tpl.values.slice(0, 7).map((v) => (
                          <span
                            key={v.label}
                            className="w-4 h-4 rounded-full border border-black/15"
                            style={{ backgroundColor: v.colorHex }}
                            title={v.label}
                          />
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* === MODAL: ADD / EDIT OPTION === */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 bg-[#0B1120]/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-2xl w-full max-w-xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-[#F1F5F9] flex items-center justify-between gap-3">
              <h3 className="text-base font-extrabold text-[#0B1120]">
                {editingOptionId
                  ? isAr
                    ? `تعديل خيار «${formName || '...'}»`
                    : `Edit "${formName}"`
                  : isAr
                    ? 'إضافة خيار جديد'
                    : 'Add Option'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-2 rounded-full hover:bg-[#F1F5F9] text-[#475569]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                  {formError}
                </div>
              )}

              {/* Option Name */}
              <label className="block space-y-1.5">
                <span className="text-xs font-extrabold text-[#0B1120]">
                  {isAr ? 'اسم الخيار' : 'Option Name'}
                </span>
                <input
                  type="text"
                  maxLength={50}
                  value={formName}
                  onChange={(e) => {
                    setFormName(e.target.value);
                    setFormError('');
                  }}
                  placeholder={isAr ? 'مثال: المقاس، اللون، الخامة، حجم العطر' : 'e.g. Size, Color, Material'}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#0F5144]"
                />
              </label>

              {/* Display Type */}
              <div className="space-y-2">
                <span className="block text-xs font-extrabold text-[#0B1120]">
                  {isAr ? 'طريقة العرض في صفحة المنتج' : 'Display Style'}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(['color', 'buttons', 'dropdown'] as ProductVariantDisplayType[]).map((dt) => {
                    const active = formDisplayType === dt;
                    const Icon = getOptionIcon(dt);
                    return (
                      <button
                        key={dt}
                        type="button"
                        onClick={() => handleDisplayTypeChange(dt)}
                        className={`p-3 rounded-xl border text-center space-y-1 transition-colors ${
                          active
                            ? 'bg-[#ECFDF5] border-[#0F5144] text-[#0F5144]'
                            : 'bg-white border-[#E2E8F0] text-[#475569] hover:border-[#CBD5E1]'
                        }`}
                      >
                        <Icon className="w-4 h-4 mx-auto" />
                        <p className="text-xs font-extrabold">
                          {isAr ? DISPLAY_TYPE_LABELS[dt].ar : DISPLAY_TYPE_LABELS[dt].en}
                        </p>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-[#64748B]">
                  {DISPLAY_TYPE_LABELS[formDisplayType].descAr}
                </p>
              </div>

              {/* Values Manager */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#0B1120]">
                    {isAr ? `القيم (${formValues.length})` : `Values (${formValues.length})`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setBulkMode((prev) => !prev)}
                    className="text-[11.5px] font-bold text-[#0F5144] hover:underline"
                  >
                    {bulkMode
                      ? isAr
                        ? 'إضافة قيمة واحدة'
                        : 'Single add'
                      : isAr
                        ? 'لصق عدة قيم مرة واحدة'
                        : 'Bulk paste values'}
                  </button>
                </div>

                {bulkMode ? (
                  <div className="space-y-2">
                    <textarea
                      rows={3}
                      value={bulkText}
                      onChange={(e) => setBulkText(e.target.value)}
                      placeholder={
                        isAr
                          ? 'مثال: S, M, L, XL, XXL  أو كل قيمة في سطر'
                          : 'e.g. S, M, L, XL or one per line'
                      }
                      className="w-full px-3.5 py-2.5 text-xs border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#0F5144]"
                    />
                    <button
                      type="button"
                      onClick={handleBulkApply}
                      className="px-4 py-1.5 rounded-full bg-[#0F5144] text-white text-xs font-bold"
                    >
                      {isAr ? 'إضافة القيم' : 'Apply Values'}
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    {formDisplayType === 'color' && (
                      <input
                        type="color"
                        value={sanitizeHexColor(singleHex) || '#262626'}
                        onChange={(e) => setSingleHex(e.target.value)}
                        aria-label={isAr ? 'اختيار اللون' : 'Pick color'}
                        className="w-10 h-10 rounded-xl border border-[#CBD5E1] p-1 cursor-pointer shrink-0 bg-white"
                      />
                    )}
                    <input
                      type="text"
                      maxLength={40}
                      value={singleLabel}
                      onChange={(e) => setSingleLabel(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddSingleValue();
                        }
                      }}
                      placeholder={
                        formDisplayType === 'color'
                          ? isAr
                            ? 'مثال: كحلي، زيتوني، نبيتي'
                            : 'e.g. Navy, Olive'
                          : isAr
                            ? 'مثال: XL أو 100ml'
                            : 'e.g. XL or 100ml'
                      }
                      className="flex-1 px-3.5 py-2.5 text-xs border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#0F5144]"
                    />
                    <button
                      type="button"
                      onClick={handleAddSingleValue}
                      className="px-4 py-2.5 rounded-xl bg-[#0F5144] text-white text-xs font-extrabold shrink-0 hover:bg-[#0B3B31]"
                    >
                      {isAr ? 'إضافة' : 'Add'}
                    </button>
                  </div>
                )}

                {formDisplayType === 'color' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10.5px] font-bold text-[#64748B] me-1">
                      {isAr ? 'ألوان جاهزة:' : 'Quick swatches:'}
                    </span>
                    {DEFAULT_COLOR_SWATCHES.map((sw) => {
                      const already = formValues.some(
                        (v) => v.label.toLowerCase() === sw.label.toLowerCase()
                      );
                      return (
                        <button
                          key={sw.label}
                          type="button"
                          disabled={already}
                          onClick={() =>
                            setFormValues((prev) => [
                              ...prev,
                              {
                                id: `val-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                                label: sw.label,
                                colorHex: sw.colorHex,
                              },
                            ])
                          }
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10.5px] font-semibold transition-colors ${
                            already
                              ? 'bg-[#F1F5F9] border-[#E2E8F0] text-[#94A3B8] cursor-not-allowed'
                              : 'bg-white border-[#E2E8F0] hover:border-[#0F5144] text-[#334155]'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-black/15"
                            style={{ backgroundColor: sw.colorHex }}
                          />
                          <span>{sw.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Existing Values List */}
                {formValues.length > 0 && (
                  <div className="border border-[#E2E8F0] rounded-2xl divide-y divide-[#F1F5F9] max-h-56 overflow-y-auto">
                    {formValues.map((val, idx) => (
                      <div
                        key={val.id}
                        className="px-3 py-2 flex items-center justify-between gap-2 bg-white"
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          {formDisplayType === 'color' && (
                            <input
                              type="color"
                              value={sanitizeHexColor(val.colorHex) || '#262626'}
                              onChange={(e) => {
                                const hex = e.target.value.toUpperCase();
                                setFormValues((prev) =>
                                  prev.map((item) =>
                                    item.id === val.id ? { ...item, colorHex: hex } : item
                                  )
                                );
                              }}
                              className="w-7 h-7 rounded-lg border border-[#CBD5E1] p-0.5 cursor-pointer shrink-0 bg-white"
                            />
                          )}
                          <input
                            type="text"
                            maxLength={40}
                            value={val.label}
                            onChange={(e) =>
                              setFormValues((prev) =>
                                prev.map((item) =>
                                  item.id === val.id ? { ...item, label: e.target.value } : item
                                )
                              )
                            }
                            className="flex-1 min-w-0 text-xs font-bold text-[#0B1120] bg-transparent border-b border-transparent focus:border-[#0F5144] focus:outline-none py-0.5"
                          />
                          {formDisplayType === 'color' && (
                            <span
                              dir="ltr"
                              className="text-[10.5px] font-mono text-[#64748B] shrink-0"
                            >
                              {val.colorHex || '#262626'}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveValue(idx, -1)}
                            className="p-1 text-[#64748B] hover:text-[#0B1120] disabled:opacity-30"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === formValues.length - 1}
                            onClick={() => handleMoveValue(idx, 1)}
                            className="p-1 text-[#64748B] hover:text-[#0B1120] disabled:opacity-30"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setFormValues((prev) => prev.filter((item) => item.id !== val.id))
                            }
                            className="p-1 text-rose-500 hover:text-rose-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#F1F5F9] bg-[#F8FAFC] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="px-4 py-2 rounded-full border border-[#CBD5E1] bg-white text-xs font-bold text-[#334155]"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveEditorModal}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#F59E0B] hover:bg-[#D97706] text-[#0B1120] text-xs font-extrabold disabled:opacity-60"
              >
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>{saving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ الخيار' : 'Save Option'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
