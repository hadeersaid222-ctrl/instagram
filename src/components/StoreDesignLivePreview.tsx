import { useMemo, useState } from 'react';
import {
  ChevronDown,
  Home,
  LayoutGrid,
  Menu,
  MessageCircle,
  Search,
  ShoppingBag,
  User,
} from 'lucide-react';
import type { AppLanguage, StoreDesignConfig, StoreProject } from '../types/store';
import {
  deriveBrandColorTokens,
  getFontFamilyCss,
  getHeadingFontFamilyCss,
  getRadiusPx,
  sanitizeCustomCss,
  STORE_MOOD_OPTIONS,
} from '../utils/storeDesign';

interface StoreDesignLivePreviewProps {
  project: StoreProject;
  design: StoreDesignConfig;
  announcementText: string;
  viewport: 'mobile' | 'desktop';
  lang: AppLanguage;
}

export function StoreDesignLivePreview({
  project,
  design,
  announcementText,
  viewport,
  lang,
}: StoreDesignLivePreviewProps) {
  const isAr = lang === 'ar';
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const tokens = useMemo(() => deriveBrandColorTokens(design.primaryColor), [design.primaryColor]);
  const mood = useMemo(
    () => STORE_MOOD_OPTIONS.find((m) => m.id === design.storeMood) || STORE_MOOD_OPTIONS[0],
    [design.storeMood]
  );

  const isDarkMood = Boolean(mood.isDark);
  const bodyFont = getFontFamilyCss(design.bodyFont);
  const headingFont = getHeadingFontFamilyCss(design.headingFont, design.bodyFont);
  const radiusPx = getRadiusPx(design.radiusPreset);
  const btnRadiusPx = design.buttonShape === 'pill' ? 9999 : radiusPx;
  const pageBgColor = isDarkMood
    ? mood.bgHint
    : design.pageBg === 'brand_tint'
      ? tokens.tint
      : design.storeMood !== 'default'
        ? mood.bgHint
        : '#FFFFFF';
  const textColor = isDarkMood ? '#F8FAFC' : '#0B1120';
  const mutedText = isDarkMood ? '#CBD5E1' : '#64748B';
  const surfaceBg = isDarkMood ? '#1E293B' : '#FFFFFF';
  const borderCol = isDarkMood ? '#334155' : '#E2E8F0';

  const headerBg =
    design.headerTone === 'dark'
      ? '#0B1120'
      : design.headerTone === 'brand'
        ? tokens.primary
        : isDarkMood
          ? '#0F172A'
          : '#FFFFFF';
  const headerFg =
    design.headerTone === 'dark'
      ? '#FFFFFF'
      : design.headerTone === 'brand'
        ? tokens.buttonText
        : textColor;

  const footerBg =
    design.footerTone === 'dark'
      ? '#0B1120'
      : design.footerTone === 'brand'
        ? tokens.primary
        : isDarkMood
          ? '#0F172A'
          : '#F1F5F9';
  const footerFg =
    design.footerTone === 'dark'
      ? '#FFFFFF'
      : design.footerTone === 'brand'
        ? tokens.buttonText
        : textColor;
  const footerMuted =
    design.footerTone === 'light' && !isDarkMood ? '#64748B' : 'rgba(255,255,255,0.72)';

  const brandName = project.analysis.brandName || 'متجري';
  const heroImage =
    project.pages.heroImage || project.products[0]?.images[0] || '';
  const sampleProducts = project.products.slice(0, 2);
  const categories = (project.analysis.productCategories || []).slice(0, 4);
  const safeCss = useMemo(() => sanitizeCustomCss(design.customCss || ''), [design.customCss]);

  const badgeStyles =
    design.badgeStyle === 'filled'
      ? { backgroundColor: tokens.primary, color: tokens.buttonText }
      : design.badgeStyle === 'outlined'
        ? { border: `1.5px solid ${tokens.primary}`, color: tokens.primary, backgroundColor: '#FFFFFF' }
        : { backgroundColor: tokens.tint, color: tokens.primary };

  const renderLogo = () => (
    <div className="flex items-center gap-1.5 min-w-0 shrink-0">
      {design.logoMode !== 'name_only' && (
        <span
          className="w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-black shrink-0"
          style={{
            backgroundColor: design.headerTone === 'brand' ? 'rgba(255,255,255,0.22)' : tokens.primary,
            color: design.headerTone === 'brand' ? tokens.buttonText : tokens.buttonText,
            borderRadius: `${Math.min(radiusPx, 8)}px`,
          }}
        >
          {(project.analysis.logoText || brandName).slice(0, 1)}
        </span>
      )}
      {design.logoMode !== 'logo_only' && (
        <span
          dir="auto"
          className="text-xs font-extrabold truncate max-w-[110px]"
          style={{ fontFamily: headingFont }}
        >
          {brandName}
        </span>
      )}
    </div>
  );

  const renderSectionTitle = (title: string) => {
    const common = { fontFamily: headingFont, color: textColor };
    if (design.sectionHeadingStyle === 'centered') {
      return (
        <h3 className="text-sm font-extrabold text-center" style={common}>
          {title}
        </h3>
      );
    }
    if (design.sectionHeadingStyle === 'lined') {
      return (
        <div className="flex items-center gap-2">
          <span className="flex-1 h-px" style={{ backgroundColor: borderCol }} />
          <h3 className="text-xs font-extrabold shrink-0" style={common}>
            {title}
          </h3>
          <span className="flex-1 h-px" style={{ backgroundColor: borderCol }} />
        </div>
      );
    }
    if (design.sectionHeadingStyle === 'accent_bar') {
      return (
        <div className="flex items-center gap-2">
          <span className="w-1 h-4 rounded-full shrink-0" style={{ backgroundColor: tokens.primary }} />
          <h3 className="text-sm font-extrabold" style={common}>
            {title}
          </h3>
        </div>
      );
    }
    if (design.sectionHeadingStyle === 'large_simple') {
      return (
        <h3 className="text-base font-black text-center" style={common}>
          {title}
        </h3>
      );
    }
    return (
      <h3 className="text-sm font-extrabold text-start" style={common}>
        {title}
      </h3>
    );
  };

  const faqItems =
    (project.pages.faq || []).length > 0
      ? project.pages.faq.slice(0, 3)
      : [
          {
            id: 'f1',
            question: isAr ? 'كيف أطلب؟' : 'How do I order?',
            answer: isAr ? 'اختار المنتج وأضفه للسلة ثم اكتب بياناتك.' : 'Pick a product, add to cart, and checkout.',
          },
          {
            id: 'f2',
            question: isAr ? 'متى يصل طلبي؟' : 'When will it arrive?',
            answer: isAr ? 'خلال 2 إلى 4 أيام عمل لجميع المحافظات.' : 'Within 2-4 business days.',
          },
        ];

  return (
    <div
      className={`mx-auto transition-all duration-300 border shadow-sm overflow-hidden flex flex-col relative ${
        viewport === 'mobile'
          ? 'w-full max-w-[330px] rounded-[24px] border-[#CBD5E1]'
          : 'w-full rounded-2xl border-[#CBD5E1]'
      }`}
      data-preview-scope="store-design"
      style={{
        backgroundColor: pageBgColor,
        color: textColor,
        fontFamily: bodyFont,
      }}
    >
      {safeCss && <style>{`[data-preview-scope="store-design"] { }\n${safeCss}`}</style>}

      {/* Announcement Bar */}
      {design.showAnnouncement && announcementText.trim() && (
        <div
          className="px-3 py-1.5 text-[10px] font-bold text-center truncate"
          style={{ backgroundColor: tokens.primary, color: tokens.buttonText }}
        >
          {announcementText}
        </div>
      )}

      {/* Header */}
      <header
        className={`z-10 ${
          design.headerLayout === 'floating_pill'
            ? 'mx-2.5 mt-2.5 rounded-full border shadow-sm px-3 py-2'
            : design.headerLayout === 'overlay'
              ? 'px-3 py-2.5 relative'
              : 'px-3 py-2.5 border-b'
        }`}
        style={{
          backgroundColor:
            design.headerLayout === 'overlay' ? 'rgba(11,17,32,0.55)' : headerBg,
          color: design.headerLayout === 'overlay' ? '#FFFFFF' : headerFg,
          borderColor: borderCol,
        }}
      >
        <div className="flex items-center justify-between gap-2">
          {design.headerLayout === 'centered' ? (
            <>
              <Menu className="w-4 h-4 shrink-0 opacity-80" />
              {renderLogo()}
              <div className="flex items-center gap-2 shrink-0">
                <Search className="w-3.5 h-3.5 opacity-80" />
                <ShoppingBag className="w-3.5 h-3.5 opacity-80" />
              </div>
            </>
          ) : design.headerLayout === 'search_first' ? (
            <>
              {renderLogo()}
              <div className="flex-1 h-6 rounded-full bg-black/5 px-2 flex items-center gap-1 text-[10px] opacity-75">
                <Search className="w-3 h-3" />
                <span className="truncate">{isAr ? 'ابحث...' : 'Search...'}</span>
              </div>
              <ShoppingBag className="w-3.5 h-3.5 shrink-0 opacity-80" />
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 min-w-0">
                <Menu className="w-4 h-4 shrink-0 opacity-80" />
                {renderLogo()}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {design.headerLayout !== 'minimal' && <Search className="w-3.5 h-3.5 opacity-80" />}
                <ShoppingBag className="w-3.5 h-3.5 opacity-80" />
              </div>
            </>
          )}
        </div>

        {/* Category Row / Circles */}
        {design.headerLayout === 'category_row' && categories.length > 0 && (
          <div className="flex items-center gap-1.5 mt-2 overflow-x-auto pb-0.5">
            {categories.map((cat, idx) => (
              <span
                key={cat}
                className="px-2.5 py-0.5 text-[10px] font-bold rounded-full shrink-0 border"
                style={
                  idx === 0
                    ? { backgroundColor: tokens.primary, color: tokens.buttonText, borderColor: tokens.primary }
                    : { borderColor: borderCol, opacity: 0.85 }
                }
              >
                {cat}
              </span>
            ))}
          </div>
        )}
        {design.headerLayout === 'category_circles' && categories.length > 0 && (
          <div className="flex items-center justify-center gap-3 mt-2.5 overflow-x-auto pb-0.5">
            {categories.slice(0, 4).map((cat) => (
              <div key={cat} className="flex flex-col items-center gap-1 shrink-0">
                <span
                  className="w-8 h-8 rounded-full border-2 flex items-center justify-center text-[10px] font-black"
                  style={{ borderColor: tokens.primary, backgroundColor: tokens.tint, color: tokens.primary }}
                >
                  {cat.slice(0, 1)}
                </span>
                <span className="text-[9px] font-semibold opacity-80 truncate max-w-[48px]">{cat}</span>
              </div>
            ))}
          </div>
        )}
      </header>

      {/* Main Content */}
      <div className="p-3.5 space-y-5 flex-1">
        {/* Hero Cover */}
        <section
          className="overflow-hidden border"
          style={{
            borderRadius: `${radiusPx}px`,
            borderColor: borderCol,
            backgroundColor:
              design.coverStyle === 'brand_card'
                ? tokens.primary
                : design.coverStyle === 'soft_card'
                  ? tokens.tint
                  : '#0B1120',
          }}
        >
          {design.coverStyle === 'text_on_image' ? (
            <div className="relative h-44 flex items-end p-4">
              {heroImage && (
                <img src={heroImage} alt="" className="absolute inset-0 w-full h-full object-cover opacity-80" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
              <div className="relative z-10 text-white space-y-1.5">
                <h2 className="text-base font-black leading-tight" style={{ fontFamily: headingFont }}>
                  {isAr ? `أهلاً بك في ${brandName}` : `Welcome to ${brandName}`}
                </h2>
                <p className="text-[11px] opacity-90 line-clamp-2">
                  {project.pages.heroSubheadline || (isAr ? 'منتجات مختارة بعناية وتوصيل لكل المحافظات' : 'Curated products delivered nationwide')}
                </p>
                <span
                  className="inline-flex px-3.5 py-1.5 text-[10px] font-extrabold mt-1"
                  style={{
                    backgroundColor: '#FFFFFF',
                    color: '#0B1120',
                    borderRadius: `${btnRadiusPx}px`,
                  }}
                >
                  {isAr ? 'تسوق الآن' : 'Shop Now'}
                </span>
              </div>
            </div>
          ) : (
            <div className="p-3 space-y-3 text-center">
              {heroImage && (
                <div className="overflow-hidden aspect-[16/10]" style={{ borderRadius: `${Math.max(4, radiusPx - 4)}px` }}>
                  <img src={heroImage} alt="" className="w-full h-full object-cover" />
                </div>
              )}
              <div className="space-y-1.5 pb-1">
                <h2
                  className="text-base font-black leading-tight"
                  style={{
                    fontFamily: headingFont,
                    color: design.coverStyle === 'brand_card' ? tokens.buttonText : '#0B1120',
                  }}
                >
                  {isAr ? `أهلاً بك في ${brandName}` : `Welcome to ${brandName}`}
                </h2>
                <p
                  className="text-[11px] opacity-85 line-clamp-2"
                  style={{
                    color: design.coverStyle === 'brand_card' ? tokens.buttonText : '#475569',
                  }}
                >
                  {isAr ? 'منتجات مختارة بعناية' : 'Carefully curated products'}
                </p>
                <span
                  className="inline-flex px-4 py-1.5 text-[11px] font-extrabold mt-1"
                  style={{
                    backgroundColor: design.coverStyle === 'brand_card' ? '#FFFFFF' : tokens.primary,
                    color: design.coverStyle === 'brand_card' ? '#0B1120' : tokens.buttonText,
                    borderRadius: `${btnRadiusPx}px`,
                  }}
                >
                  {isAr ? 'تسوق الآن' : 'Shop Now'}
                </span>
              </div>
            </div>
          )}
        </section>

        {/* Featured Products */}
        <section className="space-y-3">
          {renderSectionTitle(isAr ? 'أحدث المنتجات' : 'Latest Products')}
          <div
            className={`grid gap-2.5 ${
              design.cardStyle === 'horizontal'
                ? 'grid-cols-1'
                : 'grid-cols-2'
            }`}
          >
            {sampleProducts.map((prod) => (
              <div
                key={prod.id}
                className={`overflow-hidden ${
                  design.cardStyle === 'horizontal' ? 'flex items-center gap-2.5 p-2' : ''
                } ${
                  design.cardStyle === 'bordered' || design.cardStyle === 'horizontal' || design.cardStyle === 'with_variants' || design.cardStyle === 'with_qty' || design.cardStyle === 'with_brand'
                    ? 'border'
                    : design.cardStyle === 'soft'
                      ? 'shadow-sm'
                      : ''
                }`}
                style={{
                  borderRadius: `${radiusPx}px`,
                  borderColor: borderCol,
                  backgroundColor:
                    design.cardStyle === 'minimal'
                      ? 'transparent'
                      : design.cardStyle === 'soft'
                        ? isDarkMood ? '#1E293B' : '#F8FAFC'
                        : surfaceBg,
                }}
              >
                <div
                  className={`relative overflow-hidden bg-[#E2E8F0] shrink-0 ${
                    design.cardStyle === 'horizontal'
                      ? 'w-16 h-16'
                      : design.imageRatio === 'portrait_3_4'
                        ? 'aspect-[3/4] w-full'
                        : 'aspect-square w-full'
                  }`}
                  style={
                    design.cardStyle === 'horizontal'
                      ? { borderRadius: `${Math.max(4, radiusPx - 4)}px` }
                      : undefined
                  }
                >
                  {prod.images[0] && (
                    <img src={prod.images[0]} alt="" className="w-full h-full object-cover" />
                  )}
                  <span
                    className="absolute top-1.5 start-1.5 px-1.5 py-0.5 text-[8px] font-extrabold rounded-full"
                    style={badgeStyles}
                  >
                    {isAr ? 'خصم' : 'Sale'}
                  </span>
                  {design.cardStyle === 'overlay_card' && (
                    <div
                      className="absolute inset-x-1.5 bottom-1.5 px-2 py-1.5 bg-white/95 text-[#0B1120] flex items-center justify-between gap-1"
                      style={{ borderRadius: `${Math.max(4, radiusPx - 4)}px` }}
                    >
                      <span dir="auto" className="text-[10px] font-bold truncate">{prod.name}</span>
                      <span className="text-[10px] font-black shrink-0" style={{ color: tokens.primary }}>
                        {prod.price || 450}
                      </span>
                    </div>
                  )}
                </div>

                {design.cardStyle !== 'overlay_card' && (
                  <div className={design.cardStyle === 'horizontal' ? 'flex-1 min-w-0 space-y-1' : 'p-2 space-y-1'}>
                    {design.cardStyle === 'with_brand' && (
                      <p dir="auto" className="text-[8px] font-bold uppercase opacity-60">{brandName}</p>
                    )}
                    <p dir="auto" className="text-[10px] font-extrabold line-clamp-1">{prod.name}</p>
                    {design.cardStyle === 'with_variants' && (
                      <div className="flex gap-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#0B1120] border border-white shadow-sm" />
                        <span className="w-2.5 h-2.5 rounded-full bg-[#C2410C] border border-white shadow-sm" />
                        <span className="w-2.5 h-2.5 rounded-full bg-[#047857] border border-white shadow-sm" />
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-black" style={{ color: isDarkMood ? '#F8FAFC' : tokens.primary }}>
                        {prod.price ? `${prod.price} ${isAr ? 'ج.م' : project.currency}` : isAr ? 'حسب الطلب' : 'On request'}
                      </span>
                      {design.cardStyle === 'with_qty' && (
                        <span
                          className="text-[9px] font-bold px-1.5 py-0.5 border"
                          style={{ borderRadius: `${Math.min(btnRadiusPx, 8)}px`, borderColor: borderCol }}
                        >
                          + 1 -
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* How to order strip */}
        <section className="space-y-2.5">
          {renderSectionTitle(isAr ? 'كيف تطلب' : 'How to Order')}
          <div className={`grid gap-2 ${viewport === 'desktop' ? 'grid-cols-3' : 'grid-cols-1'}`}>
            {[
              { n: '1', t: isAr ? 'اختار منتجك' : 'Pick Product', d: isAr ? 'أضفه للسلة بسهولة' : 'Add to bag' },
              { n: '2', t: isAr ? 'اكتب بياناتك' : 'Enter Details', d: isAr ? 'الاسم والموبايل والعنوان' : 'Name & address' },
              { n: '3', t: isAr ? 'استلم طلبك' : 'Fast Delivery', d: isAr ? 'دفع عند الاستلام' : 'Cash on delivery' },
            ].map((s) => (
              <div
                key={s.n}
                className="p-2.5 border text-center space-y-1"
                style={{
                  borderRadius: `${radiusPx}px`,
                  borderColor: borderCol,
                  backgroundColor: isDarkMood ? '#1E293B' : '#F8FAFC',
                }}
              >
                <span
                  className="w-5 h-5 rounded-full mx-auto flex items-center justify-center text-[10px] font-black"
                  style={{ backgroundColor: tokens.primary, color: tokens.buttonText }}
                >
                  {s.n}
                </span>
                <p className="text-[11px] font-extrabold">{s.t}</p>
                <p className="text-[9px]" style={{ color: mutedText }}>{s.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="space-y-2">
          {renderSectionTitle(isAr ? 'أسئلة شائعة' : 'FAQ')}
          <div className="space-y-1.5">
            {faqItems.map((f, idx) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full p-2.5 border text-start"
                style={{
                  borderRadius: `${Math.min(radiusPx, 12)}px`,
                  borderColor: borderCol,
                  backgroundColor: surfaceBg,
                }}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                  <span>{f.question}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 shrink-0 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`}
                  />
                </div>
                {openFaq === idx && (
                  <p className="text-[10px] mt-1.5 leading-relaxed" style={{ color: mutedText }}>
                    {f.answer}
                  </p>
                )}
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Footer */}
      <footer
        className="px-4 py-4 space-y-3 border-t"
        style={{ backgroundColor: footerBg, color: footerFg, borderColor: borderCol }}
      >
        {design.footerLayout === 'big_name' ? (
          <div className="text-center space-y-1">
            <p className="text-2xl font-black tracking-tight" style={{ fontFamily: headingFont }}>
              {brandName}
            </p>
            <p className="text-[10px]" style={{ color: footerMuted }}>
              {isAr ? 'كل الحقوق محفوظة' : 'All rights reserved'}
            </p>
          </div>
        ) : design.footerLayout === 'single_line' ? (
          <div className="flex items-center justify-between gap-2 text-[10px]">
            <span className="font-extrabold">{brandName}</span>
            <span style={{ color: footerMuted }}>{isAr ? 'الشحن • الاستبدال • تواصل معنا' : 'Shipping • Returns'}</span>
          </div>
        ) : design.footerLayout === 'centered' ? (
          <div className="text-center space-y-1.5">
            <p className="text-xs font-extrabold" style={{ fontFamily: headingFont }}>{brandName}</p>
            <div className="flex justify-center gap-3 text-[10px]" style={{ color: footerMuted }}>
              <span>{isAr ? 'المنتجات' : 'Shop'}</span>
              <span>{isAr ? 'الشحن' : 'Shipping'}</span>
              <span>{isAr ? 'واتساب' : 'WhatsApp'}</span>
            </div>
          </div>
        ) : design.footerLayout === 'shop_card' ? (
          <div
            className="p-3 border rounded-xl flex items-center justify-between gap-2"
            style={{ borderColor: design.footerTone === 'light' ? '#CBD5E1' : 'rgba(255,255,255,0.2)' }}
          >
            <div>
              <p className="text-xs font-extrabold">{brandName}</p>
              <p className="text-[10px]" style={{ color: footerMuted }}>{project.pages.location || 'مصر'}</p>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[9px] font-bold bg-emerald-500 text-white">
              {isAr ? 'واتساب' : 'WhatsApp'}
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 text-[10px]">
            <div className="space-y-1">
              <p className="font-extrabold">{isAr ? 'تسوق بسرعة' : 'Shop'}</p>
              <p style={{ color: footerMuted }}>{isAr ? 'كل المنتجات' : 'All products'}</p>
              <p style={{ color: footerMuted }}>{isAr ? 'سلة التسوق' : 'Cart'}</p>
            </div>
            <div className="space-y-1">
              <p className="font-extrabold">{isAr ? 'خدمة العملاء' : 'Support'}</p>
              <p style={{ color: footerMuted }}>{isAr ? 'سياسة الشحن' : 'Shipping policy'}</p>
              <p style={{ color: footerMuted }}>{isAr ? 'الاستبدال والاسترجاع' : 'Returns'}</p>
            </div>
          </div>
        )}
      </footer>

      {/* Floating WhatsApp Button */}
      {design.showFloatingWhatsapp && (
        <span
          className="absolute bottom-14 end-3 w-8 h-8 rounded-full bg-emerald-500 text-white shadow-md flex items-center justify-center"
          title="WhatsApp"
        >
          <MessageCircle className="w-4 h-4" />
        </span>
      )}

      {/* Mobile Bottom Nav */}
      {viewport === 'mobile' && (
        <nav
          className={`flex items-center justify-around py-2 text-[9px] font-bold ${
            design.bottomNavStyle === 'floating'
              ? 'mx-3 mb-2.5 rounded-full border shadow-md'
              : 'border-t'
          }`}
          style={{
            backgroundColor: surfaceBg,
            borderColor: borderCol,
            color: mutedText,
          }}
        >
          <span className="flex flex-col items-center gap-0.5" style={{ color: tokens.primary }}>
            <Home className="w-3.5 h-3.5" />
            {isAr ? 'الرئيسية' : 'Home'}
          </span>
          <span className="flex flex-col items-center gap-0.5">
            <LayoutGrid className="w-3.5 h-3.5" />
            {isAr ? 'الأقسام' : 'Catalog'}
          </span>
          <span className="flex flex-col items-center gap-0.5">
            <ShoppingBag className="w-3.5 h-3.5" />
            {isAr ? 'السلة' : 'Cart'}
          </span>
          <span className="flex flex-col items-center gap-0.5">
            <User className="w-3.5 h-3.5" />
            {isAr ? 'حسابي' : 'Account'}
          </span>
        </nav>
      )}
    </div>
  );
}
