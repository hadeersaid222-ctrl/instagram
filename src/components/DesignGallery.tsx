import { useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CreditCard,
  Globe,
  Monitor,
  Play,
  RefreshCw,
  Scale,
  Share2,
  ShoppingBag,
  SlidersHorizontal,
  Smartphone,
  Store,
  Tablet,
  X,
} from 'lucide-react';
import { buildMerchantAdminUrl, buildStoreSubdomainUrl } from '../utils/merchantPortal';
import type {
  AppLanguage,
  AppRoute,
  DesignDirection,
  PaymentPreference,
  SiteType,
  StoreProject,
} from '../types/store';
import {
  FULL_SITE_FEATURES,
  FULL_SITE_PAGES,
  QUICK_DESIGN_EDITS,
  QUICK_WEBSITE_EDITS,
  WEBSITE_FEATURES,
  WEBSITE_PAGES,
  applyQuickDesignEdit,
  buildDesignDirections,
  formatPackagePrice,
  getPackagesForSiteType,
} from '../utils/designDirections';
import { isValidEmail, resolveProjectSiteType } from '../utils/storeLogic';
import { STORE_ADDONS, calcAddonsTotal } from '../utils/commerce';
import {
  DIRECTION_NAME_AR,
  HEADER_STYLE_AR,
  PACKAGE_AR,
  PLAN_FEATURE_AR,
  PLAN_PAGE_AR,
  QUICK_EDIT_AR,
  STORE_JOURNEY_AR,
  WEBSITE_JOURNEY_AR,
} from '../utils/arabicLocale';
import { BrandLogo } from './BrandLogo';
import { DirectionPreviewCanvas } from './DirectionPreviewCanvas';

interface DesignGalleryProps {
  lang?: AppLanguage;
  project: StoreProject;
  agencyName: string;
  previewDomain: string;
  onUpdateProject: (updated: StoreProject) => void;
  onNavigate: (route: AppRoute) => void;
}

type GalleryStage = 'gallery' | 'plan' | 'checkout' | 'confirmed';
type DeviceMode = 'desktop' | 'tablet' | 'mobile';

const CUSTOMER_JOURNEY_STEPS = [
  {
    num: '1',
    title: 'Order request',
    desc: 'Shopper browses your Instagram-born storefront, adds products to bag, or submits an order request.',
  },
  {
    num: '2',
    title: 'Your dashboard',
    desc: 'Order or launch inquiry lands immediately inside your agency workspace with design & product details.',
  },
  {
    num: '3',
    title: 'WhatsApp & email',
    desc: 'Follow up with the customer on WhatsApp or email to confirm delivery address, payment, or kickoff details.',
  },
  {
    num: '4',
    title: 'Order confirmed',
    desc: 'Status moves to Won / Confirmed, ready for fulfillment or custom store deployment.',
  },
];

const WEBSITE_JOURNEY_STEPS = [
  {
    num: '1',
    title: 'Inquiry request',
    desc: 'Visitor explores your services, work highlights, and submits a quote or consultation request.',
  },
  {
    num: '2',
    title: 'Your dashboard',
    desc: 'Client inquiry lands immediately inside your workspace with requested service and contact details.',
  },
  {
    num: '3',
    title: 'WhatsApp & email',
    desc: 'Follow up with the prospective client on WhatsApp or email to book a discovery call.',
  },
  {
    num: '4',
    title: 'Project confirmed',
    desc: 'Status moves to Won / Confirmed, ready for onboarding and kickoff.',
  },
];

const DEFAULT_WEBSITE_PAGES = ['home', 'services', 'portfolio', 'about', 'contact', 'booking'];
const DEFAULT_STORE_PAGES = ['home', 'shop', 'product', 'about', 'contact', 'faq'];
const DEFAULT_WEBSITE_FEATURES = ['whatsapp_direct', 'quote_form', 'bilingual_rtl', 'seo_domain'];
const DEFAULT_STORE_FEATURES = ['whatsapp_orders', 'cod', 'bilingual_rtl', 'seo_domain'];

