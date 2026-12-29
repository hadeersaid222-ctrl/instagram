import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  MessageCircle,
  Send,
  X,
} from 'lucide-react';
import type { AppLanguage, StoreProject } from '../types/store';
import {
  buildWhatsAppOutreachUrl,
  formatLastViewed,
  generateOutreachMessage,
  type OutreachChannel,
} from '../utils/outreach';

interface OutreachModalProps {
  project: StoreProject | null;
  agencyName: string;
  previewDomain?: string;
  lang: AppLanguage;
  onClose: () => void;
}

export function OutreachModal({
  project,
  agencyName,
  previewDomain,
  lang,
  onClose,
}: OutreachModalProps) {
  const isAr = lang === 'ar';
  const [channel, setChannel] = useState<OutreachChannel>('whatsapp');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  const previewUrl = project
    ? typeof window !== 'undefined'
      ? `${window.location.origin}/?preview=${project.preview.slug}`
      : `https://${previewDomain || 'preview.swiftmynd.com'}/?preview=${project.preview.slug}`
    : '';

  useEffect(() => {
    if (!project) return;
    setMessage(
      generateOutreachMessage({
        project,
        previewUrl,
        channel,
        lang,
        agencyName,
      })
    );
    setCopied(false);
  }, [project, channel, lang, agencyName, previewUrl]);

  if (!project) return null;

  const waUrl = buildWhatsAppOutreachUrl(
    project.pages.whatsappNumber || project.pages.contactPhone,
    message
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const tabs: Array<{ id: OutreachChannel; labelAr: string; labelEn: string }> = [
    { id: 'whatsapp', labelAr: 'واتساب', labelEn: 'WhatsApp' },
    { id: 'instagram_dm', labelAr: 'إنستجرام DM', labelEn: 'Instagram DM' },
    { id: 'followup', labelAr: 'متابعة', labelEn: 'Follow-up' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#070B14]/60 backdrop-blur-xs p-4 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? 'مولّد رسائل البيع' : 'Sales Outreach Generator'}
    >
      <div className="bg-white w-full max-w-xl rounded-2xl border border-[#E2E8F0] shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#0B1120] truncate">
              {isAr
                ? `رسالة بيع جاهزة — ${project.analysis.brandName}`
                : `Outreach Message — ${project.analysis.brandName}`}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5 truncate" dir="ltr">
              {previewUrl}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="p-1.5 text-[#64748B] hover:text-[#0B1120] rounded-lg hover:bg-[#EEF2F7] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Live view tracker strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#F6F7FB] border border-[#E2E8F0] text-xs">
            <div className="flex items-center gap-2 text-[#0B1120] font-semibold">
              <Eye className="w-4 h-4 text-[#4F46E5]" />
              <span>
                {isAr
                  ? `اتفتح ${project.preview.viewsCount || 0} مرة`
                  : `${project.preview.viewsCount || 0} preview view(s)`}
              </span>
            </div>
            <span className="text-[#64748B]">
              {isAr ? 'آخر مشاهدة: ' : 'Last viewed: '}
              <strong className="text-[#0B1120]">
                {formatLastViewed(project.preview.lastViewedAt, lang)}
              </strong>
            </span>
          </div>

          {/* Channel switcher */}
          <div className="flex items-center gap-2">
            {tabs.map((tab) => {
              const active = channel === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setChannel(tab.id)}
                  className={`flex-1 px-3 py-2 text-xs font-semibold rounded-xl border transition-colors ${
                    active
                      ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                      : 'bg-white text-[#334155] border-[#E2E8F0] hover:border-[#4F46E5]/50'
                  }`}
                >
                  {isAr ? tab.labelAr : tab.labelEn}
                </button>
              );
            })}
          </div>

          {/* Editable message box */}
          <div>
            <label htmlFor="outreach-message-box" className="block text-xs font-semibold text-[#0B1120] mb-1.5">
              {isAr ? 'تقدر تعدّل الكلام براحتك قبل النسخ أو الإرسال:' : 'Edit message before copying or sending:'}
            </label>
            <textarea
              id="outreach-message-box"
              rows={9}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3.5 py-3 text-sm leading-relaxed border border-[#CBD5E1] rounded-xl bg-[#F9FAFC] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
            />
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#EEF2FF] text-[#0B1120] transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  {isAr ? 'تم النسخ!' : 'Copied!'}
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  {isAr ? 'نسخ الرسالة' : 'Copy message'}
                </>
              )}
            </button>

            {waUrl ? (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                {isAr ? 'افتح واتساب وابعت' : 'Send on WhatsApp'}
              </a>
            ) : (
              <button
                type="button"
                disabled
                title={isAr ? 'أضف رقم واتساب في المشروع لتفعيل الإرسال المباشر' : 'Add a WhatsApp number to launch directly'}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-xl bg-[#E2E8F0] text-[#64748B] cursor-not-allowed"
              >
                <Send className="w-3.5 h-3.5" />
                {isAr ? 'مفيش رقم واتساب مسجل' : 'No WhatsApp number'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
