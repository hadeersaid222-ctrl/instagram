import type { AppLanguage } from '../types/store';

export const COPY: Record<
  AppLanguage,
  {
    brandName: string;
    navHowItWorks: string;
    navTemplates: string;
    navCapabilities: string;
    navFaq: string;
    ctaGenerate: string;
    heroLead: string;
    heroAccent: string;
    heroHeadline: string;
    heroSubtitle: string;
    heroPlaceholder: string;
    heroNote: string;
    sectorsHeading: string;
    dashboard: string;
    createStore: string;
    brandAnalysis: string;
    products: string;
    websiteBuilder: string;
    adminConsole: string;
    livePreview: string;
    buildStoreCtaTitle: string;
    buildStoreCtaButton: string;
    switchLangLabel: string;
  }
> = {
  en: {
    brandName: 'Swift Store AI',
    navHowItWorks: 'How It Works',
    navTemplates: 'Templates',
    navCapabilities: 'Capabilities',
    navFaq: 'FAQ',
    ctaGenerate: 'Generate My Store',
    heroLead: 'Your Instagram Is Your',
    heroAccent: 'Website Starting Point.',
    heroHeadline: 'Your Instagram Is Your Website Starting Point.',
    heroSubtitle:
      'Start with a free AI store preview from your Instagram, TikTok, or Linktree — then upgrade to a full online store built for you.',
    heroPlaceholder: 'https://www.instagram.com/yourbrand',
    heroNote: 'Free AI store preview · Supports Instagram, TikTok, Linktree, or manual photo upload.',
    sectorsHeading: 'Popular retail categories in Egypt',
    dashboard: 'Dashboard',
    createStore: 'Create Store',
    brandAnalysis: 'Brand Analysis',
    products: 'Products',
    websiteBuilder: 'Website Builder',
    adminConsole: 'Agency Admin',
    livePreview: 'Live Preview',
    buildStoreCtaTitle: 'Ready to turn your preview into a live store?',
    buildStoreCtaButton: 'Build My Online Store',
    switchLangLabel: 'العربية',
  },
  ar: {
    brandName: 'Swift Store AI',
    navHowItWorks: 'إزاي بيشتغل؟',
    navTemplates: 'القوالب والنماذج',
    navCapabilities: 'المميزات',
    navFaq: 'الأسئلة الشائعة',
    ctaGenerate: 'اعمل معاينة مجانية',
    heroLead: 'صفحتك على إنستجرام هي',
    heroAccent: 'بداية موقعك أو متجرك بجد.',
    heroHeadline: 'صفحتك على إنستجرام هي بداية موقعك أو متجرك بجد.',
    heroSubtitle:
      'حط لينك إنستجرام أو تيك توك أو لينك تري، وهنطلعلك معاينة مجانية لـ 3 تصاميم لموقع تعريفي أو متجر إلكتروني مخصوص لبراندك في مصر — وبعدها تطلق موقعك كامل بالدفع عند الاستلام وإنستاباي وواتساب.',
    heroPlaceholder: 'https://www.instagram.com/yourbrand',
    heroNote: 'معاينة مجانية بالذكاء الاصطناعي · بيدعم إنستجرام وتيك توك ولينك تري أو رفع صورك بإيدك.',
    sectorsHeading: 'أكتر المجالات اللي بنخدمها في مصر',
    dashboard: 'لوحة التحكم',
    createStore: 'اعمل موقع أو متجر',
    brandAnalysis: 'تحليل البراند',
    products: 'المنتجات والخدمات',
    websiteBuilder: 'محرر الموقع',
    adminConsole: 'إدارة الوكالة',
    livePreview: 'المعاينة المباشرة',
    buildStoreCtaTitle: 'جاهز تحوّل صفحتك لموقع أو متجر بيبيع فعلًا؟',
    buildStoreCtaButton: 'اطلب تنفيذ موقعي دلوقتي',
    switchLangLabel: 'English',
  },
};
