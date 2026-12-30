import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import * as XLSX from 'xlsx';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Globe,
  Loader2,
  PackageCheck,
  RefreshCw,
  Upload,
} from 'lucide-react';
import type { AppLanguage, StoreProject } from '../types/store';
import { formatCurrencyPriceLocalized } from '../utils/arabicLocale';
import {
  autoMapColumns,
  buildImportTemplateCsv,
  buildImportTemplateRows,
  detectImportPlatform,
  IMPORT_PLATFORMS,
  normalizeRowsToProducts,
  parseDelimitedText,
  parseShopifyJsonCatalog,
  parseWooCommerceStoreApiCatalog,
  type ColumnMapping,
  type ImportedProductDraft,
  type ImportDuplicateMode,
  type ImportPlatformId,
} from '../utils/productImport';
import { SafeImage } from './SafeImage';

interface DataImportPanelProps {
  project: StoreProject;
  lang: AppLanguage;
  onUpdateProject: (updated: StoreProject) => void;
  onOpenProducts: () => void;
  onToast?: (msg: string) => void;
}

const MAX_FILE_BYTES = 10 * 1024 * 1024;

const MAPPING_FIELDS: Array<{
  key: keyof ColumnMapping;
  labelAr: string;
  labelEn: string;
  required?: boolean;
}> = [
  { key: 'name', labelAr: 'اسم المنتج', labelEn: 'Product Name', required: true },
  { key: 'price', labelAr: 'السعر', labelEn: 'Price' },
  { key: 'category', labelAr: 'القسم', labelEn: 'Category' },
  { key: 'images', labelAr: 'رابط الصور', labelEn: 'Images' },
  { key: 'stockQty', labelAr: 'المخزون', labelEn: 'Stock Qty' },
  { key: 'sku', labelAr: 'الكود (SKU)', labelEn: 'SKU' },
  { key: 'description', labelAr: 'الوصف', labelEn: 'Description' },
  { key: 'variations', labelAr: 'المقاسات / الألوان', labelEn: 'Variants' },
  { key: 'costPrice', labelAr: 'سعر التكلفة', labelEn: 'Cost Price' },
];

