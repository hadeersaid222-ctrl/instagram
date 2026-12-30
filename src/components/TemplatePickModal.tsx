import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Check, ExternalLink, X } from 'lucide-react';
import type { AppLanguage, SocialPlatform } from '../types/store';
import type { ReadyTemplateIdea } from '../utils/templateCatalog';
import { SafeImage } from './SafeImage';

interface TemplatePickModalProps {
  template: ReadyTemplateIdea | null;
  lang: AppLanguage;
  onClose: () => void;
  onPreviewDemo: (template: ReadyTemplateIdea) => void;
  onStartWithTemplate: (payload: {
    template: ReadyTemplateIdea;
    platform: SocialPlatform;
    url: string;
  }) => void;
}

const PLACEHOLDERS: Record<SocialPlatform, string> = {
  instagram: 'https://www.instagram.com/yourbrand',
  facebook: 'https://www.facebook.com/yourbrand',
  tiktok: 'https://www.tiktok.com/@yourbrand',
  linktree: 'https://linktr.ee/yourbrand',
};

export function TemplatePickModal({
  template,
  lang,
  onClose,
  onPreviewDemo,
  onStartWithTemplate,
}: TemplatePickModalProps) {
  const isAr = lang === 'ar';
  const [platform, setPlatform] = useState<SocialPlatform>('instagram');
  const [pageUrl, setPageUrl] = useState('');

  if (!template) return null;

  const DirArrow = isAr ? ArrowLeft : ArrowRight;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onStartWithTemplate({
      template,
      platform,
      url: pageUrl.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#070B14]/70 backdrop-blur-xs p-3 sm:p-6 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? 'اختر القالب وأدخل رابط صفحتك' : 'Start with this template'}
      onClick={onClose}
    >
      <div
        dir={isAr ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-3xl rounded-2xl border border-[#E2E8F0] shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12"
      >
        {/* Left / Visual Preview Column */}
        <div className="md:col-span-5 bg-[#0B1120] text-white flex flex-col">
          <div className="relative aspect-[4/3] md:aspect-auto md:h-52 overflow-hidden bg-[#1E293B]">
            <SafeImage
              src={template.image}
              alt={isAr ? template.nameAr : template.nameEn}
              className="w-full h-full object-cover"
              fallbackTitle={template.nameEn}
            />
            <span className="absolute top-3 start-3 px-2.5 py-1 text-[10.5px] font-bold rounded-md bg-gradient-to-l from-[#2563EB] to-[#6D28D9] text-white shadow">
              {isAr ? template.badgeAr : template.badgeEn}
            </span>
          </div>
          <div className="p-5 flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <p className="text-[11px] font-semibold text-[#93C5FD]">
                {isAr ? template.categoryLabelAr : template.categoryLabelEn} · {template.directionHint}
              </p>
              <h3 className="text-lg font-extrabold">
                {isAr ? template.nameAr : template.nameEn}
              </h3>
              <p className="text-xs text-[#CBD5E1] leading-relaxed">
                {isAr ? template.taglineAr : template.taglineEn}
              </p>
              <ul className="space-y-1.5 pt-2">
                {(isAr ? template.highlightsAr : template.highlightsEn).map((feat) => (
                  <li key={feat} className="text-[11.5px] text-[#E2E8F0] flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#93C5FD] shrink-0" />
                    {feat}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#1E293B]">
              <div className="flex items-center gap-1.5" aria-label="Color palette">
                {template.palette.map((hex) => (
                  <span
                    key={hex}
                    className="w-4 h-4 rounded-full border border-white/25"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
              {template.demoSlug && (
                <button
                  type="button"
                  onClick={() => onPreviewDemo(template)}
                  className="text-[11px] font-bold text-[#93C5FD] hover:text-white inline-flex items-center gap-1"
                >
                  <ExternalLink className="w-3 h-3" />
                  {isAr ? 'معاينة حية' : 'Live Demo'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right / Page Link Form Column */}
        <form onSubmit={handleSubmit} className="md:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-[#0B1120]">
                  {isAr ? 'حط لينك البيدج بتاعتك' : 'Enter your page link'}
                </h2>
                <p className="text-xs sm:text-[13px] text-[#475569] mt-1 leading-relaxed">
                  {isAr
                    ? 'هنبني لك القالب ده فورًا باسم براندك وصورك وتقدر تعدل أي لون أو منتج بعد ما تشوف المعاينة.'
                    : 'We’ll launch this template pre-configured for your brand — customize colors and items anytime.'}
                </p>
              </div>
              <button
                type="button"
                aria-label={isAr ? 'إغلاق' : 'Close'}
                onClick={onClose}
                className="p-1.5 text-[#64748B] hover:text-[#0B1120] rounded-lg hover:bg-[#EEF2F7]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Platform Switcher */}
            <div>
              <p className="text-xs font-bold text-[#0B1120] mb-2">
                {isAr ? 'منصة صفحتك' : 'Select Platform'}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['instagram', 'facebook', 'tiktok', 'linktree'] as const).map((plat) => (
                  <button
                    key={plat}
                    type="button"
                    onClick={() => setPlatform(plat)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap ${
                      platform === plat
                        ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
                        : 'border-[#E2E8F0] bg-[#F6F7FB] text-[#475569] hover:border-[#CBD5E1]'
                    }`}
                  >
                    {plat === 'instagram'
                      ? 'Instagram'
                      : plat === 'facebook'
                        ? 'Facebook'
                        : plat === 'tiktok'
                          ? 'TikTok'
                          : 'Linktree'}
                  </button>
                ))}
              </div>
            </div>

            {/* URL Input */}
            <div>
              <label htmlFor="template-page-url" className="block text-xs font-bold text-[#0B1120] mb-1.5">
                {isAr ? 'رابط الصفحة (أو تقدر تسيبه فاضي وترفع الصور يدويًا)' : 'Profile URL (optional — you can also upload photos manually)'}
              </label>
              <input
                id="template-page-url"
                type="text"
                dir="ltr"
                value={pageUrl}
                onChange={(e) => setPageUrl(e.target.value)}
                placeholder={PLACEHOLDERS[platform]}
                className="w-full px-4 py-3 text-sm bg-[#F6F7FB] border border-[#CBD5E1] rounded-xl text-[#0B1120] placeholder:text-[#94A3B8] focus:outline-none focus:bg-white focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15"
              />
              <p className="text-[11px] text-[#64748B] mt-1.5">
                {isAr
                  ? 'مثال: https://www.instagram.com/yourbrand · بدون تسجيل حساب للتجربة.'
                  : 'Example: https://www.instagram.com/yourbrand · No account needed to preview.'}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-2">
            <button
              type="submit"
              className="flex-1 py-3 px-5 rounded-xl text-sm font-bold text-white bg-gradient-to-l from-[#2563EB] to-[#6D28D9] hover:opacity-95 transition-opacity inline-flex items-center justify-center gap-2 shadow-[0_10px_24px_-10px_rgba(79,70,229,0.7)]"
            >
              {isAr ? 'ابدأ بهذا القالب الآن' : 'Launch With This Template'}
              <DirArrow className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="py-3 px-4 rounded-xl text-xs font-semibold text-[#475569] border border-[#E2E8F0] hover:bg-[#F6F7FB]"
            >
              {isAr ? 'رجوع للقوالب' : 'Back'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
