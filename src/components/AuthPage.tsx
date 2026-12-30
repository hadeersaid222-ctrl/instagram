import { useState, type FormEvent } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { AppLanguage, AppRoute } from '../types/store';
import { BrandLogo } from './BrandLogo';

interface AuthPageProps {
  lang?: AppLanguage;
  mode: 'login' | 'register';
  onNavigate: (route: AppRoute) => void;
  onAuthenticated: (token: string, user: { userId: string; email: string; name: string; role: 'admin' | 'client' }) => void;
}

export function AuthPage({ lang = 'ar', mode, onNavigate, onAuthenticated }: AuthPageProps) {
  const isAr = lang === 'ar';
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const body =
        mode === 'register' ? { name, company, phone, email, password } : { email, password };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || (isAr ? 'بيانات الدخول مش مظبوطة.' : 'Authentication failed.'));
        return;
      }
      onAuthenticated(data.token, data.user);
      onNavigate({ page: 'dashboard' });
    } catch {
      setError(isAr ? 'حصلت مشكلة في الشبكة. جرّب تاني.' : 'Network error. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="min-h-screen bg-[#F6F7FB] flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'landing' })}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#334155] hover:text-[#0B1120] mb-6"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          {isAr ? 'رجوع للصفحة الرئيسية' : 'Back to Swift Store'}
        </button>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 shadow-[0_12px_36px_rgba(27,16,35,0.05)]">
          <div className="mb-5">
            <BrandLogo tone="light" size="md" />
          </div>
          <h1 className="text-2xl font-bold text-[#0B1120]">
            {isAr
              ? mode === 'register'
                ? 'اعمل حساب جديد'
                : 'سجّل دخولك'
              : mode === 'register'
                ? 'Create Workspace Account'
                : 'Sign In to Workspace'}
          </h1>
          <p className="text-sm text-[#334155] mt-1.5">
            {isAr
              ? mode === 'register'
                ? 'احفظ برانداتك، صور منتجاتك، وروابط المعاينة في مكان واحد.'
                : 'ادخل على مشاريعك ومعايناتك في سويفت ستور AI.'
              : mode === 'register'
                ? 'Save brand profiles, product catalogs, and store previews.'
                : 'Access your Swift Store client projects.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            {mode === 'register' && (
              <>
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-medium text-[#334155] mb-1">
                    {isAr ? 'الاسم بالكامل' : 'Full Name'}
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={isAr ? 'مثال: سلمى حسن' : ''}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  />
                </div>
                <div>
                  <label htmlFor="auth-company" className="block text-xs font-medium text-[#334155] mb-1">
                    {isAr ? 'اسم البراند أو الوكالة' : 'Brand / Agency Name'}
                  </label>
                  <input
                    id="auth-company"
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder={isAr ? 'اختياري' : ''}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  />
                </div>
                <div>
                  <label htmlFor="auth-phone" className="block text-xs font-medium text-[#334155] mb-1">
                    {isAr ? 'رقم الهاتف / واتساب' : 'Phone / WhatsApp Number'}
                  </label>
                  <input
                    id="auth-phone"
                    type="tel"
                    dir="ltr"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01012345678"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg text-start focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-[#334155] mb-1">
                {isAr ? 'البريد الإلكتروني' : 'Email'}
              </label>
              <input
                id="auth-email"
                type="email"
                dir="ltr"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@brand.com"
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg text-start focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-medium text-[#334155] mb-1">
                {isAr ? 'كلمة المرور' : 'Password'}
              </label>
              <input
                id="auth-password"
                type="password"
                dir="ltr"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-lg text-start focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#0B1120] hover:bg-[#4F46E5] disabled:opacity-60 rounded-lg transition-colors"
            >
              {loading
                ? isAr
                  ? 'ثواني...'
                  : 'Please wait...'
                : isAr
                  ? mode === 'register'
                    ? 'اعمل الحساب'
                    : 'دخول'
                  : mode === 'register'
                    ? 'Create Account'
                    : 'Sign In'}
            </button>
          </form>

          <p className="mt-5 text-xs text-center text-[#64748B]">
            {isAr
              ? mode === 'register'
                ? 'عندك حساب فعلاً؟ '
                : 'معندكش حساب لسه؟ '
              : mode === 'register'
                ? 'Already have an account? '
                : 'Need a workspace account? '}
            <button
              type="button"
              onClick={() => onNavigate({ page: mode === 'register' ? 'login' : 'register' })}
              className="font-semibold text-[#4F46E5] hover:underline"
            >
              {isAr
                ? mode === 'register'
                  ? 'سجّل دخول'
                  : 'اعمل حساب جديد'
                : mode === 'register'
                  ? 'Sign In'
                  : 'Register'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