export function DataImportPanel({
  project,
  lang,
  onUpdateProject,
  onOpenProducts,
  onToast,
}: DataImportPanelProps) {
  const isAr = lang === 'ar';
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedPlatform, setSelectedPlatform] = useState<ImportPlatformId>('shopify');
  const [storeUrl, setStoreUrl] = useState('');
  const [loadingUrl, setLoadingUrl] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState('');
  const [rawHeaders, setRawHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({
    name: '',
    price: '',
    costPrice: '',
    description: '',
    category: '',
    sku: '',
    stockQty: '',
    images: '',
    variations: '',
    handle: '',
  });
  const [drafts, setDrafts] = useState<ImportedProductDraft[]>([]);
  const [duplicateMode, setDuplicateMode] = useState<ImportDuplicateMode>('skip');
  const [importing, setImporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [resultSummary, setResultSummary] = useState<{
    addedCount: number;
    updatedCount: number;
    skippedCount: number;
  } | null>(null);

  const platformSpec = useMemo(
    () => IMPORT_PLATFORMS.find((p) => p.id === selectedPlatform) || IMPORT_PLATFORMS[0],
    [selectedPlatform]
  );

  const selectedCount = useMemo(() => drafts.filter((d) => d.selected).length, [drafts]);
  const duplicateCount = useMemo(() => drafts.filter((d) => Boolean(d.duplicateOfId)).length, [drafts]);

  const resetPreview = () => {
    setFileName('');
    setRawHeaders([]);
    setRawRows([]);
    setDrafts([]);
    setErrorMsg('');
    setResultSummary(null);
  };

  const applyParsedTable = (
    headers: string[],
    rows: Record<string, string>[],
    detected?: ImportPlatformId
  ) => {
    const chosenPlatform = detected || selectedPlatform;
    const autoMap = autoMapColumns(headers);
    setRawHeaders(headers);
    setRawRows(rows);
    setMapping(autoMap);
    const items = normalizeRowsToProducts(rows, autoMap, chosenPlatform, project.products);
    setDrafts(items);
    if (items.length === 0) {
      setErrorMsg(
        isAr
          ? 'تم قراءة الملف لكن لم يتم العثور على أسماء منتجات صالحة. جرّب تعديل ربط عمود «اسم المنتج».'
          : 'File parsed, but no valid product names found. Try adjusting the Product Name column mapping.'
      );
    } else {
      setErrorMsg('');
    }
  };

  const handleMappingChange = (field: keyof ColumnMapping, colHeader: string) => {
    const nextMap = { ...mapping, [field]: colHeader };
    setMapping(nextMap);
    if (rawRows.length > 0) {
      const items = normalizeRowsToProducts(rawRows, nextMap, selectedPlatform, project.products);
      setDrafts(items);
      if (items.length > 0) setErrorMsg('');
    }
  };

  const handleProcessFile = async (file: File) => {
    setErrorMsg('');
    setResultSummary(null);
    if (file.size > MAX_FILE_BYTES) {
      setErrorMsg(
        isAr
          ? 'حجم الملف أكبر من 10 ميجابايت. قسّم الملف أو صدّر عددًا أقل من المنتجات.'
          : 'File exceeds 10MB limit. Please split the catalog and retry.'
      );
      return;
    }

    const lowerName = file.name.toLowerCase();
    setFileName(file.name);

    try {
      if (lowerName.endsWith('.json')) {
        const text = await file.text();
        const json = JSON.parse(text) as unknown;
        const parsed =
          selectedPlatform === 'woocommerce' || Array.isArray(json)
            ? Array.isArray(json) && json[0] && typeof json[0] === 'object' && 'prices' in (json[0] as object)
              ? parseWooCommerceStoreApiCatalog(json, project.products)
              : parseShopifyJsonCatalog(json, project.products)
            : parseShopifyJsonCatalog(json, project.products);
        setRawHeaders([]);
        setRawRows([]);
        setDrafts(parsed);
        if (parsed.length === 0) {
          setErrorMsg(isAr ? 'ملف JSON لا يحتوي على منتجات صالحة.' : 'No valid products found in JSON file.');
        }
        return;
      }

      if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
        const buffer = await file.arrayBuffer();
        const workbook = XLSX.read(buffer, { type: 'array', cellFormula: false });
        const firstSheet = workbook.SheetNames[0];
        if (!firstSheet) {
          setErrorMsg(isAr ? 'ملف Excel فارغ.' : 'Excel file is empty.');
          return;
        }
        const sheet = workbook.Sheets[firstSheet];
        const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
          header: 1,
          defval: '',
          blankrows: false,
        });
        if (matrix.length < 2) {
          setErrorMsg(isAr ? 'ملف Excel يجب أن يحتوي على صف عناوين وصف منتج واحد على الأقل.' : 'Spreadsheet must include headers and at least one product row.');
          return;
        }
        const headers = (matrix[0] || []).map((h, i) => String(h || '').trim() || `column_${i + 1}`);
        const rows: Record<string, string>[] = [];
        for (let r = 1; r < matrix.length; r += 1) {
          const line = matrix[r] || [];
          if (line.every((cell) => !String(cell ?? '').trim())) continue;
          const obj: Record<string, string> = {};
          for (let c = 0; c < headers.length; c += 1) {
            obj[headers[c]] = String(line[c] ?? '').trim();
          }
          rows.push(obj);
        }
        const detected = detectImportPlatform(headers);
        if (detected !== 'csv_excel') setSelectedPlatform(detected);
        applyParsedTable(headers, rows, detected);
        return;
      }

      const text = await file.text();
      const { headers, rows } = parseDelimitedText(text);
      if (headers.length === 0 || rows.length === 0) {
        setErrorMsg(isAr ? 'ملف CSV فارغ أو غير صالح.' : 'CSV file is empty or invalid.');
        return;
      }
      const detected = detectImportPlatform(headers);
      if (detected !== 'csv_excel') setSelectedPlatform(detected);
      applyParsedTable(headers, rows, detected);
    } catch {
      setErrorMsg(
        isAr
          ? 'تعذّر قراءة الملف. تأكد أنه بصيغة Excel (.xlsx / .xls) أو CSV أو JSON سليمة.'
          : 'Could not read the file. Make sure it is a valid .xlsx, .xls, .csv, or .json file.'
      );
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void handleProcessFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleProcessFile(file);
  };

  const handleFetchFromUrl = async () => {
    if (!storeUrl.trim()) {
      setErrorMsg(isAr ? 'اكتب رابط المتجر أولًا.' : 'Please enter the store URL first.');
      return;
    }
    setLoadingUrl(true);
    setErrorMsg('');
    setResultSummary(null);
    setRawHeaders([]);
    setRawRows([]);
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/import-from-url`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform: selectedPlatform === 'woocommerce' ? 'woocommerce' : 'shopify',
          storeUrl: storeUrl.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || (isAr ? 'تعذّر استيراد المتجر من الرابط.' : 'Could not fetch store catalog.'));
        return;
      }
      const items = Array.isArray(data.products) ? (data.products as ImportedProductDraft[]) : [];
      setDrafts(items);
      setFileName(storeUrl.trim());
      onToast?.(
        isAr
          ? `تم جلب ${items.length} منتج للمعاينة قبل الحفظ.`
          : `Loaded ${items.length} products for preview.`
      );
    } catch {
      setErrorMsg(
        isAr
          ? 'حدث خطأ أثناء الاتصال بالمتجر. جرّب تصدير ملف CSV ورفعه هنا.'
          : 'Network error while reaching the store. Try uploading a CSV export instead.'
      );
    } finally {
      setLoadingUrl(false);
    }
  };

  const handleDownloadCsvTemplate = () => {
    const csv = buildImportTemplateCsv();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'swift-store-products-template.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadExcelTemplate = () => {
    const rows = buildImportTemplateRows();
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Products');
    XLSX.writeFile(wb, 'swift-store-products-template.xlsx');
  };

  const toggleAll = (checked: boolean) => {
    setDrafts((prev) => prev.map((item) => ({ ...item, selected: checked })));
  };

  const toggleRow = (key: string) => {
    setDrafts((prev) =>
      prev.map((item) => (item.key === key ? { ...item, selected: !item.selected } : item))
    );
  };

  const handleConfirmImport = async () => {
    const toImport = drafts.filter((d) => d.selected);
    if (toImport.length === 0) {
      setErrorMsg(isAr ? 'اختر منتجًا واحدًا على الأقل للاستيراد.' : 'Select at least one product to import.');
      return;
    }

    setImporting(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/products/bulk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          duplicateMode,
          products: toImport.map((item) => ({
            name: item.name,
            description: item.description,
            price: item.price,
            costPrice: item.costPrice,
            stockQty: item.stockQty,
            category: item.category,
            sku: item.sku,
            availability: item.availability,
            images: item.images,
            variations: item.variations,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || (isAr ? 'تعذّر حفظ المنتجات المستوردة.' : 'Failed to import products.'));
        return;
      }
      if (data.project) {
        onUpdateProject(data.project);
      }
      const summary = {
        addedCount: Number(data.addedCount || 0),
        updatedCount: Number(data.updatedCount || 0),
        skippedCount: Number(data.skippedCount || 0),
      };
      setResultSummary(summary);
      setDrafts([]);
      setRawRows([]);
      setRawHeaders([]);
      setFileName('');
      onToast?.(
        isAr
          ? `تم استيراد ${summary.addedCount} منتج جديد بنجاح!`
          : `Imported ${summary.addedCount} products successfully!`
      );
    } catch {
      setErrorMsg(isAr ? 'حدث خطأ أثناء حفظ المنتجات.' : 'Network error while saving products.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Intro & Templates Bar */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-extrabold text-[#0B1120]">
            {isAr ? 'نقل متجرك واستيراد المنتجات' : 'Migrate Your Store & Import Products'}
          </h2>
          <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
            {isAr
              ? 'انقل منتجاتك مباشرة من Shopify أو WooCommerce أو Easy Orders أو Wuilt، أو ارفع ملف Excel أو CSV من أي منصة أخرى.'
              : 'Migrate products directly from Shopify, WooCommerce, Easy Orders, or Wuilt, or upload any Excel/CSV file.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownloadExcelTemplate}
            className="px-3.5 py-2 rounded-xl bg-[#F8FAFC] hover:bg-[#EEF2FF] border border-[#CBD5E1] text-xs font-bold text-[#0B1120] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            {isAr ? 'قالب Excel' : 'Excel Template'}
          </button>
          <button
            type="button"
            onClick={handleDownloadCsvTemplate}
            className="px-3.5 py-2 rounded-xl bg-[#F8FAFC] hover:bg-[#EEF2FF] border border-[#CBD5E1] text-xs font-bold text-[#0B1120] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#2563EB]" />
            {isAr ? 'قالب CSV' : 'CSV Template'}
          </button>
        </div>
      </div>

      {/* Platform Selector Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {IMPORT_PLATFORMS.map((spec) => {
          const active = selectedPlatform === spec.id;
          return (
            <button
              key={spec.id}
              type="button"
              onClick={() => {
                setSelectedPlatform(spec.id);
                setErrorMsg('');
                setResultSummary(null);
              }}
              className={`rounded-2xl border p-4 text-start transition-all flex flex-col justify-between gap-2 ${
                active
                  ? 'bg-[#0B1120] border-[#0B1120] text-white shadow-md'
                  : 'bg-white border-[#E2E8F0] hover:border-[#94A3B8] text-[#0B1120]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-sm font-extrabold">{isAr ? spec.nameAr : spec.nameEn}</span>
                {spec.supportsUrl && (
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold whitespace-nowrap shrink-0 ${
                      active ? 'bg-white/15 text-[#93C5FD]' : 'bg-[#EEF2FF] text-[#2563EB]'
                    }`}
                  >
                    {isAr ? 'رابط + ملف' : 'URL + File'}
                  </span>
                )}
              </div>
              <p className={`text-[11px] leading-relaxed ${active ? 'text-[#CBD5E1]' : 'text-[#64748B]'}`}>
                {isAr ? spec.shortDescAr : spec.shortDescEn}
              </p>
            </button>
          );
        })}
      </div>

      {/* Success Summary Banner */}
      {resultSummary && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-extrabold text-emerald-900">
                {isAr ? 'تم نقل البيانات إلى متجرك بنجاح!' : 'Store import completed successfully!'}
              </p>
              <p className="text-xs text-emerald-800 mt-0.5">
                {isAr
                  ? `تمت إضافة ${resultSummary.addedCount} منتج جديد · تحديث ${resultSummary.updatedCount} · تخطّي ${resultSummary.skippedCount} مكرر.`
                  : `Added ${resultSummary.addedCount} · Updated ${resultSummary.updatedCount} · Skipped ${resultSummary.skippedCount} duplicates.`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenProducts}
            className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <PackageCheck className="w-4 h-4" />
            {isAr ? 'عرض المنتجات' : 'View Products'}
          </button>
        </div>
      )}

      {/* Selected Platform Workspace */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-5">
        <div className={`rounded-xl border p-4 space-y-2 ${platformSpec.accentBg}`}>
          <p className={`text-xs font-extrabold ${platformSpec.accentText}`}>
            {isAr
              ? `خطوات التصدير من ${platformSpec.nameAr}`
              : `How to export from ${platformSpec.nameEn}`}
          </p>
          <ol className="text-xs text-[#334155] space-y-1 leading-relaxed list-decimal list-inside">
            {(isAr ? platformSpec.stepsAr : platformSpec.stepsEn).map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>

        {/* Optional Live Store URL Fetch (Shopify & WooCommerce) */}
        {platformSpec.supportsUrl && (
          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#0B1120]">
              {isAr
                ? `استيراد مباشر عبر رابط متجر ${platformSpec.nameAr}`
                : `Direct import from ${platformSpec.nameEn} store URL`}
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Globe className="w-4 h-4 text-[#64748B] absolute start-3 top-1/2 -translate-y-1/2" />
                <input
                  type="url"
                  dir="ltr"
                  value={storeUrl}
                  onChange={(e) => setStoreUrl(e.target.value)}
                  placeholder={platformSpec.urlPlaceholder}
                  className="w-full ps-9 pe-3.5 py-2.5 text-sm border border-[#CBD5E1] rounded-xl text-start focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30"
                />
              </div>
              <button
                type="button"
                disabled={loadingUrl}
                onClick={() => void handleFetchFromUrl()}
                className="px-5 py-2.5 rounded-xl bg-[#0B1120] hover:bg-[#1E293B] disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                {loadingUrl ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                {isAr ? 'جلب المنتجات للمعاينة' : 'Fetch Products'}
              </button>
            </div>
          </div>
        )}

        {/* File Upload Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition-colors ${
            dragging
              ? 'border-[#2563EB] bg-[#EEF2FF]'
              : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#2563EB]/60 hover:bg-[#F1F5F9]'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls,.json"
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="w-12 h-12 mx-auto rounded-2xl bg-white border border-[#E2E8F0] flex items-center justify-center text-[#2563EB] mb-3 shadow-xs">
            <Upload className="w-5 h-5" />
          </div>
          <p className="text-sm font-extrabold text-[#0B1120]">
            {fileName
              ? fileName
              : isAr
                ? 'اضغط هنا لاختيار ملف Excel أو CSV أو اسحبه داخل المربع'
                : 'Click to upload Excel / CSV / JSON file, or drag & drop here'}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            {isAr
              ? 'يدعم صيغ .xlsx و .xls و .csv و .json حتى 10 ميجابايت · يتعرف تلقائيًا على العناوين العربية والإنجليزية'
              : 'Supports .xlsx, .xls, .csv, and .json up to 10MB · Auto-detects Arabic & English headers'}
          </p>
        </div>

        {/* Error Message */}
        {errorMsg && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Column Mapping Bar (shown when a spreadsheet file is loaded) */}
        {rawHeaders.length > 0 && (
          <div className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-[#0B1120]">
                {isAr
                  ? 'ربط أعمدة الملف (تم التعرف تلقائيًا — تقدر تعدّل أي عمود)'
                  : 'Column Mapping (auto-detected — adjust any column)'}
              </p>
              <button
                type="button"
                onClick={resetPreview}
                className="text-[11px] font-bold text-[#64748B] hover:text-rose-600"
              >
                {isAr ? 'مسح الملف' : 'Clear file'}
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {MAPPING_FIELDS.map((field) => (
                <label key={field.key} className="block space-y-1">
                  <span className="text-[11px] font-bold text-[#334155]">
                    {isAr ? field.labelAr : field.labelEn}
                    {field.required && <span className="text-rose-500"> *</span>}
                  </span>
                  <select
                    value={mapping[field.key]}
                    onChange={(e) => handleMappingChange(field.key, e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                  >
                    <option value="">{isAr ? '— تجاهل —' : '— Ignore —'}</option>
                    {rawHeaders.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Live Preview Table & Import Controls */}
        {drafts.length > 0 && (
          <div className="space-y-4 pt-2 border-t border-[#E2E8F0]">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="font-extrabold text-[#0B1120]">
                  {isAr
                    ? `جاهز للمراجعة: ${drafts.length} منتج (${selectedCount} محدد)`
                    : `Preview: ${drafts.length} products (${selectedCount} selected)`}
                </span>
                {duplicateCount > 0 && (
                  <span className="px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-800 font-bold text-[11px]">
                    {isAr ? `${duplicateCount} منتج مكرر` : `${duplicateCount} duplicates`}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={duplicateMode}
                  onChange={(e) => setDuplicateMode(e.target.value as ImportDuplicateMode)}
                  className="px-3 py-2 text-xs font-bold bg-white border border-[#CBD5E1] rounded-xl"
                  aria-label={isAr ? 'التعامل مع المنتجات المكررة' : 'Duplicate handling'}
                >
                  <option value="skip">{isAr ? 'تخطّي المكرر' : 'Skip duplicates'}</option>
                  <option value="update">{isAr ? 'تحديث الموجود' : 'Update existing'}</option>
                  <option value="create">{isAr ? 'إضافة كجديد' : 'Import as new'}</option>
                </select>
                <button
                  type="button"
                  onClick={() => toggleAll(selectedCount < drafts.length)}
                  className="px-3 py-2 text-xs font-bold bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-xl text-[#0B1120]"
                >
                  {selectedCount < drafts.length
                    ? isAr ? 'تحديد الكل' : 'Select All'
                    : isAr ? 'إلغاء التحديد' : 'Deselect All'}
                </button>
                <button
                  type="button"
                  disabled={importing || selectedCount === 0}
                  onClick={() => void handleConfirmImport()}
                  className="px-5 py-2 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#6D28D9] disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                >
                  {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  {isAr ? `استيراد ${selectedCount} منتج` : `Import ${selectedCount} Products`}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
              <table className="w-full text-xs text-start">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569]">
                  <tr>
                    <th className="p-3 w-10 text-center">#</th>
                    <th className="p-3 text-start">{isAr ? 'المنتج' : 'Product'}</th>
                    <th className="p-3 text-start">{isAr ? 'القسم' : 'Category'}</th>
                    <th className="p-3 text-start">{isAr ? 'السعر' : 'Price'}</th>
                    <th className="p-3 text-start">{isAr ? 'المخزون' : 'Stock'}</th>
                    <th className="p-3 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {drafts.slice(0, 60).map((item) => (
                    <tr key={item.key} className={item.selected ? 'bg-white' : 'bg-[#F8FAFC] opacity-70'}>
                      <td className="p-3 text-center">
                        <input
                          type="checkbox"
                          checked={item.selected}
                          onChange={() => toggleRow(item.key)}
                          aria-label={item.name}
                          className="w-4 h-4 rounded border-[#CBD5E1] accent-[#2563EB]"
                        />
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2.5 min-w-[200px]">
                          <SafeImage
                            src={item.images[0]}
                            alt={item.name}
                            className="w-10 h-10 rounded-lg object-cover bg-[#F1F5F9] shrink-0"
                          />
                          <div className="min-w-0">
                            <p dir="auto" className="font-bold text-[#0B1120] truncate max-w-[240px]">
                              {item.name}
                            </p>
                            {item.variations.length > 0 && (
                              <p className="text-[11px] text-[#64748B] truncate max-w-[240px]">
                                {item.variations.slice(0, 4).join(' · ')}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-3 text-[#475569]">{item.category}</td>
                      <td className="p-3 font-extrabold text-[#2563EB] whitespace-nowrap">
                        {formatCurrencyPriceLocalized(item.price, project.currency, isAr)}
                      </td>
                      <td className="p-3 text-[#475569] tabular-nums">
                        {item.stockQty === null ? '—' : item.stockQty}
                      </td>
                      <td className="p-3">
                        {item.duplicateOfId ? (
                          <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 font-bold text-[10.5px] whitespace-nowrap">
                            {isAr ? 'مكرر' : 'Duplicate'}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-[10.5px] whitespace-nowrap">
                            {isAr ? 'جديد' : 'New'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {drafts.length > 60 && (
              <p className="text-[11px] text-[#64748B] text-center">
                {isAr
                  ? `يعرض أول 60 منتج للمعاينة — سيتم استيراد كل المنتجات المحددة (${selectedCount}).`
                  : `Showing first 60 rows — all ${selectedCount} selected products will be imported.`}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
