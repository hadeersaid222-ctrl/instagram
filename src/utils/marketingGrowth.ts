export interface ReadinessCardData {
  handle: string;
  score: number;
  levelAr: string;
  levelEn: string;
  summaryAr: string;
  summaryEn: string;
  tipsAr: string[];
  tipsEn: string[];
  lang: 'ar' | 'en';
}

export const PARTNER_COMMISSION_PERCENT = 20;

export const MIGRATION_HIGHLIGHTS: Array<{
  id: string;
  label: string;
  subAr: string;
  subEn: string;
}> = [
  { id: 'shopify', label: 'Shopify', subAr: 'رابط أو ملف CSV', subEn: 'URL or CSV' },
  { id: 'woocommerce', label: 'WooCommerce', subAr: 'رابط أو ملف CSV', subEn: 'URL or CSV' },
  { id: 'easy_orders', label: 'Easy Orders', subAr: 'ملف Excel / CSV', subEn: 'Excel / CSV' },
  { id: 'wuilt', label: 'Wuilt', subAr: 'ملف Excel / CSV', subEn: 'Excel / CSV' },
  { id: 'excel', label: 'Excel / CSV', subAr: 'من أي منصة', subEn: 'Any platform' },
];

export function generatePartnerCode(name: string, suffixSeed?: string): string {
  const asciiBase = name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
    .slice(0, 6);
  const base = asciiBase.length >= 3 ? asciiBase : 'SWIFT';
  const rawSuffix =
    suffixSeed !== undefined
      ? suffixSeed.toUpperCase().replace(/[^A-Z0-9]+/g, '').slice(0, 3)
      : Math.random().toString(36).slice(2, 5).toUpperCase();
  const suffix = rawSuffix.padEnd(3, '7');
  return `${base}-${suffix}`;
}

export function sanitizeReferralCode(raw: string): string {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);
}

export function buildReferralShareUrl(origin: string, code: string): string {
  const safeOrigin = String(origin || '').replace(/\/+$/, '');
  const safeCode = sanitizeReferralCode(code);
  if (!safeOrigin || !safeCode) return safeOrigin || '';
  return `${safeOrigin}/?ref=${encodeURIComponent(safeCode)}`;
}

export function buildReadinessShareText(input: {
  handle: string;
  score: number;
  levelAr: string;
  levelEn: string;
  lang: 'ar' | 'en';
  origin?: string;
}): string {
  const cleanHandle = input.handle.trim() || '@yourbrand';
  const score = Math.min(100, Math.max(0, Math.round(input.score)));
  const url = input.origin ? `\n${input.origin}` : '';
  if (input.lang === 'ar') {
    return `اختبرت جاهزية صفحتي (${cleanHandle}) للبيع أونلاين على Swift Store وحصلت على ${score}/100 — «${input.levelAr}». جرّب حسابك مجانًا من هنا:${url}`;
  }
  return `I tested my brand (${cleanHandle}) on Swift Store Readiness Score and got ${score}/100 — "${input.levelEn}". Test yours free:${url}`;
}

