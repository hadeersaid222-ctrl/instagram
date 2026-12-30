import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  Code2,
  DollarSign,
  LogOut,
  PackagePlus,
  Puzzle,
  Send,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type { AppLanguage, AppRoute } from '../types/store';
import type {
  DeveloperAccount,
  DeveloperPayoutRequest,
  MarketplaceApp,
  MarketplaceCategory,
  MarketplaceSale,
  MarketplaceTheme,
} from '../types/themeSystem';
import { MARKETPLACE_CATEGORIES } from '../utils/themeSystem';

interface SwiftDeveloperHubProps {
  lang: AppLanguage;
  onNavigate: (route: AppRoute) => void;
}

export function SwiftDeveloperHub({ lang, onNavigate }: SwiftDeveloperHubProps) {
  const isAr = lang === 'ar';
  const [token, setToken] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');
  const [name, setName] = useState('');
  const [studioName, setStudioName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [bio, setBio] = useState('');
  const [authError, setAuthError] = useState('');

  const [developer, setDeveloper] = useState<DeveloperAccount | null>(null);
  const [themes, setThemes] = useState<MarketplaceTheme[]>([]);
  const [apps, setApps] = useState<MarketplaceApp[]>([]);
  const [sales, setSales] = useState<MarketplaceSale[]>([]);
  const [payouts, setPayouts] = useState<DeveloperPayoutRequest[]>([]);
  const [commissionPct, setCommissionPct] = useState(20);
  const [tab, setTab] = useState<'overview' | 'submit_theme' | 'submit_app' | 'payouts'>('overview');
  const [toast, setToast] = useState('');

  // Submit Theme form
  const [tNameAr, setTNameAr] = useState('');
  const [tNameEn, setTNameEn] = useState('');
  const [tCat, setTCat] = useState<MarketplaceCategory>('fashion');
  const [tPrice, setTPrice] = useState('399');
  const [tDesc, setTDesc] = useState('');

  // Submit App form
  const [aNameAr, setANameAr] = useState('');
  const [aNameEn, setANameEn] = useState('');
  const [aPrice, setAPrice] = useState('150');
  const [aSummary, setASummary] = useState('');
  const [aPerms, setAPerms] = useState('products:read, theme:section_mount');

  // Payout form
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<'instapay' | 'vodafone_cash' | 'bank_transfer'>('instapay');
  const [payRef, setPayRef] = useState('');

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3200);
  };

  const loadProfile = async (activeToken: string) => {
    const res = await fetch('/api/developer/me', {
      headers: { Authorization: `Bearer ${activeToken}` },
    });
    if (!res.ok) {
      setToken(null);
      setDeveloper(null);
      return;
    }
    const data = await res.json();
    setDeveloper(data.developer);
    setThemes(data.themes || []);
    setApps(data.apps || []);
    setSales(data.sales || []);
    setPayouts(data.payouts || []);
    setCommissionPct(Number(data.commissionPercent) || 20);
  };

  useEffect(() => {
    if (token) void loadProfile(token);
  }, [token]);

  const handleAuth = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const endpoint = authMode === 'register' ? '/api/developer/register' : '/api/developer/login';
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, studioName, email, password, bio }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAuthError(data.error || (isAr ? 'تعذر الدخول.' : 'Authentication failed.'));
      return;
    }
    setToken(data.token);
    setDeveloper(data.developer);
    flash(isAr ? 'أهلًا بك في Swift Developer Hub!' : 'Welcome to Swift Developer Hub!');
  };

  const handleLogout = async () => {
    if (token) {
      await fetch('/api/developer/logout', { method: 'POST', headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
    }
    setToken(null);
    setDeveloper(null);
  };

  const handleSubmitTheme = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const res = await fetch('/api/developer/themes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        nameAr: tNameAr,
        nameEn: tNameEn || tNameAr,
        category: tCat,
        priceEgp: Number(tPrice) || 0,
        descriptionAr: tDesc,
        submitForReview: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      flash(data.error || 'Theme submit failed.');
      return;
    }
    setTNameAr('');
    setTNameEn('');
    setTDesc('');
    await loadProfile(token);
    setTab('overview');
    flash(isAr ? 'تم إرسال الثيم للمراجعة في لوحة الإدارة!' : 'Theme submitted for admin review!');
  };

  const handleSubmitApp = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const res = await fetch('/api/developer/apps', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        nameAr: aNameAr,
        nameEn: aNameEn || aNameAr,
        priceEgp: Number(aPrice) || 0,
        summaryAr: aSummary,
        permissions: aPerms.split(',').map((s) => s.trim()).filter(Boolean),
        submitForReview: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      flash(data.error || 'App submit failed.');
      return;
    }
    setANameAr('');
    setANameEn('');
    setASummary('');
    await loadProfile(token);
    setTab('overview');
    flash(isAr ? 'تم إرسال التطبيق للمراجعة في لوحة الإدارة!' : 'App submitted for review!');
  };

  const handlePayoutRequest = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const res = await fetch('/api/developer/payouts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        amountEgp: Number(payAmount) || 0,
        method: payMethod,
        accountRef: payRef,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      flash(data.error || 'Payout request failed.');
      return;
    }
    setPayAmount('');
    setPayRef('');
    await loadProfile(token);
    flash(isAr ? 'تم تسجيل طلب سحب الأرباح.' : 'Payout request submitted.');
  };

  const statusPill = (s: string) => {
    const map: Record<string, string> = {
      approved: 'bg-emerald-50 text-emerald-700',
      pending_review: 'bg-amber-50 text-amber-700',
      rejected: 'bg-rose-50 text-rose-700',
      disabled: 'bg-slate-100 text-slate-600',
      pending: 'bg-amber-50 text-amber-700',
      paid: 'bg-emerald-50 text-emerald-700',
    };
    return map[s] || 'bg-slate-100 text-slate-700';
  };

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="min-h-screen bg-[#F6F7FB] text-[#0B1120]">
      {toast && (
        <div className="fixed bottom-5 start-5 z-50 px-4 py-2.5 rounded-xl bg-[#0B1120] text-white text-xs font-bold shadow-xl inline-flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          {toast}
        </div>
      )}

      {/* Top Bar */}
      <header className="bg-[#0B1120] text-white px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#2563EB] flex items-center justify-center">
            <Code2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold leading-tight">Swift Developer Hub</p>
            <p className="text-[11px] text-[#93C5FD]">
              {isAr ? `اربح ${100 - commissionPct}% من كل عملية بيع · حساب مستقل بدون الحاجة لمتجر` : `Earn ${100 - commissionPct}% per sale · Independent developer account`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'theme-marketplace' })}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold"
          >
            {isAr ? 'تصفّح Marketplace' : 'Marketplace'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'landing' })}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1"
          >
            <ArrowRight className={`w-3.5 h-3.5 ${isAr ? '' : 'rotate-180'}`} />
            {isAr ? 'الرئيسية' : 'Home'}
          </button>
          {developer && (
            <button type="button" onClick={() => void handleLogout()} className="p-2 rounded-lg bg-white/10 hover:bg-rose-600/80" aria-label="Logout">
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 sm:p-8 space-y-6">
        {!developer ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="bg-[#0B1120] text-white rounded-3xl p-8 space-y-5">
              <span dir="ltr" className="inline-block px-3 py-1 rounded-full bg-[#2563EB]/30 text-[#93C5FD] text-xs font-bold">
                80% Developer Share · 20% Platform Fee
              </span>
              <h1 className="text-3xl font-extrabold leading-tight">
                {isAr ? 'ابني ثيمات وتطبيقات وبِعها لآلاف التجار' : 'Build themes & apps for Swift Store merchants'}
              </h1>
              <p className="text-sm text-[#CBD5E1] leading-relaxed">
                {isAr
                  ? 'حساب المطور مستقل تمامًا عن باقة التاجر — تقدر تسجّل كمطور، ترفع ملفات ZIP آمنة، وتتابع المبيعات والأرباح وطلبات السحب لحظيًا.'
                  : 'Developer accounts are completely independent of merchant plans. Create themes, submit extensions, and track payouts directly.'}
              </p>
              <div className="space-y-2 text-xs text-[#E2E8F0]">
                <p className="inline-flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-emerald-400" /> {isAr ? 'بيئة Sandbox معزولة وفحص أمان تلقائي لملفات ZIP' : 'Isolated sandbox & automated ZIP security scan'}</p>
                <p className="inline-flex items-center gap-2"><DollarSign className="w-4 h-4 text-sky-400" /> {isAr ? 'سحب أرباح عبر InstaPay أو فودافون كاش أو تحويل بنكي' : 'Payouts via InstaPay, Vodafone Cash, or bank'}</p>
              </div>
            </div>

            <form onSubmit={handleAuth} className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 space-y-4">
              <div className="inline-flex p-1 rounded-xl bg-[#F6F7FB] border border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setAuthMode('register')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold ${authMode === 'register' ? 'bg-[#0B1120] text-white' : 'text-[#475569]'}`}
                >
                  {isAr ? 'إنشاء حساب مطور' : 'Create Account'}
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold ${authMode === 'login' ? 'bg-[#0B1120] text-white' : 'text-[#475569]'}`}
                >
                  {isAr ? 'تسجيل الدخول' : 'Sign In'}
                </button>
              </div>

              {authMode === 'register' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input required value={name} onChange={(e) => setName(e.target.value)} placeholder={isAr ? 'اسمك الكامل' : 'Full name'} className="px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl" />
                  <input value={studioName} onChange={(e) => setStudioName(e.target.value)} placeholder={isAr ? 'اسم الاستوديو / الفريق' : 'Studio name'} className="px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl" />
                </div>
              )}
              <input required type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="dev@studio.com" className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl text-start" />
              <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={isAr ? 'كلمة المرور (6 أحرف+)' : 'Password (6+ chars)'} className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl" />
              {authMode === 'register' && (
                <textarea rows={2} value={bio} onChange={(e) => setBio(e.target.value)} placeholder={isAr ? 'نبذة قصيرة عن خبرتك...' : 'Short bio...'} className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-xl" />
              )}
              {authError && <p className="text-xs font-bold text-rose-600">{authError}</p>}
              <button type="submit" className="w-full py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-extrabold">
                {authMode === 'register' ? (isAr ? 'دخول إلى Swift Developer Hub' : 'Join Swift Developer Hub') : (isAr ? 'تسجيل الدخول' : 'Sign In')}
              </button>
            </form>
          </div>
        ) : (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: isAr ? 'الرصيد المتاح للسحب' : 'Available Balance', value: `${developer.availableBalanceEgp} ج.م.`, icon: Wallet },
                { label: isAr ? 'الأرباح المعلقة' : 'Pending Balance', value: `${developer.pendingBalanceEgp} ج.م.`, icon: DollarSign },
                { label: isAr ? 'إجمالي الأرباح' : 'Total Earned', value: `${developer.totalEarnedEgp} ج.م.`, icon: TrendingUp },
                { label: isAr ? 'إجمالي المبيعات' : 'Sales Count', value: String(developer.totalSalesCount), icon: PackagePlus },
              ].map((s) => (
                <div key={s.label} className="bg-white rounded-2xl border border-[#E2E8F0] p-4">
                  <s.icon className="w-4 h-4 text-[#2563EB]" />
                  <p className="text-xs text-[#64748B] mt-2">{s.label}</p>
                  <p className="text-xl font-extrabold text-[#0B1120] mt-0.5">{s.value}</p>
                </div>
              ))}
            </div>

            {/* Sub Tabs */}
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'overview', label: isAr ? 'ثيماتي وتطبيقاتي' : 'My Submissions' },
                { id: 'submit_theme', label: isAr ? '+ إنشاء/إرسال ثيم' : '+ Submit Theme' },
                { id: 'submit_app', label: isAr ? '+ إنشاء تطبيق/إضافة' : '+ Submit App' },
                { id: 'payouts', label: isAr ? 'الأرباح وطلبات السحب' : 'Payouts & Sales' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id as typeof tab)}
                  className={`px-4 py-2 rounded-full text-xs font-bold ${tab === t.id ? 'bg-[#0B1120] text-white' : 'bg-white border border-[#E2E8F0] text-[#334155]'}`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {tab === 'overview' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
                  <h2 className="text-sm font-extrabold">{isAr ? 'الثيمات' : 'Themes'} ({themes.length})</h2>
                  {themes.length === 0 ? (
                    <p className="text-xs text-[#64748B]">{isAr ? 'لم ترسل أي ثيم بعد. ابدأ بإرسال أول ثيم!' : 'No themes yet.'}</p>
                  ) : (
                    themes.map((th) => (
                      <div key={th.id} className="p-3 rounded-xl border border-[#E2E8F0] flex items-center justify-between gap-2 text-xs">
                        <div>
                          <p className="font-bold text-[#0B1120]">{isAr ? th.nameAr : th.nameEn}</p>
                          <p className="text-[#64748B]">{th.priceEgp} ج.م. · {th.downloadsCount} {isAr ? 'تنزيل' : 'downloads'}</p>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold ${statusPill(th.status)}`}>{th.status}</span>
                      </div>
                    ))
                  )}
                </div>
                <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
                  <h2 className="text-sm font-extrabold">{isAr ? 'التطبيقات والإضافات' : 'Apps'} ({apps.length})</h2>
                  {apps.length === 0 ? (
                    <p className="text-xs text-[#64748B]">{isAr ? 'لم ترسل أي تطبيق بعد.' : 'No apps yet.'}</p>
                  ) : (
                    apps.map((ap) => (
                      <div key={ap.id} className="p-3 rounded-xl border border-[#E2E8F0] flex items-center justify-between gap-2 text-xs">
                        <div>
                          <p className="font-bold text-[#0B1120]">{isAr ? ap.nameAr : ap.nameEn}</p>
                          <p className="text-[#64748B]">{ap.priceEgp} ج.م. · {ap.installsCount} {isAr ? 'تثبيت' : 'installs'}</p>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold ${statusPill(ap.status)}`}>{ap.status}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {tab === 'submit_theme' && (
              <form onSubmit={handleSubmitTheme} className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4 max-w-2xl">
                <h2 className="text-lg font-extrabold inline-flex items-center gap-2"><PackagePlus className="w-5 h-5 text-[#2563EB]" />{isAr ? 'إنشاء وإرسال ثيم جديد للمراجعة' : 'Submit New Theme'}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input required value={tNameAr} onChange={(e) => setTNameAr(e.target.value)} placeholder={isAr ? 'اسم الثيم بالعربية' : 'Arabic Name'} className="px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl" />
                  <input required dir="ltr" value={tNameEn} onChange={(e) => setTNameEn(e.target.value)} placeholder="English Name" className="px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl text-start" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select value={tCat} onChange={(e) => setTCat(e.target.value as MarketplaceCategory)} className="px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl">
                    {MARKETPLACE_CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                      <option key={c.id} value={c.id}>{isAr ? c.labelAr : c.labelEn}</option>
                    ))}
                  </select>
                  <input type="number" min={0} value={tPrice} onChange={(e) => setTPrice(e.target.value)} placeholder={isAr ? 'السعر بالجنيه (0 = مجاني)' : 'Price (EGP)'} className="px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl" />
                </div>
                <textarea rows={3} value={tDesc} onChange={(e) => setTDesc(e.target.value)} placeholder={isAr ? 'وصف الثيم وأهم المميزات...' : 'Theme description...'} className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl" />
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-extrabold inline-flex items-center gap-1.5">
                  <Send className="w-4 h-4" />
                  {isAr ? 'إرسال للمراجعة والنشر في Marketplace' : 'Submit for Review'}
                </button>
              </form>
            )}

            {tab === 'submit_app' && (
              <form onSubmit={handleSubmitApp} className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4 max-w-2xl">
                <h2 className="text-lg font-extrabold inline-flex items-center gap-2"><Puzzle className="w-5 h-5 text-[#2563EB]" />{isAr ? 'إرسال تطبيق / إضافة للمراجعة' : 'Submit New App'}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input required value={aNameAr} onChange={(e) => setANameAr(e.target.value)} placeholder={isAr ? 'اسم التطبيق بالعربية' : 'Arabic Name'} className="px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl" />
                  <input required dir="ltr" value={aNameEn} onChange={(e) => setANameEn(e.target.value)} placeholder="App Name (EN)" className="px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl text-start" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input type="number" min={0} value={aPrice} onChange={(e) => setAPrice(e.target.value)} placeholder={isAr ? 'السعر بالجنيه' : 'Price (EGP)'} className="px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl" />
                  <input dir="ltr" value={aPerms} onChange={(e) => setAPerms(e.target.value)} placeholder="products:read, orders:read" className="px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl text-start" />
                </div>
                <textarea rows={3} value={aSummary} onChange={(e) => setASummary(e.target.value)} placeholder={isAr ? 'ماذا يضيف التطبيق للتاجر؟' : 'Summary...'} className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl" />
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-extrabold inline-flex items-center gap-1.5">
                  <Send className="w-4 h-4" />
                  {isAr ? 'إرسال التطبيق للمراجعة' : 'Submit App'}
                </button>
              </form>
            )}

            {tab === 'payouts' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <form onSubmit={handlePayoutRequest} className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
                  <h3 className="text-sm font-extrabold">{isAr ? 'طلب سحب أرباح' : 'Request Payout'}</h3>
                  <input type="number" min={1} value={payAmount} onChange={(e) => setPayAmount(e.target.value)} placeholder={isAr ? `المبلغ (المتاح: ${developer.availableBalanceEgp} ج.م.)` : 'Amount (EGP)'} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-xl" />
                  <select value={payMethod} onChange={(e) => setPayMethod(e.target.value as typeof payMethod)} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-xl">
                    <option value="instapay">InstaPay</option>
                    <option value="vodafone_cash">Vodafone Cash</option>
                    <option value="bank_transfer">{isAr ? 'تحويل بنكي' : 'Bank Transfer'}</option>
                  </select>
                  <input required dir="ltr" value={payRef} onChange={(e) => setPayRef(e.target.value)} placeholder="handle@instapay / 010..." className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-xl text-start" />
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0B1120] text-white text-xs font-bold">
                    {isAr ? 'تأكيد طلب السحب' : 'Submit Payout Request'}
                  </button>
                </form>

                <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
                  <h3 className="text-sm font-extrabold">{isAr ? 'سجل المبيعات والمدفوعات' : 'Sales & Payout History'}</h3>
                  {payouts.map((p) => (
                    <div key={p.id} className="p-2.5 rounded-xl bg-[#F8FAFC] flex items-center justify-between text-xs">
                      <span>{p.method} · {p.amountEgp} ج.م.</span>
                      <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${statusPill(p.status)}`}>{p.status}</span>
                    </div>
                  ))}
                  {sales.map((s) => (
                    <div key={s.id} className="p-2.5 rounded-xl border border-[#E2E8F0] flex items-center justify-between text-xs">
                      <span>{s.itemName} ({s.storeName})</span>
                      <span className="font-bold text-emerald-700">+{s.developerShareEgp} ج.م.</span>
                    </div>
                  ))}
                  {payouts.length === 0 && sales.length === 0 && (
                    <p className="text-xs text-[#64748B]">{isAr ? 'ستظهر مبيعاتك ومدفوعاتك هنا تلقائيًا.' : 'Sales and payouts appear here.'}</p>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
