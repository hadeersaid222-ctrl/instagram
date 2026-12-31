import type {
  AutomaticOffer,
  AutomaticOfferRewardType,
  AutomaticOfferScope,
  AutomaticOfferType,
  StoreOrder,
} from '../types/store';

export interface OfferTypePreset {
  type: AutomaticOfferType;
  titleAr: string;
  exampleAr: string;
  defaultTitleAr: string;
  descriptionAr: string;
}

export const OFFER_TYPE_PRESETS: OfferTypePreset[] = [
  {
    type: 'bundle_qty',
    titleAr: 'قطعتان أو أكثر بسعر أقل',
    exampleAr: 'مثل: قطعتين بـ 449 بدلًا من 498',
    defaultTitleAr: 'عرض قطعتين بسعر خاص',
    descriptionAr: 'يشجع العميل يشتري أكتر من قطعة من نفس المنتج أو القسم بسعر أقل تلقائيًا.',
  },
  {
    type: 'cart_threshold',
    titleAr: 'خصم عندما يصل الطلب إلى مبلغ',
    exampleAr: 'مثل: اطلب بـ 500 أو أكثر ووفّر 10%',
    defaultTitleAr: 'خصم تلقائي عند وصول السلة لمبلغ',
    descriptionAr: 'يرفع متوسط قيمة الطلب بتفعيل خصم تلقائي بمجرد وصول السلة للمبلغ المطلوب.',
  },
  {
    type: 'free_shipping',
    titleAr: 'شحن مجاني فوق مبلغ',
    exampleAr: 'مثل: شحن مجاني للطلبات من 500',
    defaultTitleAr: 'شحن مجاني فوق 500 جنيه',
    descriptionAr: 'أقوى عرض يحفّز العميل يكمّل سلة الشراء ويظهر تلقائيًا كشريط تقدّم في الدفع.',
  },
  {
    type: 'bogo',
    titleAr: 'اشترِ كمية واحصل على قطعة بخصم أو هدية',
    exampleAr: 'مثل: اشترِ 2 واحصل على الثالثة خصم 50% أو مجانًا',
    defaultTitleAr: 'عرض اشترِ 2 والثالثة بخصم 50%',
    descriptionAr: 'ممتاز للملابس والإكسسوارات ومستحضرات التجميل لتصريف المخزون ورفع المبيعات.',
  },
];

export function sanitizeAutomaticOffers(raw: unknown): AutomaticOffer[] {
  if (!Array.isArray(raw)) return [];
  const out: AutomaticOffer[] = [];
  for (const item of raw.slice(0, 30)) {
    if (!item || typeof item !== 'object') continue;
    const o = item as Record<string, unknown>;
    const type: AutomaticOfferType =
      o.type === 'bundle_qty' ||
      o.type === 'cart_threshold' ||
      o.type === 'free_shipping' ||
      o.type === 'bogo'
        ? o.type
        : 'cart_threshold';
    const rewardType: AutomaticOfferRewardType =
      o.rewardType === 'fixed_total' ||
      o.rewardType === 'percent' ||
      o.rewardType === 'fixed_off'
        ? o.rewardType
        : type === 'free_shipping'
          ? 'fixed_off'
          : 'percent';
    const scope: AutomaticOfferScope =
      o.scope === 'category' || o.scope === 'product' ? o.scope : 'all';

    const title = String(o.title || '').trim().slice(0, 90);
    if (!title) continue;

    const minQtyRaw = Number(o.minQty);
    const minSubtotalRaw = Number(o.minSubtotal);
    const rewardValRaw = Number(o.rewardValue);

    const minQty =
      type === 'bundle_qty' || type === 'bogo'
        ? Math.max(2, Math.min(20, Number.isFinite(minQtyRaw) ? Math.round(minQtyRaw) : 2))
        : undefined;
    const minSubtotal =
      type === 'cart_threshold' || type === 'free_shipping'
        ? Math.max(50, Math.min(100000, Number.isFinite(minSubtotalRaw) ? Math.round(minSubtotalRaw) : 500))
        : undefined;

    let rewardValue = Number.isFinite(rewardValRaw) ? Math.max(0, rewardValRaw) : 0;
    if (rewardType === 'percent') rewardValue = Math.min(100, rewardValue);
    if (type === 'free_shipping') rewardValue = 0;

    out.push({
      id: String(o.id || `offer-${Date.now()}-${out.length}`).slice(0, 60),
      title,
      type,
      active: o.active !== false,
      ...(minQty !== undefined ? { minQty } : {}),
      ...(minSubtotal !== undefined ? { minSubtotal } : {}),
      rewardType,
      rewardValue: Math.round(rewardValue * 100) / 100,
      scope,
      ...(scope === 'category' && o.targetCategory
        ? { targetCategory: String(o.targetCategory).trim().slice(0, 80) }
        : {}),
      ...(scope === 'product' && o.targetProductId
        ? { targetProductId: String(o.targetProductId).trim().slice(0, 80) }
        : {}),
      showInStoreBar: o.showInStoreBar !== false,
      updatedAt: String(o.updatedAt || new Date().toISOString()),
    });
  }
  return out;
}

