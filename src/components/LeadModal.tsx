import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import type { AppLanguage, PackageTier } from '../types/store';
import { isValidEmail } from '../utils/storeLogic';

interface LeadModalProps {
  lang?: AppLanguage;
  open: boolean;
  onClose: () => void;
  defaultBrandName?: string;
  projectId?: string;
  agencyName?: string;
  onSubmitted?: () => void;
}

export function LeadModal({
  lang = 'ar',
  open,
  onClose,
  defaultBrandName = '',
  projectId,
  agencyName = 'Swift Mynd',
  onSubmitted,
}: LeadModalProps) {
  const isAr = lang === 'ar';
  const [name, setName] = useState('');
  const [brandName, setBrandName] = useState(defaultBrandName);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [productCount, setProductCount] = useState('10–25 products');
  const [preferredPackage, setPreferredPackage] = useState<PackageTier>('Growth WooCommerce');
  const [requirements, setRequirements] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (defaultBrandName) setBrandName(defaultBrandName);
  }, [defaultBrandName]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !brandName.trim()) {
      setError(isAr ? 'اكتب اسمك واسم البراند لو سمحت.' : 'Please enter both your name and brand name.');
      return;
    }
    if (!isValidEmail(email)) {
      setError(isAr ? 'اكتب بريد إلكتروني صح.' : 'Please enter a valid email address.');
      return;
    }
    if (phone.trim().length < 6) {
      setError(isAr ? 'اكتب رقم تليفون أو واتساب صح.' : 'Please enter a valid phone or WhatsApp number.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          name: name.trim(),
          brandName: brandName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          productCount,
          preferredPackage,
          requirements: requirements.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || (isAr ? 'ما قدرناش نبعت طلبك دلوقتي. جرّب تاني.' : 'Could not submit inquiry. Please retry.'));
        return;
      }
      setSubmitted(true);
      onSubmitted?.();
    } catch {
      setError(isAr ? 'حصلت مشكلة في الشبكة. جرّب تاني.' : 'Network error while sending request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setSubmitted(false);
    setError('');
    onClose();
  };

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#150C1D]/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-modal-title"
    >
      <div className="bg-white w-full max-w-lg rounded-2xl border border-[#E6DFF0] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EFEAF6]">
          <div>
            <h2 id="lead-modal-title" className="text-lg font-bold text-[#1B1023]">
              {isAr ? 'جاهز تطلق موقعك أو متجرك؟' : 'Want to launch your online store?'}
            </h2>
            <p className="text-xs text-[#6B5F78] mt-0.5">
              {isAr
                ? `فريق ${agencyName} يحوّل المعاينة لموقع أو متجر كامل شغال بدومينك.`
                : `${agencyName} turns your preview into a live custom store.`}
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label={isAr ? 'اقفل النافذة' : 'Close inquiry modal'}
            className="p-2 text-[#6B5F78] hover:text-[#1B1023] rounded-lg hover:bg-[#F1ECF8] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submitted ? (
          <div className="p-8 text-center">
            <CheckCircle2 className="w-11 h-11 text-emerald-600 mx-auto mb-3" strokeWidth={1.7} />
            <h3 className="text-lg font-bold text-[#1B1023]">
              {isAr ? 'وصلنا طلبك بنجاح!' : 'Request received'}
            </h3>
            <p className="text-sm text-[#4A3F55] mt-2 max-w-sm mx-auto leading-relaxed">
              {isAr ? (
                <>
                  فريق {agencyName} استلم تفاصيل مشروع <strong>{brandName}</strong> وهيكلمك على واتساب أو الإيميل في أقرب وقت.
                </>
              ) : (
                <>
                  Our {agencyName} team has logged your project inquiry for <strong>{brandName}</strong> and will reach out on WhatsApp or email shortly.
                </>
              )}
            </p>
            <button
              type="button"
              onClick={resetAndClose}
              className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] rounded-lg transition-colors"
            >
              {isAr ? 'رجوع للمعاينة' : 'Back to Preview'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="lead-name" className="block text-xs font-medium text-[#4A3F55] mb-1">
                  {isAr ? 'اسمك بالكامل' : 'Your Name'}
                </label>
                <input
                  id="lead-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={isAr ? 'أحمد حسن' : 'Salma Hassan'}
                  className="w-full px-3 py-2 text-sm border border-[#DCD2EA] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                />
              </div>
              <div>
                <label htmlFor="lead-brand" className="block text-xs font-medium text-[#4A3F55] mb-1">
                  {isAr ? 'اسم البراند أو الشركة' : 'Brand Name'}
                </label>
                <input
                  id="lead-brand"
                  type="text"
                  required
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder={isAr ? 'براند نورا' : 'Noura Botanicals'}
                  className="w-full px-3 py-2 text-sm border border-[#DCD2EA] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="lead-email" className="block text-xs font-medium text-[#4A3F55] mb-1">
                  {isAr ? 'البريد الإلكتروني' : 'Email Address'}
                </label>
                <input
                  id="lead-email"
                  type="email"
                  dir="ltr"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="founder@brand.com"
                  className="w-full px-3 py-2 text-sm border border-[#DCD2EA] rounded-lg text-start focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                />
              </div>
              <div>
                <label htmlFor="lead-phone" className="block text-xs font-medium text-[#4A3F55] mb-1">
                  {isAr ? 'الموبايل / واتساب' : 'Phone / WhatsApp'}
                </label>
                <input
                  id="lead-phone"
                  type="tel"
                  dir="ltr"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+20 100 555 0192"
                  className="w-full px-3 py-2 text-sm border border-[#DCD2EA] rounded-lg text-start focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="lead-products" className="block text-xs font-medium text-[#4A3F55] mb-1">
                  {isAr ? 'عدد المنتجات أو الخدمات' : 'Number of Products'}
                </label>
                <select
                  id="lead-products"
                  value={productCount}
                  onChange={(e) => setProductCount(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DCD2EA] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                >
                  <option value="1–10 products">{isAr ? 'من 1 لـ 10' : '1–10 products'}</option>
                  <option value="10–25 products">{isAr ? 'من 10 لـ 25' : '10–25 products'}</option>
                  <option value="25–60 products">{isAr ? 'من 25 لـ 60' : '25–60 products'}</option>
                  <option value="60+ products">{isAr ? 'أكتر من 60' : '60+ products'}</option>
                </select>
              </div>
              <div>
                <label htmlFor="lead-package" className="block text-xs font-medium text-[#4A3F55] mb-1">
                  {isAr ? 'الباقة المناسبة ليك' : 'Preferred Package'}
                </label>
                <select
                  id="lead-package"
                  value={preferredPackage}
                  onChange={(e) => setPreferredPackage(e.target.value as PackageTier)}
                  className="w-full px-3 py-2 text-sm border border-[#DCD2EA] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                >
                  <option value="Starter Store">{isAr ? 'باقة البداية' : 'Starter Store'}</option>
                  <option value="Growth WooCommerce">{isAr ? 'باقة النمو المتكاملة' : 'Growth WooCommerce'}</option>
                  <option value="Agency Custom">{isAr ? 'باقة خاصة للشركات' : 'Agency Custom'}</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="lead-requirements" className="block text-xs font-medium text-[#4A3F55] mb-1">
                {isAr ? 'محتاج إيه في الموقع أو المتجر؟' : 'Business Requirements'}
              </label>
              <textarea
                id="lead-requirements"
                rows={3}
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                placeholder={
                  isAr
                    ? 'دومين خاص، دفع أونلاين (Paymob / فوري)، ربط بوسطة، واتساب، SEO...'
                    : 'Custom domain, payment gateways, shipping zones, WooCommerce sync, SEO...'
                }
                className="w-full px-3 py-2 text-sm border border-[#DCD2EA] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D28D9] resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={resetAndClose}
                className="px-4 py-2 text-sm font-medium text-[#4A3F55] hover:text-[#1B1023] transition-colors"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] disabled:opacity-60 rounded-lg transition-colors"
              >
                {submitting
                  ? isAr
                    ? 'جاري الإرسال...'
                    : 'Submitting...'
                  : isAr
                    ? 'ابعت طلب التنفيذ'
                    : 'Build My Online Store'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
