import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Gift,
  Layers,
  MoreHorizontal,
  Pencil,
  PlayCircle,
  Save,
  ShoppingBasket,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  AutomaticOffer,
  AutomaticOfferRewardType,
  AutomaticOfferScope,
  AutomaticOfferType,
  StoreOrder,
  StoreProject,
} from '../types/store';
import {
  computeOfferPerformance,
  formatOfferSummary,
  OFFER_TYPE_PRESETS,
  type OfferTypePreset,
} from '../utils/automaticOffers';

interface AutomaticOffersManagerProps {
  project: StoreProject;
  orders: StoreOrder[];
  lang: AppLanguage;
  onUpdateProject: (updated: StoreProject) => void;
  onNotify?: (message: string) => void;
}

function getOfferIcon(type: AutomaticOfferType) {
  switch (type) {
    case 'bundle_qty':
      return Layers;
    case 'cart_threshold':
      return ShoppingBasket;
    case 'free_shipping':
      return Truck;
    case 'bogo':
      return Gift;
  }
}

function getOfferTypeBadge(type: AutomaticOfferType, isAr: boolean): string {
  switch (type) {
    case 'bundle_qty':
      return isAr ? 'عرض كمية' : 'Bundle';
    case 'cart_threshold':
      return isAr ? 'خصم سلة' : 'Cart Discount';
    case 'free_shipping':
      return isAr ? 'شحن مجاني' : 'Free Shipping';
    case 'bogo':
      return isAr ? 'اشترِ واحصل' : 'Buy X Get Y';
  }
}