export function syncFreeShippingThresholdFromOffers(
  offers: AutomaticOffer[],
  fallbackThreshold: number
): number {
  const activeThresholds = offers
    .filter((o) => o.active && o.type === 'free_shipping' && (o.minSubtotal || 0) > 0)
    .map((o) => Number(o.minSubtotal));
  if (activeThresholds.length === 0) return fallbackThreshold;
  return Math.min(...activeThresholds);
}

export interface OfferBagLine {
  productId: string;
  category?: string;
  unitPrice: number;
  qty: number;
}

export interface AutomaticOfferEvaluation {
  discountAmount: number;
  freeShippingUnlocked: boolean;
  appliedOfferTitles: string[];
  freeShippingThreshold: number;
}

export function evaluateAutomaticOffers(
  offers: AutomaticOffer[],
  items: OfferBagLine[],
  subtotal: number
): AutomaticOfferEvaluation {
  const active = offers.filter((o) => o.active);
  if (active.length === 0 || items.length === 0 || subtotal <= 0) {
    return {
      discountAmount: 0,
      freeShippingUnlocked: false,
      appliedOfferTitles: [],
      freeShippingThreshold: 0,
    };
  }

  let bestDiscount = 0;
  let bestDiscountTitle = '';

  const lineMatchesScope = (line: OfferBagLine, offer: AutomaticOffer): boolean => {
    if (!offer.scope || offer.scope === 'all') return true;
    if (offer.scope === 'product') return line.productId === offer.targetProductId;
    if (offer.scope === 'category') {
      return (line.category || '').trim().toLowerCase() === (offer.targetCategory || '').trim().toLowerCase();
    }
    return true;
  };

  for (const offer of active) {
    if (offer.type === 'bundle_qty') {
      const eligible = items.filter((i) => lineMatchesScope(i, offer) && i.unitPrice > 0);
      const totalQty = eligible.reduce((s, i) => s + i.qty, 0);
      const minQty = offer.minQty || 2;
      if (totalQty < minQty) continue;
      const eligibleSubtotal = eligible.reduce((s, i) => s + i.unitPrice * i.qty, 0);
      let candidate = 0;
      if (offer.rewardType === 'percent') {
        candidate = (eligibleSubtotal * offer.rewardValue) / 100;
      } else if (offer.rewardType === 'fixed_off') {
        candidate = offer.rewardValue * Math.floor(totalQty / minQty);
      } else if (offer.rewardType === 'fixed_total') {
        const groups = Math.floor(totalQty / minQty);
        const avgUnit = eligibleSubtotal / totalQty;
        const normalGroupTotal = avgUnit * minQty;
        candidate = Math.max(0, normalGroupTotal - offer.rewardValue) * groups;
      }
      candidate = Math.min(eligibleSubtotal, Math.max(0, Math.round(candidate)));
      if (candidate > bestDiscount) {
        bestDiscount = candidate;
        bestDiscountTitle = offer.title;
      }
    } else if (offer.type === 'cart_threshold') {
      const minSub = offer.minSubtotal || 0;
      if (subtotal < minSub) continue;
      const candidate =
        offer.rewardType === 'percent'
          ? Math.round((subtotal * offer.rewardValue) / 100)
          : Math.round(offer.rewardValue);
      const capped = Math.min(subtotal, Math.max(0, candidate));
      if (capped > bestDiscount) {
        bestDiscount = capped;
        bestDiscountTitle = offer.title;
      }
    } else if (offer.type === 'bogo') {
      const eligible = items.filter((i) => lineMatchesScope(i, offer) && i.unitPrice > 0);
      const expandedPrices: number[] = [];
      for (const line of eligible) {
        for (let k = 0; k < line.qty; k += 1) expandedPrices.push(line.unitPrice);
      }
      const needQty = (offer.minQty || 2) + 1;
      if (expandedPrices.length < needQty) continue;
      expandedPrices.sort((a, b) => a - b); // discount cheapest item
      const groups = Math.floor(expandedPrices.length / needQty);
      const pct = offer.rewardType === 'percent' ? Math.min(100, offer.rewardValue) : 100;
      let candidate = 0;
      for (let g = 0; g < groups; g += 1) {
        candidate += (expandedPrices[g] * pct) / 100;
      }
      candidate = Math.min(subtotal, Math.max(0, Math.round(candidate)));
      if (candidate > bestDiscount) {
        bestDiscount = candidate;
        bestDiscountTitle = offer.title;
      }
    }
  }

  const freeShippingOffers = active.filter((o) => o.type === 'free_shipping' && (o.minSubtotal || 0) > 0);
  const freeShippingThreshold =
    freeShippingOffers.length > 0
      ? Math.min(...freeShippingOffers.map((o) => Number(o.minSubtotal)))
      : 0;
  const afterDiscountSubtotal = Math.max(0, subtotal - bestDiscount);
  const freeShippingUnlocked =
    freeShippingThreshold > 0 && afterDiscountSubtotal >= freeShippingThreshold;

  const appliedOfferTitles: string[] = [];
  if (bestDiscount > 0 && bestDiscountTitle) appliedOfferTitles.push(bestDiscountTitle);
  if (freeShippingUnlocked) {
    const matchedShip = freeShippingOffers.find((o) => (o.minSubtotal || 0) === freeShippingThreshold);
    if (matchedShip) appliedOfferTitles.push(matchedShip.title);
  }

  return {
    discountAmount: bestDiscount,
    freeShippingUnlocked,
    appliedOfferTitles,
    freeShippingThreshold,
  };
}