export function buildReadinessWhatsAppHref(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

export function renderReadinessStoryCardPng(
  canvas: HTMLCanvasElement,
  data: ReadinessCardData
): void {
  const W = 1080;
  const H = 1920;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isAr = data.lang === 'ar';
  const score = Math.min(100, Math.max(0, Math.round(data.score)));
  const cleanHandle = data.handle.trim() || '@yourbrand';

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#070B14');
  bg.addColorStop(0.5, '#0F172A');
  bg.addColorStop(1, '#1E1B4B');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle glow accents
  const glow1 = ctx.createRadialGradient(W * 0.8, H * 0.18, 40, W * 0.8, H * 0.18, 460);
  glow1.addColorStop(0, 'rgba(37,99,235,0.40)');
  glow1.addColorStop(1, 'rgba(37,99,235,0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, W, H);

  const glow2 = ctx.createRadialGradient(W * 0.18, H * 0.82, 40, W * 0.18, H * 0.82, 460);
  glow2.addColorStop(0, 'rgba(124,58,237,0.38)');
  glow2.addColorStop(1, 'rgba(124,58,237,0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, W, H);

  // Brand top pill
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 320, 120, 440, 74, 37);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'ltr';
  ctx.fillText('Swift Store · Readiness Report', W / 2, 157);

  // Main headline
  ctx.direction = isAr ? 'rtl' : 'ltr';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 68px system-ui, -apple-system, sans-serif';
  ctx.fillText(isAr ? 'تقرير جاهزية متجرك' : 'Store Readiness Score', W / 2, 310);

  // Handle subtitle
  ctx.direction = 'ltr';
  ctx.fillStyle = '#93C5FD';
  ctx.font = 'bold 48px system-ui, -apple-system, sans-serif';
  ctx.fillText(cleanHandle, W / 2, 395);

  // Score ring
  const cx = W / 2;
  const cy = 690;
  const radius = 195;

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 34;
  ctx.stroke();

  const progress = Math.max(0.05, score / 100);
  const ringGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  if (score >= 80) {
    ringGrad.addColorStop(0, '#10B981');
    ringGrad.addColorStop(1, '#34D399');
  } else {
    ringGrad.addColorStop(0, '#3B82F6');
    ringGrad.addColorStop(1, '#8B5CF6');
  }
  ctx.beginPath();
  ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
  ctx.strokeStyle = ringGrad;
  ctx.lineWidth = 34;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.direction = 'ltr';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 132px system-ui, -apple-system, sans-serif';
  ctx.fillText(String(score), cx, cy - 18);
  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 44px system-ui, -apple-system, sans-serif';
  ctx.fillText('/ 100', cx, cy + 72);

  // Level badge
  ctx.fillStyle = score >= 80 ? 'rgba(16,185,129,0.22)' : 'rgba(59,130,246,0.22)';
  ctx.strokeStyle = score >= 80 ? '#34D399' : '#60A5FA';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 210, 955, 660, 88, 44);
  ctx.fill();
  ctx.stroke();

  ctx.direction = isAr ? 'rtl' : 'ltr';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 42px system-ui, -apple-system, sans-serif';
  ctx.fillText(isAr ? data.levelAr : data.levelEn, W / 2, 1000);

  // Summary & tips card
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 90, 1110, 900, 460, 40);
  ctx.fill();
  ctx.stroke();

  ctx.direction = isAr ? 'rtl' : 'ltr';
  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  const summaryLines = wrapTextLines(ctx, isAr ? data.summaryAr : data.summaryEn, 790, 3);
  summaryLines.forEach((line, idx) => {
    ctx.fillText(line, W / 2, 1190 + idx * 52);
  });

  const tips = (isAr ? data.tipsAr : data.tipsEn).slice(0, 2);
  ctx.fillStyle = '#93C5FD';
  ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
  ctx.fillText(isAr ? 'أهم خطوتين لزيادة مبيعاتك:' : 'Top 2 actions to grow:', W / 2, 1365);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 28px system-ui, -apple-system, sans-serif';
  tips.forEach((tip, idx) => {
    const tLines = wrapTextLines(ctx, `• ${tip}`, 780, 2);
    tLines.forEach((l, li) => {
      ctx.fillText(l, W / 2, 1425 + idx * 78 + li * 38);
    });
  });

  // Footer CTA
  const ctaGrad = ctx.createLinearGradient(160, 1650, 920, 1755);
  ctaGrad.addColorStop(0, '#2563EB');
  ctaGrad.addColorStop(1, '#6D28D9');
  ctx.fillStyle = ctaGrad;
  drawRoundedRect(ctx, 160, 1655, 760, 108, 28);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 40px system-ui, -apple-system, sans-serif';
  ctx.fillText(isAr ? 'اختبر صفحتك مجانًا على Swift Store' : 'Test your page free on Swift Store', W / 2, 1710);

  ctx.direction = 'ltr';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 28px system-ui, -apple-system, sans-serif';
  ctx.fillText('0% Commission · EGP Domain · Ready in Minutes', W / 2, 1825);
}
