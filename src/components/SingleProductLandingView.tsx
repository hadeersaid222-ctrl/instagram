import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Home,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Truck,
} from 'lucide-react';
import type {
  AppLanguage,
  AppRoute,
  LandingPageDesign,
  OrderPaymentMethod,
  Product,
  StoreProject,
} from '../types/store';
import {
  EGYPT_GOVERNORATES,
  getEffectiveCommerceConfig,
  resolveShippingZone,
} from '../utils/commerce';
import { SafeImage } from './SafeImage';

interface SingleProductLandingViewProps {
  project: StoreProject;
  page: LandingPageDesign;
  product?: Product;
  lang: AppLanguage;
  embedded?: boolean;
  previewDevice?: 'desktop' | 'mobile';
  onNavigate?: (route: AppRoute) => void;
}

export function SingleProductLandingView({
  project,
  page,
  product,
  lang,
  embedded = false,
  previewDevice = 'desktop',
  onNavigate,
}: SingleProductLandingViewProps) {
  const isAr = lang === 'ar';
  const commerce = getEffectiveCommerceConfig(project);
  const resolvedProduct =
    product || project.products.find((p) => p.id === page.productId) || project.products[0];

  const galleryImages = useMemo(() => {
    const list: string[] = [];
    if (page.heroImage) list.push(page.heroImage);
    for (const img of resolvedProduct?.images || []) {
      if (img && !list.includes(img)) list.push(img);
    }
    if (list.length === 0 && project.analysis.logoUrl) list.push(project.analysis.logoUrl);
    return list;
  }, [page.heroImage, resolvedProduct?.images, project.analysis.logoUrl]);

  const [activeImage, setActiveImage] = useState(galleryImages[0] || '');
  useEffect(() => {
    setActiveImage(galleryImages[0] || '');
  }, [galleryImages]);

  // Urgency countdown timer
  const [secondsLeft, setSecondsLeft] = useState(Math.max(60, (page.countdownMinutes || 45) * 60));
  useEffect(() => {
    setSecondsLeft(Math.max(60, (page.countdownMinutes || 45) * 60));
  }, [page.countdownMinutes, page.id]);

  useEffect(() => {
    if (!page.showCountdown || embedded) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [page.showCountdown, embedded]);

  const hours = Math.floor(secondsLeft / 3600);
  const mins = Math.floor((secondsLeft % 3600) / 60);
  const secs = secondsLeft % 60;
  const formattedClock = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  // Offer selection + checkout state
  const offers = page.offers?.length
    ? page.offers
    : [
        {
          id: 'default-1',
          qty: 1,
          label: isAr ? 'قطعة واحدة' : '1 Piece',
          price: resolvedProduct?.price || 500,
        },
      ];
  const [selectedOfferId, setSelectedOfferId] = useState(offers[0].id);
  useEffect(() => {
    if (!offers.some((o) => o.id === selectedOfferId)) {
      setSelectedOfferId(offers[0].id);
    }
  }, [offers, selectedOfferId]);

  const selectedOffer = offers.find((o) => o.id === selectedOfferId) || offers[0];

  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custGov, setCustGov] = useState(EGYPT_GOVERNORATES[0].ar);
  const [custAddress, setCustAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<OrderPaymentMethod>('cod');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderCode: string;
    total: number;
  } | null>(null);
  const [openFaqId, setOpenFaqId] = useState<string | null>(page.faqs?.[0]?.id || null);

  const selectedZone = resolveShippingZone(custGov);
  const rawShipping = commerce.shippingRates?.[selectedZone] ?? 60;
  const shippingCost =
    commerce.freeShippingThreshold > 0 && selectedOffer.price >= commerce.freeShippingThreshold
      ? 0
      : rawShipping;
  const grandTotal = selectedOffer.price + shippingCost;

  // Theme palette tokens
  const isDark = page.themeStyle === 'dark';
  const isWarm = page.themeStyle === 'warm';
  const isEditorial = page.themeStyle === 'editorial';
  const bgPage = isDark
    ? 'bg-[#090D16] text-white'
    : isWarm
      ? 'bg-[#FBF7F2] text-[#231812]'
      : isEditorial
        ? 'bg-[#F5F3FF] text-[#0F172A]'
        : 'bg-[#FFFFFF] text-[#0B1120]';
  const bgCard = isDark
    ? 'bg-[#121826] border-[#263042] text-white'
    : isWarm
      ? 'bg-white border-[#EADCCB] text-[#231812]'
      : 'bg-white border-[#E2E8F0] text-[#0B1120]';
  const textMuted = isDark ? 'text-[#CBD5E1]' : isWarm ? 'text-[#6B5446]' : 'text-[#475569]';
  const accent = page.primaryColor || '#2563EB';
  const isMobilePreview = embedded && previewDevice === 'mobile';

  const scrollToForm = () => {
    const el = document.getElementById(`lp-order-form-${page.id}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmitOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (embedded) return;
    setOrderError('');
    setSubmitting(true);
    try {
      const resp = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storeSlug: project.preview.slug,
          projectId: project.id,
          customerName: custName.trim(),
          customerPhone: custPhone.trim(),
          governorate: custGov,
          address: custAddress.trim(),
          paymentMethod,
          notes: [
            `[صفحة هبوط: ${page.slug}]`,
            `عرض مختار: ${selectedOffer.label} (${selectedOffer.price} EGP)`,
            notes.trim(),
          ]
            .filter(Boolean)
            .join(' · '),
          items: [
            {
              productId: resolvedProduct?.id || page.productId,
              name: page.headline || resolvedProduct?.name || 'عرض صفحة الهبوط',
              variant: selectedOffer.label,
              qty: selectedOffer.qty,
              unitPrice: Math.round(selectedOffer.price / Math.max(1, selectedOffer.qty)),
            },
          ],
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setOrderError(data.error || (isAr ? 'تأكد من كتابة البيانات كاملة.' : 'Please complete all fields.'));
        return;
      }
      setConfirmedOrder({
        orderCode: data.order?.orderCode || data.orderCode || 'NEW',
        total: data.order?.total || grandTotal,
      });
    } catch {
      setOrderError(isAr ? 'تعذّر إرسال الطلب الآن، جرّب تاني.' : 'Could not submit order.');
    } finally {
      setSubmitting(false);
    }
  };

  const waHref = useMemo(() => {
    const rawWa = String(project.pages?.whatsappNumber || '').replace(/\D/g, '');
    if (!rawWa) return null;
    const normalized = rawWa.startsWith('01') && rawWa.length === 11 ? `20${rawWa.slice(1)}` : rawWa;
    const msg = `مرحباً ${project.analysis.brandName}، طلبت من صفحة العرض (${page.headline}) - كود الطلب #${confirmedOrder?.orderCode || ''} - العرض: ${selectedOffer.label}`;
    return `https://wa.me/${normalized}?text=${encodeURIComponent(msg)}`;
  }, [project.pages?.whatsappNumber, project.analysis.brandName, page.headline, confirmedOrder?.orderCode, selectedOffer.label]);

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className={`min-h-full ${bgPage} font-sans pb-24 sm:pb-12`}>
      {/* Minimal Ad-Safe Top Bar */}
      {!embedded && onNavigate && (
        <header
          className={`sticky top-0 z-30 border-b backdrop-blur-md ${
            isDark
              ? 'bg-[#090D16]/90 border-[#1E293B]'
              : 'bg-white/90 border-[#E2E8F0]'
          }`}
        >
          <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'preview', slug: project.preview.slug })}
                className={`px-3 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap ${
                  isDark
                    ? 'border-[#334155] text-white hover:bg-white/10'
                    : 'border-[#CBD5E1] text-[#0B1120] hover:bg-[#F8FAFC]'
                }`}
              >
                <Store className="w-3.5 h-3.5" />
                {isAr ? 'المتجر الكامل' : 'Full Store'}
              </button>
              <span className="text-sm font-extrabold truncate">{project.analysis.brandName}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'landing' })}
                className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold whitespace-nowrap ${
                  isDark
                    ? 'border-[#334155] text-[#CBD5E1] hover:text-white'
                    : 'border-[#E2E8F0] text-[#475569] hover:text-[#0B1120]'
                }`}
              >
                <Home className="w-3.5 h-3.5" />
                {isAr ? 'العودة للمنصة' : 'Back to Platform'}
              </button>
              <button
                type="button"
                onClick={scrollToForm}
                style={{ backgroundColor: accent }}
                className="px-3.5 py-1.5 rounded-lg text-white text-xs font-extrabold whitespace-nowrap hover:opacity-95"
              >
                {isAr ? 'اطلب الآن' : 'Order Now'}
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Top Urgency Strip */}
      {page.urgencyText && (
        <div
          style={{ backgroundColor: accent }}
          className="text-white text-center px-4 py-2 text-xs font-bold flex flex-wrap items-center justify-center gap-2"
        >
          <span>{page.urgencyText}</span>
          {page.showCountdown && (
            <span
              dir="ltr"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/25 font-mono text-[11px] font-extrabold tabular-nums"
            >
              <Clock className="w-3 h-3" />
              {formattedClock}
            </span>
          )}
        </div>
      )}

      <main className={`mx-auto px-4 ${embedded ? 'py-5 max-w-4xl' : 'py-8 sm:py-12 max-w-5xl'} space-y-10`}>
        {/* HERO SECTION */}
        <section
          className={`grid gap-6 items-center ${
            embedded ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-12'
          }`}
        >
          <div className={embedded ? 'space-y-3.5 text-start' : 'md:col-span-6 space-y-4'}>
            {page.heroBadge && (
              <span
                style={{ color: isDark ? '#fff' : accent, backgroundColor: isDark ? `${accent}44` : `${accent}14` }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold"
              >
                {page.heroBadge}
              </span>
            )}
            <h1
              className={`${
                embedded
                  ? isMobilePreview
                    ? 'text-2xl'
                    : 'text-2xl sm:text-3xl'
                  : 'text-3xl sm:text-4xl'
              } font-black leading-[1.35] tracking-[-0.01em]`}
            >
              {page.headline}
            </h1>
            {page.subheadline && (
              <p className={`text-sm sm:text-[15px] leading-relaxed ${textMuted}`}>
                {page.subheadline}
              </p>
            )}

            {/* Price Anchor */}
            <div className="flex flex-wrap items-baseline gap-3 pt-1">
              <span className="text-3xl font-black tabular-nums" style={{ color: isDark ? '#fff' : accent }}>
                {selectedOffer.price.toLocaleString('en-US')} {isAr ? 'ج.م' : 'EGP'}
              </span>
              {selectedOffer.compareAtPrice && selectedOffer.compareAtPrice > selectedOffer.price && (
                <span className={`text-base line-through tabular-nums ${textMuted}`}>
                  {selectedOffer.compareAtPrice.toLocaleString('en-US')} {isAr ? 'ج.م' : 'EGP'}
                </span>
              )}
              {selectedOffer.badge && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[11px] font-bold">
                  {selectedOffer.badge}
                </span>
              )}
            </div>

            {page.benefits.length > 0 && (
              <ul className="space-y-2 pt-1">
                {page.benefits.map((benefit, idx) => (
                  <li key={`${benefit}-${idx}`} className="flex items-start gap-2 text-xs sm:text-sm font-semibold">
                    <span
                      style={{ backgroundColor: `${accent}1F`, color: isDark ? '#fff' : accent }}
                      className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                    >
                      <Check className="w-3 h-3" />
                    </span>
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={scrollToForm}
                style={{ backgroundColor: accent }}
                className="px-6 py-3.5 rounded-2xl text-white text-sm font-extrabold inline-flex items-center gap-2 shadow-lg hover:opacity-95 transition-opacity"
              >
                <ShoppingBag className="w-4 h-4" />
                {page.ctaText || (isAr ? 'اطلب الآن' : 'Order Now')}
              </button>
            </div>
          </div>

          <div className={embedded ? 'space-y-2.5' : 'md:col-span-6 space-y-2.5'}>
            <div className={`rounded-3xl border overflow-hidden ${embedded ? 'aspect-[16/10] max-h-[340px]' : 'aspect-square'} ${bgCard}`}>
              {activeImage ? (
                <SafeImage
                  src={activeImage}
                  alt={page.headline}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-sm font-bold opacity-50">
                  {isAr ? 'صورة المنتج' : 'Product Photo'}
                </div>
              )}
            </div>
            {galleryImages.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {galleryImages.slice(0, 5).map((img, i) => (
                  <button
                    key={`${img}-${i}`}
                    type="button"
                    onClick={() => setActiveImage(img)}
                    className={`w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 ${
                      activeImage === img ? 'border-[#2563EB]' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <SafeImage src={img} alt={`${page.headline} ${i + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* TRUST STRIP */}
        <section className={`rounded-2xl border p-4 grid gap-4 ${isMobilePreview ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-3'} ${bgCard}`}>
          {[
            { icon: Truck, title: isAr ? 'شحن سريع لـ 27 محافظة' : '27-Gov Fast Delivery', sub: isAr ? 'توصيل لباب البيت' : 'Doorstep shipping' },
            { icon: ShieldCheck, title: isAr ? 'معاينة قبل الاستلام' : 'Inspect Before Pay', sub: isAr ? 'اطمن على الأوردر الأول' : 'Check with courier' },
            { icon: MessageCircle, title: isAr ? 'دعم وتأكيد واتساب' : 'WhatsApp Support', sub: isAr ? 'متابعة لحظية لطلبك' : 'Live order updates' },
          ].map((item) => (
            <div key={item.title} className="flex items-center gap-3">
              <span
                style={{ backgroundColor: `${accent}18`, color: isDark ? '#fff' : accent }}
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              >
                <item.icon className="w-5 h-5" />
              </span>
              <div>
                <p className="text-xs font-extrabold">{item.title}</p>
                <p className={`text-[11px] ${textMuted}`}>{item.sub}</p>
              </div>
            </div>
          ))}
        </section>

        {/* ORDER FORM SECTION */}
        <section
          id={`lp-order-form-${page.id}`}
          className={`rounded-3xl border p-5 sm:p-8 scroll-mt-20 ${bgCard}`}
        >
          {confirmedOrder ? (
            <div className="text-center py-8 space-y-4">
              <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto" />
              <h2 className="text-2xl font-black">
                {isAr ? `تم استلام طلبك بنجاح! (#${confirmedOrder.orderCode})` : `Order Received! (#${confirmedOrder.orderCode})`}
              </h2>
              <p className={`text-sm ${textMuted}`}>
                {isAr
                  ? `الإجمالي شامل الشحن: ${confirmedOrder.total.toLocaleString('en-US')} ج.م — هنتواصل معاك قريب لتأكيد التوصيل.`
                  : `Total with shipping: ${confirmedOrder.total.toLocaleString('en-US')} EGP — we'll confirm shortly.`}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {waHref && (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noreferrer"
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4" />
                    {isAr ? 'تأكيد سريع على واتساب' : 'Confirm on WhatsApp'}
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setConfirmedOrder(null)}
                  className="px-4 py-2.5 rounded-xl border border-[#CBD5E1] text-xs font-bold"
                >
                  {isAr ? 'إرسال طلب آخر' : 'Place Another Order'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitOrder} className="space-y-5">
              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-black">
                  {isAr ? 'اختار عرضك وأكّد طلبك في ثواني' : 'Choose Your Offer & Order in Seconds'}
                </h2>
                <p className={`text-xs ${textMuted}`}>
                  {isAr
                    ? 'املأ بيانات التوصيل فقط وادفع عند الاستلام أو إنستاباي.'
                    : 'Enter delivery details below — pay Cash on Delivery or InstaPay.'}
                </p>
              </div>

              {/* Tiered Offer Picker */}
              <div className="grid grid-cols-1 gap-2.5">
                {offers.map((offer) => {
                  const active = offer.id === selectedOffer.id;
                  return (
                    <button
                      key={offer.id}
                      type="button"
                      onClick={() => setSelectedOfferId(offer.id)}
                      style={active ? { borderColor: accent, backgroundColor: `${accent}0E` } : undefined}
                      className={`p-3.5 rounded-2xl border-2 text-start flex items-center justify-between gap-3 transition-colors ${
                        active ? '' : isDark ? 'border-[#334155]' : 'border-[#E2E8F0] hover:border-[#94A3B8]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          style={active ? { backgroundColor: accent, borderColor: accent } : undefined}
                          className="w-5 h-5 rounded-full border-2 border-[#94A3B8] flex items-center justify-center shrink-0"
                        >
                          {active && <Check className="w-3 h-3 text-white" />}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold truncate">{offer.label}</p>
                          {offer.badge && (
                            <span className="inline-block mt-0.5 text-[11px] font-bold text-emerald-600">
                              {offer.badge}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-end shrink-0">
                        <p className="text-base font-black tabular-nums">
                          {offer.price.toLocaleString('en-US')} {isAr ? 'ج.م' : 'EGP'}
                        </p>
                        {offer.compareAtPrice && offer.compareAtPrice > offer.price && (
                          <p className={`text-[11px] line-through tabular-nums ${textMuted}`}>
                            {offer.compareAtPrice.toLocaleString('en-US')} {isAr ? 'ج.م' : 'EGP'}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className={`grid gap-3 ${isMobilePreview ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
                <label className="block space-y-1">
                  <span className="text-xs font-bold">{isAr ? 'الاسم بالكامل *' : 'Full Name *'}</span>
                  <input
                    required
                    value={custName}
                    onChange={(e) => setCustName(e.target.value)}
                    placeholder={isAr ? 'مثال: سارة أحمد' : 'Full name'}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                      isDark ? 'bg-[#0B1120] border-[#334155] text-white' : 'bg-white border-[#CBD5E1] text-[#0B1120]'
                    }`}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-bold">{isAr ? 'رقم الموبايل / واتساب *' : 'Phone / WhatsApp *'}</span>
                  <input
                    required
                    dir="ltr"
                    value={custPhone}
                    onChange={(e) => setCustPhone(e.target.value)}
                    placeholder="01012345678"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm text-start focus:outline-none ${
                      isDark ? 'bg-[#0B1120] border-[#334155] text-white' : 'bg-white border-[#CBD5E1] text-[#0B1120]'
                    }`}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-bold">{isAr ? 'المحافظة *' : 'Governorate *'}</span>
                  <select
                    value={custGov}
                    onChange={(e) => setCustGov(e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                      isDark ? 'bg-[#0B1120] border-[#334155] text-white' : 'bg-white border-[#CBD5E1] text-[#0B1120]'
                    }`}
                  >
                    {EGYPT_GOVERNORATES.map((g) => (
                      <option key={g.id} value={g.ar}>
                        {isAr ? g.ar : g.en}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-bold">{isAr ? 'طريقة الدفع' : 'Payment Method'}</span>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as OrderPaymentMethod)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                      isDark ? 'bg-[#0B1120] border-[#334155] text-white' : 'bg-white border-[#CBD5E1] text-[#0B1120]'
                    }`}
                  >
                    <option value="cod">{isAr ? 'الدفع عند الاستلام' : 'Cash on Delivery'}</option>
                    <option value="instapay">{isAr ? 'إنستاباي (InstaPay)' : 'InstaPay'}</option>
                    <option value="vodafone_cash">{isAr ? 'فودافون كاش' : 'Vodafone Cash'}</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-bold">{isAr ? 'العنوان بالتفصيل *' : 'Delivery Address *'}</span>
                <input
                  required
                  value={custAddress}
                  onChange={(e) => setCustAddress(e.target.value)}
                  placeholder={isAr ? 'الشارع، رقم العمارة، الدور، أقرب معلم' : 'Street, building, floor, landmark'}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                    isDark ? 'bg-[#0B1120] border-[#334155] text-white' : 'bg-white border-[#CBD5E1] text-[#0B1120]'
                  }`}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-bold">{isAr ? 'ملاحظات إضافية (اختياري - مقاس/لون)' : 'Notes (optional - size/color)'}</span>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={isAr ? 'مثال: اللون الأسود، التوصيل بعد الساعة 5' : 'e.g. Black, deliver after 5pm'}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                    isDark ? 'bg-[#0B1120] border-[#334155] text-white' : 'bg-white border-[#CBD5E1] text-[#0B1120]'
                  }`}
                />
              </label>

              {/* Live Order Total Summary */}
              <div className={`rounded-2xl p-4 border space-y-1.5 text-xs ${isDark ? 'bg-[#0B1120] border-[#334155]' : 'bg-[#F8FAFC] border-[#E2E8F0]'}`}>
                <div className="flex justify-between">
                  <span className={textMuted}>{selectedOffer.label}</span>
                  <span className="font-bold tabular-nums">{selectedOffer.price.toLocaleString('en-US')} ج.م</span>
                </div>
                <div className="flex justify-between">
                  <span className={textMuted}>{isAr ? `الشحن (${custGov})` : 'Shipping'}</span>
                  <span className="font-bold tabular-nums">
                    {shippingCost === 0 ? (isAr ? 'مجاني' : 'Free') : `${shippingCost} ج.م`}
                  </span>
                </div>
                <div className="border-t border-dashed border-[#CBD5E1]/60 pt-2 flex justify-between text-base font-black">
                  <span>{isAr ? 'الإجمالي المطلوب' : 'Total'}</span>
                  <span className="tabular-nums" style={{ color: isDark ? '#fff' : accent }}>
                    {grandTotal.toLocaleString('en-US')} {isAr ? 'ج.م' : 'EGP'}
                  </span>
                </div>
              </div>

              {orderError && <p className="text-xs font-bold text-rose-500">{orderError}</p>}

              <button
                type="submit"
                disabled={submitting || embedded}
                style={{ backgroundColor: accent }}
                className="w-full py-3.5 rounded-2xl text-white text-sm font-black inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-75 transition-opacity"
              >
                {submitting
                  ? isAr ? 'جاري تسجيل طلبك...' : 'Placing order...'
                  : embedded
                    ? isAr ? `${page.ctaText || 'اطلب الآن'} (معاينة)` : `${page.ctaText || 'Order Now'} (Preview)`
                    : page.ctaText || (isAr ? 'تأكيد الطلب الآن' : 'Confirm Order Now')}
                {!submitting && <ArrowRight className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} />}
              </button>
            </form>
          )}
        </section>

        {/* REVIEWS */}
        {page.showReviews && page.reviews.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-black text-center">{isAr ? 'آراء عملائنا' : 'Customer Reviews'}</h2>
            <div className={`grid gap-4 ${isMobilePreview ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
              {page.reviews.map((rev) => (
                <div key={rev.id} className={`rounded-2xl border p-4 space-y-2 ${bgCard}`}>
                  <div className="flex items-center gap-1 text-amber-400">
                    {Array.from({ length: Math.max(1, Math.min(5, rev.rating)) }).map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed">{rev.comment}</p>
                  <p className={`text-xs font-bold ${textMuted}`}>{rev.author}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* GUARANTEE */}
        {page.showGuarantee && page.guaranteeText && (
          <section className={`rounded-2xl border p-5 flex items-center gap-4 ${bgCard}`}>
            <ShieldCheck className="w-10 h-10 text-emerald-500 shrink-0" />
            <div className="space-y-0.5">
              <p className="text-sm font-extrabold">{isAr ? 'ضمان الثقة والاستبدال' : 'Buyer Protection Guarantee'}</p>
              <p className={`text-xs leading-relaxed ${textMuted}`}>{page.guaranteeText}</p>
            </div>
          </section>
        )}

        {/* FAQs */}
        {page.faqs.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-xl font-black text-center">{isAr ? 'أسئلة شائعة' : 'FAQ'}</h2>
            <div className="space-y-2 max-w-3xl mx-auto">
              {page.faqs.map((faq) => {
                const open = openFaqId === faq.id;
                return (
                  <div key={faq.id} className={`rounded-2xl border overflow-hidden ${bgCard}`}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(open ? null : faq.id)}
                      className="w-full px-4 py-3.5 text-start flex items-center justify-between gap-3 text-sm font-extrabold"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
                    </button>
                    {open && (
                      <p className={`px-4 pb-4 text-xs sm:text-sm leading-relaxed ${textMuted}`}>{faq.a}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {/* Sticky Mobile CTA */}
      {!embedded && page.showStickyMobileCta && !confirmedOrder && (
        <div
          className={`fixed bottom-0 inset-x-0 z-30 p-3 border-t sm:hidden backdrop-blur-md ${
            isDark ? 'bg-[#090D16]/95 border-[#1E293B]' : 'bg-white/95 border-[#E2E8F0]'
          }`}
        >
          <button
            type="button"
            onClick={scrollToForm}
            style={{ backgroundColor: accent }}
            className="w-full py-3 rounded-xl text-white text-sm font-extrabold inline-flex items-center justify-center gap-2"
          >
            <ShoppingBag className="w-4 h-4" />
            {page.ctaText || (isAr ? 'اطلب الآن' : 'Order Now')} · {selectedOffer.price.toLocaleString('en-US')} ج.م
          </button>
        </div>
      )}
    </div>
  );
}
