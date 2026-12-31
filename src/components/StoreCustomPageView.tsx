import { ArrowRight, MessageCircle, ShoppingBag } from 'lucide-react';
import type { AppLanguage, StorePageItem, StoreProject } from '../types/store';
import { deriveBrandColorTokens, getEffectiveStoreDesign, getFontFamilyCss } from '../utils/storeDesign';
import { getEffectiveFooterGroups, getEffectiveStorePages, resolveFooterGroupLinks } from '../utils/storePages';

interface StoreCustomPageViewProps {
  project: StoreProject;
  pageItem: StorePageItem;
  lang: AppLanguage;
  onBackToStore: () => void;
  onOpenStorePage: (pageSlug: string) => void;
}

export function StoreCustomPageView({
  project,
  pageItem,
  lang,
  onBackToStore,
  onOpenStorePage,
}: StoreCustomPageViewProps) {
  const isAr = lang === 'ar';
  const design = getEffectiveStoreDesign(project);
  const tokens = deriveBrandColorTokens(design.primaryColor);
  const allPages = getEffectiveStorePages(project);
  const footerGroups = getEffectiveFooterGroups(project);
  const waRaw = (project.pages.whatsappNumber || project.pages.contactPhone || '').replace(/[^\d]/g, '');

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0B1120]"
      style={{ fontFamily: getFontFamilyCss(design.bodyFont) }}
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-[#E2E8F0]">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToStore}
            className="px-3 py-1.5 rounded-full bg-[#F1F5F9] hover:bg-[#E2E8F0] text-xs font-extrabold inline-flex items-center gap-1.5"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            {isAr ? 'العودة للمتجر' : 'Back to Store'}
          </button>
          <span className="text-sm font-black truncate">{project.analysis.brandName}</span>
          <button
            type="button"
            onClick={onBackToStore}
            className="px-3.5 py-1.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5"
            style={{ backgroundColor: tokens.primary, color: tokens.buttonText }}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {isAr ? 'تسوق الآن' : 'Shop Now'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-8 sm:py-12">
        <article className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-10 shadow-xs space-y-5">
          <div className="border-b border-[#F1F5F9] pb-4 space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1120]">{pageItem.title}</h1>
            <p className="text-xs text-[#64748B]">{project.analysis.brandName}</p>
          </div>

          <div className="space-y-3 text-sm text-[#334155] leading-relaxed">
            {pageItem.content.split('\n').map((line, i) => {
              const t = line.trim();
              if (!t) return <div key={i} className="h-1.5" />;
              if (t.startsWith('## ')) {
                return (
                  <h2 key={i} className="text-lg font-extrabold text-[#0B1120] pt-3">
                    {t.slice(3)}
                  </h2>
                );
              }
              if (t.startsWith('- ')) {
                return (
                  <li key={i} className="ms-5 list-disc leading-relaxed">
                    {t.slice(2)}
                  </li>
                );
              }
              return <p key={i}>{t}</p>;
            })}
          </div>

          {waRaw && (
            <div className="pt-6 mt-6 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-bold text-[#475569]">
                {isAr ? 'عندك سؤال؟ فريقنا جاهز للرد عليك فورًا.' : 'Have a question? We are happy to help.'}
              </p>
              <a
                href={`https://wa.me/${waRaw}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" />
                {isAr ? 'تواصل واتساب' : 'WhatsApp Us'}
              </a>
            </div>
          )}
        </article>
      </main>

      {/* Footer Links */}
      <footer className="bg-[#0B1120] text-white py-8 px-4">
        <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="space-y-1">
            <p className="font-extrabold">{project.analysis.brandName}</p>
            <p className="text-xs text-slate-400">{project.pages.location || 'مصر'}</p>
          </div>
          {footerGroups
            .filter((g) => g.visible)
            .map((g) => (
              <div key={g.id} className="space-y-2">
                <p className="text-xs font-extrabold">{g.title}</p>
                <ul className="space-y-1.5">
                  {resolveFooterGroupLinks(g, allPages).map((link) => (
                    <li key={link.key}>
                      {link.kind === 'page' && link.slug ? (
                        <button
                          type="button"
                          onClick={() => onOpenStorePage(link.slug!)}
                          className={`text-xs hover:text-white ${
                            link.slug === pageItem.slug ? 'text-white font-bold' : 'text-slate-400'
                          }`}
                        >
                          {link.label}
                        </button>
                      ) : link.url ? (
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-slate-400 hover:text-white"
                        >
                          {link.label}
                        </a>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
        </div>
      </footer>
    </div>
  );
}