export function DesignGallery({
  lang = 'ar',
  project,
  agencyName,
  previewDomain,
  onUpdateProject,
  onNavigate,
}: DesignGalleryProps) {
  const initialSiteType = resolveProjectSiteType(project);
  const isAr = lang === 'ar' || project.language === 'ar';
  const initialBatch = (() => {
    const id = project.selectedDirectionId || '';
    return /^(dir-w[456]|dir-d[456])$/.test(id) ? 1 : 0;
  })();
  const [siteType, setSiteType] = useState<SiteType>(initialSiteType);
  const isWebsite = siteType === 'business_website';
  const [batchIndex, setBatchIndex] = useState(initialBatch);
  const [directions, setDirections] = useState<DesignDirection[]>(() =>
    buildDesignDirections(project, initialBatch, initialSiteType)
  );
  const [selectedDirId, setSelectedDirId] = useState<string>(() => {
    const initialDirs = buildDesignDirections(project, initialBatch, initialSiteType);
    if (project.selectedDirectionId && initialDirs.some((d) => d.id === project.selectedDirectionId)) {
      return project.selectedDirectionId;
    }
    return initialDirs[0]?.id || (initialSiteType === 'business_website' ? 'dir-w1' : 'dir-d1');
  });
  const [stage, setStage] = useState<GalleryStage>('gallery');
  const [device, setDevice] = useState<DeviceMode>('desktop');
  const [copiedShare, setCopiedShare] = useState(false);

  // Preview & optional design edits modal
  const [editingDir, setEditingDir] = useState<DesignDirection | null>(null);
  const [editInstruction, setEditInstruction] = useState('');
  const [editBusy, setEditBusy] = useState(false);
  const [editFeedback, setEditFeedback] = useState('');
  const editTextareaRef = useRef<HTMLTextAreaElement>(null);
  const previewPaneRef = useRef<HTMLDivElement>(null);

  // Customer journey simulator modal
  const [journeyOpen, setJourneyOpen] = useState(false);
  const [journeyStep, setJourneyStep] = useState(0);

  // Before vs After comparison modal
  const [compareOpen, setCompareOpen] = useState(false);

  // Step 3: Plan your full site
  const [selectedPages, setSelectedPages] = useState<string[]>(() => {
    if (project.sitePlan?.selectedPages && project.sitePlan.selectedPages.length > 0) {
      return project.sitePlan.selectedPages;
    }
    return resolveProjectSiteType(project) === 'business_website'
      ? DEFAULT_WEBSITE_PAGES
      : DEFAULT_STORE_PAGES;
  });
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>(() => {
    if (project.sitePlan?.selectedFeatures && project.sitePlan.selectedFeatures.length > 0) {
      return project.sitePlan.selectedFeatures;
    }
    return resolveProjectSiteType(project) === 'business_website'
      ? DEFAULT_WEBSITE_FEATURES
      : DEFAULT_STORE_FEATURES;
  });
  const [selectedPackage, setSelectedPackage] = useState<
    'Free Preview' | 'Starter Store' | 'Growth WooCommerce' | 'Agency Custom'
  >(project.sitePlan?.packageTier || 'Starter Store');
  const [billingModel, setBillingModel] = useState<'one_time' | 'monthly'>(
    project.sitePlan?.billingModel || 'one_time'
  );
  const [selectedAddons, setSelectedAddons] = useState<string[]>(
    project.sitePlan?.selectedAddons || []
  );

  // Step 4: Payment & Launch Request
  const [paymentPref, setPaymentPref] = useState<PaymentPreference>(
    project.sitePlan?.paymentPreference || 'instapay_bank'
  );
  const [clientName, setClientName] = useState(project.ownerName || '');
  const [clientEmail, setClientEmail] = useState(project.ownerEmail || project.pages.contactEmail || '');
  const [clientPhone, setClientPhone] = useState(project.pages.whatsappNumber || '');
  const [launchNotes, setLaunchNotes] = useState(project.sitePlan?.notes || '');
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [confirmedLeadId, setConfirmedLeadId] = useState('');

  const availablePages = isWebsite ? WEBSITE_PAGES : FULL_SITE_PAGES;
  const availableFeatures = isWebsite ? WEBSITE_FEATURES : FULL_SITE_FEATURES;
  const availablePackages = getPackagesForSiteType(siteType);
  const activeJourneySteps = isAr
    ? isWebsite
      ? WEBSITE_JOURNEY_AR
      : STORE_JOURNEY_AR
    : isWebsite
      ? WEBSITE_JOURNEY_STEPS
      : CUSTOMER_JOURNEY_STEPS;
  const activeQuickEdits = isWebsite ? QUICK_WEBSITE_EDITS : QUICK_DESIGN_EDITS;
  const getPkgAr = (id: string) =>
    PACKAGE_AR[`${isWebsite ? 'website' : 'store'}:${id}`];
  const getDirName = (dir: DesignDirection) =>
    (isAr && DIRECTION_NAME_AR[dir.id]?.name) || dir.name;

  const activeDirection =
    directions.find((d) => d.id === selectedDirId) || directions[0];

  const handleSwitchSiteType = async (nextType: SiteType) => {
    if (nextType === siteType) return;
    setSiteType(nextType);
    const nextDirs = buildDesignDirections(project, batchIndex, nextType);
    setDirections(nextDirs);
    setSelectedDirId(nextDirs[0].id);
    setEditingDir(null);
    setSelectedPages(nextType === 'business_website' ? DEFAULT_WEBSITE_PAGES : DEFAULT_STORE_PAGES);
    setSelectedFeatures(
      nextType === 'business_website' ? DEFAULT_WEBSITE_FEATURES : DEFAULT_STORE_FEATURES
    );
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteType: nextType,
          selectedDirectionId: nextDirs[0].id,
          analysis: {
            ...project.analysis,
            siteType: nextType,
            siteTypeReason: '',
          },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        onUpdateProject(data.project);
      }
    } catch {
      // Keep local switch active even if background persist fails
    }
  };

  const handleCycleDirections = () => {
    const nextBatch = (batchIndex + 1) % 2;
    setBatchIndex(nextBatch);
    const nextDirs = buildDesignDirections(project, nextBatch, siteType);
    setDirections(nextDirs);
    setSelectedDirId(nextDirs[0].id);
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/?preview=${encodeURIComponent(project.preview.slug)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    }
  };

  const persistDirectionToProject = async (dir: DesignDirection, nextAnnouncement?: string) => {
    const mergedCustom = [
      ...(project.customDirections || []).filter((c) => c.id !== dir.id),
      dir,
    ];
    const updatedPayload = {
      siteType,
      selectedDirectionId: dir.id,
      customDirections: mergedCustom,
      analysis: {
        ...project.analysis,
        siteType,
        colors: dir.colors,
        typography: dir.typography,
      },
      pages: {
        ...project.pages,
        announcementText: nextAnnouncement ?? dir.announcementText ?? project.pages.announcementText,
        heroCtaText: dir.heroCtaText ?? project.pages.heroCtaText,
      },
    };
    const res = await fetch(`/api/projects/${project.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedPayload),
    });
    if (res.ok) {
      const data = await res.json();
      onUpdateProject(data.project);
    }
  };

  const getQuickEditLabel = (preset: string) => (isAr && QUICK_EDIT_AR[preset]) || preset;

  const isPresetInInput = (preset: string) => {
    const label = getQuickEditLabel(preset);
    const sep = isAr ? '،' : ',';
    const parts = editInstruction
      .split(new RegExp(`[${sep},]`))
      .map((p) => p.trim())
      .filter(Boolean);
    return parts.includes(label) || parts.includes(preset);
  };

  const toggleQuickEditChip = (preset: string) => {
    const label = getQuickEditLabel(preset);
    const sep = isAr ? '، ' : ', ';
    setEditInstruction((prev) => {
      const parts = prev
        .split(/[،,]/)
        .map((p) => p.trim())
        .filter(Boolean);
      const exists = parts.includes(label) || parts.includes(preset);
      const nextParts = exists
        ? parts.filter((p) => p !== label && p !== preset)
        : [...parts, label];
      return nextParts.join(sep);
    });
    setEditFeedback('');
    setTimeout(() => editTextareaRef.current?.focus(), 0);
  };

  const scrollToAddedSectionIfNeeded = (
    prevDir: DesignDirection,
    nextDir: DesignDirection,
    instructionText: string
  ) => {
    const lower = instructionText.toLowerCase();
    const askedForSection = /testimonial|review|آراء|اراء|تقييمات|ريفيو|شهادات|pricing|package|plans|باقات|أسعار|اسعار|خطط|opening hour|hours|مواعيد العمل|ساعات/.test(
      lower
    );
    const addedSection =
      (!prevDir.showTestimonials && nextDir.showTestimonials) ||
      (!prevDir.showPricing && nextDir.showPricing) ||
      (!prevDir.showHours && nextDir.showHours) ||
      (askedForSection && (nextDir.showTestimonials || nextDir.showPricing || nextDir.showHours));
    if (!addedSection) return;
    requestAnimationFrame(() => {
      setTimeout(() => {
        const el = previewPaneRef.current?.querySelector('[data-sec="optional-edits"]');
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    });
  };

  const handleApplyEdit = async (instructionText: string, preferLocal = false) => {
    const trimmed = instructionText.trim();
    if (!editingDir || !trimmed) return;
    const prevDir = editingDir;
    setEditBusy(true);
    setEditFeedback('');

    const presetLabels = new Set(
      activeQuickEdits.flatMap((preset) => [preset, getQuickEditLabel(preset)])
    );
    const parts = trimmed
      .split(/[،,]/)
      .map((p) => p.trim())
      .filter(Boolean);
    const isPurePresets = parts.length > 0 && parts.every((p) => presetLabels.has(p));

    try {
      if (preferLocal || isPurePresets) {
        const local = applyQuickDesignEdit(
          editingDir,
          trimmed,
          project.pages.announcementText,
          isAr ? 'ar' : 'en'
        );
        setEditingDir(local.direction);
        setDirections((prev) => prev.map((d) => (d.id === local.direction.id ? local.direction : d)));
        setEditFeedback(local.summary);
        setEditInstruction('');
        scrollToAddedSectionIfNeeded(prevDir, local.direction, trimmed);
        await persistDirectionToProject(local.direction, local.announcementText);
        return;
      }

      const res = await fetch('/api/ai/apply-design-edit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instruction: trimmed,
          direction: editingDir,
          announcementText: project.pages.announcementText,
          brandName: project.analysis.brandName,
          language: isAr ? 'ar' : 'en',
        }),
      });

      let nextDir: DesignDirection;
      let nextAnnouncement: string;
      let summary: string;

      if (res.ok) {
        const data = await res.json();
        nextDir = {
          ...editingDir,
          colors: { ...editingDir.colors, ...(data.colors || {}) },
          typography: data.typography || editingDir.typography,
          headerStyle: data.headerStyle || editingDir.headerStyle,
          announcementText: data.announcementText ?? editingDir.announcementText,
          heroCtaText: data.heroCtaText ?? editingDir.heroCtaText,
          showTestimonials:
            typeof data.showTestimonials === 'boolean'
              ? data.showTestimonials
              : editingDir.showTestimonials,
          showPricing:
            typeof data.showPricing === 'boolean'
              ? data.showPricing
              : editingDir.showPricing,
          showHours:
            typeof data.showHours === 'boolean'
              ? data.showHours
              : editingDir.showHours,
          editHistory: [...(editingDir.editHistory || []), trimmed],
        };
        nextAnnouncement = data.announcementText ?? project.pages.announcementText;
        summary = data.summary || (isAr ? 'تم تحديث اتجاه التصميم بنجاح.' : 'AI updated your design direction.');
      } else {
        const local = applyQuickDesignEdit(
          editingDir,
          trimmed,
          project.pages.announcementText,
          isAr ? 'ar' : 'en'
        );
        nextDir = local.direction;
        nextAnnouncement = local.announcementText;
        summary = local.summary;
      }

      setEditingDir(nextDir);
      setDirections((prev) => prev.map((d) => (d.id === nextDir.id ? nextDir : d)));
      setEditFeedback(summary);
      setEditInstruction('');
      scrollToAddedSectionIfNeeded(prevDir, nextDir, trimmed);
      await persistDirectionToProject(nextDir, nextAnnouncement);
    } catch {
      const local = applyQuickDesignEdit(
        editingDir,
        trimmed,
        project.pages.announcementText,
        isAr ? 'ar' : 'en'
      );
      setEditingDir(local.direction);
      setDirections((prev) => prev.map((d) => (d.id === local.direction.id ? local.direction : d)));
      setEditFeedback(local.summary);
      setEditInstruction('');
      scrollToAddedSectionIfNeeded(prevDir, local.direction, trimmed);
    } finally {
      setEditBusy(false);
    }
  };

  const handleUseDesign = async (dir: DesignDirection) => {
    setSelectedDirId(dir.id);
    setEditingDir(null);
    await persistDirectionToProject(dir);
    setStage('plan');
  };

  const toggleItem = (list: string[], id: string, setter: (next: string[]) => void, required?: boolean) => {
    if (required) return;
    setter(list.includes(id) ? list.filter((item) => item !== id) : [...list, id]);
  };

  const handleCheckoutSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setCheckoutError('');
    if (!clientName.trim()) {
      setCheckoutError(isAr ? 'اكتب اسمك بالكامل لو سمحت.' : 'Please enter your full name.');
      return;
    }
    if (!isValidEmail(clientEmail)) {
      setCheckoutError(isAr ? 'اكتب بريد إلكتروني صحيح.' : 'Please enter a valid email address.');
      return;
    }
    if (clientPhone.trim().length < 6) {
      setCheckoutError(isAr ? 'اكتب رقم تليفون أو واتساب صحيح.' : 'Please enter a valid phone or WhatsApp number.');
      return;
    }

    setCheckoutBusy(true);
    try {
      const pkgLabel =
        selectedPackage === 'Free Preview' ? 'Starter Store' : selectedPackage;
      const summaryReq = [
        `Design: ${activeDirection.code} — ${activeDirection.name}`,
        `Package: ${selectedPackage} (${billingModel === 'monthly' ? 'Monthly Retainer' : 'One-Time'})`,
        `Payment: ${
          paymentPref === 'instapay_bank'
            ? 'InstaPay / Bank Transfer'
            : paymentPref === 'vodafone_cash'
              ? 'Vodafone Cash'
              : paymentPref === 'deposit_kickoff'
                ? 'Deposit on Kickoff Call'
                : 'Card Payment Link (after review)'
        }`,
        `Pages: ${selectedPages.join(', ')}`,
        `Features: ${selectedFeatures.join(', ')}`,
        selectedAddons.length > 0
          ? `Add-ons: ${selectedAddons.join(', ')} (+${calcAddonsTotal(selectedAddons, isAr ? 'EGP' : project.currency)} ${isAr ? 'EGP' : project.currency})`
          : '',
        launchNotes.trim() ? `Notes: ${launchNotes.trim()}` : '',
      ]
        .filter(Boolean)
        .join(' | ');

      const leadRes = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: project.id,
          name: clientName.trim(),
          brandName: project.analysis.brandName,
          email: clientEmail.trim(),
          phone: clientPhone.trim(),
          productCount: isWebsite
            ? `${project.products.length} highlights`
            : `${project.products.length} products`,
          preferredPackage: pkgLabel,
          requirements: summaryReq,
        }),
      });
      const leadData = await leadRes.json();
      if (!leadRes.ok) {
        setCheckoutError(leadData.error || (isAr ? 'ما قدرناش نبعت طلب الإطلاق. جرّب تاني.' : 'Could not submit your launch request.'));
        return;
      }

      const sitePlan = {
        selectedPages,
        selectedFeatures,
        selectedAddons,
        packageTier: selectedPackage,
        billingModel,
        paymentPreference: paymentPref,
        notes: launchNotes.trim(),
        leadId: leadData.lead?.id,
        submittedAt: new Date().toISOString(),
      };

      const projRes = await fetch(`/api/projects/${project.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteType,
          selectedDirectionId: activeDirection.id,
          sitePlan,
          analysis: {
            ...project.analysis,
            siteType,
            colors: activeDirection.colors,
            typography: activeDirection.typography,
          },
          pages: {
            ...project.pages,
            announcementText: activeDirection.announcementText ?? project.pages.announcementText,
            heroCtaText: activeDirection.heroCtaText ?? project.pages.heroCtaText,
          },
        }),
      });
      if (projRes.ok) {
        const updated = await projRes.json();
        onUpdateProject(updated.project);
      }

      setConfirmedLeadId(leadData.lead?.id || '');
      setStage('confirmed');
    } catch {
      setCheckoutError(isAr ? 'مشكلة في الشبكة. حاول تبعت الطلب تاني.' : 'Network error submitting request. Please try again.');
    } finally {
      setCheckoutBusy(false);
    }
  };

  const selectedPackageMeta =
    availablePackages.find((p) => p.id === selectedPackage) || availablePackages[1];
  const addonsCurrency = isAr ? 'EGP' : project.currency;
  const addonsTotal = calcAddonsTotal(selectedAddons, addonsCurrency);
  const formatAddonsTotal = () =>
    addonsCurrency === 'EGP'
      ? `${addonsTotal.toLocaleString('en-US')} ج.م`
      : `$${addonsTotal.toLocaleString('en-US')}`;

  const basePackagePriceLabel =
    billingModel === 'monthly'
      ? isAr
        ? selectedPackageMeta.egpMonthly ||
          getPkgAr(selectedPackageMeta.id)?.priceEgp ||
          selectedPackageMeta.egpPrice
        : selectedPackageMeta.usdMonthly || selectedPackageMeta.usdPrice
      : isAr && getPkgAr(selectedPackageMeta.id)?.priceEgp
        ? getPkgAr(selectedPackageMeta.id)!.priceEgp
        : formatPackagePrice(selectedPackageMeta, project.currency, 'one_time');

  const estimatedTotalLabel = (() => {
    if (addonsTotal <= 0) return basePackagePriceLabel;
    if (billingModel === 'one_time') {
      const numericMatch = basePackagePriceLabel.match(/^[\$]?([\d,]+)/);
      if (numericMatch && !/custom|مخصص/i.test(basePackagePriceLabel)) {
        const baseNum = Number(numericMatch[1].replace(/,/g, ''));
        if (Number.isFinite(baseNum)) {
          const sum = baseNum + addonsTotal;
          return addonsCurrency === 'EGP'
            ? `${sum.toLocaleString('en-US')} ج.م`
            : `$${sum.toLocaleString('en-US')}`;
        }
      }
    }
    return `${basePackagePriceLabel} + ${formatAddonsTotal()}`;
  })();

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      style={isAr ? { fontFamily: '"IBM Plex Sans Arabic", "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif' } : undefined}
      className="min-h-screen bg-[#F6F7FB] text-[#0B1120] flex flex-col"
    >
      {/* Top Bar inspired by Mondovo Design Gallery */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E2E8F0] h-15 px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() =>
              stage === 'gallery'
                ? onNavigate({ page: 'dashboard' })
                : stage === 'plan'
                  ? setStage('gallery')
                  : stage === 'checkout'
                    ? setStage('plan')
                    : onNavigate({ page: 'dashboard' })
            }
            aria-label={isAr ? 'رجوع' : 'Go back'}
            className="p-2 rounded-lg text-[#334155] hover:text-[#0B1120] hover:bg-[#EEF2F7] transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          </button>
          <BrandLogo tone="light" size="sm" label="Swift Store" />
          <span className="text-[#CBD5E1]" aria-hidden="true">|</span>
          <span className="text-sm font-medium text-[#334155] truncate">
            {isAr
              ? stage === 'gallery'
                ? 'معرض التصاميم'
                : stage === 'plan'
                  ? 'خطة الموقع الكاملة'
                  : stage === 'checkout'
                    ? 'الدفع والإطلاق'
                    : 'تم تأكيد الطلب'
              : stage === 'gallery'
                ? 'Design Gallery'
                : stage === 'plan'
                  ? 'Plan Your Full Site'
                  : stage === 'checkout'
                    ? 'Payment & Launch'
                    : 'Request Confirmed'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {stage === 'gallery' && (
            <div className="flex items-center gap-0.5 p-1 rounded-xl bg-[#EEF2F7] border border-[#E2E8F0]" role="group" aria-label={isAr ? 'معاينة حجم الشاشة' : 'Preview viewport'}>
              {([
                { id: 'desktop', icon: Monitor, label: isAr ? 'كمبيوتر' : 'Desktop' },
                { id: 'tablet', icon: Tablet, label: isAr ? 'تابلت' : 'Tablet' },
                { id: 'mobile', icon: Smartphone, label: isAr ? 'موبايل' : 'Mobile' },
              ] as const).map(({ id, icon: Icon, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDevice(id)}
                  title={label}
                  aria-label={label}
                  aria-pressed={device === id}
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-all whitespace-nowrap ${
                    device === id
                      ? 'bg-[#4F46E5] text-white shadow-xs'
                      : 'text-[#475569] hover:text-[#0B1120] hover:bg-white/60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden lg:inline">{label}</span>
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleShare}
            className="px-3 py-1.5 text-xs font-semibold text-[#0B1120] bg-white border border-[#E2E8F0] hover:bg-[#EEF2F7] rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            {copiedShare ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
            {isAr ? (copiedShare ? 'تم النسخ' : 'مشاركة') : copiedShare ? 'Copied' : 'Share'}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Journey Banner matching Mondovo "Beyond the website" bar */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <p className="text-sm font-bold text-[#0B1120] truncate">
              {isAr ? `${project.analysis.brandName} · ما بعد الموقع` : `${project.analysis.brandName} · Beyond the website`}
            </p>
            <p className="text-xs text-[#334155]">
              {isAr
                ? isWebsite
                  ? 'طلب استشارة ← لوحة التحكم ← واتساب وإيميل ← تأكيد المشروع'
                  : 'طلب شراء ← لوحة التحكم ← واتساب وإيميل ← تأكيد الطلب'
                : isWebsite
                  ? 'Inquiry request → Your dashboard → WhatsApp & email → Project confirmed'
                  : 'Order request → Your dashboard → WhatsApp & email → Order confirmed'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="px-4 py-2 text-xs font-semibold text-[#4F46E5] bg-[#EEF2FF] border border-[#C7D2FE] hover:border-[#4F46E5] rounded-xl inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <Scale className="w-3.5 h-3.5" />
              {isAr ? 'مقارنة قبل وبعد' : 'Before vs After'}
            </button>
            <button
              type="button"
              onClick={() => {
                setJourneyStep(0);
                setJourneyOpen(true);
              }}
              className="px-4 py-2 text-xs font-semibold text-[#0B1120] bg-white border border-[#CBD5E1] hover:border-[#4F46E5] hover:text-[#4F46E5] rounded-xl inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              {isAr ? 'جرّب رحلة العميل' : 'Try the customer journey'}
            </button>
          </div>
        </div>

        {/* 3-Step Horizontal Flow Indicator */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {([
            {
              num: 1,
              title: isAr ? 'معاينة الصفحة الرئيسية' : 'Preview a homepage',
              desc: isAr
                ? isWebsite
                  ? 'افتح أي تصميم لمعاينة خدماتك وأعمالك مباشرة.'
                  : 'افتح أي تصميم لمعاينته مباشرة مع منتجاتك.'
                : isWebsite
                  ? 'Open any design to inspect your services and highlights live.'
                  : 'Open any design to inspect it live with products.',
              active: stage === 'gallery' && !editingDir,
              done: stage !== 'gallery',
              onClick: () => setStage('gallery'),
            },
            {
              num: 2,
              title: isAr ? 'تعديلات تصميم اختيارية' : 'Optional design edits',
              desc: isAr
                ? '«اجعل الهيدر أغمق»، «أضف ساعات العمل»...'
                : '"Make the header darker", "add opening hours"...',
              active: Boolean(editingDir),
              done: stage === 'plan' || stage === 'checkout' || stage === 'confirmed',
              onClick: () => {
                setStage('gallery');
                setEditingDir(activeDirection);
              },
            },
            {
              num: 3,
              title: isAr ? 'الخطة والإطلاق' : 'Plan & checkout',
              desc: isAr
                ? 'اختر الصفحات والمزايا وأرسل طلب الإطلاق.'
                : 'Choose pages, features, and submit your launch plan.',
              active: stage === 'plan' || stage === 'checkout' || stage === 'confirmed',
              done: stage === 'confirmed',
              onClick: () => setStage('plan'),
            },
          ]).map((step) => (
            <button
              key={step.num}
              type="button"
              onClick={step.onClick}
              className={`text-start px-4 py-3.5 rounded-xl border transition-colors flex items-start gap-3 ${
                step.active
                  ? 'bg-white border-[#4F46E5] ring-1 ring-[#4F46E5]/20'
                  : 'bg-white border-[#E2E8F0] hover:border-[#4F46E5]/40'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                  step.done
                    ? 'bg-emerald-100 text-emerald-700'
                    : step.active
                      ? 'bg-[#4F46E5] text-white'
                      : 'bg-[#EEF2F7] text-[#334155]'
                }`}
              >
                {step.done ? <Check className="w-3.5 h-3.5" /> : step.num}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0B1120]">{step.title}</p>
                <p className="text-xs text-[#64748B] mt-0.5">{step.desc}</p>
              </div>
            </button>
          ))}
        </div>

        {/* STAGE 1: 3-DESIGN GALLERY */}
        {stage === 'gallery' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-[#0B1120]">
                  {isAr
                    ? isWebsite
                      ? 'تصاميم موقعك الـ 3'
                      : 'تصاميم متجرك الـ 3'
                    : isWebsite
                      ? 'Your 3 website designs'
                      : 'Your 3 store designs'}
                </h1>
                <p className="text-sm text-[#334155] mt-1">
                  {isAr
                    ? isWebsite
                      ? 'تصاميم موقع تعريفي مخصصة بدون سلة تسوق. يمكنك التبديل إلى متجر إلكتروني في أي وقت.'
                      : 'تصاميم متجر إلكتروني مخصصة بالكتالوج والطلب. يمكنك التبديل إلى موقع تعريفي في أي وقت.'
                    : project.analysis.siteTypeReason &&
                        (isWebsite
                          ? /website/i.test(project.analysis.siteTypeReason)
                          : /online store/i.test(project.analysis.siteTypeReason))
                      ? `${project.analysis.siteTypeReason.replace(/\.$/, '')}. Switch anytime between Website and Store.`
                      : isWebsite
                        ? 'Showing tailored business website designs without a shopping cart. Switch anytime to Store.'
                        : 'Showing tailored online store designs with catalog & checkout. Switch anytime to Website.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div
                  className="inline-flex items-center p-1 rounded-xl bg-white border border-[#CBD5E1]"
                  role="radiogroup"
                  aria-label={isAr ? 'نوع الموقع' : 'Site type'}
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={isWebsite}
                    onClick={() => void handleSwitchSiteType('business_website')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      isWebsite
                        ? 'bg-[#4F46E5] text-white'
                        : 'text-[#334155] hover:text-[#0B1120]'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    {isAr ? 'موقع تعريفي' : 'Website'}
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={!isWebsite}
                    onClick={() => void handleSwitchSiteType('ecommerce')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      !isWebsite
                        ? 'bg-[#4F46E5] text-white'
                        : 'text-[#334155] hover:text-[#0B1120]'
                    }`}
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    {isAr ? 'متجر إلكتروني' : 'Store'}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleCycleDirections}
                  className="px-4 py-2 text-xs font-semibold text-[#0B1120] bg-white border border-[#CBD5E1] hover:border-[#4F46E5] hover:text-[#4F46E5] rounded-xl inline-flex items-center gap-2 whitespace-nowrap transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {isAr ? '+ اتجاه تصميم آخر' : '+ Another direction'}
                </button>
              </div>
            </div>

            <div
              className={`grid gap-5 ${
                device === 'tablet'
                  ? 'grid-cols-1 xl:grid-cols-2'
                  : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {directions.map((dir) => {
                const isSelected = dir.id === selectedDirId;
                return (
                  <article
                    key={dir.id}
                    className={`bg-white rounded-2xl border overflow-hidden flex flex-col transition-colors ${
                      isSelected
                        ? 'border-[#4F46E5] ring-1 ring-[#4F46E5]/20'
                        : 'border-[#E2E8F0] hover:border-[#4F46E5]/50'
                    }`}
                  >
                    <div className="px-4 py-2.5 border-b border-[#E2E8F0] flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#0B1120]">{dir.code}</span>
                        {isSelected && (
                          <span className="text-[#4F46E5] font-semibold">
                            {isAr ? '· التصميم الحالي' : '· Current design'}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[10.5px] text-[#64748B] truncate">
                          {device === 'mobile'
                            ? isAr ? 'موبايل · اسكرول' : 'Mobile · scroll'
                            : device === 'tablet'
                              ? isAr ? 'تابلت · اسكرول' : 'Tablet · scroll'
                              : isAr ? 'كمبيوتر · اسكرول' : 'Desktop · scroll'}
                        </span>
                        <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                          <span className="w-3 h-3 rounded-full border border-black/10" style={{ backgroundColor: dir.colors.surface }} />
                          <span className="w-3 h-3 rounded-full border border-black/10" style={{ backgroundColor: dir.colors.primary }} />
                          <span className="w-3 h-3 rounded-full border border-black/10" style={{ backgroundColor: dir.colors.accent }} />
                        </div>
                      </div>
                    </div>

                    <div
                      className={`border-b border-[#E2E8F0] ${
                        device === 'desktop' ? '' : 'bg-[#EEF2F7] py-4 px-3 flex justify-center'
                      }`}
                    >
                      {device === 'mobile' ? (
                        <div className="w-full max-w-[300px] rounded-[34px] bg-[#0B1120] p-2.5 shadow-xl border border-slate-800">
                          <div className="w-16 h-3 rounded-full bg-black/80 mx-auto mb-2 flex items-center justify-center">
                            <span className="w-6 h-0.5 rounded-full bg-slate-700" />
                          </div>
                          <div className="h-[500px] overflow-y-auto overflow-x-hidden rounded-[22px] bg-white">
                            <DirectionPreviewCanvas
                              project={project}
                              direction={dir}
                              mode="full"
                              viewport="mobile"
                              siteTypeOverride={siteType}
                            />
                          </div>
                          <div className="w-20 h-1 rounded-full bg-white/30 mx-auto mt-2" />
                        </div>
                      ) : device === 'tablet' ? (
                        <div className="w-full max-w-[540px] rounded-[24px] bg-[#0B1120] p-2.5 shadow-lg border border-slate-800">
                          <div className="w-1.5 h-1.5 rounded-full bg-slate-600 mx-auto mb-1.5" />
                          <div className="h-[460px] overflow-y-auto overflow-x-hidden rounded-[14px] bg-white">
                            <DirectionPreviewCanvas
                              project={project}
                              direction={dir}
                              mode="full"
                              viewport="tablet"
                              siteTypeOverride={siteType}
                            />
                          </div>
                        </div>
                      ) : (
                        <DirectionPreviewCanvas
                          project={project}
                          direction={dir}
                          mode="card"
                          viewport="desktop"
                          siteTypeOverride={siteType}
                        />
                      )}
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <p className="text-sm font-bold text-[#0B1120]">
                          {(isAr && DIRECTION_NAME_AR[dir.id]?.name) || dir.name}
                        </p>
                        <p className="text-xs text-[#334155] mt-1 leading-relaxed">
                          {(isAr && DIRECTION_NAME_AR[dir.id]?.tagline) || dir.tagline}
                        </p>
                        <p className="text-[11px] text-[#64748B] mt-2">
                          {isAr
                            ? `الرئيسية · ${dir.typography === 'luxury_serif' ? 'خط عربي كلاسيكي' : 'خط عصري واضح'} · ${HEADER_STYLE_AR[dir.headerStyle] || dir.headerStyle}`
                            : `Homepage · ${dir.typography === 'luxury_serif' ? 'Serif headings' : 'Modern sans'} · ${dir.headerStyle} header`}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditFeedback('');
                            setEditingDir(dir);
                          }}
                          className="py-2 px-3 text-xs font-semibold text-[#4F46E5] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-lg transition-colors"
                        >
                          {isAr ? 'معاينة وتعديل' : 'Preview & edit'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUseDesign(dir)}
                          className="py-2 px-3 text-xs font-semibold text-white bg-[#0B1120] hover:bg-[#4F46E5] rounded-lg transition-colors"
                        >
                          {isAr ? 'اختيار التصميم' : 'Use this design'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* STAGE 3: PLAN YOUR FULL SITE */}
        {stage === 'plan' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-6">
              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4">
                <div>
                  <h1 className="text-xl font-bold text-[#0B1120]">
                    {isAr ? (isWebsite ? 'خطط لموقعك الكامل' : 'خطط لمتجرك الكامل') : 'Plan your full site'}
                  </h1>
                  <p className="text-sm text-[#334155] mt-1">
                    {isAr ? (
                      <>
                        اختار الصفحات والمزايا اللي عايزها تتنفذ مع تصميم{' '}
                        <strong>
                          {activeDirection.code} ({getDirName(activeDirection)})
                        </strong>
                        .
                      </>
                    ) : (
                      <>
                        Choose the pages and features to build with design{' '}
                        <strong>
                          {activeDirection.code} ({activeDirection.name})
                        </strong>
                        .
                      </>
                    )}
                  </p>
                </div>

                <div className="pt-2">
                  <h2 className="text-sm font-bold text-[#0B1120] mb-3">
                    {isAr ? 'الصفحات اللي هتتحط في الموقع' : 'Pages to include'}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {availablePages.map((pg) => {
                      const checked = selectedPages.includes(pg.id);
                      const arMeta = PLAN_PAGE_AR[pg.id];
                      return (
                        <button
                          key={pg.id}
                          type="button"
                          onClick={() => toggleItem(selectedPages, pg.id, setSelectedPages, pg.required)}
                          className={`text-start p-3.5 rounded-xl border transition-colors flex items-start gap-3 ${
                            checked
                              ? 'border-[#4F46E5] bg-[#F4F5FF]'
                              : 'border-[#E2E8F0] bg-white hover:border-[#4F46E5]/40'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${
                              checked ? 'bg-[#4F46E5] text-white' : 'border border-[#CBD5E1] bg-white'
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5" />}
                          </span>
                          <div>
                            <p className="text-xs font-bold text-[#0B1120]">
                              {(isAr && arMeta?.label) || pg.label}
                              {pg.required ? (isAr ? ' (أساسية)' : ' (Included)') : ''}
                            </p>
                            <p className="text-xs text-[#64748B] mt-0.5">
                              {(isAr && arMeta?.desc) || pg.desc}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#E2E8F0]">
                  <h2 className="text-sm font-bold text-[#0B1120] mb-3">
                    {isAr
                      ? isWebsite
                        ? 'مزايا الموقع التعريفي'
                        : 'مزايا المتجر الإلكتروني'
                      : isWebsite
                        ? 'Website features'
                        : 'Commerce features'}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {availableFeatures.map((ft) => {
                      const checked = selectedFeatures.includes(ft.id);
                      const arMeta = PLAN_FEATURE_AR[ft.id];
                      return (
                        <button
                          key={ft.id}
                          type="button"
                          onClick={() => toggleItem(selectedFeatures, ft.id, setSelectedFeatures)}
                          className={`text-start p-3.5 rounded-xl border transition-colors flex items-start gap-3 ${
                            checked
                              ? 'border-[#4F46E5] bg-[#F4F5FF]'
                              : 'border-[#E2E8F0] bg-white hover:border-[#4F46E5]/40'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${
                              checked ? 'bg-[#4F46E5] text-white' : 'border border-[#CBD5E1] bg-white'
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5" />}
                          </span>
                          <div>
                            <p className="text-xs font-bold text-[#0B1120]">
                              {(isAr && arMeta?.label) || ft.label}
                            </p>
                            <p className="text-xs text-[#64748B] mt-0.5">
                              {(isAr && arMeta?.desc) || ft.desc}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-[#0B1120]">
                      {isAr ? 'اختار باقة الإطلاق المناسبة ليك' : 'Choose your launch package'}
                    </h2>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {isAr
                        ? 'مناسب للدفع عبر إنستاباي، فودافون كاش، والدفع عند الاستلام، والشحن عبر بوسطة وأرامكس.'
                        : 'Ready for InstaPay, Vodafone Cash, COD, and Bosta / Aramex shipping.'}
                    </p>
                  </div>
                  <div
                    className="inline-flex items-center p-1 rounded-xl bg-[#EEF2FF] border border-[#C7D2FE] shrink-0 self-start"
                    role="radiogroup"
                    aria-label={isAr ? 'نظام الدفع' : 'Billing model'}
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={billingModel === 'one_time'}
                      onClick={() => setBillingModel('one_time')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                        billingModel === 'one_time'
                          ? 'bg-white text-[#0B1120] shadow-xs'
                          : 'text-[#334155] hover:text-[#0B1120]'
                      }`}
                    >
                      {isAr ? 'دفعة واحدة' : 'One-time'}
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={billingModel === 'monthly'}
                      onClick={() => setBillingModel('monthly')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                        billingModel === 'monthly'
                          ? 'bg-[#4F46E5] text-white shadow-xs'
                          : 'text-[#334155] hover:text-[#0B1120]'
                      }`}
                    >
                      {isAr ? 'اشتراك شهري شامل الدعم' : 'Monthly retainer'}
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {availablePackages.map((pkg) => {
                    const active = selectedPackage === pkg.id;
                    const arPkg = getPkgAr(pkg.id);
                    const highlights = (isAr && arPkg?.highlights) || pkg.highlights;
                    const displayPrice =
                      billingModel === 'monthly'
                        ? isAr
                          ? pkg.egpMonthly || arPkg?.priceEgp || pkg.egpPrice
                          : pkg.usdMonthly || pkg.usdPrice
                        : isAr && arPkg?.priceEgp
                          ? arPkg.priceEgp
                          : formatPackagePrice(pkg, project.currency, 'one_time');
                    const setupNote =
                      billingModel === 'monthly'
                        ? isAr
                          ? pkg.egpMonthlySetup
                          : pkg.usdMonthlySetup
                        : undefined;
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => setSelectedPackage(pkg.id)}
                        className={`text-start p-5 rounded-xl border transition-colors flex flex-col justify-between gap-3 ${
                          active
                            ? 'border-[#4F46E5] bg-[#F4F5FF] ring-1 ring-[#4F46E5]/20'
                            : 'border-[#E2E8F0] bg-white hover:border-[#4F46E5]/40'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-bold text-[#0B1120]">
                              {(isAr && arPkg?.name) || pkg.name}
                            </p>
                            <div className="text-end shrink-0">
                              <span className="font-mono text-xs font-bold text-[#4F46E5] tabular-nums whitespace-nowrap block">
                                {displayPrice}
                              </span>
                              {setupNote && (
                                <span className="text-[10px] text-[#64748B] block">
                                  + {setupNote}
                                </span>
                              )}
                            </div>
                          </div>
                          <p className="text-xs text-[#334155] mt-1 leading-relaxed">
                            {(isAr && arPkg?.tagline) || pkg.tagline}
                          </p>
                          <ul className="mt-3 space-y-1 text-xs text-[#64748B]">
                            {highlights.map((h) => (
                              <li key={h} className="flex items-center gap-1.5">
                                <Check className="w-3 h-3 text-[#4F46E5] shrink-0" />
                                {h}
                              </li>
                            ))}
                            {billingModel === 'monthly' && pkg.id !== 'Free Preview' && (
                              <li className="flex items-center gap-1.5 font-medium text-[#0B1120]">
                                <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                                {isAr ? 'استضافة + تعديلات ودعم شهري مستمر' : 'Hosting + ongoing updates & support'}
                              </li>
                            )}
                          </ul>
                        </div>
                        <p className="text-[11px] font-medium text-[#64748B]">
                          {isAr ? `مدة التسليم: ${arPkg?.delivery || pkg.delivery}` : `Timeline: ${pkg.delivery}`}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-[#0B1120]">
                    {isAr ? 'إضافات اختيارية بأسعار مرنة' : 'Optional modular add-ons'}
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {isAr
                      ? 'ابدأ بالسعر الاقتصادي وضيف بس اللي محتاجه وقت التشغيل أو بعد أول مبيعات.'
                      : 'Start lean and pick only the add-ons you need at launch or later.'}
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {STORE_ADDONS.map((addon) => {
                    const checked = selectedAddons.includes(addon.id);
                    return (
                      <button
                        key={addon.id}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => toggleItem(selectedAddons, addon.id, setSelectedAddons)}
                        className={`text-start p-3.5 rounded-xl border transition-colors flex items-start gap-3 ${
                          checked
                            ? 'border-[#4F46E5] bg-[#F4F5FF]'
                            : 'border-[#E2E8F0] bg-white hover:border-[#4F46E5]/40'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${
                            checked ? 'bg-[#4F46E5] text-white' : 'border border-[#CBD5E1] bg-white'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-bold text-[#0B1120]">
                              {isAr ? addon.arTitle : addon.enTitle}
                            </p>
                            <span className="font-mono text-[11px] font-bold text-[#4F46E5] whitespace-nowrap shrink-0 tabular-nums">
                              <span dir="ltr" className="inline-block">+{isAr ? addon.egpPrice.toLocaleString('en-US') : addon.usdPrice.toLocaleString('en-US')}</span>{' '}
                              {isAr ? `ج.م${addon.billing === 'yearly' ? ' / سنة' : addon.billing === 'monthly' ? ' / شهر' : ''}` : addon.billing === 'yearly' ? '/ yr' : addon.billing === 'monthly' ? '/ mo' : ''}
                            </span>
                          </div>
                          <p className="text-xs text-[#64748B] mt-0.5 leading-relaxed">
                            {isAr ? addon.arDesc : addon.enDesc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Sticky summary rail */}
            <aside className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-5 lg:sticky lg:top-20">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#4F46E5]">
                  {isAr ? 'ملخص اختيارك' : 'Selected Summary'}
                </p>
                <h3 className="text-lg font-bold text-[#0B1120]">
                  {activeDirection.code} — {getDirName(activeDirection)}
                </h3>
              </div>

              <div className="rounded-xl overflow-hidden border border-[#E2E8F0]">
                <DirectionPreviewCanvas
                  project={project}
                  direction={activeDirection}
                  mode="card"
                  siteTypeOverride={siteType}
                />
              </div>

              <div className="space-y-2 text-xs border-t border-[#E2E8F0] pt-4">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">{isAr ? 'عدد الصفحات' : 'Pages selected'}</span>
                  <span className="font-mono font-bold text-[#0B1120] tabular-nums">{selectedPages.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">{isAr ? 'عدد المزايا' : 'Features selected'}</span>
                  <span className="font-mono font-bold text-[#0B1120] tabular-nums">{selectedFeatures.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">{isAr ? 'الباقة' : 'Package'}</span>
                  <span className="font-semibold text-[#0B1120]">
                    {(isAr && getPkgAr(selectedPackageMeta.id)?.name) || selectedPackageMeta.name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">{isAr ? 'النظام' : 'Billing'}</span>
                  <span className="font-semibold text-[#0B1120]">
                    {billingModel === 'monthly'
                      ? isAr
                        ? 'اشتراك شهري'
                        : 'Monthly retainer'
                      : isAr
                        ? 'دفعة واحدة'
                        : 'One-time'}
                  </span>
                </div>
                {selectedAddons.length > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">
                      {isAr ? `إضافات (${selectedAddons.length})` : `Add-ons (${selectedAddons.length})`}
                    </span>
                    <span className="font-mono font-bold text-[#15803D] tabular-nums">
                      <span dir="ltr" className="inline-block">+{addonsTotal.toLocaleString('en-US')}</span>{' '}
                      {addonsCurrency === 'EGP' ? 'ج.م' : 'USD'}
                    </span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-[#E2E8F0] text-sm">
                  <span className="font-bold text-[#0B1120]">{isAr ? 'الإجمالي التقريبي' : 'Estimated Total'}</span>
                  <span className="font-mono font-bold text-[#4F46E5] tabular-nums text-end">
                    {estimatedTotalLabel}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStage('checkout')}
                className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#4F46E5] hover:bg-[#3730A3] rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
              >
                {isAr ? 'كمّل لبيانات الدفع والإطلاق' : 'Continue to Payment & Launch'}
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </button>

              <button
                type="button"
                onClick={() => setStage('gallery')}
                className="w-full py-2 text-xs font-medium text-[#334155] hover:text-[#0B1120]"
              >
                {isAr ? 'رجوع للتصاميم الـ 3' : '← Back to 3 homepage designs'}
              </button>
            </aside>
          </div>
        )}

        {/* STAGE 4: HONEST PAYMENT & LAUNCH CHECKOUT */}
        {stage === 'checkout' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start max-w-5xl mx-auto">
            <form
              onSubmit={handleCheckoutSubmit}
              className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-6"
            >
              <div>
                <h1 className="text-2xl font-bold text-[#0B1120]">
                  {isAr ? 'كمّل طلب الإطلاق' : 'Complete your launch request'}
                </h1>
                <p className="text-sm text-[#334155] mt-1">
                  {isAr
                    ? 'أكد بياناتك وطريقة الدفع المناسبة ليك — مش بيتخصم أي مبلغ من الكارت هنا.'
                    : 'Confirm your contact details and preferred payment method. No card charge happens on this screen.'}
                </p>
              </div>

              {checkoutError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                  {checkoutError}
                </div>
              )}

              <div className="space-y-2.5">
                <p className="text-xs font-bold text-[#0B1120]">
                  {isAr ? 'طريقة الدفع المفضلة' : 'Preferred payment method'}
                </p>
                {([
                  {
                    id: 'instapay_bank',
                    title: isAr ? 'إنستاباي / تحويل بنكي' : 'InstaPay / Bank Transfer',
                    desc: isAr
                      ? 'بنبعتلك بيانات التحويل الرسمية بعد مراجعة الصفحات والباقة المختارة.'
                      : 'We send official transfer details after reviewing your selected pages.',
                  },
                  {
                    id: 'vodafone_cash',
                    title: isAr ? 'فودافون كاش / محافظ إلكترونية' : 'Vodafone Cash / Mobile Wallet',
                    desc: isAr
                      ? 'تحويل سريع ومباشر من فودافون كاش أو أورنج/اتصالات كاش بعد الاتفاق.'
                      : 'Fast mobile wallet transfer inside Egypt after confirming your scope.',
                  },
                  {
                    id: 'deposit_kickoff',
                    title: isAr ? 'عربون 50% وقت مكالمة البداية' : '50% Deposit on Kickoff Call',
                    desc: isAr
                      ? 'راجع الجدول الزمني مع فريقنا على واتساب أو زووم قبل أي تحويل.'
                      : 'Review timeline with our team on WhatsApp or Zoom before paying.',
                  },
                  {
                    id: 'card_link',
                    title: isAr ? 'لينك دفع بالكارت أونلاين' : 'Online Card Payment Link',
                    desc: isAr
                      ? 'توصلك فاتورة ولينك دفع موثق عبر Paymob أو Stripe بعد الاتفاق.'
                      : 'Receive a verified Paymob / Stripe payment link upon approval.',
                  },
                ] as const).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPaymentPref(opt.id)}
                    className={`w-full text-start p-4 rounded-xl border transition-colors flex items-start gap-3 ${
                      paymentPref === opt.id
                        ? 'border-[#4F46E5] bg-[#F4F5FF]'
                        : 'border-[#E2E8F0] hover:border-[#4F46E5]/40'
                    }`}
                  >
                    <CreditCard className={`w-4 h-4 mt-0.5 shrink-0 ${paymentPref === opt.id ? 'text-[#4F46E5]' : 'text-[#64748B]'}`} />
                    <div>
                      <p className="text-sm font-semibold text-[#0B1120]">{opt.title}</p>
                      <p className="text-xs text-[#64748B] mt-0.5">{opt.desc}</p>
                    </div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="chk-name" className="block text-xs font-medium text-[#334155] mb-1">
                    {isAr ? 'الاسم بالكامل' : 'Full Name'}
                  </label>
                  <input
                    id="chk-name"
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder={isAr ? 'سلمى حسن' : 'Salma Hassan'}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  />
                </div>
                <div>
                  <label htmlFor="chk-phone" className="block text-xs font-medium text-[#334155] mb-1">
                    {isAr ? 'الموبايل / واتساب' : 'Phone / WhatsApp'}
                  </label>
                  <input
                    id="chk-phone"
                    type="tel"
                    dir="ltr"
                    required
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="+20 100 555 0192"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl text-start focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="chk-email" className="block text-xs font-medium text-[#334155] mb-1">
                  {isAr ? 'البريد الإلكتروني' : 'Email Address'}
                </label>
                <input
                  id="chk-email"
                  type="email"
                  dir="ltr"
                  required
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="founder@brand.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl text-start focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                />
              </div>

              <div>
                <label htmlFor="chk-notes" className="block text-xs font-medium text-[#334155] mb-1">
                  {isAr ? 'ملاحظات إضافية (اختياري)' : 'Launch Notes (optional)'}
                </label>
                <textarea
                  id="chk-notes"
                  rows={3}
                  value={launchNotes}
                  onChange={(e) => setLaunchNotes(e.target.value)}
                  placeholder={
                    isAr
                      ? 'اسم الدومين اللي في بالك، ميعاد الإطلاق، أو محافظات الشحن...'
                      : 'Desired domain name, target launch date, shipping cities...'
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4F46E5] resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={checkoutBusy}
                className="w-full py-3.5 px-5 text-sm font-semibold text-white bg-[#0B1120] hover:bg-[#4F46E5] disabled:opacity-60 rounded-xl transition-colors"
              >
                {checkoutBusy
                  ? isAr
                    ? 'جاري إرسال طلب الإطلاق...'
                    : 'Submitting Launch Request...'
                  : isAr
                    ? 'تأكيد الطلب وبدء الإطلاق'
                    : 'Confirm Order & Launch Request'}
              </button>
            </form>

            <aside className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-4">
              <h2 className="text-sm font-bold text-[#0B1120]">
                {isAr ? 'ملخص الطلب' : 'Order summary'}
              </h2>
              <div className="space-y-2 text-xs text-[#334155]">
                <div className="flex justify-between">
                  <span>{isAr ? 'البراند' : 'Brand'}</span>
                  <span className="font-semibold text-[#0B1120]">{project.analysis.brandName}</span>
                </div>
                <div className="flex justify-between">
                  <span>{isAr ? 'التصميم المختار' : 'Chosen Design'}</span>
                  <span className="font-semibold text-[#0B1120]">
                    {activeDirection.code} · {getDirName(activeDirection)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>{isAr ? 'عدد الصفحات' : 'Selected Pages'}</span>
                  <span className="font-mono font-bold tabular-nums">{selectedPages.length}</span>
                </div>
                <div className="flex justify-between">
                  <span>{isAr ? 'عدد المزايا' : 'Selected Features'}</span>
                  <span className="font-mono font-bold tabular-nums">{selectedFeatures.length}</span>
                </div>
                <div className="flex justify-between">
                  <span>{isAr ? 'الباقة' : 'Package'}</span>
                  <span className="font-semibold text-[#0B1120]">
                    {(isAr && getPkgAr(selectedPackageMeta.id)?.name) || selectedPackageMeta.name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>{isAr ? 'النظام' : 'Billing'}</span>
                  <span className="font-semibold text-[#0B1120]">
                    {billingModel === 'monthly'
                      ? isAr
                        ? 'اشتراك شهري'
                        : 'Monthly retainer'
                      : isAr
                        ? 'دفعة واحدة'
                        : 'One-time'}
                  </span>
                </div>
                {selectedAddons.length > 0 && (
                  <div className="flex justify-between">
                    <span>
                      {isAr ? `إضافات اختيارية (${selectedAddons.length})` : `Optional add-ons (${selectedAddons.length})`}
                    </span>
                    <span className="font-mono font-bold text-[#15803D] tabular-nums">
                      <span dir="ltr" className="inline-block">+{addonsTotal.toLocaleString('en-US')}</span>{' '}
                      {addonsCurrency === 'EGP' ? 'ج.م' : 'USD'}
                    </span>
                  </div>
                )}
                <div className="flex justify-between pt-3 border-t border-[#E2E8F0] text-sm font-bold text-[#0B1120]">
                  <span>{isAr ? 'الإجمالي التقريبي' : 'Estimated Total'}</span>
                  <span className="font-mono text-[#4F46E5] tabular-nums text-end">
                    {estimatedTotalLabel}
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-[#64748B] pt-2 border-t border-[#E2E8F0] leading-relaxed">
                {isAr ? (
                  <>
                    رابط المعاينة هيفضل شغال على{' '}
                    <span dir="ltr" className="font-mono inline-block">
                      {previewDomain}/{project.preview.slug}
                    </span>{' '}
                    لحد ما فريق {agencyName} يجهزلك الفاتورة وخطة البدء.
                  </>
                ) : (
                  <>
                    Preview link stays active at{' '}
                    <span className="font-mono">
                      {previewDomain}/{project.preview.slug}
                    </span>{' '}
                    while {agencyName} prepares your live store invoice and kickoff schedule.
                  </>
                )}
              </p>
            </aside>
          </div>
        )}

        {/* STAGE 5: CONFIRMATION */}
        {stage === 'confirmed' && (
          <div className="max-w-2xl mx-auto bg-white border border-[#E2E8F0] rounded-2xl p-8 sm:p-10 text-center space-y-5">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" strokeWidth={1.7} />
            <h1 className="text-2xl font-bold text-[#0B1120]">
              {isAr ? 'تم تأكيد طلب الإطلاق!' : 'Launch request confirmed'}
            </h1>
            <p className="text-sm text-[#334155] max-w-md mx-auto leading-relaxed">
              {isAr ? (
                <>
                  حفظنا تصميمك{' '}
                  <strong>
                    {activeDirection.code} ({getDirName(activeDirection)})
                  </strong>{' '}
                  مع {selectedPages.length} صفحات وباقة{' '}
                  <strong>{getPkgAr(selectedPackageMeta.id)?.name || selectedPackageMeta.name}</strong> لمشروع{' '}
                  <strong>{project.analysis.brandName}</strong>. فريق {agencyName} هيتواصل معاك على واتساب والإيميل بتفاصيل البدء والدفع.
                </>
              ) : (
                <>
                  Your chosen design{' '}
                  <strong>
                    {activeDirection.code} ({activeDirection.name})
                  </strong>
                  , {selectedPages.length} pages, and {selectedPackageMeta.name} plan are saved for{' '}
                  <strong>{project.analysis.brandName}</strong>. {agencyName} will follow up on WhatsApp &amp; email with payment instructions.
                </>
              )}
            </p>
            {confirmedLeadId && (
              <p className="font-mono text-xs text-[#64748B]">
                {isAr ? 'رقم المرجع: ' : 'Reference ID: '}
                <span dir="ltr" className="inline-block">{confirmedLeadId}</span>
              </p>
            )}
            <div className="bg-[#F6F7FB] border border-[#E2E8F0] rounded-xl p-4 text-start space-y-2 max-w-lg mx-auto">
              <div className="flex items-center gap-2 text-xs font-bold text-[#0B1120]">
                <Store className="w-4 h-4 text-[#2563EB]" />
                {isAr ? 'رابط متجرك ولوحة الإدارة الكاملة جاهزين' : 'Your store subdomain & admin portal are ready'}
              </div>
              <div className="space-y-1 text-xs">
                <p className="text-[#475569]">
                  {isAr ? 'رابط المتجر (Subdomain):' : 'Store subdomain:'}{' '}
                  <span dir="ltr" className="font-mono font-semibold text-[#2563EB] inline-block">
                    {buildStoreSubdomainUrl(project.preview.slug, previewDomain)}
                  </span>
                </p>
                <p className="text-[#475569]">
                  {isAr ? 'رابط لوحة الإدارة:' : 'Admin portal:'}{' '}
                  <span dir="ltr" className="font-mono font-semibold text-[#6D28D9] inline-block">
                    {buildMerchantAdminUrl(project.preview.slug, previewDomain, 'products/new?welcome=1')}
                  </span>
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
              <button
                type="button"
                onClick={() =>
                  onNavigate({
                    page: 'merchant-admin',
                    projectId: project.id,
                    slug: project.preview.slug,
                    tab: 'products_new',
                    welcome: true,
                  })
                }
                className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-l from-[#2563EB] to-[#6D28D9] hover:opacity-95 rounded-xl transition-opacity inline-flex items-center gap-2"
              >
                <Store className="w-4 h-4" />
                {isAr ? 'فتح لوحة إدارة المتجر الكاملة' : 'Open Full Merchant Admin'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'preview', slug: project.preview.slug })}
                className="px-5 py-2.5 text-sm font-semibold text-[#0B1120] bg-white border border-[#CBD5E1] hover:bg-[#EEF2F7] rounded-xl transition-colors"
              >
                {isAr ? 'افتح المعاينة المباشرة' : 'Open Live Preview'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'dashboard' })}
                className="px-5 py-2.5 text-sm font-semibold text-[#475569] bg-white border border-[#E2E8F0] hover:bg-[#EEF2F7] rounded-xl transition-colors"
              >
                {isAr ? 'روح للوحة التحكم' : 'Go to Dashboard'}
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Preview & Optional Design Edits Modal */}
      {editingDir && (
        <div
          className="fixed inset-0 z-50 bg-[#070B14]/65 backdrop-blur-xs p-3 sm:p-6 flex items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Preview and edit design direction"
        >
          <div className="bg-white w-full max-w-[1440px] h-[94vh] rounded-2xl border border-[#E2E8F0] shadow-2xl overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-[#0B1120] truncate">
                  {editingDir.code} · {(isAr && DIRECTION_NAME_AR[editingDir.id]?.name) || editingDir.name} —{' '}
                  {isAr ? 'معاينة وتعديلات اختيارية' : 'Preview & Optional Edits'}
                </h2>
                <p className="text-xs text-[#64748B]">
                  {isAr
                    ? 'طبّق تعديلات سريعة أو اكتب التعديل الذي تريده بالعربية أو الإنجليزية.'
                    : 'Apply quick visual tweaks or describe an edit in plain English or Arabic.'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleUseDesign(editingDir)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#4F46E5] hover:bg-[#3730A3] rounded-lg whitespace-nowrap"
                >
                  {isAr ? 'اختيار هذا التصميم ←' : 'Use this design →'}
                </button>
                <button
                  type="button"
                  aria-label="Close design editor"
                  onClick={() => setEditingDir(null)}
                  className="p-2 text-[#64748B] hover:text-[#0B1120] rounded-lg hover:bg-[#EEF2F7]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
              <div ref={previewPaneRef} className="lg:col-span-9 bg-[#EEF2F7] p-3 sm:p-5 overflow-y-auto h-full">
                <div
                  className={`mx-auto rounded-xl border border-[#CBD5E1] shadow-sm bg-white ${
                    device === 'mobile'
                      ? 'max-w-[390px]'
                      : device === 'tablet'
                        ? 'max-w-[768px]'
                        : 'w-full'
                  }`}
                >
                  <DirectionPreviewCanvas
                    project={project}
                    direction={editingDir}
                    mode="full"
                    viewport={device}
                    siteTypeOverride={siteType}
                  />
                </div>
              </div>

              <div className="lg:col-span-3 p-5 border-t lg:border-t-0 lg:border-s border-[#E2E8F0] flex flex-col gap-5 bg-white overflow-y-auto h-full">
                <div className="space-y-2.5">
                  <p className="text-xs font-bold text-[#0B1120] inline-flex items-center gap-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#4F46E5]" />
                    {isAr ? 'تعديلات تصميم اختيارية' : 'Optional design edits'}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {activeQuickEdits.map((preset) => {
                      const selected = isPresetInInput(preset);
                      return (
                        <button
                          key={preset}
                          type="button"
                          aria-pressed={selected}
                          disabled={editBusy}
                          onClick={() => toggleQuickEditChip(preset)}
                          className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                            selected
                              ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
                              : 'text-[#334155] bg-[#F6F7FB] border-[#E2E8F0] hover:border-[#4F46E5] hover:text-[#4F46E5]'
                          }`}
                        >
                          {getQuickEditLabel(preset)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleApplyEdit(editInstruction);
                  }}
                  className="space-y-2.5"
                >
                  <label htmlFor="design-edit-input" className="block text-xs font-semibold text-[#0B1120]">
                    {isAr ? 'صف التعديل المطلوب' : 'Describe an edit'}
                  </label>
                  <textarea
                    ref={editTextareaRef}
                    id="design-edit-input"
                    rows={3}
                    value={editInstruction}
                    onChange={(e) => setEditInstruction(e.target.value)}
                    placeholder={
                      isAr
                        ? 'اضغط على أي تعديل جاهز فوق أو اكتب طلبك هنا...'
                        : 'Click a quick edit above or describe your edit here...'
                    }
                    className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#4F46E5] resize-none"
                  />
                  <button
                    type="submit"
                    disabled={editBusy || !editInstruction.trim()}
                    className="w-full py-2.5 text-xs font-semibold text-white bg-[#4F46E5] hover:bg-[#3730A3] disabled:bg-[#94A3B8] disabled:cursor-not-allowed rounded-xl transition-colors"
                  >
                    {isAr
                      ? editBusy
                        ? 'جاري التطبيق...'
                        : 'تطبيق التعديل'
                      : editBusy
                        ? 'Applying edit...'
                        : 'Apply edit'}
                  </button>
                </form>

                {editFeedback && (
                  <p className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 leading-relaxed">
                    {editFeedback}
                  </p>
                )}

                {editingDir.editHistory && editingDir.editHistory.length > 0 && (
                  <div className="pt-3 border-t border-[#E2E8F0] space-y-1.5">
                    <p className="text-[11px] font-semibold text-[#64748B]">
                      {isAr ? 'التعديلات المطبقة' : 'Applied edits'}
                    </p>
                    <ul className="space-y-1 text-xs text-[#334155]">
                      {editingDir.editHistory.slice(-4).map((h, i) => (
                        <li key={`${h}-${i}`} className="truncate">
                          · {(isAr && QUICK_EDIT_AR[h]) || h}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Customer Journey Walkthrough Modal */}
      {journeyOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#070B14]/60 backdrop-blur-xs p-4 flex items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? 'جولة في رحلة العميل' : 'Customer journey walkthrough'}
        >
          <div className="bg-white w-full max-w-lg rounded-2xl border border-[#E2E8F0] shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#0B1120]">
                  {isAr ? 'ما بعد الموقع' : 'Beyond the website'}
                </h2>
                <p className="text-xs text-[#64748B]">
                  {isAr
                    ? isWebsite
                      ? `إزاي طلبات الاستشارة بتوصل لمشروع ${project.analysis.brandName}`
                      : `إزاي الأوردرات بتوصل لمتجر ${project.analysis.brandName}`
                    : `How orders flow for ${project.analysis.brandName}`}
                </p>
              </div>
              <button
                type="button"
                aria-label={isAr ? 'اقفل جولة رحلة العميل' : 'Close journey walkthrough'}
                onClick={() => setJourneyOpen(false)}
                className="p-1.5 text-[#64748B] hover:text-[#0B1120] rounded-lg hover:bg-[#EEF2F7]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {activeJourneySteps.map((st, idx) => {
                const active = idx === journeyStep;
                const passed = idx < journeyStep;
                return (
                  <button
                    key={st.num}
                    type="button"
                    onClick={() => setJourneyStep(idx)}
                    className={`w-full text-start p-4 rounded-xl border transition-colors flex items-start gap-3 ${
                      active
                        ? 'border-[#4F46E5] bg-[#F4F5FF]'
                        : 'border-[#E2E8F0] bg-white hover:border-[#4F46E5]/40'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                        passed
                          ? 'bg-emerald-100 text-emerald-700'
                          : active
                            ? 'bg-[#4F46E5] text-white'
                            : 'bg-[#EEF2F7] text-[#334155]'
                      }`}
                    >
                      {passed ? <Check className="w-3.5 h-3.5" /> : st.num}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#0B1120]">{st.title}</p>
                      <p className="text-xs text-[#334155] mt-0.5 leading-relaxed">{st.desc}</p>
                    </div>
                  </button>
                );
              })}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setJourneyStep((s) => (s + 1) % activeJourneySteps.length)}
                  className="px-4 py-2 text-xs font-semibold text-[#4F46E5] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-lg"
                >
                  {isAr
                    ? journeyStep === activeJourneySteps.length - 1
                      ? 'ابدأ من الأول'
                      : 'الخطوة الجاية'
                    : journeyStep === activeJourneySteps.length - 1
                      ? 'Restart'
                      : 'Next step →'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setJourneyOpen(false);
                    setStage('plan');
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1120] hover:bg-[#4F46E5] rounded-lg"
                >
                  {isAr
                    ? isWebsite
                      ? 'خطط وأطلق موقعك'
                      : 'خطط وأطلق متجرك'
                    : isWebsite
                      ? 'Plan & launch website'
                      : 'Plan & launch store'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Before vs After Sales Comparison Modal */}
      {compareOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#070B14]/60 backdrop-blur-xs p-4 flex items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? 'مقارنة قبل وبعد' : 'Before vs After comparison'}
        >
          <div className="bg-white w-full max-w-3xl rounded-2xl border border-[#E2E8F0] shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#0B1120]">
                  {isAr
                    ? isWebsite
                      ? `الفرق لـ ${project.analysis.brandName}: إنستجرام فقط vs موقعك الجديد`
                      : `الفرق لـ ${project.analysis.brandName}: إنستجرام فقط vs متجرك الجديد`
                    : `Before vs After for ${project.analysis.brandName}`}
                </h2>
                <p className="text-xs text-[#64748B]">
                  {isAr
                    ? 'ليه عملائك بيثقوا أكتر ويشتروا أسرع لما يكون عندك رابط موقع حقيقي.'
                    : 'Why visitors trust faster and convert more with a real website link.'}
                </p>
              </div>
              <button
                type="button"
                aria-label={isAr ? 'إغلاق المقارنة' : 'Close comparison'}
                onClick={() => setCompareOpen(false)}
                className="p-1.5 text-[#64748B] hover:text-[#0B1120] rounded-lg hover:bg-[#EEF2F7]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-red-200 bg-red-50/50 p-5 space-y-3">
                <p className="text-xs font-bold text-red-700">
                  {isAr ? 'قبل: إنستجرام فقط (DM)' : 'Before: Instagram DM Only'}
                </p>
                <ul className="space-y-2.5 text-xs text-[#334155] leading-relaxed">
                  {(isAr
                    ? isWebsite
                      ? [
                          'العميل الجديد بيتوه وسط البوستات ومش لاقي خدماتك مرتبة في مكان واحد.',
                          'نفس الأسئلة بتتكرر كل يوم: بتعملوا إيه؟ الأسعار كام؟ رقم التواصل فين؟',
                          'الشركات الكبيرة بتتردد تتعامل معاك من غير موقع رسمي يعكس احترافيتك.',
                          'استفسارات كتير بتضيع وسط زحمة الدايركت ومبتتحولش لمكالمات أو عقود.',
                        ]
                      : [
                          'مئات رسائل «بكام ده؟» و«مقاس L متوفر؟» بتاخد وقتك وتضيع مبيعات.',
                          'العميل بيستنى ردك وممكن يقفل الصفحة ويشتري من منافس أسرع.',
                          'مفيش سلة واضحة ولا شحن تلقائي لمحافظات مصر ولا متابعة لحالة الأوردر.',
                          'صعب تكبّر إعلاناتك وتقيس المبيعات الحقيقية من غير متجر وميتا بيكسل.',
                        ]
                    : isWebsite
                      ? [
                          'Prospects scroll endlessly to understand what you offer.',
                          'Same questions repeat daily inside DMs with no booking flow.',
                          'Corporate clients hesitate without a clean official website.',
                          'Hot leads get buried in unread messages.',
                        ]
                      : [
                          'Endless “how much?” and “available?” DM replies kill conversion.',
                          'Shoppers leave while waiting for a manual quote.',
                          'No cart, no governorate shipping rules, no structured order list.',
                          'Hard to scale ads cleanly without Pixel & checkout tracking.',
                        ]
                  ).map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <X className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-5 space-y-3">
                <p className="text-xs font-bold text-emerald-800">
                  {isAr
                    ? isWebsite
                      ? 'بعد: موقعك التعريفي الجديد'
                      : 'بعد: متجرك الإلكتروني الجديد'
                    : isWebsite
                      ? 'After: Your New Business Website'
                      : 'After: Your New Online Store'}
                </p>
                <ul className="space-y-2.5 text-xs text-[#0B1120] font-medium leading-relaxed">
                  {(isAr
                    ? isWebsite
                      ? [
                          'واجهة رسمية باسمك تعرض خدماتك وسابقة أعمالك بوضوح من أول ثانية.',
                          'فورم طلب عرض سعر + زرار واتساب جاهز في كل قسم بدون تعقيد.',
                          'آراء عملائك وباقات أسعارك في صفحة واحدة تبني الثقة فوراً.',
                          'لوحة تحكم بتجمع كل عميل محتمل عشان تتابع معاه لحد الاتفاق.',
                        ]
                      : [
                          'كتالوج مرتب بالصور والأسعار والمقاسات متاح 24/7 من غير انتظار رد.',
                          'دفع مرن يناسب مصر: الدفع عند الاستلام، إنستاباي، فودافون كاش، أو كارت.',
                          'طلب سريع عبر واتساب + تجهيز ربط بوسطة وأرامكس لكل المحافظات.',
                          'جاهز لربط ميتا بيكسل وظهور أقوى في جوجل عشان إعلاناتك تجيب أعلى عائد.',
                        ]
                    : isWebsite
                      ? [
                          'Crisp portfolio & services homepage builds trust in seconds.',
                          'Quote form and one-tap WhatsApp CTA on every key section.',
                          'Optional testimonials, pricing tiers, and working hours live.',
                          'Central dashboard keeps every lead organized through closing.',
                        ]
                      : [
                          '24/7 catalog with prices, photos, and variants — zero DM bottleneck.',
                          'Egypt-ready payments: COD, InstaPay, Vodafone Cash, or Paymob card.',
                          'Direct WhatsApp orders + Bosta / Aramex shipping readiness.',
                          'Meta Pixel & SEO ready to scale your paid campaigns.',
                        ]
                  ).map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="px-6 py-4 bg-[#F6F7FB] border-t border-[#E2E8F0] flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-[#334155] hover:text-[#0B1120] rounded-lg"
              >
                {isAr ? 'رجوع للمعاينة' : 'Back to gallery'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCompareOpen(false);
                  setStage('plan');
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#4F46E5] hover:bg-[#3730A3] rounded-lg"
              >
                {isAr ? 'اختار باقتك وابدأ الإطلاق ←' : 'Choose your plan →'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
