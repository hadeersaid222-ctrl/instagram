import type { Lead, StoreOrder, WorkspaceUser } from '../types/store.ts';
import { normalizePhoneForMatch } from './commerce.ts';

export type CustomerSource = 'account' | 'lead' | 'order';

export interface UnifiedCustomerRecord {
  id: string;
  name: string;
  phone: string;
  email: string;
  brandOrCompany: string;
  role?: 'admin' | 'client';
  sources: CustomerSource[];
  leadsCount: number;
  ordersCount: number;
  totalSpent: number;
  governorate?: string;
  latestStatus?: string;
  createdAt: string;
  lastActivityAt: string;
}

export interface CustomerBaseStats {
  total: number;
  accounts: number;
  leads: number;
  buyers: number;
  withPhone: number;
  withEmail: number;
}

function getMergeKey(email: string, phone: string, fallbackId: string): string {
  const cleanEmail = email.trim().toLowerCase();
  const phoneKey = normalizePhoneForMatch(phone);
  if (cleanEmail) return `e:${cleanEmail}`;
  if (phoneKey.length >= 8) return `p:${phoneKey}`;
  return `id:${fallbackId}`;
}

/**
 * Merges registered accounts, inquiry leads, and storefront buyers into one
 * deduplicated customer base for the admin console.
 */
export function buildUnifiedCustomerBase(
  users: WorkspaceUser[],
  leads: Lead[],
  orders: StoreOrder[] = []
): UnifiedCustomerRecord[] {
  const byKey = new Map<string, UnifiedCustomerRecord>();
  const phoneToKey = new Map<string, string>();

  const findExistingKey = (email: string, phone: string): string | null => {
    const cleanEmail = email.trim().toLowerCase();
    const phoneKey = normalizePhoneForMatch(phone);
    if (cleanEmail && byKey.has(`e:${cleanEmail}`)) return `e:${cleanEmail}`;
    if (phoneKey.length >= 8 && phoneToKey.has(phoneKey)) {
      return phoneToKey.get(phoneKey) || null;
    }
    return null;
  };

  const registerKey = (key: string, phone: string) => {
    const phoneKey = normalizePhoneForMatch(phone);
    if (phoneKey.length >= 8 && !phoneToKey.has(phoneKey)) {
      phoneToKey.set(phoneKey, key);
    }
  };

  for (const user of users) {
    const email = (user.email || '').trim();
    const phone = (user.phone || '').trim();
    const key = findExistingKey(email, phone) || getMergeKey(email, phone, user.id);
    const existing = byKey.get(key);
    if (existing) {
      if (!existing.sources.includes('account')) existing.sources.push('account');
      if (!existing.phone && phone) existing.phone = phone;
      if (!existing.email && email) existing.email = email;
      if (!existing.brandOrCompany && user.company) existing.brandOrCompany = user.company;
      existing.role = user.role;
      if (user.createdAt < existing.createdAt) existing.createdAt = user.createdAt;
      if (user.createdAt > existing.lastActivityAt) existing.lastActivityAt = user.createdAt;
    } else {
      byKey.set(key, {
        id: user.id,
        name: user.name || email || phone || '—',
        phone,
        email,
        brandOrCompany: user.company || '',
        role: user.role,
        sources: ['account'],
        leadsCount: 0,
        ordersCount: 0,
        totalSpent: 0,
        createdAt: user.createdAt,
        lastActivityAt: user.createdAt,
      });
    }
    registerKey(key, phone);
  }

  for (const lead of leads) {
    const email = (lead.email || '').trim();
    const phone = (lead.phone || '').trim();
    const key = findExistingKey(email, phone) || getMergeKey(email, phone, lead.id);
    const existing = byKey.get(key);
    const activityTime = lead.updatedAt || lead.createdAt;
    if (existing) {
      if (!existing.sources.includes('lead')) existing.sources.push('lead');
      if (!existing.phone && phone) existing.phone = phone;
      if (!existing.email && email) existing.email = email;
      if (!existing.brandOrCompany && lead.brandName) existing.brandOrCompany = lead.brandName;
      existing.leadsCount += 1;
      existing.latestStatus = lead.status;
      if (lead.createdAt < existing.createdAt) existing.createdAt = lead.createdAt;
      if (activityTime > existing.lastActivityAt) existing.lastActivityAt = activityTime;
    } else {
      byKey.set(key, {
        id: lead.id,
        name: lead.name || lead.brandName || email || phone || '—',
        phone,
        email,
        brandOrCompany: lead.brandName || '',
        sources: ['lead'],
        leadsCount: 1,
        ordersCount: 0,
        totalSpent: 0,
        latestStatus: lead.status,
        createdAt: lead.createdAt,
        lastActivityAt: activityTime,
      });
    }
    registerKey(key, phone);
  }

  for (const order of orders) {
    const phone = (order.customerPhone || '').trim();
    const key = findExistingKey('', phone) || getMergeKey('', phone, order.id);
    const existing = byKey.get(key);
    const countsTowardTotal = order.status !== 'cancelled';
    const orderTotal = countsTowardTotal ? Number(order.total || 0) : 0;
    const activityTime = order.updatedAt || order.createdAt;
    if (existing) {
      if (!existing.sources.includes('order')) existing.sources.push('order');
      if (!existing.phone && phone) existing.phone = phone;
      if (!existing.brandOrCompany && order.storeSlug) existing.brandOrCompany = order.storeSlug;
      if (!existing.governorate && order.governorate) existing.governorate = order.governorate;
      existing.ordersCount += 1;
      existing.totalSpent += orderTotal;
      if (order.createdAt < existing.createdAt) existing.createdAt = order.createdAt;
      if (activityTime > existing.lastActivityAt) existing.lastActivityAt = activityTime;
    } else {
      byKey.set(key, {
        id: order.id,
        name: order.customerName || phone || '—',
        phone,
        email: '',
        brandOrCompany: order.storeSlug || '',
        sources: ['order'],
        leadsCount: 0,
        ordersCount: 1,
        totalSpent: orderTotal,
        governorate: order.governorate,
        latestStatus: order.status,
        createdAt: order.createdAt,
        lastActivityAt: activityTime,
      });
    }
    registerKey(key, phone);
  }

  return Array.from(byKey.values()).sort((a, b) => b.lastActivityAt.localeCompare(a.lastActivityAt));
}

