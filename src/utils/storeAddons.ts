export type StoreAddonCategory = 'payments' | 'shipping' | 'domain' | 'orders' | 'notifications' | 'branding' | 'ai';

export interface StoreAddonField {
  key: string;
  labelAr: string;
  labelEn: string;
  type: 'text' | 'email' | 'tel' | 'toggle' | 'select';
  placeholder?: string;
  options?: Array<{ value: string; labelAr: string; labelEn: string }>;
  defaultValue: string | boolean;
  dir?: 'ltr' | 'rtl';
}

export interface StoreAddonDefinition {
  id:
    | 'instapay_wallet'
    | 'online_payments'
    | 'bosta_shipping'
    | 'custom_domain'
    | 'manual_orders'
    | 'customer_order_email'
    | 'merchant_order_email'
    | 'merchant_order_whatsapp'
    | 'remove_branding'
    | 'ai_assistants_mcp';
  category: StoreAddonCategory;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  pricingAr: string;
  pricingEn: string;
  billingNoteAr?: string;
  billingNoteEn?: string;
  isFree: boolean;
  searchKeywords: string[];
  fields: StoreAddonField[];
}

export const STORE_ADDONS: StoreAddonDefinition[] = [
  {
    id: 'instapay_wallet',
    category: 'payments',
    titleAr: 'التحويل بإنستاباي أو محفظة',
    titleEn: 'InstaPay & Wallet Transfer',
    descriptionAr:
      'عميلك يحوّل ثمن الطلب على إنستاباي أو فودافون كاش ويرفع صورة التحويل، وأنت تؤكد وصول المبلغ.',
    descriptionEn:
      'Customers transfer via InstaPay or Vodafone Cash and upload a receipt screenshot for your confirmation.',
    pricingAr: '3 ج.م. على كل طلب بالتحويل',
    pricingEn: '3 EGP per transfer order',
    billingNoteAr: 'تُخصم من رصيدك في «اشتراك Swift Store».',
    billingNoteEn: 'Deducted from your Swift Store balance.',
    isFree: false,
    searchKeywords: ['دفع', 'تحويل', 'انستاباي', 'إنستاباي', 'فودافون كاش', 'محفظة', 'instapay', 'wallet', 'payment'],
    fields: [
      {
        key: 'instapayHandle',
        labelAr: 'عنوان إنستاباي (IPA)',
        labelEn: 'InstaPay Handle',
        type: 'text',
        placeholder: 'yourstore@instapay',
        defaultValue: '',
        dir: 'ltr',
      },
      {
        key: 'walletNumber',
        labelAr: 'رقم المحفظة (فودافون / أورانج / اتصالات كاش)',
        labelEn: 'Wallet Number',
        type: 'tel',
        placeholder: '01000000000',
        defaultValue: '',
        dir: 'ltr',
      },
    ],
  },
  {
    id: 'online_payments',
    category: 'payments',
    titleAr: 'الدفع أونلاين',
    titleEn: 'Online Card & Wallet Payments',
    descriptionAr:
      'عميلك يدفع بالبطاقة أو المحفظة وقت الطلب، والمبلغ يصل حسابك في Paymob أو Kashier مباشرة.',
    descriptionEn:
      'Accept cards and wallets at checkout with direct payouts to your Paymob or Kashier account.',
    pricingAr: '2 ج.م. على كل طلب مدفوع أونلاين',
    pricingEn: '2 EGP per online paid order',
    billingNoteAr: 'تُخصم من رصيدك في «اشتراك Swift Store».',
    billingNoteEn: 'Deducted from your Swift Store balance.',
    isFree: false,
    searchKeywords: ['دفع', 'فيزا', 'بطاقة', 'اونلاين', 'أونلاين', 'paymob', 'kashier', 'card', 'online'],
    fields: [
      {
        key: 'provider',
        labelAr: 'بوابة الدفع',
        labelEn: 'Payment Provider',
        type: 'select',
        defaultValue: 'paymob',
        options: [
          { value: 'paymob', labelAr: 'Paymob', labelEn: 'Paymob' },
          { value: 'kashier', labelAr: 'Kashier', labelEn: 'Kashier' },
        ],
      },
      {
        key: 'merchantId',
        labelAr: 'معرّف التاجر (Merchant ID)',
        labelEn: 'Merchant ID',
        type: 'text',
        placeholder: 'MERCH-123456',
        defaultValue: '',
        dir: 'ltr',
      },
    ],
  },
  {
    id: 'bosta_shipping',
    category: 'shipping',
    titleAr: 'ربط بوسطة',
    titleEn: 'Bosta Shipping Integration',
    descriptionAr:
      'أنشئ بوليصة بوسطة من صفحة الطلب بضغطة واحدة، وحالة الطلب تتحدّث وحدها مع حركة الشحنة.',
    descriptionEn:
      'Create Bosta airway bills in one click and automatically sync shipment tracking statuses.',
    pricingAr: '1 ج.م. على كل طلب',
    pricingEn: '1 EGP per order',
    billingNoteAr: 'تُخصم من رصيدك في «اشتراك Swift Store».',
    billingNoteEn: 'Deducted from your Swift Store balance.',
    isFree: false,
    searchKeywords: ['شحن', 'بوسطة', 'بوليصة', 'توصيل', 'bosta', 'shipping', 'delivery', 'awb'],
    fields: [
      {
        key: 'pickupCity',
        labelAr: 'محافظة الاستلام',
        labelEn: 'Pickup Governorate',
        type: 'text',
        placeholder: 'القاهرة',
        defaultValue: 'القاهرة',
      },
      {
        key: 'autoCreateAwb',
        labelAr: 'إنشاء البوليصة تلقائياً عند تأكيد الطلب',
        labelEn: 'Auto-create AWB when order is confirmed',
        type: 'toggle',
        defaultValue: false,
      },
    ],
  },
  {
    id: 'custom_domain',
    category: 'domain',
    titleAr: 'الدومين الخاص',
    titleEn: 'Custom Domain',
    descriptionAr:
      'متجرك على دومين تملكه، مثل ahmedstore.com، بدل رابط Swift Store. وشهادة الأمان (https) علينا.',
    descriptionEn:
      'Run your store on your own domain like ahmedstore.com with automatic HTTPS security included.',
    pricingAr: '30 ج.م. في الشهر',
    pricingEn: '30 EGP / month',
    billingNoteAr: 'تُخصم من رصيدك في «اشتراك Swift Store».',
    billingNoteEn: 'Deducted from your Swift Store balance.',
    isFree: false,
    searchKeywords: ['دومين', 'نطاق', 'رابط', 'https', 'ssl', 'domain', 'custom'],
    fields: [
      {
        key: 'domain',
        labelAr: 'اسم الدومين الخاص بك',
        labelEn: 'Your Custom Domain',
        type: 'text',
        placeholder: 'ahmedstore.com',
        defaultValue: '',
        dir: 'ltr',
      },
    ],
  },
  {
    id: 'manual_orders',
    category: 'orders',
    titleAr: 'الطلبات اليدوية',
    titleEn: 'Manual Orders',
    descriptionAr:
      'سجّل بنفسك الطلب الذي جاءك على واتساب أو التليفون، فيدخل مخزونك وإحصائياتك وشحنك مثل طلبات المتجر.',
    descriptionEn:
      'Log WhatsApp or phone orders directly into your inventory, analytics, and shipping pipeline.',
    pricingAr: '1 ج.م. على كل طلب تسجّله بنفسك',
    pricingEn: '1 EGP per manually logged order',
    billingNoteAr: 'تُخصم من رصيدك في «اشتراك Swift Store».',
    billingNoteEn: 'Deducted from your Swift Store balance.',
    isFree: false,
    searchKeywords: ['طلبات', 'يدوي', 'يدوية', 'واتساب', 'تليفون', 'manual', 'orders'],
    fields: [
      {
        key: 'defaultSource',
        labelAr: 'المصدر الافتراضي للطلب اليدوي',
        labelEn: 'Default Manual Order Source',
        type: 'select',
        defaultValue: 'whatsapp',
        options: [
          { value: 'whatsapp', labelAr: 'واتساب', labelEn: 'WhatsApp' },
          { value: 'phone', labelAr: 'تليفون', labelEn: 'Phone' },
          { value: 'instagram', labelAr: 'رسائل إنستجرام', labelEn: 'Instagram DM' },
        ],
      },
    ],
  },
  {
    id: 'customer_order_email',
    category: 'notifications',
    titleAr: 'بريد تأكيد الطلب للعميل',
    titleEn: 'Customer Order Confirmation Email',
    descriptionAr:
      'عميلك الذي كتب بريده وقت الطلب تصله رسالة بريد باسم متجرك فيها رقم الطلب والمنتجات والإجمالي.',
    descriptionEn:
      'Automatically send customers a branded order confirmation email with order ID, items, and total.',
    pricingAr: 'مجانية',
    pricingEn: 'Free',
    isFree: true,
    searchKeywords: ['بريد', 'ايميل', 'إيميل', 'تأكيد', 'عميل', 'email', 'mail', 'confirmation'],
    fields: [
      {
        key: 'senderName',
        labelAr: 'اسم المُرسِل الظاهر للعميل',
        labelEn: 'Sender Name',
        type: 'text',
        placeholder: 'اسم متجرك',
        defaultValue: '',
      },
      {
        key: 'replyToEmail',
        labelAr: 'بريد الرد على استفسارات العملاء',
        labelEn: 'Reply-to Email',
        type: 'email',
        placeholder: 'support@yourstore.com',
        defaultValue: '',
        dir: 'ltr',
      },
    ],
  },
  {
    id: 'merchant_order_email',
    category: 'notifications',
    titleAr: 'بريد الطلب الجديد لك',
    titleEn: 'New Order Email Alerts',
    descriptionAr:
      'رسالة بريد تصلك مع كل طلب جديد في متجرك، على البريد الذي تختاره، وفيها رابط يفتح الطلب.',
    descriptionEn:
      'Receive an instant email alert with a direct link whenever a new order is placed.',
    pricingAr: '0.10 ج.م. على كل طلب',
    pricingEn: '0.10 EGP per order',
    billingNoteAr: 'تُخصم من رصيدك في «اشتراك Swift Store».',
    billingNoteEn: 'Deducted from your Swift Store balance.',
    isFree: false,
    searchKeywords: ['بريد', 'ايميل', 'إيميل', 'اشعار', 'إشعار', 'طلب جديد', 'email', 'alert'],
    fields: [
      {
        key: 'notifyEmail',
        labelAr: 'البريد الذي تستقبل عليه الطلبات الجديدة',
        labelEn: 'Notification Email',
        type: 'email',
        placeholder: 'orders@yourstore.com',
        defaultValue: '',
        dir: 'ltr',
      },
    ],
  },
  {
    id: 'merchant_order_whatsapp',
    category: 'notifications',
    titleAr: 'واتساب الطلب الجديد لك',
    titleEn: 'New Order WhatsApp Alerts',
    descriptionAr:
      'رسالة واتساب تصلك مع كل طلب جديد في متجرك، على الرقم الذي سجّلت به، وفيها رقم الطلب والإجمالي.',
    descriptionEn:
      'Receive a WhatsApp alert on your phone with order number and total for every new order.',
    pricingAr: '0.50 ج.م. على كل طلب',
    pricingEn: '0.50 EGP per order',
    billingNoteAr: 'تُخصم من رصيدك في «اشتراك Swift Store».',
    billingNoteEn: 'Deducted from your Swift Store balance.',
    isFree: false,
    searchKeywords: ['واتساب', 'اشعار', 'إشعار', 'رسالة', 'طلب جديد', 'whatsapp', 'alert'],
    fields: [
      {
        key: 'notifyPhone',
        labelAr: 'رقم الواتساب لاستقبال التنبيهات',
        labelEn: 'WhatsApp Number',
        type: 'tel',
        placeholder: '01000000000',
        defaultValue: '',
        dir: 'ltr',
      },
    ],
  },
  {
    id: 'remove_branding',
    category: 'branding',
    titleAr: 'إزالة شعار Swift Store',
    titleEn: 'Remove Swift Store Branding',
    descriptionAr:
      'يختفي سطر «أنشئ متجرك مع Swift Store» من أسفل كل صفحات متجرك، فيظهر المتجر باسمك وحدك.',
    descriptionEn:
      'Remove the platform footer credit from all store pages so only your brand appears.',
    pricingAr: '200 ج.م. في الشهر',
    pricingEn: '200 EGP / month',
    billingNoteAr: 'تُخصم من رصيدك في «اشتراك Swift Store».',
    billingNoteEn: 'Deducted from your Swift Store balance.',
    isFree: false,
    searchKeywords: ['شعار', 'براند', 'فوتر', 'إزالة', 'ازالة', 'branding', 'white label', 'footer'],
    fields: [],
  },
  {
    id: 'ai_assistants_mcp',
    category: 'ai',
    titleAr: 'ربط Claude وChatGPT',
    titleEn: 'Connect Claude & ChatGPT',
    descriptionAr:
      'اطلب من Claude أو ChatGPT أن يعدّل متجرك بكلامك: المنتجات والعروض والتصميم. يعمل على اشتراكك أنت معهم، والتعديلات المهمة تنتظر موافقتك.',
    descriptionEn:
      'Ask Claude or ChatGPT to edit your products, offers, and store design in plain language with approval safeguards.',
    pricingAr: 'مجانية',
    pricingEn: 'Free',
    isFree: true,
    searchKeywords: ['claude', 'chatgpt', 'ai', 'ذكاء', 'اصطناعي', 'ربط', 'mcp', 'مساعد', 'تعديل'],
    fields: [
      {
        key: 'requireApproval',
        labelAr: 'طلب موافقتي قبل حفظ التعديلات المهمة',
        labelEn: 'Require my approval before important edits',
        type: 'toggle',
        defaultValue: true,
      },
    ],
  },
];

export function filterStoreAddons(addons: StoreAddonDefinition[], query: string): StoreAddonDefinition[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return addons;
  return addons.filter((addon) => {
    const haystack = [
      addon.titleAr,
      addon.titleEn,
      addon.descriptionAr,
      addon.descriptionEn,
      addon.pricingAr,
      addon.pricingEn,
      ...addon.searchKeywords,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalized);
  });
}

export function toggleStoreAddonList(enabled: string[] = [], addonId: string): {
  nextEnabled: string[];
  added: boolean;
} {
  const exists = enabled.includes(addonId);
  if (exists) {
    return {
      nextEnabled: enabled.filter((id) => id !== addonId),
      added: false,
    };
  }
  return {
    nextEnabled: [...enabled, addonId],
    added: true,
  };
}