export function AutomaticOffersManager({
  project,
  orders,
  lang,
  onUpdateProject,
  onNotify,
}: AutomaticOffersManagerProps) {
  const isAr = lang === 'ar';
  const currencyLabel = project.currency === 'EGP' ? (isAr ? 'ج.م' : 'EGP') : project.currency;
  const savedOffers = useMemo(
    () => (Array.isArray(project.commerce?.automaticOffers) ? project.commerce.automaticOffers : []),
    [project.commerce?.automaticOffers]
  );

  const [offers, setOffers] = useState<AutomaticOffer[]>(savedOffers);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [guideOpen, setGuideOpen] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formType, setFormType] = useState<AutomaticOfferType>('bundle_qty');
  const [formTitle, setFormTitle] = useState('');
  const [formMinQty, setFormMinQty] = useState(2);
  const [formMinSubtotal, setFormMinSubtotal] = useState(500);
  const [formRewardType, setFormRewardType] = useState<AutomaticOfferRewardType>('fixed_total');
  const [formRewardValue, setFormRewardValue] = useState(449);
  const [formScope, setFormScope] = useState<AutomaticOfferScope>('all');
  const [formTargetCategory, setFormTargetCategory] = useState('');
  const [formTargetProductId, setFormTargetProductId] = useState('');
  const [formShowInBar, setFormShowInBar] = useState(true);
  const [formActive, setFormActive] = useState(true);
  const [formError, setFormError] = useState('');

  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setOffers(savedOffers);
  }, [savedOffers]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    if (openMenuId) document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [openMenuId]);

  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          (project.products || []).map((p) => (p.category || '').trim()).filter(Boolean)
        )
      ),
    [project.products]
  );

  const persistOffers = async (nextOffers: AutomaticOffer[], toastText?: string) => {
    setSaving(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/commerce`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ automaticOffers: nextOffers }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || (isAr ? 'تعذر حفظ العروض.' : 'Could not save offers.'));
      }
      if (data.project) {
        onUpdateProject(data.project);
      }
      setOffers(data.commerce?.automaticOffers || nextOffers);
      onNotify?.(toastText || (isAr ? 'تم حفظ العروض التلقائية' : 'Offers saved'));
      return true;
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isAr
            ? 'حدث خطأ أثناء الحفظ.'
            : 'Error saving offers.'
      );
      return false;
    } finally {
      setSaving(false);
    }
  };

  const openNewOffer = (preset: OfferTypePreset) => {
    setEditingId(null);
    setFormType(preset.type);
    setFormTitle(preset.defaultTitleAr);
    setFormMinQty(2);
    setFormMinSubtotal(500);
    setFormScope('all');
    setFormTargetCategory(categories[0] || '');
    setFormTargetProductId(project.products?.[0]?.id || '');
    setFormShowInBar(true);
    setFormActive(true);
    setFormError('');

    if (preset.type === 'bundle_qty') {
      setFormRewardType('fixed_total');
      setFormRewardValue(449);
    } else if (preset.type === 'cart_threshold') {
      setFormRewardType('percent');
      setFormRewardValue(10);
    } else if (preset.type === 'bogo') {
      setFormRewardType('percent');
      setFormRewardValue(50);
    } else {
      setFormRewardType('fixed_off');
      setFormRewardValue(0);
    }
    setEditorOpen(true);
  };

  const openEditOffer = (offer: AutomaticOffer) => {
    setOpenMenuId(null);
    setEditingId(offer.id);
    setFormType(offer.type);
    setFormTitle(offer.title);
    setFormMinQty(offer.minQty || 2);
    setFormMinSubtotal(offer.minSubtotal || 500);
    setFormRewardType(offer.rewardType);
    setFormRewardValue(offer.rewardValue || 0);
    setFormScope(offer.scope || 'all');
    setFormTargetCategory(offer.targetCategory || categories[0] || '');
    setFormTargetProductId(offer.targetProductId || project.products?.[0]?.id || '');
    setFormShowInBar(offer.showInStoreBar !== false);
    setFormActive(offer.active);
    setFormError('');
    setEditorOpen(true);
  };

  const handleSaveModal = async () => {
    const cleanTitle = formTitle.trim().slice(0, 90);
    if (!cleanTitle) {
      setFormError(isAr ? 'اكتب اسم واضح للعرض الأول.' : 'Enter an offer title.');
      return;
    }
    if ((formType === 'cart_threshold' || formType === 'free_shipping') && formMinSubtotal < 50) {
      setFormError(isAr ? 'الحد الأدنى للمبلغ 50 جنيه.' : 'Minimum subtotal is 50.');
      return;
    }
    if (formType !== 'free_shipping' && formRewardValue <= 0) {
      setFormError(isAr ? 'أدخل قيمة العرض أو الخصم بشكل صحيح.' : 'Enter a valid discount value.');
      return;
    }
    if (formRewardType === 'percent' && formRewardValue > 100) {
      setFormError(isAr ? 'نسبة الخصم لا يمكن أن تتخطى 100%.' : 'Discount cannot exceed 100%.');
      return;
    }

    const offerObj: AutomaticOffer = {
      id: editingId || `offer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle,
      type: formType,
      active: formActive,
      ...(formType === 'bundle_qty' || formType === 'bogo' ? { minQty: Math.max(2, formMinQty) } : {}),
      ...(formType === 'cart_threshold' || formType === 'free_shipping'
        ? { minSubtotal: Math.max(50, formMinSubtotal) }
        : {}),
      rewardType: formType === 'free_shipping' ? 'fixed_off' : formRewardType,
      rewardValue: formType === 'free_shipping' ? 0 : formRewardValue,
      scope: formScope,
      ...(formScope === 'category' && formTargetCategory ? { targetCategory: formTargetCategory } : {}),
      ...(formScope === 'product' && formTargetProductId ? { targetProductId: formTargetProductId } : {}),
      showInStoreBar: formShowInBar,
      updatedAt: new Date().toISOString(),
    };

    const nextOffers = editingId
      ? offers.map((o) => (o.id === editingId ? offerObj : o))
      : [offerObj, ...offers];

    const ok = await persistOffers(
      nextOffers,
      editingId
        ? isAr
          ? `تم تحديث عرض «${cleanTitle}»`
          : `Updated "${cleanTitle}"`
        : isAr
          ? `تم إضافة عرض «${cleanTitle}» وتفعيله تلقائيًا`
          : `Created "${cleanTitle}"`
    );
    if (ok) setEditorOpen(false);
  };

  const handleToggleActive = async (offer: AutomaticOffer) => {
    const nextOffers = offers.map((o) =>
      o.id === offer.id ? { ...o, active: !o.active, updatedAt: new Date().toISOString() } : o
    );
    await persistOffers(
      nextOffers,
      !offer.active
        ? isAr
          ? `تم تفعيل «${offer.title}»`
          : `Activated "${offer.title}"`
        : isAr
          ? `تم إيقاف «${offer.title}» مؤقتًا`
          : `Paused "${offer.title}"`
    );
  };

  const handleDuplicate = async (offer: AutomaticOffer) => {
    setOpenMenuId(null);
    const copy: AutomaticOffer = {
      ...offer,
      id: `offer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: `${offer.title} ${isAr ? '(نسخة)' : '(Copy)'}`.slice(0, 90),
      active: false,
      updatedAt: new Date().toISOString(),
    };
    await persistOffers([copy, ...offers], isAr ? 'تم نسخ العرض' : 'Offer duplicated');
  };

  const handleDelete = async (offer: AutomaticOffer) => {
    setOpenMenuId(null);
    await persistOffers(
      offers.filter((o) => o.id !== offer.id),
      isAr ? `تم حذف «${offer.title}»` : `Deleted "${offer.title}"`
    );
  };

  const RowArrow = isAr ? ChevronLeft : ChevronRight;
  const activeCount = offers.filter((o) => o.active).length;

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="max-w-4xl min-w-0 space-y-5 pb-16">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
        <span>{isAr ? 'التسويق' : 'Marketing'}</span>
        <span>‹</span>
        <span className="text-[#0B1120] font-bold">{isAr ? 'العروض' : 'Offers'}</span>
      </div>

      {/* Header matching reference screenshot */}
      <div className="space-y-1.5 max-w-2xl">
        <h1 className="text-[28px] sm:text-[32px] font-black text-[#0F2D27] leading-tight">
          {isAr ? 'العروض' : 'Offers'}
        </h1>
        <p className="text-sm text-[#475569] leading-relaxed">
          {isAr
            ? 'خصومات يحصل عليها العميل تلقائيًا، بدون كود.'
            : 'Automatic discounts applied directly in the cart—no coupon code needed.'}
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

      {/* Expandable 3-step guide */}
      {guideOpen && (
        <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-[#064E3B]">
              {isAr ? 'ليه العروض التلقائية بتبيع أكتر من الكوبونات؟' : 'Why automatic offers convert better'}
            </h2>
            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="p-1 text-[#065F46] hover:bg-[#D1FAE5] rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                num: '1',
                title: isAr ? 'بدون كود ولا مجهود' : 'Zero friction',
                desc: isAr
                  ? 'العميل مش بيضطر ينسخ كود خصم؛ السعر بينزل تلقائيًا في السلة وصفحة الدفع.'
                  : 'Discounts apply automatically inside the cart and checkout.',
              },
              {
                num: '2',
                title: isAr ? 'ترفع متوسط سلة الشراء' : 'Higher average order',
                desc: isAr
                  ? 'عرض قطعتين أو شحن مجاني فوق مبلغ بيشجع العميل يكمّل طلبه بدل ما يشتري قطعة واحدة.'
                  : 'Bundles and free shipping push buyers to add more items.',
              },
              {
                num: '3',
                title: isAr ? 'قياس واضح لنتائج كل عرض' : 'Track real impact',
                desc: isAr
                  ? 'هتشوف تحت كل عرض كام طلب استفاده وإجمالي الإيرادات اللي جابها.'
                  : 'See matched orders and revenue right under every active offer.',
              },
            ].map((s) => (
              <div
                key={s.num}
                className="bg-white/90 rounded-xl border border-[#A7F3D0] p-3.5 space-y-1"
              >
                <span className="inline-flex w-6 h-6 items-center justify-center rounded-full bg-[#065F46] text-white text-xs font-extrabold">
                  {s.num}
                </span>
                <p className="text-xs font-extrabold text-[#0B1120] pt-1">{s.title}</p>
                <p className="text-[11.5px] text-[#475569] leading-relaxed">{s.desc}</p>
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

      {/* Card 1: "أضف عرضًا" matching reference screenshot */}
      <section className="bg-white rounded-[22px] border border-[#E2E8F0] shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-[#F1F5F9]">
          <h2 className="text-base font-extrabold text-[#0F2D27]">
            {isAr ? 'أضف عرضًا' : 'Add an offer'}
          </h2>
        </div>

        <div className="divide-y divide-[#F1F5F9]">
          {OFFER_TYPE_PRESETS.map((preset) => {
            const Icon = getOfferIcon(preset.type);
            return (
              <button
                key={preset.type}
                type="button"
                onClick={() => openNewOffer(preset)}
                className="w-full px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#FFFBEB]/60 transition-colors text-start group"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-[14.5px] font-extrabold text-[#0B1120] leading-snug">
                      {preset.titleAr}
                    </p>
                    <p className="text-xs text-[#64748B] truncate sm:whitespace-normal">
                      {preset.exampleAr}
                    </p>
                  </div>
                </div>
                <RowArrow className="w-4 h-4 text-[#64748B] group-hover:text-[#0F5144] shrink-0" />
              </button>
            );
          })}
        </div>
      </section>

      {/* Card 2: "عروضك" matching reference screenshot */}
      <section className="bg-white rounded-[22px] border border-[#E2E8F0] shadow-xs overflow-visible">
        <div className="px-6 py-4 border-b border-[#F1F5F9] flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-[#0F2D27]">
            {isAr ? 'عروضك' : 'Your offers'}
          </h2>
          {offers.length > 0 && (
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
              {isAr ? `${activeCount} نشط من ${offers.length}` : `${activeCount}/${offers.length} active`}
            </span>
          )}
        </div>

        {offers.length === 0 ? (
          <div className="px-6 py-8 space-y-1">
            <p className="text-sm font-extrabold text-[#0B1120]">
              {isAr ? 'لا توجد عروض بعد' : 'No offers yet'}
            </p>
            <p className="text-xs text-[#64748B]">
              {isAr
                ? 'اختر نوع العرض من الأعلى. يظهر هنا ما جلبه لك كل عرض.'
                : 'Pick an offer type above. Performance metrics will appear here.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#F1F5F9]">
            {offers.map((offer) => {
              const Icon = getOfferIcon(offer.type);
              const perf = computeOfferPerformance(offer, orders);
              return (
                <div
                  key={offer.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAFDFC] transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                        offer.active
                          ? 'bg-[#FEF3C7] text-[#B45309]'
                          : 'bg-[#F1F5F9] text-[#94A3B8]'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-extrabold text-[#0B1120]">{offer.title}</p>
                        <span className="px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#475569] text-[10.5px] font-bold">
                          {getOfferTypeBadge(offer.type, isAr)}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                            offer.active
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {offer.active ? (isAr ? 'مفعّل' : 'Active') : isAr ? 'متوقف' : 'Paused'}
                        </span>
                      </div>
                      <p className="text-xs text-[#475569]">
                        {formatOfferSummary(offer, currencyLabel)}
                      </p>
                      <p className="text-[11px] font-semibold text-[#64748B]">
                        {perf.matchedOrders > 0
                          ? isAr
                            ? `استفاد منه ${perf.matchedOrders} طلب • إيرادات ${perf.attributedRevenue} ${currencyLabel}`
                            : `${perf.matchedOrders} orders • ${perf.attributedRevenue} ${currencyLabel}`
                          : isAr
                            ? 'لم يُستخدم في طلبات بعد — يطبّق تلقائيًا في السلة وصفحة الدفع.'
                            : 'No matched orders yet — applies automatically at checkout.'}
                      </p>
                    </div>
                  </div>

                  {/* Controls: toggle + edit + menu */}
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleToggleActive(offer)}
                      aria-label={offer.active ? 'Disable offer' : 'Enable offer'}
                      className={`w-11 h-6 rounded-full transition-colors p-0.5 flex items-center ${
                        offer.active ? 'bg-[#0F5144] justify-start' : 'bg-[#CBD5E1] justify-end'
                      }`}
                    >
                      <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditOffer(offer)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#CBD5E1] hover:border-[#0F5144] hover:text-[#0F5144] text-xs font-extrabold text-[#0B1120] transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{isAr ? 'تعديل' : 'Edit'}</span>
                    </button>

                    <div className="relative" ref={openMenuId === offer.id ? menuRef : undefined}>
                      <button
                        type="button"
                        onClick={() => setOpenMenuId((prev) => (prev === offer.id ? null : offer.id))}
                        className="w-8 h-8 rounded-full hover:bg-[#F1F5F9] text-[#475569] flex items-center justify-center"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>
                      {openMenuId === offer.id && (
                        <div className="absolute end-0 top-full mt-1.5 w-36 rounded-xl bg-white border border-[#E2E8F0] shadow-lg z-30 py-1">
                          <button
                            type="button"
                            onClick={() => handleDuplicate(offer)}
                            className="w-full px-3.5 py-2 text-xs font-bold text-[#0B1120] hover:bg-[#F8FAFC] flex items-center gap-2 text-start"
                          >
                            <Copy className="w-3.5 h-3.5 text-[#64748B]" />
                            <span>{isAr ? 'نسخ' : 'Duplicate'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(offer)}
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

      <p className="text-xs text-[#64748B] px-1">
        {isAr
          ? 'العروض التلقائية تُحفظ مباشرة في متجرك وتطبّق فورًا داخل السلة وصفحة إتمام الطلب بدون الحاجة لإدخال كود خصم.'
          : 'Automatic offers apply immediately in your storefront cart and checkout with no code required.'}
      </p>

      {/* === MODAL: ADD / EDIT OFFER === */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 bg-[#0B1120]/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-2xl w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-[#F1F5F9] flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-[#0B1120]">
                  {editingId
                    ? isAr
                      ? 'تعديل العرض'
                      : 'Edit Offer'
                    : OFFER_TYPE_PRESETS.find((p) => p.type === formType)?.titleAr}
                </h3>
                <p className="text-[11.5px] text-[#64748B] mt-0.5">
                  {OFFER_TYPE_PRESETS.find((p) => p.type === formType)?.descriptionAr}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-2 rounded-full hover:bg-[#F1F5F9] text-[#475569] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                  {formError}
                </div>
              )}

              <label className="block space-y-1.5">
                <span className="text-xs font-extrabold text-[#0B1120]">
                  {isAr ? 'اسم العرض (يظهر للعميل)' : 'Offer Title'}
                </span>
                <input
                  type="text"
                  maxLength={90}
                  value={formTitle}
                  onChange={(e) => {
                    setFormTitle(e.target.value);
                    setFormError('');
                  }}
                  placeholder={isAr ? 'مثال: قطعتين بـ 449 بدلًا من 498' : 'e.g. Buy 2 for 449 EGP'}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#0F5144]"
                />
              </label>

              {/* Quantity condition for bundle_qty / bogo */}
              {(formType === 'bundle_qty' || formType === 'bogo') && (
                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-[#0B1120]">
                    {formType === 'bogo'
                      ? isAr
                        ? 'يشتري العميل كام قطعة عشان يتفعّل العرض؟'
                        : 'Buy quantity'
                      : isAr
                        ? 'أقل عدد قطع لتفعيل العرض'
                        : 'Minimum quantity'}
                  </span>
                  <input
                    type="number"
                    min={2}
                    max={20}
                    value={formMinQty}
                    onChange={(e) => setFormMinQty(Math.max(2, Number(e.target.value) || 2))}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#0F5144]"
                  />
                </label>
              )}

              {/* Subtotal condition for cart_threshold / free_shipping */}
              {(formType === 'cart_threshold' || formType === 'free_shipping') && (
                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-[#0B1120]">
                    {isAr
                      ? `الحد الأدنى للطلب (${currencyLabel})`
                      : `Minimum order (${currencyLabel})`}
                  </span>
                  <input
                    type="number"
                    min={50}
                    max={100000}
                    value={formMinSubtotal}
                    onChange={(e) => setFormMinSubtotal(Number(e.target.value) || 0)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#0F5144]"
                  />
                </label>
              )}

              {/* Reward configuration */}
              {formType !== 'free_shipping' && (
                <div className="space-y-3">
                  {formType === 'bundle_qty' && (
                    <div className="space-y-1.5">
                      <span className="block text-xs font-extrabold text-[#0B1120]">
                        {isAr ? 'نوع الميزة' : 'Reward Type'}
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: 'fixed_total' as const, label: isAr ? 'سعر إجمالي ثابت' : 'Fixed Total' },
                          { id: 'percent' as const, label: isAr ? 'نسبة خصم %' : '% Off' },
                          { id: 'fixed_off' as const, label: isAr ? `خصم ${currencyLabel}` : `${currencyLabel} Off` },
                        ].map((rt) => (
                          <button
                            key={rt.id}
                            type="button"
                            onClick={() => setFormRewardType(rt.id)}
                            className={`px-2.5 py-2 rounded-xl border text-[11.5px] font-bold transition-colors ${
                              formRewardType === rt.id
                                ? 'bg-[#ECFDF5] border-[#0F5144] text-[#0F5144]'
                                : 'bg-white border-[#E2E8F0] text-[#475569]'
                            }`}
                          >
                            {rt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {formType === 'cart_threshold' && (
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'percent' as const, label: isAr ? 'نسبة خصم %' : 'Percentage %' },
                        { id: 'fixed_off' as const, label: isAr ? `مبلغ ثابت (${currencyLabel})` : `Fixed (${currencyLabel})` },
                      ].map((rt) => (
                        <button
                          key={rt.id}
                          type="button"
                          onClick={() => setFormRewardType(rt.id)}
                          className={`px-3 py-2 rounded-xl border text-xs font-bold transition-colors ${
                            formRewardType === rt.id
                              ? 'bg-[#ECFDF5] border-[#0F5144] text-[#0F5144]'
                              : 'bg-white border-[#E2E8F0] text-[#475569]'
                          }`}
                        >
                          {rt.label}
                        </button>
                      ))}
                    </div>
                  )}

                  <label className="block space-y-1.5">
                    <span className="text-xs font-extrabold text-[#0B1120]">
                      {formType === 'bogo'
                        ? isAr
                          ? 'نسبة الخصم على القطعة الإضافية (اكتب 100 لتكون هدية مجانية)'
                          : 'Discount % on bonus item (100 = FREE)'
                        : formRewardType === 'fixed_total'
                          ? isAr
                            ? `السعر الإجمالي لـ ${formMinQty} قطع (${currencyLabel})`
                            : `Total price for ${formMinQty} items (${currencyLabel})`
                          : formRewardType === 'percent'
                            ? isAr
                              ? 'نسبة الخصم (%)'
                              : 'Discount (%)'
                            : isAr
                              ? `قيمة الخصم (${currencyLabel})`
                              : `Discount amount (${currencyLabel})`}
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={formRewardType === 'percent' ? 100 : 100000}
                      value={formRewardValue}
                      onChange={(e) => setFormRewardValue(Number(e.target.value) || 0)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#0F5144]"
                    />
                  </label>
                </div>
              )}

              {/* Scope for bundle / bogo */}
              {(formType === 'bundle_qty' || formType === 'bogo') && (
                <div className="space-y-2.5">
                  <span className="block text-xs font-extrabold text-[#0B1120]">
                    {isAr ? 'يُطبّق على' : 'Applies to'}
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'all' as const, label: isAr ? 'كل المنتجات' : 'All products' },
                      { id: 'category' as const, label: isAr ? 'قسم محدد' : 'Category' },
                      { id: 'product' as const, label: isAr ? 'منتج محدد' : 'Product' },
                    ].map((sc) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => setFormScope(sc.id)}
                        className={`px-2.5 py-2 rounded-xl border text-[11.5px] font-bold ${
                          formScope === sc.id
                            ? 'bg-[#ECFDF5] border-[#0F5144] text-[#0F5144]'
                            : 'bg-white border-[#E2E8F0] text-[#475569]'
                        }`}
                      >
                        {sc.label}
                      </button>
                    ))}
                  </div>

                  {formScope === 'category' && categories.length > 0 && (
                    <select
                      value={formTargetCategory}
                      onChange={(e) => setFormTargetCategory(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-xl bg-white"
                    >
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  )}

                  {formScope === 'product' && (project.products || []).length > 0 && (
                    <select
                      value={formTargetProductId}
                      onChange={(e) => setFormTargetProductId(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-xl bg-white"
                    >
                      {project.products.map((prod) => (
                        <option key={prod.id} value={prod.id}>
                          {prod.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {/* Live preview summary */}
              <div className="p-3.5 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] text-xs font-bold text-[#92400E]">
                {isAr ? 'معاينة للعميل: ' : 'Customer preview: '}
                {formatOfferSummary(
                  {
                    id: 'preview',
                    title: formTitle,
                    type: formType,
                    active: formActive,
                    minQty: formMinQty,
                    minSubtotal: formMinSubtotal,
                    rewardType: formRewardType,
                    rewardValue: formRewardValue,
                    scope: formScope,
                    updatedAt: '',
                  },
                  currencyLabel
                )}
              </div>

              <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer">
                <span className="text-xs font-bold text-[#334155]">
                  {isAr ? 'تفعيل العرض فور الحفظ' : 'Activate immediately'}
                </span>
                <input
                  type="checkbox"
                  checked={formActive}
                  onChange={(e) => setFormActive(e.target.checked)}
                  className="w-4 h-4 accent-[#0F5144]"
                />
              </label>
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
                onClick={handleSaveModal}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#F59E0B] hover:bg-[#D97706] text-[#0B1120] text-xs font-extrabold disabled:opacity-60"
              >
                {saving ? <Save className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                <span>{saving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ العرض' : 'Save Offer'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
