import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Copy,
  Check,
  ExternalLink,
  Globe,
  Link2,
  MapPin,
  MessageCircle,
  Plus,
  ReceiptText,
  Save,
  SearchCheck,
  Store,
  Target,
  Trash2,
  Truck,
  Upload,
  UserCog,
  Wallet,
} from 'lucide-react';
import type {
  AppLanguage,
  CurrencyCode,
  CurrencyFormat,
  EgyptShippingZone,
  StoreCommerceConfig,
  StoreProject,
  TeamMember,
  TeamRole,
} from '../types/store';
import {
  CURRENCY_LABELS,
  STORE_COUNTRIES,
  formatPricePreview,
  getPaymentStatusLabel,
  getShippingBadgeLabel,
  isValidEmail,
  isValidHttpUrl,
} from '../utils/settingsHub';
import { sanitizeSubdomainSlug } from '../utils/merchantPortal';

export type SettingsSubPage =
  | 'hub'
  | 'language_currency'
  | 'contact'
  | 'shop_location'
  | 'domain'
  | 'payments'
  | 'shipping'
  | 'orders'
  | 'team'
  | 'subscription';

interface SettingsHubProps {
  project: StoreProject;
  commerce: StoreCommerceConfig;
  lang: AppLanguage;
  rootDomain: string;
  subdomainUrl: string;
  adminPortalUrl: string;
  slugInput: string;
  onSlugChange: (val: string) => void;
  whatsappInput: string;
  onWhatsappChange: (val: string) => void;
  returnDays: number;
  onReturnDaysChange: (val: number) => void;
  supportWhatsAppHref: string;
  onUpdateProject: (updated: StoreProject) => void;
  onSaveDomainAndBase: () => Promise<void>;
  onNavigateTab: (tab: 'pixels' | 'seo' | 'data_import') => void;
  onToast: (msg: string) => void;
}

const ZONE_META: Record<EgyptShippingZone, { ar: string; en: string; descAr: string; descEn: string }> = {
  cairo_giza: {
    ar: 'القاهرة والجيزة',
    en: 'Cairo & Giza',
    descAr: 'توصيل خلال 1–2 يوم عمل',
    descEn: 'Delivery in 1–2 business days',
  },
  alexandria: {
    ar: 'الإسكندرية',
    en: 'Alexandria',
    descAr: 'توصيل خلال 2–3 أيام عمل',
    descEn: 'Delivery in 2–3 business days',
  },
  delta_canal: {
    ar: 'الدلتا ومدن القناة',
    en: 'Delta & Canal Cities',
    descAr: 'توصيل خلال 2–4 أيام عمل',
    descEn: 'Delivery in 2–4 business days',
  },
  upper_sinai: {
    ar: 'الصعيد وسيناء والبحر الأحمر',
    en: 'Upper Egypt & Sinai',
    descAr: 'توصيل خلال 3–5 أيام عمل',
    descEn: 'Delivery in 3–5 business days',
  },
};

