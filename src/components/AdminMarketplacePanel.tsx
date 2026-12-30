import { useEffect, useState } from 'react';
import { Ban, Check, CheckCircle2, RefreshCw, ShieldCheck, XCircle } from 'lucide-react';
import type { AppLanguage } from '../types/store';
import type {
  DeveloperAccount,
  DeveloperPayoutRequest,
  MarketplaceApp,
  MarketplaceSale,
  MarketplaceSettings,
  MarketplaceTheme,
  ThemeAuditLogEntry,
} from '../types/themeSystem';

interface AdminMarketplacePanelProps {
  adminToken: string;
  lang: AppLanguage;
}

export function AdminMarketplacePanel({ adminToken, lang }: AdminMarketplacePanelProps) {
  const isAr = lang === 'ar';
  const [themes, setThemes] = useState<MarketplaceTheme[]>([]);
  const [apps, setApps] = useState<MarketplaceApp[]>([]);
  const [developers, setDevelopers] = useState<DeveloperAccount[]>([]);
  const [sales, setSales] = useState<MarketplaceSale[]>([]);
  const [payouts, setPayouts] = useState<DeveloperPayoutRequest[]>([]);
  const [settings, setSettings] = useState<MarketplaceSettings>({
    platformCommissionPercent: 20,
    payoutHoldDays: 7,
    autoBackupBeforeInstall: true,
  });
  const [auditLogs, setAuditLogs] = useState<ThemeAuditLogEntry[]>([]);
  const [commissionInput, setCommissionInput] = useState(20);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2800);
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/marketplace', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      setThemes(data.themes || []);
      setApps(data.apps || []);
      setDevelopers(data.developers || []);
      setSales(data.sales || []);
      setPayouts(data.payouts || []);
      setAuditLogs(data.auditLogs || []);
      if (data.settings) {
        setSettings(data.settings);
        setCommissionInput(data.settings.platformCommissionPercent);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchData();
  }, [adminToken]);

  const updateItemStatus = async (kind: 'theme' | 'app', id: string, status: 'approved' | 'rejected' | 'disabled') => {
    const res = await fetch(`/api/admin/marketplace/items/${kind}/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await fetchData();
      flash(isAr ? 'تم تحديث حالة العنصر.' : 'Item status updated.');
    }
  };

  const saveCommission = async () => {
    const res = await fetch('/api/admin/marketplace/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ platformCommissionPercent: commissionInput }),
    });
    if (res.ok) {
      await fetchData();
      flash(isAr ? `تم حفظ العمولة: ${commissionInput}% منصة / ${100 - commissionInput}% مطور.` : 'Commission updated.');
    }
  };

  const updatePayout = async (id: string, status: 'approved' | 'paid' | 'rejected') => {
    const res = await fetch(`/api/admin/marketplace/payouts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await fetchData();
      flash(isAr ? 'تم تحديث طلب السحب.' : 'Payout updated.');
    }
  };

  const refundSale = async (id: string) => {
    const res = await fetch(`/api/admin/marketplace/sales/${encodeURIComponent(id)}/refund`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ note: 'Admin refund' }),
    });
    if (res.ok) {
      await fetchData();
      flash(isAr ? 'تم استرداد العملية وعكس رصيد المطور.' : 'Sale refunded.');
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-[#64748B]">{isAr ? 'جاري تحميل إدارة السوق والمطورين...' : 'Loading marketplace admin...'}</div>;
  }

  return (
    <div className="space-y-5">
      {toast && (
        <div className="fixed bottom-5 start-5 z-50 px-4 py-2.5 rounded-xl bg-[#0B1120] text-white text-xs font-bold shadow-xl inline-flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          {toast}
        </div>
      )}

      {/* Commission Settings */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-extrabold text-[#0B1120] inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#2563EB]" />
            {isAr ? 'نسبة عمولة المنصة (قابلة للتعديل)' : 'Platform Commission Split'}
          </h3>
          <p className="text-xs text-[#64748B]">
            {isAr ? `الحالي: ${settings.platformCommissionPercent}% للمنصة / ${100 - settings.platformCommissionPercent}% للمطور` : `Current: ${settings.platformCommissionPercent}% platform / ${100 - settings.platformCommissionPercent}% dev`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={5}
            max={50}
            value={commissionInput}
            onChange={(e) => setCommissionInput(Number(e.target.value) || 20)}
            className="w-20 px-3 py-1.5 text-sm border border-[#CBD5E1] rounded-xl font-bold"
          />
          <button type="button" onClick={() => void saveCommission()} className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold">
            {isAr ? 'حفظ النسبة' : 'Save Split'}
          </button>
          <button type="button" onClick={() => void fetchData()} className="p-2 rounded-xl border border-[#E2E8F0] text-[#475569]">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Themes & Apps Review Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
          <h3 className="text-sm font-extrabold">{isAr ? 'مراجعة وإدارة الثيمات' : 'Themes Moderation'} ({themes.length})</h3>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {themes.map((t) => (
              <div key={t.id} className="p-3 rounded-xl border border-[#E2E8F0] flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-[#0B1120] truncate">{isAr ? t.nameAr : t.nameEn}</p>
                  <p className="text-[#64748B]">{t.developerName} · {t.priceEgp} ج.م. · <strong className="uppercase">{t.status}</strong></p>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button type="button" onClick={() => void updateItemStatus('theme', t.id, 'approved')} className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700" title="Approve"><CheckCircle2 className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => void updateItemStatus('theme', t.id, 'rejected')} className="p-1.5 rounded-lg bg-rose-50 text-rose-700" title="Reject"><XCircle className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => void updateItemStatus('theme', t.id, 'disabled')} className="p-1.5 rounded-lg bg-slate-100 text-slate-600" title="Disable"><Ban className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
          <h3 className="text-sm font-extrabold">{isAr ? 'مراجعة التطبيقات والإضافات' : 'Apps Moderation'} ({apps.length})</h3>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {apps.map((a) => (
              <div key={a.id} className="p-3 rounded-xl border border-[#E2E8F0] flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-[#0B1120] truncate">{isAr ? a.nameAr : a.nameEn}</p>
                  <p className="text-[#64748B]">{a.developerName} · {a.priceEgp} ج.م. · <strong className="uppercase">{a.status}</strong></p>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button type="button" onClick={() => void updateItemStatus('app', a.id, 'approved')} className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700" title="Approve"><CheckCircle2 className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => void updateItemStatus('app', a.id, 'rejected')} className="p-1.5 rounded-lg bg-rose-50 text-rose-700" title="Reject"><XCircle className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => void updateItemStatus('app', a.id, 'disabled')} className="p-1.5 rounded-lg bg-slate-100 text-slate-600" title="Disable"><Ban className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Developers, Payouts, Sales & Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
          <h3 className="text-sm font-extrabold">{isAr ? 'المطورون' : 'Developers'} ({developers.length})</h3>
          {developers.map((d) => (
            <div key={d.id} className="p-3 rounded-xl bg-[#F8FAFC] flex items-center justify-between text-xs">
              <div>
                <p className="font-bold text-[#0B1120]">{d.studioName} ({d.name})</p>
                <p className="text-[#64748B]">{d.email} · {d.totalSalesCount} {isAr ? 'مبيعات' : 'sales'}</p>
              </div>
              <span className="font-extrabold text-[#2563EB]">{d.availableBalanceEgp} ج.م.</span>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
          <h3 className="text-sm font-extrabold">{isAr ? 'طلبات السحب والاستردادات' : 'Payouts & Refunds'}</h3>
          {payouts.map((p) => (
            <div key={p.id} className="p-3 rounded-xl border border-[#E2E8F0] flex items-center justify-between gap-2 text-xs">
              <span>{p.developerName}: <strong>{p.amountEgp} ج.م.</strong> ({p.method})</span>
              <div className="flex gap-1">
                {p.status === 'pending' && (
                  <>
                    <button type="button" onClick={() => void updatePayout(p.id, 'paid')} className="px-2 py-1 rounded bg-emerald-600 text-white font-bold">{isAr ? 'دفع' : 'Pay'}</button>
                    <button type="button" onClick={() => void updatePayout(p.id, 'rejected')} className="px-2 py-1 rounded bg-rose-600 text-white font-bold">{isAr ? 'رفض' : 'Reject'}</button>
                  </>
                )}
                {p.status !== 'pending' && <span className="font-bold uppercase text-[#64748B]">{p.status}</span>}
              </div>
            </div>
          ))}
          {sales.slice(0, 6).map((s) => (
            <div key={s.id} className="p-3 rounded-xl border border-[#E2E8F0] flex items-center justify-between gap-2 text-xs">
              <span>{s.itemName} · {s.grossAmountEgp} ج.م. (عمولة {s.platformFeeEgp})</span>
              {s.status === 'completed' ? (
                <button type="button" onClick={() => void refundSale(s.id)} className="px-2 py-1 rounded bg-rose-50 text-rose-700 font-bold">{isAr ? 'استرداد' : 'Refund'}</button>
              ) : (
                <span className="text-rose-600 font-bold">{s.status}</span>
              )}
            </div>
          ))}
          {payouts.length === 0 && sales.length === 0 && (
            <p className="text-xs text-[#64748B]">{isAr ? 'لا توجد طلبات سحب أو مبيعات بعد.' : 'No payouts or sales yet.'}</p>
          )}
        </div>
      </div>

      {auditLogs.length > 0 && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-2">
          <h3 className="text-sm font-extrabold">{isAr ? 'سجل الأمان والتعديلات المركزي' : 'Central Audit Log'}</h3>
          <div className="max-h-44 overflow-y-auto space-y-1.5">
            {auditLogs.slice(0, 12).map((l) => (
              <p key={l.id} className="text-[11px] text-[#334155]">
                <span className="font-bold text-[#0B1120]">{l.actor}:</span> {l.summary}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