export function formatOfferSummary(offer: AutomaticOffer, currencyLabel = 'ج.م'): string {
  if (offer.type === 'free_shipping') {
    return `شحن مجاني تلقائي للطلبات من ${offer.minSubtotal || 0} ${currencyLabel}`;
  }
  if (offer.type === 'cart_threshold') {
    const reward =
      offer.rewardType === 'percent'
        ? `خصم ${offer.rewardValue}%`
        : `خصم ${offer.rewardValue} ${currencyLabel}`;
    return `اطلب بـ ${offer.minSubtotal || 0} ${currencyLabel} أو أكثر واحصل على ${reward}`;
  }
  if (offer.type === 'bogo') {
    const qty = offer.minQty || 2;
    const reward =
      offer.rewardValue >= 100 ? 'مجانًا' : `بخصم ${offer.rewardValue}%`;
    return `اشترِ ${qty} واحصل على قطعة إضافية ${reward}`;
  }
  // bundle_qty
  const qty = offer.minQty || 2;
  if (offer.rewardType === 'fixed_total') {
    return `${qty} قطع بـ ${offer.rewardValue} ${currencyLabel} بدلًا من السعر العادي`;
  }
  if (offer.rewardType === 'fixed_off') {
    return `اشترِ ${qty} قطع ووفّر ${offer.rewardValue} ${currencyLabel}`;
  }
  return `اشترِ ${qty} قطع أو أكثر ووفّر ${offer.rewardValue}% تلقائيًا`;
}

export function computeOfferPerformance(
  offer: AutomaticOffer,
  orders: StoreOrder[]
): { matchedOrders: number; attributedRevenue: number } {
  const validOrders = orders.filter((o) => o.status !== 'cancelled');
  let matchedOrders = 0;
  let attributedRevenue = 0;
  for (const order of validOrders) {
    const totalQty = (order.items || []).reduce((s, i) => s + i.qty, 0);
    let matches = false;
    if (offer.type === 'free_shipping') {
      matches = order.shippingFee === 0 && order.subtotal >= (offer.minSubtotal || 0);
    } else if (offer.type === 'cart_threshold') {
      matches = order.subtotal >= (offer.minSubtotal || 0) && order.discountAmount > 0;
    } else if (offer.type === 'bundle_qty') {
      matches = totalQty >= (offer.minQty || 2);
    } else if (offer.type === 'bogo') {
      matches = totalQty >= (offer.minQty || 2) + 1;
    }
    if (matches) {
      matchedOrders += 1;
      attributedRevenue += order.total || 0;
    }
  }
  return { matchedOrders, attributedRevenue };
}
