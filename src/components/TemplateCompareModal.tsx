import { ArrowUpLeft, ArrowUpRight, Check, Columns2, ExternalLink, X } from 'lucide-react';
import type { AppLanguage } from '../types/store';
import type { ReadyTemplateIdea } from '../utils/templateCatalog';
import { VERTICAL_MODE_META } from '../utils/growthSuite';
import { SafeImage } from './SafeImage';

interface TemplateCompareModalProps {
  templates: ReadyTemplateIdea[];
  lang: AppLanguage;
  onClose: () => void;
  onChoose: (tpl: ReadyTemplateIdea) => void;
  onPreviewDemo: (tpl: ReadyTemplateIdea) => void;
}

export function TemplateCompareModal({
  templates,
  lang,
  onClose,
  onChoose,
  onPreviewDemo,
}: TemplateCompareModalProps) {
  const isAr = lang === 'ar';
  if (templates.length < 2) return null;
  const CornerArrow = isAr ? ArrowUpLeft : ArrowUpRight;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1120]/75 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? 'مقارنة القوالب' : 'Compare Templates'}
    >
      <div
        dir={isAr ? 'rtl' : 'ltr'}
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-[#E2E8F0] shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-6 py-4 bg-[#0B1120] text-white">
          <div className="flex items-center gap-2.5">
            <Columns2 className="w-5 h-5 text-[#93C5FD]" />
            <div>
              <h2 className="text-base font-extrabold">
                {isAr ? 'مقارنة القوالب جنبًا إلى جنب' : 'Side-by-Side Template Comparison'}
              </h2>
              <p className="text-[11px] text-[#CBD5E1]">
                {isAr
                  ? 'قارن التصميم والألوان والمميزات قبل ما تدخل لينك صفحتك.'
                  : 'Compare layout direction, palette, and features before pasting your link.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="p-2 rounded-lg text-[#CBD5E1] hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {templates.slice(0, 2).map((tpl) => {
            const vertical = VERTICAL_MODE_META[tpl.verticalMode];
            return (
              <div
                key={tpl.id}
                className="rounded-2xl border border-[#E2E8F0] bg-[#F6F7FB] overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[16/9] bg-[#E2E8F0]">
                  <SafeImage
                    src={tpl.image}
                    alt={isAr ? tpl.nameAr : tpl.nameEn}
                    className="w-full h-full object-cover"
                    fallbackTitle={tpl.nameEn}
                  />
                  <span className="absolute top-3 start-3 px-2.5 py-1 text-[11px] font-bold rounded-md bg-[#0B1120]/85 text-white">
                    {isAr ? tpl.badgeAr : tpl.badgeEn}
                  </span>
                </div>

                <div className="p-4 space-y-3 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold text-[#0B1120]">
                        {isAr ? tpl.nameAr : tpl.nameEn}
                      </h3>
                      <p className="text-xs text-[#475569] mt-0.5">
                        {isAr ? tpl.categoryLabelAr : tpl.categoryLabelEn}
                      </p>
                    </div>
                    <span className="text-[11px] font-bold text-[#4F46E5] bg-[#EEF2FF] border border-[#C7D2FE] px-2.5 py-0.5 rounded-md shrink-0">
                      {tpl.directionHint}
                    </span>
                  </div>

                  <p className="text-xs text-[#334155] leading-relaxed line-clamp-2">
                    {isAr ? tpl.taglineAr : tpl.taglineEn}
                  </p>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-white border border-[#E2E8F0]">
                      <p className="text-[10.5px] text-[#64748B] font-medium">
                        {isAr ? 'نوع المشروع' : 'Project Type'}
                      </p>
                      <p className="font-bold text-[#0B1120] mt-0.5">
                        {tpl.siteType === 'business_website'
                          ? isAr ? 'موقع شركة / خدمات' : 'Business Website'
                          : isAr ? 'متجر إلكتروني' : 'Online Store'}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-[#E2E8F0]">
                      <p className="text-[10.5px] text-[#64748B] font-medium">
                        {isAr ? 'الوضع المتخصص' : 'Vertical Mode'}
                      </p>
                      <p className="font-bold text-[#0B1120] mt-0.5">
                        {vertical[isAr ? 'arBadge' : 'enBadge']}
                      </p>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#334155]">
                      {isAr ? 'الألوان الأساسية' : 'Palette'}
                    </span>
                    <div className="flex items-center gap-2">
                      {tpl.palette.map((hex) => (
                        <div key={hex} className="flex items-center gap-1">
                          <span
                            className="w-4 h-4 rounded-full border border-black/15"
                            style={{ backgroundColor: hex }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs font-bold text-[#0B1120]">
                      {isAr ? 'أهم المميزات' : 'Key Highlights'}
                    </p>
                    {(isAr ? tpl.highlightsAr : tpl.highlightsEn).map((feat) => (
                      <div key={feat} className="flex items-center gap-2 text-xs text-[#334155]">
                        <Check className="w-3.5 h-3.5 text-[#4F46E5] shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-auto pt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onChoose(tpl)}
                      className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold text-white bg-gradient-to-l from-[#2563EB] to-[#6D28D9] hover:opacity-95 inline-flex items-center justify-center gap-1.5"
                    >
                      {isAr ? 'اختار هذا القالب' : 'Choose Template'}
                      <CornerArrow className="w-3.5 h-3.5" />
                    </button>
                    {tpl.demoSlug && (
                      <button
                        type="button"
                        onClick={() => onPreviewDemo(tpl)}
                        className="py-2.5 px-3 rounded-xl text-xs font-semibold text-[#0B1120] bg-white border border-[#CBD5E1] hover:border-[#4F46E5] inline-flex items-center gap-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        {isAr ? 'معاينة' : 'Demo'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