export function computeCustomerBaseStats(records: UnifiedCustomerRecord[]): CustomerBaseStats {
  return {
    total: records.length,
    accounts: records.filter((r) => r.sources.includes('account')).length,
    leads: records.filter((r) => r.sources.includes('lead')).length,
    buyers: records.filter((r) => r.sources.includes('order')).length,
    withPhone: records.filter((r) => r.phone.trim().length >= 6).length,
    withEmail: records.filter((r) => r.email.trim().includes('@')).length,
  };
}

export function filterCustomerBase(
  records: UnifiedCustomerRecord[],
  query: string,
  sourceFilter: 'all' | CustomerSource
): UnifiedCustomerRecord[] {
  const q = query.trim().toLowerCase();
  const qDigits = normalizePhoneForMatch(query);

  return records.filter((r) => {
    if (sourceFilter !== 'all' && !r.sources.includes(sourceFilter)) return false;
    if (!q) return true;
    const phoneDigits = normalizePhoneForMatch(r.phone);
    return (
      r.name.toLowerCase().includes(q) ||
      r.email.toLowerCase().includes(q) ||
      r.brandOrCompany.toLowerCase().includes(q) ||
      r.phone.toLowerCase().includes(q) ||
      (qDigits.length >= 3 && phoneDigits.includes(qDigits))
    );
  });
}

function escapeCsvCell(value: string | number | undefined | null): string {
  let text = String(value ?? '').replace(/\r?\n/g, ' ').trim();
  // Neutralize spreadsheet formula injection characters
  if (/^[=+\-@\t]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

/**
 * Generates an Excel-friendly CSV string with UTF-8 BOM so Arabic text opens cleanly.
 */
export function buildCustomersCsv(records: UnifiedCustomerRecord[], lang: 'ar' | 'en' = 'ar'): string {
  const headers =
    lang === 'ar'
      ? ['الاسم', 'رقم التليفون', 'البريد الإلكتروني', 'البراند / الشركة', 'المصدر', 'عدد الطلبات', 'تاريخ التسجيل']
      : ['Name', 'Phone', 'Email', 'Brand / Company', 'Sources', 'Orders', 'Joined Date'];

  const sourceLabel = (s: CustomerSource) => {
    if (lang === 'ar') {
      return s === 'account' ? 'حساب مسجل' : s === 'lead' ? 'طلب تواصل' : 'مشتري';
    }
    return s === 'account' ? 'Account' : s === 'lead' ? 'Lead' : 'Buyer';
  };

  const rows = records.map((r) => [
    escapeCsvCell(r.name),
    escapeCsvCell(r.phone),
    escapeCsvCell(r.email),
    escapeCsvCell(r.brandOrCompany),
    escapeCsvCell(r.sources.map(sourceLabel).join(' / ')),
    escapeCsvCell(r.ordersCount),
    escapeCsvCell(r.createdAt ? new Date(r.createdAt).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US') : ''),
  ]);

  return '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows.map((row) => row.join(','))].join('\n');
}

export function buildLeadsCsv(leads: Lead[], lang: 'ar' | 'en' = 'ar'): string {
  const headers =
    lang === 'ar'
      ? ['الاسم', 'البراند', 'رقم التليفون', 'البريد الإلكتروني', 'الباقة', 'الحالة', 'الملاحظات', 'التاريخ']
      : ['Name', 'Brand', 'Phone', 'Email', 'Package', 'Status', 'Requirements', 'Created Date'];

  const rows = leads.map((l) => [
    escapeCsvCell(l.name),
    escapeCsvCell(l.brandName),
    escapeCsvCell(l.phone),
    escapeCsvCell(l.email),
    escapeCsvCell(l.preferredPackage),
    escapeCsvCell(l.status),
    escapeCsvCell(l.requirements),
    escapeCsvCell(l.createdAt ? new Date(l.createdAt).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US') : ''),
  ]);

  return '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows.map((row) => row.join(','))].join('\n');
}