const ROLE_LABELS: Record<TeamRole, { ar: string; en: string; descAr: string; descEn: string }> = {
  owner: {
    ar: 'مدير المتجر',
    en: 'Owner',
    descAr: 'صلاحيات كاملة على الإعدادات والطلبات والمنتجات',
    descEn: 'Full access to settings, orders, and products',
  },
  orders_agent: {
    ar: 'مسؤول الطلبات',
    en: 'Orders Agent',
    descAr: 'متابعة وتأكيد وتحديث حالات الطلبات فقط',
    descEn: 'Manage and confirm customer orders',
  },
  catalog_manager: {
    ar: 'مسؤول المنتجات',
    en: 'Catalog Manager',
    descAr: 'إضافة وتعديل المنتجات والأقسام والأسعار',
    descEn: 'Add and edit products, categories, and prices',
  },
};

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors focus:outline-none ${
        checked ? 'bg-[#1E40AF] justify-end' : 'bg-[#CBD5E1] justify-start'
      }`}
    >
      <span className="pointer-events-none block h-5 w-5 rounded-full bg-white shadow-sm transition-all" />
    </button>
  );
}

export const SettingsHub: React.FC<SettingsHubProps> = ({
  project,
  commerce,
  lang,
  rootDomain,
  subdomainUrl,
  adminPortalUrl,
  slugInput,
  onSlugChange,
  whatsappInput,
  onWhatsappChange,
  returnDays,
  onReturnDaysChange,
  supportWhatsAppHref,
  onUpdateProject,
  onSaveDomainAndBase,
  onNavigateTab,
  onToast,
}) => {
  const isAr = lang === 'ar';
  const [subPage, setSubPage] = useState<SettingsSubPage>('hub');
  const [saving, setSaving] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Language & Currency state
  const [storeLang, setStoreLang] = useState<AppLanguage>(project.language || 'ar');
  const [storeCountry, setStoreCountry] = useState(project.country || 'EG');
  const [storeCurrency, setStoreCurrency] = useState<CurrencyCode>(project.currency || 'EGP');
  const [currencyFormat, setCurrencyFormat] = useState<CurrencyFormat>(commerce.currencyFormat || 'symbol_after');

  // Contact state
  const [contactPhone, setContactPhone] = useState(project.pages.contactPhone || '');
  const [contactEmail, setContactEmail] = useState(project.pages.contactEmail || '');
  const [instagramHandle, setInstagramHandle] = useState(project.pages.instagramHandle || '');
  const [showWaBtn, setShowWaBtn] = useState(commerce.showWhatsappButton !== false);

  // Shop location state
  const [shopPhotoUrl, setShopPhotoUrl] = useState(commerce.shopPhotoUrl || '');
  const [shopAddress, setShopAddress] = useState(commerce.shopAddress || project.pages.location || '');
  const [shopHours, setShopHours] = useState(commerce.shopHours || '');
  const [shopMapUrl, setShopMapUrl] = useState(commerce.shopMapUrl || '');

  // Payments state
  const [codEnabled, setCodEnabled] = useState(commerce.codEnabled !== false);
  const [partialCodEnabled, setPartialCodEnabled] = useState(Boolean(commerce.partialCodEnabled));
  const [instapayEnabled, setInstapayEnabled] = useState(Boolean(commerce.instapayEnabled));
  const [instapayHandle, setInstapayHandle] = useState(commerce.instapayHandle || '');
  const [vodafoneEnabled, setVodafoneEnabled] = useState(Boolean(commerce.vodafoneCashEnabled));
  const [vodafoneNumber, setVodafoneNumber] = useState(commerce.vodafoneCashNumber || '');

  // Shipping state
  const [shippingRates, setShippingRates] = useState<Record<EgyptShippingZone, number>>({
    cairo_giza: commerce.shippingRates?.cairo_giza ?? 55,
    alexandria: commerce.shippingRates?.alexandria ?? 65,
    delta_canal: commerce.shippingRates?.delta_canal ?? 70,
    upper_sinai: commerce.shippingRates?.upper_sinai ?? 85,
  });
  const [freeShippingThreshold, setFreeShippingThreshold] = useState<number>(
    commerce.freeShippingThreshold ?? 0
  );

  // Order settings state
  const [orderConfirmMessage, setOrderConfirmMessage] = useState(commerce.orderConfirmMessage || '');
  const [orderNotifyEmail, setOrderNotifyEmail] = useState(commerce.orderNotifyEmail || project.ownerEmail || '');

  // Team state
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(commerce.teamMembers || []);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<TeamRole>('orders_agent');

  useEffect(() => {
    setStoreLang(project.language || 'ar');
    setStoreCountry(project.country || 'EG');
    setStoreCurrency(project.currency || 'EGP');
    setCurrencyFormat(commerce.currencyFormat || 'symbol_after');
    setContactPhone(project.pages.contactPhone || '');
    setContactEmail(project.pages.contactEmail || '');
    setInstagramHandle(project.pages.instagramHandle || '');
    setShowWaBtn(commerce.showWhatsappButton !== false);
    setShopPhotoUrl(commerce.shopPhotoUrl || '');
    setShopAddress(commerce.shopAddress || project.pages.location || '');
    setShopHours(commerce.shopHours || '');
    setShopMapUrl(commerce.shopMapUrl || '');
    setCodEnabled(commerce.codEnabled !== false);
    setPartialCodEnabled(Boolean(commerce.partialCodEnabled));
    setInstapayEnabled(Boolean(commerce.instapayEnabled));
    setInstapayHandle(commerce.instapayHandle || '');
    setVodafoneEnabled(Boolean(commerce.vodafoneCashEnabled));
    setVodafoneNumber(commerce.vodafoneCashNumber || '');
    setShippingRates({
      cairo_giza: commerce.shippingRates?.cairo_giza ?? 55,
      alexandria: commerce.shippingRates?.alexandria ?? 65,
      delta_canal: commerce.shippingRates?.delta_canal ?? 70,
      upper_sinai: commerce.shippingRates?.upper_sinai ?? 85,
    });
    setFreeShippingThreshold(commerce.freeShippingThreshold ?? 0);
    setOrderConfirmMessage(commerce.orderConfirmMessage || '');
    setOrderNotifyEmail(commerce.orderNotifyEmail || project.ownerEmail || '');
    setTeamMembers(commerce.teamMembers || []);
  }, [project.id]);

  const paymentBadge = getPaymentStatusLabel(
    {
      codEnabled,
      partialCodEnabled,
      instapayEnabled,
      vodafoneCashEnabled: vodafoneEnabled,
    },
    lang
  );
  const shippingBadge = getShippingBadgeLabel(freeShippingThreshold, lang);

  const ChevronIcon = isAr ? ChevronLeft : ChevronRight;
  const BackChevron = isAr ? ChevronRight : ChevronLeft;

  const copyValue = async (key: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const patchCommerce = async (payload: Record<string, unknown>, successMsg: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/commerce`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Save failed');
      const data = await res.json();
      if (data.project) {
        onUpdateProject(data.project);
        onToast(successMsg);
      }
    } catch {
      onToast(isAr ? 'حصل خطأ أثناء الحفظ، حاول تاني.' : 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const putProjectAndCommerce = async (
    projectPayload: Record<string, unknown>,
    commercePayload: Record<string, unknown>,
    successMsg: string
  ) => {
    setSaving(true);
    try {
      const [projRes, comRes] = await Promise.all([
        fetch(`/api/projects/${encodeURIComponent(project.id)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(projectPayload),
        }),
        fetch(`/api/projects/${encodeURIComponent(project.id)}/commerce`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(commercePayload),
        }),
      ]);
      const comData = comRes.ok ? await comRes.json() : null;
      const projData = projRes.ok ? await projRes.json() : null;
      const next = comData?.project || projData?.project;
      if (next) {
        onUpdateProject(next);
        onToast(successMsg);
      } else {
        throw new Error('Save failed');
      }
    } catch {
      onToast(isAr ? 'حصل خطأ أثناء الحفظ، حاول تاني.' : 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTeamAdd = async () => {
    const name = newMemberName.trim();
    const email = newMemberEmail.trim().toLowerCase();
    if (!name || !isValidEmail(email) || !email) {
      onToast(isAr ? 'اكتب اسم وبريد إلكتروني صحيح للعضو.' : 'Enter a valid name and email.');
      return;
    }
    const next: TeamMember[] = [
      ...teamMembers.filter((m) => m.email.toLowerCase() !== email),
      {
        id: `tm-${Date.now()}`,
        name,
        email,
        role: newMemberRole,
        addedAt: new Date().toISOString(),
      },
    ];
    setTeamMembers(next);
    setNewMemberName('');
    setNewMemberEmail('');
    await patchCommerce(
      { teamMembers: next },
      isAr ? 'تمت إضافة العضو لفريق العمل.' : 'Team member added.'
    );
  };

  const handleRemoveMember = async (id: string) => {
    const next = teamMembers.filter((m) => m.id !== id);
    setTeamMembers(next);
    await patchCommerce(
      { teamMembers: next },
      isAr ? 'تم حذف العضو من فريق العمل.' : 'Team member removed.'
    );
  };

  const handleShopPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      onToast(isAr ? 'حجم الصورة يجب ألا يزيد عن 2 ميجا.' : 'Image must be under 2MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setShopPhotoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  interface HubTile {
    id: string;
    title: string;
    desc: string;
    icon: React.FC<{ className?: string }>;
    badge?: { label: string; className: string };
    onClick: () => void;
  }

  interface HubGroup {
    id: string;
    title: string;
    iconBg: string;
    iconColor: string;
    tiles: HubTile[];
  }

  const groups: HubGroup[] = [
    {
      id: 'store',
      title: isAr ? 'متجرك' : 'Your Store',
      iconBg: 'bg-[#F3EEFF]',
      iconColor: 'text-[#7C3AED]',
      tiles: [
        {
          id: 'language_currency',
          title: isAr ? 'اللغة والعملة' : 'Language & Currency',
          desc: isAr
            ? 'لغة المتجر وبلده وعملته وشكل السعر'
            : 'Store language, country, currency, and price format',
          icon: Globe,
          onClick: () => setSubPage('language_currency'),
        },
        {
          id: 'contact',
          title: isAr ? 'بيانات التواصل' : 'Contact Details',
          desc: isAr
            ? 'رقم واتساب وزر واتساب وروابط صفحاتك'
            : 'WhatsApp number, floating button, and social links',
          icon: MessageCircle,
          onClick: () => setSubPage('contact'),
        },
        {
          id: 'shop_location',
          title: isAr ? 'محلّك' : 'Your Shop',
          desc: isAr
            ? 'صورة المحل وعنوانه ومواعيده في صفحة «زورنا»'
            : 'Store photo, address, and opening hours',
          icon: Store,
          onClick: () => setSubPage('shop_location'),
        },
        {
          id: 'domain',
          title: isAr ? 'الدومين والرابط' : 'Domain & Link',
          desc: isAr
            ? 'رابط متجرك الفرعي وإعدادات الربط الخاص'
            : 'Subdomain URL and custom domain DNS setup',
          icon: Link2,
          onClick: () => setSubPage('domain'),
        },
      ],
    },
    {
      id: 'selling',
      title: isAr ? 'البيع والتوصيل' : 'Sales & Delivery',
      iconBg: 'bg-[#EBF5FF]',
      iconColor: 'text-[#2563EB]',
      tiles: [
        {
          id: 'payments',
          title: isAr ? 'الدفع' : 'Payments',
          desc: isAr
            ? 'طرق الدفع وإعدادات الدفع عند الاستلام'
            : 'Payment methods and cash on delivery settings',
          icon: Wallet,
          badge: {
            label: paymentBadge.label,
            className: paymentBadge.active
              ? 'bg-[#DCFCE7] text-[#15803D]'
              : 'bg-[#F1F5F9] text-[#64748B]',
          },
          onClick: () => setSubPage('payments'),
        },
        {
          id: 'shipping',
          title: isAr ? 'الشحن' : 'Shipping',
          desc: isAr
            ? 'طريقة الشحن والمصاريف ومناطق الشحن'
            : 'Shipping rates, zones, and free shipping threshold',
          icon: Truck,
          badge: {
            label: shippingBadge.label,
            className: shippingBadge.isFreeShipping
              ? 'bg-[#DBEAFE] text-[#1D4ED8]'
              : 'bg-[#F1F5F9] text-[#475569]',
          },
          onClick: () => setSubPage('shipping'),
        },
        {
          id: 'orders',
          title: isAr ? 'إعدادات الطلبات' : 'Order Settings',
          desc: isAr
            ? 'رسالة قبل تأكيد الطلب وبريد إشعارات الطلبات'
            : 'Pre-confirmation message and order alert email',
          icon: ClipboardList,
          onClick: () => setSubPage('orders'),
        },
      ],
    },
    {
      id: 'tracking',
      title: isAr ? 'الربط والتتبع' : 'Integrations & Tracking',
      iconBg: 'bg-[#FEF3C7]',
      iconColor: 'text-[#B45309]',
      tiles: [
        {
          id: 'pixels',
          title: isAr ? 'البيكسل والتحليلات' : 'Pixels & Analytics',
          desc: isAr
            ? 'بيكسل فيسبوك وإنستجرام وتحليلات جوجل'
            : 'Meta pixel, TikTok pixel, and Google Analytics',
          icon: Target,
          onClick: () => onNavigateTab('pixels'),
        },
        {
          id: 'seo',
          title: isAr ? 'الظهور في جوجل' : 'Google Search (SEO)',
          desc: isAr
            ? 'العنوان والوصف في جوجل وإثبات الملكية'
            : 'Title, description, share image, and Search Console',
          icon: SearchCheck,
          onClick: () => onNavigateTab('seo'),
        },
        {
          id: 'data_import',
          title: isAr ? 'استيراد البيانات' : 'Data Import',
          desc: isAr
            ? 'انقل منتجاتك من منصة تانية أو ملف Excel / CSV'
            : 'Migrate products from Shopify, WooCommerce, or CSV',
          icon: Upload,
          onClick: () => onNavigateTab('data_import'),
        },
      ],
    },
    {
      id: 'team_account',
      title: isAr ? 'الفريق والحساب' : 'Team & Account',
      iconBg: 'bg-[#F1F5F9]',
      iconColor: 'text-[#475569]',
      tiles: [
        {
          id: 'team',
          title: isAr ? 'فريق العمل' : 'Team Members',
          desc: isAr
            ? 'مديرو المتجر والموظفون وصلاحياتهم'
            : 'Store managers, staff accounts, and roles',
          icon: UserCog,
          onClick: () => setSubPage('team'),
        },
        {
          id: 'subscription',
          title: isAr ? 'اشتراك سويفت ستور' : 'Swift Store Plan',
          desc: isAr
            ? 'باقتك وتفاصيل حسابك وإدارة المتجر'
            : 'Your plan, account summary, and store details',
          icon: ReceiptText,
          onClick: () => setSubPage('subscription'),
        },
      ],
    },
  ];

  const subPageTitles: Record<Exclude<SettingsSubPage, 'hub'>, { title: string; desc: string; iconBg: string; iconColor: string; icon: React.FC<{ className?: string }> }> = {
    language_currency: {
      title: isAr ? 'اللغة والعملة' : 'Language & Currency',
      desc: isAr ? 'لغة المتجر وبلده وعملته وشكل السعر الظاهر للعميل.' : 'Store language, country, currency, and price display format.',
      iconBg: 'bg-[#F3EEFF]',
      iconColor: 'text-[#7C3AED]',
      icon: Globe,
    },
    contact: {
      title: isAr ? 'بيانات التواصل' : 'Contact Details',
      desc: isAr ? 'بيانات التواصل وزر واتساب وروابط صفحات متجرك.' : 'WhatsApp contact, floating button, and social links.',
      iconBg: 'bg-[#F3EEFF]',
      iconColor: 'text-[#7C3AED]',
      icon: MessageCircle,
    },
    shop_location: {
      title: isAr ? 'محلّك' : 'Your Shop',
      desc: isAr ? 'صورة المحل وعنوانه ومواعيده في صفحة «زورنا».' : 'Physical shop photo, address, and opening hours.',
      iconBg: 'bg-[#F3EEFF]',
      iconColor: 'text-[#7C3AED]',
      icon: Store,
    },
    domain: {
      title: isAr ? 'الدومين والرابط' : 'Domain & Link',
      desc: isAr ? 'الدومين الفرعي وإعدادات الربط الخاص بمتجرك.' : 'Subdomain URL and wildcard DNS configuration.',
      iconBg: 'bg-[#F3EEFF]',
      iconColor: 'text-[#7C3AED]',
      icon: Link2,
    },
    payments: {
      title: isAr ? 'الدفع' : 'Payments',
      desc: isAr ? 'فعّل طرق الدفع المناسبة لعملائك بدون بوابات معقدة.' : 'Enable convenient payment methods for your shoppers.',
      iconBg: 'bg-[#EBF5FF]',
      iconColor: 'text-[#2563EB]',
      icon: Wallet,
    },
    shipping: {
      title: isAr ? 'الشحن' : 'Shipping',
      desc: isAr ? 'حدد مصاريف الشحن لكل منطقة وعتبة الشحن المجاني.' : 'Set delivery fees per zone and free shipping threshold.',
      iconBg: 'bg-[#EBF5FF]',
      iconColor: 'text-[#2563EB]',
      icon: Truck,
    },
    orders: {
      title: isAr ? 'إعدادات الطلبات' : 'Order Settings',
      desc: isAr ? 'الرسالة التي يراها العميل قبل تأكيد الطلب وإشعارات البريد.' : 'Pre-confirmation checkout note and notification email.',
      iconBg: 'bg-[#EBF5FF]',
      iconColor: 'text-[#2563EB]',
      icon: ClipboardList,
    },
    team: {
      title: isAr ? 'فريق العمل' : 'Team Members',
      desc: isAr ? 'أضف الموظفين وحدد صلاحية كل شخص في لوحة التحكم.' : 'Add staff members and manage their dashboard roles.',
      iconBg: 'bg-[#F1F5F9]',
      iconColor: 'text-[#475569]',
      icon: UserCog,
    },
    subscription: {
      title: isAr ? 'اشتراك سويفت ستور' : 'Swift Store Plan',
      desc: isAr ? 'تفاصيل باقتك الحالية وحسابك وإدارة متجرك.' : 'Current plan overview, account info, and store management.',
      iconBg: 'bg-[#F1F5F9]',
      iconColor: 'text-[#475569]',
      icon: ReceiptText,
    },
  };

  if (subPage === 'hub') {
    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <div className="space-y-1.5">
          <p className="text-xs font-bold text-[#64748B]">
            {isAr ? 'الإعدادات' : 'Settings'}
          </p>
          <h1 className="text-2xl sm:text-[32px] font-extrabold tracking-tight text-[#0D1E38]">
            {isAr ? 'الإعدادات' : 'Settings'}
          </h1>
          <p className="text-sm text-[#64748B]">
            {isAr ? 'كل إعدادات متجرك في مكان واحد.' : 'All your store settings in one place.'}
          </p>
        </div>

        <div className="space-y-4">
          {groups.map((group) => (
            <section
              key={group.id}
              className="rounded-2xl bg-white border border-[#E2E8F0] p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
            >
              <h2 className="text-base font-extrabold text-[#0D1E38] mb-4">
                {group.title}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {group.tiles.map((tile) => {
                  const Icon = tile.icon;
                  return (
                    <button
                      key={tile.id}
                      type="button"
                      onClick={tile.onClick}
                      className="group w-full rounded-2xl border border-[#E2E8F0] bg-white hover:border-[#CBD5E1] hover:bg-[#F8FAFC]/80 p-4 flex items-center justify-between gap-3 transition-all text-start"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <span
                          className={`w-11 h-11 shrink-0 rounded-xl flex items-center justify-center ${group.iconBg} ${group.iconColor}`}
                        >
                          <Icon className="w-5 h-5" />
                        </span>
                        <div className="min-w-0 space-y-1">
                          <p className="text-sm font-extrabold text-[#0D1E38] group-hover:text-[#10284A]">
                            {tile.title}
                          </p>
                          <p className="text-xs text-[#64748B] leading-relaxed">
                            {tile.desc}
                          </p>
                          {tile.badge && (
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold mt-1 ${tile.badge.className}`}
                            >
                              {tile.badge.label}
                            </span>
                          )}
                        </div>
                      </div>
                      <ChevronIcon className="w-4 h-4 shrink-0 text-[#94A3B8] group-hover:text-[#475569] transition-colors" />
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    );
  }

  const activeMeta = subPageTitles[subPage];
  const ActiveIcon = activeMeta.icon;

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Breadcrumb + Back */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-[#64748B]">
          <button
            type="button"
            onClick={() => setSubPage('hub')}
            className="hover:text-[#0D1E38] transition-colors"
          >
            {isAr ? 'الإعدادات' : 'Settings'}
          </button>
          <span>{isAr ? '‹' : '›'}</span>
          <span className="text-[#0D1E38]">{activeMeta.title}</span>
        </div>

        <button
          type="button"
          onClick={() => setSubPage('hub')}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#CBD5E1] text-xs font-bold text-[#0D1E38] transition-colors"
        >
          <BackChevron className="w-3.5 h-3.5" />
          {isAr ? 'العودة للإعدادات' : 'Back to Settings'}
        </button>
      </div>

      {/* Header */}
      <div className="flex items-start gap-3.5">
        <span
          className={`w-12 h-12 shrink-0 rounded-2xl flex items-center justify-center ${activeMeta.iconBg} ${activeMeta.iconColor}`}
        >
          <ActiveIcon className="w-6 h-6" />
        </span>
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold text-[#0D1E38]">{activeMeta.title}</h1>
          <p className="text-sm text-[#64748B]">{activeMeta.desc}</p>
        </div>
      </div>

      {/* === SUBPAGE: LANGUAGE & CURRENCY === */}
      {subPage === 'language_currency' && (
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#334155]">
                {isAr ? 'لغة المتجر' : 'Store Language'}
              </span>
              <select
                value={storeLang}
                onChange={(e) => setStoreLang(e.target.value as AppLanguage)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl bg-white focus:outline-none focus:border-[#1E40AF]"
              >
                <option value="ar">{isAr ? 'العربية (RTL)' : 'Arabic (RTL)'}</option>
                <option value="en">{isAr ? 'الإنجليزية (LTR)' : 'English (LTR)'}</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#334155]">
                {isAr ? 'البلد' : 'Country'}
              </span>
              <select
                value={storeCountry}
                onChange={(e) => setStoreCountry(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl bg-white focus:outline-none focus:border-[#1E40AF]"
              >
                {STORE_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {isAr ? c.nameAr : c.nameEn}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#334155]">
                {isAr ? 'العملة' : 'Currency'}
              </span>
              <select
                value={storeCurrency}
                onChange={(e) => setStoreCurrency(e.target.value as CurrencyCode)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl bg-white focus:outline-none focus:border-[#1E40AF]"
              >
                {(Object.keys(CURRENCY_LABELS) as CurrencyCode[]).map((code) => (
                  <option key={code} value={code}>
                    {isAr ? `${CURRENCY_LABELS[code].ar} (${code})` : `${CURRENCY_LABELS[code].en} (${code})`}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#334155]">
                {isAr ? 'شكل عرض السعر' : 'Price Format'}
              </span>
              <select
                value={currencyFormat}
                onChange={(e) => setCurrencyFormat(e.target.value as CurrencyFormat)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl bg-white focus:outline-none focus:border-[#1E40AF]"
              >
                <option value="symbol_after">{isAr ? 'الرمز بعد الرقم (450 ج.م)' : 'Symbol after (450 EGP)'}</option>
                <option value="symbol_before">{isAr ? 'الرمز قبل الرقم (ج.م 450)' : 'Symbol before (EGP 450)'}</option>
                <option value="code">{isAr ? 'كود العملة (450 EGP)' : 'Currency code (450 EGP)'}</option>
              </select>
            </label>
          </div>

          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 flex items-center justify-between gap-3">
            <span className="text-xs font-bold text-[#64748B]">
              {isAr ? 'معاينة شكل السعر في متجرك:' : 'Live price preview:'}
            </span>
            <span dir="auto" className="text-lg font-extrabold text-[#0D1E38]">
              {formatPricePreview(450, storeCurrency, currencyFormat, storeLang)}
            </span>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                void putProjectAndCommerce(
                  { language: storeLang, country: storeCountry, currency: storeCurrency },
                  { currencyFormat },
                  isAr ? 'تم حفظ اللغة والعملة بنجاح.' : 'Language & currency saved.'
                )
              }
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E40AF] hover:bg-[#10284A] disabled:opacity-60 text-white text-xs font-extrabold transition-colors"
            >
              <Save className="w-4 h-4" />
              {saving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : (isAr ? 'حفظ التغييرات' : 'Save Changes')}
            </button>
          </div>
        </div>
      )}

      {/* === SUBPAGE: CONTACT === */}
      {subPage === 'contact' && (
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#334155]">
                {isAr ? 'رقم واتساب المتجر' : 'WhatsApp Number'}
              </span>
              <input
                dir="ltr"
                value={whatsappInput}
                onChange={(e) => onWhatsappChange(e.target.value)}
                placeholder="2010xxxxxxxx"
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl text-start focus:outline-none focus:border-[#1E40AF]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#334155]">
                {isAr ? 'رقم الهاتف للاتصال' : 'Phone Number'}
              </span>
              <input
                dir="ltr"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="010xxxxxxxx"
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl text-start focus:outline-none focus:border-[#1E40AF]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#334155]">
                {isAr ? 'البريد الإلكتروني' : 'Contact Email'}
              </span>
              <input
                dir="ltr"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="hello@mystore.com"
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl text-start focus:outline-none focus:border-[#1E40AF]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#334155]">
                {isAr ? 'حساب إنستجرام' : 'Instagram Handle'}
              </span>
              <input
                dir="ltr"
                value={instagramHandle}
                onChange={(e) => setInstagramHandle(e.target.value)}
                placeholder="@yourstore"
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl text-start focus:outline-none focus:border-[#1E40AF]"
              />
            </label>
          </div>

          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-[#0D1E38]">
                {isAr ? 'إظهار زر واتساب العائم في المتجر' : 'Show Floating WhatsApp Button'}
              </p>
              <p className="text-xs text-[#64748B]">
                {isAr ? 'يساعد العملاء يراسلوك مباشرة من أي صفحة.' : 'Lets shoppers chat with you directly from any page.'}
              </p>
            </div>
            <ToggleSwitch
              checked={showWaBtn}
              onChange={setShowWaBtn}
              label={isAr ? 'إظهار زر واتساب' : 'Show WhatsApp button'}
            />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                if (!isValidEmail(contactEmail)) {
                  onToast(isAr ? 'اكتب بريد إلكتروني صحيح.' : 'Enter a valid email address.');
                  return;
                }
                void putProjectAndCommerce(
                  {
                    pages: {
                      ...project.pages,
                      whatsappNumber: whatsappInput.trim(),
                      contactPhone: contactPhone.trim(),
                      contactEmail: contactEmail.trim(),
                      instagramHandle: instagramHandle.trim(),
                    },
                  },
                  { showWhatsappButton: showWaBtn },
                  isAr ? 'تم حفظ بيانات التواصل.' : 'Contact details saved.'
                );
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E40AF] hover:bg-[#10284A] disabled:opacity-60 text-white text-xs font-extrabold transition-colors"
            >
              <Save className="w-4 h-4" />
              {saving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : (isAr ? 'حفظ التغييرات' : 'Save Changes')}
            </button>
          </div>
        </div>
      )}

      {/* === SUBPAGE: SHOP LOCATION === */}
      {subPage === 'shop_location' && (
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row gap-4 items-start">
            <div className="w-full sm:w-44 aspect-[4/3] rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] overflow-hidden flex items-center justify-center shrink-0">
              {shopPhotoUrl ? (
                <img src={shopPhotoUrl} alt={isAr ? 'صورة المحل' : 'Shop photo'} className="w-full h-full object-cover" />
              ) : (
                <div className="text-center p-3 text-[#94A3B8]">
                  <Store className="w-7 h-7 mx-auto mb-1" />
                  <p className="text-[11px] font-bold">{isAr ? 'صورة المحل' : 'Shop Photo'}</p>
                </div>
              )}
            </div>
            <div className="flex-1 space-y-2.5 w-full">
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-[#334155]">
                  {isAr ? 'رابط صورة المحل (اختياري)' : 'Shop Photo URL (optional)'}
                </span>
                <input
                  dir="ltr"
                  value={shopPhotoUrl.startsWith('data:') ? '' : shopPhotoUrl}
                  onChange={(e) => setShopPhotoUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-xl text-start focus:outline-none focus:border-[#1E40AF]"
                />
              </label>
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#CBD5E1] hover:bg-[#F8FAFC] text-xs font-bold text-[#0D1E38] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {isAr ? 'رفع صورة من جهازك' : 'Upload from device'}
                <input type="file" accept="image/*" onChange={handleShopPhotoUpload} className="hidden" />
              </label>
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-[#334155] inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#7C3AED]" />
              {isAr ? 'عنوان المحل' : 'Shop Address'}
            </span>
            <input
              dir={shopAddress ? 'auto' : isAr ? 'rtl' : 'ltr'}
              value={shopAddress}
              onChange={(e) => setShopAddress(e.target.value)}
              placeholder={isAr ? 'مثال: 14 شارع التحرير، الدقي، الجيزة' : 'e.g. 14 Tahrir St, Dokki, Giza'}
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#1E40AF]"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#334155]">
                {isAr ? 'مواعيد العمل' : 'Opening Hours'}
              </span>
              <input
                dir={shopHours ? 'auto' : isAr ? 'rtl' : 'ltr'}
                value={shopHours}
                onChange={(e) => setShopHours(e.target.value)}
                placeholder={isAr ? 'يوميًا من 11 صباحًا حتى 10 مساءً' : 'Daily 11 AM – 10 PM'}
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#1E40AF]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#334155]">
                {isAr ? 'رابط خرائط جوجل' : 'Google Maps URL'}
              </span>
              <input
                dir="ltr"
                value={shopMapUrl}
                onChange={(e) => setShopMapUrl(e.target.value)}
                placeholder="https://maps.google.com/..."
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl text-start focus:outline-none focus:border-[#1E40AF]"
              />
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                if (!isValidHttpUrl(shopMapUrl)) {
                  onToast(isAr ? 'رابط خرائط جوجل غير صحيح.' : 'Enter a valid Google Maps URL.');
                  return;
                }
                void putProjectAndCommerce(
                  { pages: { ...project.pages, location: shopAddress.trim() } },
                  {
                    shopPhotoUrl: shopPhotoUrl.trim(),
                    shopAddress: shopAddress.trim(),
                    shopHours: shopHours.trim(),
                    shopMapUrl: shopMapUrl.trim(),
                  },
                  isAr ? 'تم حفظ بيانات محلّك.' : 'Shop details saved.'
                );
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E40AF] hover:bg-[#10284A] disabled:opacity-60 text-white text-xs font-extrabold transition-colors"
            >
              <Save className="w-4 h-4" />
              {saving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : (isAr ? 'حفظ التغييرات' : 'Save Changes')}
            </button>
          </div>
        </div>
      )}

      {/* === SUBPAGE: DOMAIN === */}
      {subPage === 'domain' && (
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-5">
          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-[#334155]">
              {isAr ? 'الدومين الفرعي لمتجرك (Subdomain)' : 'Store Subdomain'}
            </span>
            <div dir="ltr" className="flex items-center border border-[#CBD5E1] rounded-xl overflow-hidden focus-within:border-[#1E40AF]">
              <input
                value={slugInput}
                onChange={(e) => onSlugChange(sanitizeSubdomainSlug(e.target.value))}
                className="flex-1 px-3.5 py-2.5 text-sm font-bold text-start focus:outline-none"
              />
              <span className="px-3 py-2.5 bg-[#F8FAFC] border-s border-[#E2E8F0] text-xs font-bold text-[#475569]">
                .{rootDomain}
              </span>
            </div>
          </label>

          <div className="p-4 rounded-xl bg-[#0D1E38] text-white space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <p className="font-bold text-[#93C5FD]">
                {isAr ? 'إعداد Wildcard Subdomain (Vercel / Cloudflare / Hostinger)' : 'Wildcard Subdomain DNS Setup'}
              </p>
              <button
                type="button"
                onClick={() => void copyValue('dns', 'Type: CNAME | Name: * | Value: cname.vercel-dns.com')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold"
              >
                {copiedKey === 'dns' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'dns' ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ السجل' : 'Copy')}
              </button>
            </div>
            <p dir="ltr" className="text-start font-mono text-emerald-300 bg-black/25 rounded-lg px-3 py-2">
              Type: CNAME | Name: * | Value: cname.vercel-dns.com
            </p>
            <p className="text-[#CBD5E1] leading-relaxed" dir="auto">
              {isAr
                ? `رابط متجرك المباشر: ${subdomainUrl} — ولوحة التحكم: ${adminPortalUrl}`
                : `Store URL: ${subdomainUrl} — Admin panel: ${adminPortalUrl}`}
            </p>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setSaving(true);
                void onSaveDomainAndBase().finally(() => setSaving(false));
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E40AF] hover:bg-[#10284A] disabled:opacity-60 text-white text-xs font-extrabold transition-colors"
            >
              <Save className="w-4 h-4" />
              {saving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : (isAr ? 'حفظ الرابط والدومين' : 'Save Domain')}
            </button>
          </div>
        </div>
      )}

      {/* === SUBPAGE: PAYMENTS === */}
      {subPage === 'payments' && (
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4">
          {/* COD */}
          <div className="rounded-xl border border-[#E2E8F0] p-4 flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <p className="text-sm font-extrabold text-[#0D1E38]">
                  {isAr ? 'الدفع عند الاستلام' : 'Cash on Delivery (COD)'}
                </p>
                {codEnabled && (
                  <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-bold">
                    {isAr ? 'مفعّل' : 'Active'}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#64748B]">
                {isAr ? 'يدفع العميل نقدًا للمندوب عند استلام الطلب.' : 'Customer pays cash upon delivery.'}
              </p>
            </div>
            <ToggleSwitch checked={codEnabled} onChange={setCodEnabled} label="COD" />
          </div>

          {/* Partial COD */}
          <div className="rounded-xl border border-[#E2E8F0] p-4 flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-sm font-extrabold text-[#0D1E38]">
                {isAr ? 'دفع عربون لتأكيد الطلب' : 'Deposit to Confirm Order'}
              </p>
              <p className="text-xs text-[#64748B]">
                {isAr ? 'يقلل الطلبات الوهمية والمرتجعات بشكل كبير.' : 'Helps reduce unconfirmed orders and returns.'}
              </p>
            </div>
            <ToggleSwitch checked={partialCodEnabled} onChange={setPartialCodEnabled} label="Partial COD" />
          </div>

          {/* InstaPay */}
          <div className="rounded-xl border border-[#E2E8F0] p-4 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <p className="text-sm font-extrabold text-[#0D1E38]">
                  {isAr ? 'إنستاباي (InstaPay)' : 'InstaPay'}
                </p>
                <p className="text-xs text-[#64748B]">
                  {isAr ? 'اعرض حساب إنستاباي للعميل عند الدفع للتحويل المباشر.' : 'Show your InstaPay address for manual transfers.'}
                </p>
              </div>
              <ToggleSwitch checked={instapayEnabled} onChange={setInstapayEnabled} label="InstaPay" />
            </div>
            {instapayEnabled && (
              <input
                dir="ltr"
                value={instapayHandle}
                onChange={(e) => setInstapayHandle(e.target.value)}
                placeholder="yourname@instapay"
                className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-xl text-start focus:outline-none focus:border-[#1E40AF]"
              />
            )}
          </div>

          {/* Vodafone Cash */}
          <div className="rounded-xl border border-[#E2E8F0] p-4 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <p className="text-sm font-extrabold text-[#0D1E38]">
                  {isAr ? 'فودافون كاش' : 'Vodafone Cash'}
                </p>
                <p className="text-xs text-[#64748B]">
                  {isAr ? 'اعرض رقم المحفظة لاستقبال التحويلات مباشرة.' : 'Display your wallet number for manual transfers.'}
                </p>
              </div>
              <ToggleSwitch checked={vodafoneEnabled} onChange={setVodafoneEnabled} label="Vodafone Cash" />
            </div>
            {vodafoneEnabled && (
              <input
                dir="ltr"
                value={vodafoneNumber}
                onChange={(e) => setVodafoneNumber(e.target.value)}
                placeholder="010xxxxxxxx"
                className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-xl text-start focus:outline-none focus:border-[#1E40AF]"
              />
            )}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                void patchCommerce(
                  {
                    codEnabled,
                    partialCodEnabled,
                    instapayEnabled,
                    instapayHandle: instapayHandle.trim(),
                    vodafoneCashEnabled: vodafoneEnabled,
                    vodafoneCashNumber: vodafoneNumber.trim(),
                  },
                  isAr ? 'تم حفظ إعدادات الدفع.' : 'Payment settings saved.'
                )
              }
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E40AF] hover:bg-[#10284A] disabled:opacity-60 text-white text-xs font-extrabold transition-colors"
            >
              <Save className="w-4 h-4" />
              {saving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : (isAr ? 'حفظ إعدادات الدفع' : 'Save Payments')}
            </button>
          </div>
        </div>
      )}

      {/* === SUBPAGE: SHIPPING === */}
      {subPage === 'shipping' && (
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#334155]">
                {isAr ? 'شحن مجاني للطلبات فوق' : 'Free shipping over'} ({project.currency})
              </span>
              <input
                type="number"
                min={0}
                max={100000}
                value={freeShippingThreshold}
                onChange={(e) => setFreeShippingThreshold(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#1E40AF]"
              />
              <span className="text-[11px] text-[#64748B]">
                {isAr ? 'اكتب 0 لو عايز الشحن دايمًا حسب المنطقة.' : 'Enter 0 to always charge by zone.'}
              </span>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#334155]">
                {isAr ? 'مدة الاستبدال والاسترجاع (أيام)' : 'Return Policy Window (days)'}
              </span>
              <input
                type="number"
                min={1}
                max={60}
                value={returnDays}
                onChange={(e) => onReturnDaysChange(Math.max(1, Math.min(60, Number(e.target.value) || 14)))}
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#1E40AF]"
              />
            </label>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-extrabold text-[#0D1E38]">
              {isAr ? 'مصاريف الشحن حسب المنطقة' : 'Shipping Rates by Zone'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(Object.keys(ZONE_META) as EgyptShippingZone[]).map((zone) => {
                const info = ZONE_META[zone];
                return (
                  <div key={zone} className="rounded-xl border border-[#E2E8F0] p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-[#0D1E38]">{isAr ? info.ar : info.en}</p>
                        <p className="text-[11px] text-[#64748B]">{isAr ? info.descAr : info.descEn}</p>
                      </div>
                      <span className="text-[11px] font-bold text-[#64748B]">{project.currency}</span>
                    </div>
                    <input
                      type="number"
                      min={0}
                      max={1000}
                      value={shippingRates[zone]}
                      onChange={(e) =>
                        setShippingRates((prev) => ({
                          ...prev,
                          [zone]: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-3 py-2 text-sm font-bold border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1E40AF]"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                void patchCommerce(
                  {
                    shippingRates,
                    freeShippingThreshold,
                    returnPolicyDays: returnDays,
                  },
                  isAr ? 'تم حفظ إعدادات الشحن.' : 'Shipping settings saved.'
                )
              }
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E40AF] hover:bg-[#10284A] disabled:opacity-60 text-white text-xs font-extrabold transition-colors"
            >
              <Save className="w-4 h-4" />
              {saving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : (isAr ? 'حفظ إعدادات الشحن' : 'Save Shipping')}
            </button>
          </div>
        </div>
      )}

      {/* === SUBPAGE: ORDERS === */}
      {subPage === 'orders' && (
        <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-5">
          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-[#334155]">
              {isAr ? 'رسالة قبل تأكيد الطلب' : 'Message Before Order Confirmation'}
            </span>
            <textarea
              rows={3}
              dir={orderConfirmMessage ? 'auto' : isAr ? 'rtl' : 'ltr'}
              value={orderConfirmMessage}
              onChange={(e) => setOrderConfirmMessage(e.target.value)}
              placeholder={
                isAr
                  ? 'مثال: شكرًا لطلبك! هنتواصل معاك على واتساب خلال ساعة لتأكيد الموعد والشحن.'
                  : 'e.g. Thanks for your order! We will confirm delivery via WhatsApp within 1 hour.'
              }
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#1E40AF]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-[#334155]">
              {isAr ? 'بريد إشعارات الطلبات الجديدة' : 'Order Notification Email'}
            </span>
            <input
              dir="ltr"
              type="email"
              value={orderNotifyEmail}
              onChange={(e) => setOrderNotifyEmail(e.target.value)}
              placeholder="orders@mystore.com"
              className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl text-start focus:outline-none focus:border-[#1E40AF]"
            />
          </label>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                if (!isValidEmail(orderNotifyEmail)) {
                  onToast(isAr ? 'اكتب بريد إلكتروني صحيح للإشعارات.' : 'Enter a valid notification email.');
                  return;
                }
                void patchCommerce(
                  {
                    orderConfirmMessage: orderConfirmMessage.trim(),
                    orderNotifyEmail: orderNotifyEmail.trim(),
                  },
                  isAr ? 'تم حفظ إعدادات الطلبات.' : 'Order settings saved.'
                );
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E40AF] hover:bg-[#10284A] disabled:opacity-60 text-white text-xs font-extrabold transition-colors"
            >
              <Save className="w-4 h-4" />
              {saving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : (isAr ? 'حفظ التغييرات' : 'Save Changes')}
            </button>
          </div>
        </div>
      )}

      {/* === SUBPAGE: TEAM === */}
      {subPage === 'team' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-4">
            <h3 className="text-sm font-extrabold text-[#0D1E38]">
              {isAr ? 'إضافة عضو جديد' : 'Add Team Member'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                dir={newMemberName ? 'auto' : isAr ? 'rtl' : 'ltr'}
                value={newMemberName}
                onChange={(e) => setNewMemberName(e.target.value)}
                placeholder={isAr ? 'الاسم' : 'Name'}
                className="px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:border-[#1E40AF]"
              />
              <input
                dir="ltr"
                type="email"
                value={newMemberEmail}
                onChange={(e) => setNewMemberEmail(e.target.value)}
                placeholder="member@email.com"
                className="px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl text-start focus:outline-none focus:border-[#1E40AF]"
              />
              <select
                value={newMemberRole}
                onChange={(e) => setNewMemberRole(e.target.value as TeamRole)}
                className="px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl bg-white focus:outline-none focus:border-[#1E40AF]"
              >
                {(Object.keys(ROLE_LABELS) as TeamRole[]).map((role) => (
                  <option key={role} value={role}>
                    {isAr ? ROLE_LABELS[role].ar : ROLE_LABELS[role].en}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveTeamAdd()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1E40AF] hover:bg-[#10284A] disabled:opacity-60 text-white text-xs font-extrabold"
              >
                <Plus className="w-4 h-4" />
                {isAr ? 'إضافة للفريق' : 'Add Member'}
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#E2E8F0] divide-y divide-[#E2E8F0]">
            {/* Store owner row */}
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-[#0D1E38]" dir="auto">
                  {project.ownerName || project.analysis.brandName}
                </p>
                <p className="text-xs text-[#64748B]" dir="ltr">
                  {project.ownerEmail}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold shrink-0">
                {isAr ? 'مالك المتجر' : 'Store Owner'}
              </span>
            </div>

            {teamMembers.map((member) => (
              <div key={member.id} className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-[#0D1E38]" dir="auto">
                    {member.name}
                  </p>
                  <p className="text-xs text-[#64748B]" dir="ltr">
                    {member.email}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="px-2.5 py-1 rounded-full bg-[#F1F5F9] text-[#334155] text-[11px] font-bold">
                    {isAr ? ROLE_LABELS[member.role].ar : ROLE_LABELS[member.role].en}
                  </span>
                  <button
                    type="button"
                    aria-label={isAr ? 'حذف العضو' : 'Remove member'}
                    onClick={() => void handleRemoveMember(member.id)}
                    className="p-1.5 rounded-lg text-[#94A3B8] hover:text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* === SUBPAGE: SUBSCRIPTION === */}
      {subPage === 'subscription' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold">
                  {isAr ? 'نشط' : 'Active'}
                </span>
                <h2 className="text-xl font-extrabold text-[#0D1E38]">
                  {project.sitePlan?.packageTier || (isAr ? 'باقة سويفت ستور المجانية' : 'Swift Store Starter')}
                </h2>
                <p className="text-xs text-[#64748B]" dir="auto">
                  {project.analysis.brandName} · {project.ownerEmail}
                </p>
              </div>
              <a
                href={supportWhatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1E40AF] hover:bg-[#10284A] text-white text-xs font-extrabold"
              >
                <MessageCircle className="w-4 h-4" />
                {isAr ? 'ترقية الباقة عبر واتساب' : 'Upgrade via WhatsApp'}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4">
                <p className="text-xs text-[#64748B] font-bold">{isAr ? 'المنتجات المضافة' : 'Products'}</p>
                <p className="text-2xl font-extrabold text-[#0D1E38] mt-1">{project.products.length}</p>
              </div>
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4">
                <p className="text-xs text-[#64748B] font-bold">{isAr ? 'زيارات المتجر' : 'Store Views'}</p>
                <p className="text-2xl font-extrabold text-[#0D1E38] mt-1">{project.preview.viewsCount || 0}</p>
              </div>
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4">
                <p className="text-xs text-[#64748B] font-bold">{isAr ? 'حالة المتجر' : 'Store Status'}</p>
                <p className="text-lg font-extrabold text-[#15803D] mt-1.5">
                  {project.status === 'published'
                    ? isAr ? 'منشور ومباشر' : 'Published'
                    : isAr ? 'قيد التجهيز' : 'Draft / Ready'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
