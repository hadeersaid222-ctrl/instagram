import {
  ChevronDown,
  Clock,
  Image as ImageIcon,
  Instagram,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import type { StorefrontSection, StoreProject } from '../types/store';
import { SafeImage } from './SafeImage';

interface SectionMiniPreviewProps {
  section: StorefrontSection;
  project: StoreProject;
  brandColor: string;
}

export function SectionMiniPreview({
  section,
  project,
  brandColor,
}: SectionMiniPreviewProps) {
  const categories = (project.analysis?.productCategories || []).filter(Boolean);
  const products = project.products || [];
  const heroImg = section.imageUrl || project.pages?.heroImage || products[0]?.images?.[0] || '';

  const bgClass =
    section.bgTone === 'dark'
      ? 'bg-[#0F172A] text-white'
      : section.bgTone === 'brand'
        ? 'text-white'
        : section.bgTone === 'soft'
          ? 'bg-[#F8FAFC] text-[#0B1120]'
          : section.bgTone === 'brand_tint'
            ? 'bg-[#ECFDF5] text-[#0B1120]'
            : 'bg-white text-[#0B1120]';

  const bgStyle =
    section.bgTone === 'brand' ? { backgroundColor: brandColor } : undefined;

  const EmptyStateBox = () => (
    <div className="bg-white rounded-xl border border-[#E2E8F0] px-6 py-4 flex flex-col items-center justify-center gap-1.5 shadow-2xs max-w-[260px] w-full mx-auto">
      <div className="grid grid-cols-4 gap-1.5 w-24">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-5 rounded bg-[#E2EFEA] border border-[#CFE3DC]" />
        ))}
        {[0, 1, 2, 3].map((i) => (
          <div key={`b-${i}`} className="h-1.5 rounded-full bg-[#CBD5E1]/70" />
        ))}
      </div>
      <span className="text-[10px] font-semibold text-[#64748B] mt-1">
        لا يظهر في المتجر لأنه فارغ الآن
      </span>
    </div>
  );

  if (section.type === 'hero_slides') {
    return (
      <div
        className="w-full max-w-[280px] h-[112px] rounded-xl overflow-hidden relative shadow-sm mx-auto bg-[#1E293B]"
      >
        {heroImg ? (
          <SafeImage
            src={heroImg}
            alt={section.title}
            className="w-full h-full object-cover opacity-85"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-white/40">
            <ImageIcon className="w-8 h-8" />
          </div>
        )}
        <div
          className={`absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-3 flex flex-col justify-end ${
            section.align === 'center' ? 'items-center text-center' : 'items-start text-start'
          }`}
        >
          <p dir="auto" className="text-[11px] font-black text-white leading-tight line-clamp-1">
            {section.badgeText || project.analysis.brandName}
          </p>
          {section.ctaText && (
            <span
              className="mt-1 px-2.5 py-0.5 rounded-full text-[9px] font-extrabold text-white"
              style={{ backgroundColor: brandColor }}
            >
              {section.ctaText}
            </span>
          )}
        </div>
      </div>
    );
  }

  if (section.type === 'categories') {
    if (categories.length === 0) return <EmptyStateBox />;
    return (
      <div
        className={`w-full max-w-[300px] rounded-xl border border-[#E2E8F0] p-3 mx-auto ${bgClass}`}
        style={bgStyle}
      >
        <p
          className={`text-[10.5px] font-extrabold mb-2 ${
            section.align === 'center' ? 'text-center' : 'text-start'
          }`}
        >
          {section.title}
        </p>
        <div className="grid grid-cols-4 gap-1.5">
          {categories.slice(0, 4).map((cat) => (
            <div key={cat} className="flex flex-col items-center gap-1">
              <div
                className={`w-full h-9 border border-[#E2E8F0] bg-[#F1F5F9] flex items-center justify-center ${
                  section.layoutVariant === 'circles' ? 'rounded-full w-9 mx-auto' : 'rounded-lg'
                }`}
              >
                <Sparkles className="w-3 h-3 text-[#64748B]" />
              </div>
              <span className="text-[8.5px] font-bold truncate max-w-full">{cat}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section.type === 'products_auto') {
    if (products.length === 0) return <EmptyStateBox />;
    return (
      <div
        className={`w-full max-w-[300px] rounded-xl border border-[#E2E8F0] p-3 mx-auto ${bgClass}`}
        style={bgStyle}
      >
        <p
          className={`text-[10.5px] font-extrabold mb-2 ${
            section.align === 'center' ? 'text-center' : 'text-start'
          }`}
        >
          {section.title}
        </p>
        <div className="grid grid-cols-4 gap-1.5">
          {products.slice(0, 4).map((p) => (
            <div key={p.id} className="space-y-1">
              <div className="w-full h-11 rounded-lg overflow-hidden bg-[#F1F5F9] border border-[#E2E8F0]">
                {p.images?.[0] ? (
                  <SafeImage src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#94A3B8]">
                    <ImageIcon className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
              <p className="text-[8px] font-bold truncate">{p.name}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section.type === 'how_to_order') {
    const steps = section.steps || [];
    return (
      <div
        className={`w-full max-w-[290px] rounded-xl border border-[#E2E8F0] p-3 mx-auto ${bgClass}`}
        style={bgStyle}
      >
        <p className="text-[11px] font-black text-center mb-2">{section.title}</p>
        <div className="grid grid-cols-3 gap-1.5">
          {steps.slice(0, 3).map((s, idx) => (
            <div
              key={s.id}
              className="bg-white/95 rounded-lg border border-[#E2E8F0] p-2 text-center space-y-0.5 text-[#0B1120]"
            >
              <span
                className="w-4 h-4 rounded-full text-[8.5px] font-black text-white inline-flex items-center justify-center"
                style={{ backgroundColor: brandColor }}
              >
                {idx + 1}
              </span>
              <p className="text-[8.5px] font-extrabold line-clamp-1">{s.title}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section.type === 'faq') {
    const faqs = section.faqs || [];
    return (
      <div
        className={`w-full max-w-[290px] rounded-xl border border-[#E2E8F0] p-3 mx-auto space-y-1.5 ${bgClass}`}
        style={bgStyle}
      >
        <p className="text-[11px] font-black text-center">{section.title}</p>
        {faqs.slice(0, 2).map((f, idx) => (
          <div
            key={f.id}
            className="bg-white rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-[#0B1120]"
          >
            <div className="flex items-center justify-between gap-1">
              <span dir="auto" className="text-[9px] font-extrabold truncate">{f.question}</span>
              <ChevronDown className="w-2.5 h-2.5 text-[#64748B] shrink-0" />
            </div>
            {idx === 0 && (
              <p dir="auto" className="text-[7.5px] text-[#64748B] line-clamp-1 mt-0.5">{f.answer}</p>
            )}
          </div>
        ))}
      </div>
    );
  }

  if (section.type === 'trust_badges') {
    return (
      <div
        className={`w-full max-w-[300px] rounded-xl border border-[#E2E8F0] p-3 mx-auto ${bgClass}`}
        style={bgStyle}
      >
        <div className="grid grid-cols-4 gap-1.5">
          {(section.trustItems || []).slice(0, 4).map((t) => (
            <div key={t.id} className="bg-white/90 rounded-lg border border-[#E2E8F0] p-1.5 text-center text-[#0B1120]">
              <ShieldCheck className="w-3.5 h-3.5 mx-auto mb-0.5" style={{ color: brandColor }} />
              <p className="text-[8px] font-bold line-clamp-1">{t.title}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section.type === 'promo_banner' || section.type === 'countdown_offer') {
    return (
      <div
        className={`w-full max-w-[300px] rounded-xl p-4 mx-auto text-center space-y-1 shadow-xs ${bgClass}`}
        style={bgStyle}
      >
        {section.badgeText && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/20 text-[8.5px] font-bold">
            {section.type === 'countdown_offer' && <Clock className="w-2.5 h-2.5" />}
            {section.badgeText}
          </span>
        )}
        <p className="text-xs font-black line-clamp-1">{section.title}</p>
        {section.subtitle && (
          <p className="text-[9px] opacity-85 line-clamp-1">{section.subtitle}</p>
        )}
        {section.ctaText && (
          <span className="inline-block mt-1 px-3 py-0.5 rounded-full bg-white text-[#0B1120] text-[8.5px] font-extrabold">
            {section.ctaText}
          </span>
        )}
      </div>
    );
  }

  if (section.type === 'reviews') {
    return (
      <div
        className={`w-full max-w-[300px] rounded-xl border border-[#E2E8F0] p-3 mx-auto ${bgClass}`}
        style={bgStyle}
      >
        <p className="text-[10.5px] font-extrabold text-center mb-1.5">{section.title}</p>
        <div className="grid grid-cols-3 gap-1.5">
          {(section.reviews || []).slice(0, 3).map((r) => (
            <div key={r.id} className="bg-white rounded-lg border border-[#E2E8F0] p-1.5 text-[#0B1120] space-y-0.5">
              <div className="flex gap-0.5 text-amber-500">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star key={i} className="w-2 h-2 fill-current" />
                ))}
              </div>
              <p className="text-[7.5px] text-[#475569] line-clamp-2">{r.text}</p>
              <p className="text-[7.5px] font-extrabold truncate">{r.name}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section.type === 'brand_story') {
    return (
      <div
        className={`w-full max-w-[300px] rounded-xl border border-[#E2E8F0] p-2.5 mx-auto flex items-center gap-2.5 ${bgClass}`}
        style={bgStyle}
      >
        <div className="w-16 h-14 rounded-lg bg-[#E2E8F0] overflow-hidden shrink-0">
          {heroImg && <SafeImage src={heroImg} alt={section.title} className="w-full h-full object-cover" />}
        </div>
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-[10.5px] font-extrabold truncate">{section.title}</p>
          <p className="text-[8.5px] opacity-75 line-clamp-2">{section.subtitle}</p>
        </div>
      </div>
    );
  }

  if (section.type === 'instagram_gallery') {
    const imgs = products.map((p) => p.images?.[0]).filter(Boolean) as string[];
    return (
      <div className={`w-full max-w-[300px] rounded-xl border border-[#E2E8F0] p-2.5 mx-auto ${bgClass}`} style={bgStyle}>
        <div className="flex items-center justify-center gap-1 text-[9.5px] font-extrabold mb-1.5">
          <Instagram className="w-3 h-3 text-pink-600" />
          <span>{section.title}</span>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="aspect-square rounded-md bg-[#F1F5F9] overflow-hidden">
              {imgs[i] && <SafeImage src={imgs[i]} alt="" className="w-full h-full object-cover" />}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`w-full max-w-[290px] rounded-xl border border-[#E2E8F0] p-3.5 mx-auto text-center space-y-1.5 ${bgClass}`}
      style={bgStyle}
    >
      <MessageCircle className="w-5 h-5 mx-auto text-[#16A34A]" />
      <p className="text-[10.5px] font-extrabold line-clamp-1">{section.title}</p>
      <span className="inline-block px-3 py-0.5 rounded-full bg-[#16A34A] text-white text-[8.5px] font-bold">
        {section.ctaText || 'واتساب'}
      </span>
    </div>
  );
}
