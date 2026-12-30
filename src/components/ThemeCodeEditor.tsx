import { useEffect, useMemo, useRef, useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { javascript } from '@codemirror/lang-javascript';
import { json } from '@codemirror/lang-json';
import { oneDark } from '@codemirror/theme-one-dark';
import JSZip from 'jszip';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  Folder,
  FolderOpen,
  History,
  Lock,
  Maximize2,
  Monitor,
  Plus,
  Rocket,
  RotateCcw,
  Save,
  ShieldCheck,
  Smartphone,
  Tablet,
  Upload,
  X,
} from 'lucide-react';
import type { AppLanguage, StoreProject } from '../types/store';
import type {
  StoreThemeWorkspace,
  SubscriptionPlanTier,
  ThemeFolder,
  ThemePlanCapabilities,
  ThemePreviewPage,
  ThemeValidationResult,
} from '../types/themeSystem';
import {
  buildThemeFileTree,
  detectThemeLanguage,
  renderThemePreviewHtml,
  scanCodeForSecurityIssues,
  THEME_FOLDER_META,
  THEME_FOLDERS,
} from '../utils/themeSystem';

interface ThemeCodeEditorProps {
  project: StoreProject;
  lang: AppLanguage;
  onOpenMarketplace?: () => void;
  onBackToDesign?: () => void;
}

type PreviewDevice = 'desktop' | 'tablet' | 'mobile';

export function ThemeCodeEditor({
  project,
  lang,
  onOpenMarketplace,
  onBackToDesign,
}: ThemeCodeEditorProps) {
  const isAr = lang === 'ar';
  const [workspace, setWorkspace] = useState<StoreThemeWorkspace | null>(null);
  const [capabilities, setCapabilities] = useState<ThemePlanCapabilities | null>(null);
  const [fileCount, setFileCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // File explorer & editor state
  const [files, setFiles] = useState<Record<string, string>>({});
  const [activePath, setActivePath] = useState('sections/hero-banner.html');
  const [expandedFolders, setExpandedFolders] = useState<Set<ThemeFolder>>(
    new Set(['layout', 'templates', 'sections', 'assets', 'config'])
  );
  const [dirtyPaths, setDirtyPaths] = useState<Set<string>>(new Set());
  const [fileSearch, setFileSearch] = useState('');

  // Preview state
  const [previewDevice, setPreviewDevice] = useState<PreviewDevice>('desktop');
  const [previewPage, setPreviewPage] = useState<ThemePreviewPage>('home');
  const [fullscreenPreview, setFullscreenPreview] = useState(false);

  // Panels & modals
  const [historyOpen, setHistoryOpen] = useState(false);
  const [newFileOpen, setNewFileOpen] = useState(false);
  const [newFileFolder, setNewFileFolder] = useState<ThemeFolder>('sections');
  const [newFileName, setNewFileName] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadThemeName, setUploadThemeName] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, string> | null>(null);
  const [uploadValidation, setUploadValidation] = useState<ThemeValidationResult | null>(null);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const zipInputRef = useRef<HTMLInputElement | null>(null);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3200);
  };

  const loadWorkspace = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/theme`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || (isAr ? 'تعذر تحميل ملفات الثيم.' : 'Could not load theme workspace.'));
        return;
      }
      setWorkspace(data.workspace);
      setCapabilities(data.capabilities);
      setFileCount(data.fileCount || Object.keys(data.workspace.draftFiles || {}).length);
      const nextFiles = data.workspace.draftFiles || {};
      setFiles(nextFiles);
      setDirtyPaths(new Set());
      if (Object.keys(nextFiles).length > 0 && !nextFiles[activePath]) {
        setActivePath(nextFiles['sections/hero-banner.html'] ? 'sections/hero-banner.html' : Object.keys(nextFiles)[0]);
      }
    } catch {
      setError(isAr ? 'تعذر الاتصال بالسيرفر.' : 'Network error loading theme workspace.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadWorkspace();
  }, [project.id]);

  const fileTree = useMemo(() => buildThemeFileTree(files), [files]);
  const filteredTree = useMemo(() => {
    const q = fileSearch.trim().toLowerCase();
    if (!q) return fileTree;
    return fileTree.filter((f) => f.path.toLowerCase().includes(q));
  }, [fileTree, fileSearch]);

  const activeContent = files[activePath] ?? '';
  const activeLanguage = detectThemeLanguage(activePath);
  const activeIssues = useMemo(
    () => (activePath ? scanCodeForSecurityIssues(activePath, activeContent) : []),
    [activePath, activeContent]
  );

  const extensions = useMemo(() => {
    if (activeLanguage === 'css') return [css()];
    if (activeLanguage === 'javascript') return [javascript()];
    if (activeLanguage === 'json') return [json()];
    return [html()];
  }, [activeLanguage]);

  const previewHtml = useMemo(
    () => renderThemePreviewHtml(files, previewPage, project),
    [files, previewPage, project]
  );

  const isReadOnly = capabilities?.codeEditorMode !== 'full';

  const handlePlanChange = async (planTier: SubscriptionPlanTier) => {
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/theme/plan`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planTier }),
      });
      const data = await res.json();
      if (res.ok) {
        setWorkspace(data.workspace);
        setCapabilities(data.capabilities);
        if (data.capabilities.codeEditorMode !== 'none') {
          await loadWorkspace();
        }
        flash(
          isAr
            ? `تم التبديل إلى باقة ${planTier.toUpperCase()} لاختبار الصلاحيات.`
            : `Switched store plan to ${planTier.toUpperCase()}.`
        );
      }
    } catch {
      flash(isAr ? 'تعذر تحديث الباقة.' : 'Could not update plan.');
    }
  };

  const handleSaveDraft = async () => {
    if (isReadOnly) return;
    setSaving(true);
    setError('');
    try {
      const payload: Record<string, string> = {};
      if (dirtyPaths.size > 0) {
        dirtyPaths.forEach((p) => {
          if (typeof files[p] === 'string') payload[p] = files[p];
        });
      } else if (activePath) {
        payload[activePath] = files[activePath] ?? '';
      }
      const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/theme/draft`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ files: payload, actor: project.analysis.brandName }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || (isAr ? 'تم رفض الحفظ لأسباب أمنية.' : 'Save rejected by security scan.'));
        return;
      }
      setWorkspace(data.workspace);
      setDirtyPaths(new Set());
      flash(isAr ? 'تم حفظ المسودة بنجاح (لم تُنشر بعد).' : 'Draft saved safely (not published yet).');
    } catch {
      setError(isAr ? 'تعذر الاتصال بالسيرفر.' : 'Network error saving draft.');
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (isReadOnly) return;
    setPublishing(true);
    setError('');
    try {
      if (dirtyPaths.size > 0) {
        await handleSaveDraft();
      }
      const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/theme/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actor: project.analysis.brandName }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || (isAr ? 'تعذر نشر الثيم.' : 'Publish failed.'));
        return;
      }
      setWorkspace(data.workspace);
      flash(isAr ? `تم نشر النسخة v${data.workspace.publishedVersion} على المتجر بنجاح!` : `Published theme v${data.workspace.publishedVersion}!`);
    } finally {
      setPublishing(false);
    }
  };

  const handleDuplicate = async () => {
    const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/theme/duplicate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ actor: project.analysis.brandName }),
    });
    const data = await res.json();
    if (res.ok) {
      setWorkspace(data.workspace);
      flash(isAr ? 'تم إنشاء نسخة تجريبية في سجل الإصدارات.' : 'Created duplicate draft snapshot.');
    }
  };

  const handleRestore = async (versionId: string) => {
    const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/theme/restore`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ versionId, actor: project.analysis.brandName }),
    });
    const data = await res.json();
    if (res.ok) {
      setWorkspace(data.workspace);
      setFiles(data.workspace.draftFiles || {});
      setDirtyPaths(new Set());
      setHistoryOpen(false);
      flash(isAr ? 'تم استرجاع النسخة داخل المسودة مع حفظ نسخة احتياطية.' : 'Version restored to draft with backup.');
    }
  };

  const handleCreateFile = () => {
    const cleanName = newFileName.trim().replace(/[^a-zA-Z0-9._-]/g, '-');
    if (!cleanName) return;
    const ext = cleanName.includes('.') ? '' : newFileFolder === 'assets' ? '.css' : newFileFolder === 'config' || newFileFolder === 'locales' ? '.json' : '.html';
    const fullPath = `${newFileFolder}/${cleanName}${ext}`;
    const starter = fullPath.endsWith('.json') ? '{\n  "title": "New"\n}' : fullPath.endsWith('.css') ? '/* Custom styles */\n' : `<section class="swift-section">\n  <h2>${cleanName}</h2>\n</section>`;
    setFiles((prev) => ({ ...prev, [fullPath]: starter }));
    setDirtyPaths((prev) => new Set(prev).add(fullPath));
    setExpandedFolders((prev) => new Set(prev).add(newFileFolder));
    setActivePath(fullPath);
    setNewFileName('');
    setNewFileOpen(false);
  };

  const handleZipSelected = async (file: File | null) => {
    if (!file) return;
    setUploadBusy(true);
    setUploadValidation(null);
    setUploadedFiles(null);
    try {
      const zip = await JSZip.loadAsync(file);
      const extracted: Record<string, string> = {};
      const entries = Object.values(zip.files).filter((z) => !z.dir);
      for (const entry of entries.slice(0, 60)) {
        const clean = entry.name.replace(/^[^/]+\//, (m) => {
          // Strip optional single top-level wrapper folder when zip contains e.g. my-theme/sections/...
          const isRootFolder = THEME_FOLDERS.some((f) => entry.name.startsWith(`${f}/`));
          return isRootFolder ? m : '';
        });
        const text = await entry.async('string');
        extracted[clean] = text;
      }
      setUploadThemeName(file.name.replace(/\.zip$/i, ''));
      setUploadedFiles(extracted);
      const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/theme/upload`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ themeName: file.name.replace(/\.zip$/i, ''), files: extracted, applyToDraft: false }),
      });
      const data = await res.json();
      setUploadValidation(data.validation || null);
      if (!res.ok && !data.validation) {
        setError(data.error || (isAr ? 'تعذر فحص ملف ZIP.' : 'ZIP check failed.'));
      }
    } catch {
      setError(isAr ? 'ملف ZIP غير صالح أو تالف.' : 'Invalid ZIP archive.');
    } finally {
      setUploadBusy(false);
    }
  };

  const handleApplyUploadedZip = async () => {
    if (!uploadedFiles || !uploadValidation?.valid) return;
    setUploadBusy(true);
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/theme/upload`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          themeName: uploadThemeName || 'Custom ZIP Theme',
          files: uploadedFiles,
          applyToDraft: true,
          actor: project.analysis.brandName,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setWorkspace(data.workspace);
        setFiles(data.workspace.draftFiles || {});
        setDirtyPaths(new Set());
        setUploadOpen(false);
        flash(isAr ? 'تم تثبيت الثيم داخل المسودة مع حفظ نسخة احتياطية!' : 'Custom ZIP installed into draft with backup!');
      } else {
        setError(data.error || 'Upload apply failed.');
      }
    } finally {
      setUploadBusy(false);
    }
  };

  const handleExportZip = async () => {
    const zip = new JSZip();
    Object.entries(files).forEach(([p, content]) => {
      zip.file(p, content);
    });
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.preview.slug}-theme.zip`;
    a.click();
    URL.revokeObjectURL(url);
    flash(isAr ? 'تم تصدير ملفات الثيم كملف ZIP.' : 'Theme exported as ZIP.');
  };

  const handleDownloadPreview = () => {
    const blob = new Blob([previewHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.preview.slug}-${previewPage}-preview.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleFolder = (folder: ThemeFolder) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folder)) next.delete(folder);
      else next.add(folder);
      return next;
    });
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-10 text-center text-sm text-[#64748B]">
        {isAr ? 'جاري تحميل بيئة تحرير الثيم...' : 'Loading Theme Code Editor...'}
      </div>
    );
  }

  const previewWidthClass =
    previewDevice === 'mobile' ? 'max-w-[390px]' : previewDevice === 'tablet' ? 'max-w-[768px]' : 'max-w-full';

  return (
    <div className="space-y-4">
      {toast && (
        <div className="fixed bottom-5 start-5 z-50 px-4 py-2.5 rounded-xl bg-[#0B1120] text-white text-xs font-bold shadow-xl inline-flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          {toast}
        </div>
      )}

      {/* Top Breadcrumb & Controls Bar */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#64748B]">
              <button type="button" onClick={onBackToDesign} className="hover:text-[#0B1120]">
                {isAr ? 'إعدادات الموقع' : 'Website Settings'}
              </button>
              <ChevronLeft className={`w-3.5 h-3.5 ${isAr ? '' : 'rotate-180'}`} />
              <button type="button" onClick={onBackToDesign} className="hover:text-[#0B1120]">
                {isAr ? 'تصميم المتجر' : 'Store Design'}
              </button>
              <ChevronLeft className={`w-3.5 h-3.5 ${isAr ? '' : 'rotate-180'}`} />
              <span className="text-[#2563EB] font-bold">{isAr ? 'تعديل كود الثيم' : 'Edit Theme Code'}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-extrabold text-[#0B1120] inline-flex items-center gap-2">
                <Code2 className="w-5 h-5 text-[#2563EB]" />
                {workspace?.activeThemeName || 'Swift Theme Editor'}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-[#EEF2FF] text-[#2563EB] text-[11px] font-bold">
                {isAr ? `منشور v${workspace?.publishedVersion || 1}` : `Published v${workspace?.publishedVersion || 1}`}
              </span>
              {workspace?.hasUnpublishedChanges && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-bold">
                  {isAr ? 'مسودة غير منشورة' : 'Unpublished Draft'}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Live Plan Gate Switcher */}
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F6F7FB] border border-[#E2E8F0]">
              {(['starter', 'growth', 'business'] as SubscriptionPlanTier[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => void handlePlanChange(p)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize transition-colors ${
                    capabilities?.plan === p
                      ? 'bg-[#0B1120] text-white'
                      : 'text-[#475569] hover:text-[#0B1120]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F6F7FB] text-xs font-bold text-[#0B1120] inline-flex items-center gap-1.5"
            >
              <History className="w-3.5 h-3.5 text-[#2563EB]" />
              {isAr ? 'الإصدارات' : 'Versions'} ({workspace?.versions.length || 0})
            </button>
            <button
              type="button"
              onClick={() => void handleDuplicate()}
              className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F6F7FB] text-xs font-bold text-[#0B1120] inline-flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              {isAr ? 'نسخ' : 'Duplicate'}
            </button>
            <button
              type="button"
              disabled={!capabilities?.canUploadZip}
              onClick={() => setUploadOpen(true)}
              className="px-3 py-2 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] text-[#2563EB] disabled:opacity-50 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Theme
            </button>
            <button
              type="button"
              disabled={isReadOnly || saving}
              onClick={() => void handleSaveDraft()}
              className="px-3.5 py-2 rounded-xl bg-white border border-[#0B1120] text-[#0B1120] disabled:opacity-50 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : (isAr ? 'حفظ المسودة' : 'Save Draft')}
            </button>
            <button
              type="button"
              disabled={isReadOnly || publishing}
              onClick={() => void handlePublish()}
              className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white disabled:opacity-50 text-xs font-extrabold inline-flex items-center gap-1.5"
            >
              <Rocket className="w-3.5 h-3.5" />
              {publishing ? (isAr ? 'جاري النشر...' : 'Publishing...') : (isAr ? 'نشر الثيم' : 'Publish Theme')}
            </button>
          </div>
        </div>

        {/* Security Status & Tier Notice */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9] text-[11px]">
          <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            {isAr
              ? `معزول داخل Sandbox آمن · ملفات المتجر (${fileCount}) مفصولة عن باقي المتاجر`
              : `Sandboxed preview active · ${fileCount} isolated store files`}
          </span>
          <div className="flex items-center gap-3">
            {capabilities?.codeEditorMode === 'readonly' && (
              <span className="inline-flex items-center gap-1 text-amber-700 font-bold">
                <Lock className="w-3.5 h-3.5" />
                {isAr ? 'باقة Growth: وضع القراءة والمعاينة فقط — رقّي إلى Business للتحرير الكامل.' : 'Growth plan: Read-only preview mode.'}
              </span>
            )}
            <button
              type="button"
              onClick={() => void handleExportZip()}
              className="text-[#2563EB] font-bold hover:underline inline-flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              {isAr ? 'تصدير ZIP' : 'Export ZIP'}
            </button>
            {onOpenMarketplace && (
              <button
                type="button"
                onClick={onOpenMarketplace}
                className="text-[#2563EB] font-bold hover:underline"
              >
                {isAr ? 'تصفّح متجر الثيمات' : 'Browse Theme Marketplace'}
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {error}
          </span>
          <button type="button" onClick={() => setError('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Starter Plan Lock Screen */}
      {capabilities?.codeEditorMode === 'none' ? (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-10 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#EEF2FF] text-[#2563EB] flex items-center justify-center">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-extrabold text-[#0B1120]">
            {isAr ? 'محرر الأكواد متاح بداية من باقة Growth' : 'Code Editor unlocks on Growth & Business'}
          </h2>
          <p className="text-sm text-[#475569] max-w-lg mx-auto">
            {isAr
              ? 'في باقة Starter تقدر تعدّل الألوان والخطوط وتخصّص الأقسام الأساسية أو تثبّت ثيم جاهز من Marketplace. رقّي إلى Growth للمعاينة والقراءة، أو Business للتحرير الكامل ورفع ثيمات ZIP.'
              : 'Starter includes brand colors, fonts, limited sections, and paid marketplace themes. Upgrade to Growth (read-only) or Business (full edit + ZIP upload).'}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => void handlePlanChange('growth')}
              className="px-4 py-2.5 rounded-xl border border-[#CBD5E1] text-xs font-bold text-[#0B1120]"
            >
              {isAr ? 'جرّب باقة Growth (قراءة ومعاينة)' : 'Try Growth (Read-only)'}
            </button>
            <button
              type="button"
              onClick={() => void handlePlanChange('business')}
              className="px-5 py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-extrabold"
            >
              {isAr ? 'تفعيل باقة Business (تحرير كامل)' : 'Switch to Business (Full Edit)'}
            </button>
          </div>
        </div>
      ) : (
        /* Main IDE Split: File Explorer + CodeMirror + Sandboxed Live Preview */
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
          {/* File Explorer */}
          <div className="xl:col-span-3 bg-white rounded-2xl border border-[#E2E8F0] flex flex-col max-h-[680px]">
            <div className="p-3 border-b border-[#E2E8F0] space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold text-[#0B1120]">{isAr ? 'ملفات الثيم' : 'Theme Files'}</p>
                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={() => setNewFileOpen(true)}
                    className="p-1 rounded-lg bg-[#EEF2FF] text-[#2563EB] hover:bg-[#E0E7FF]"
                    title={isAr ? 'إضافة ملف' : 'New file'}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <input
                type="search"
                value={fileSearch}
                onChange={(e) => setFileSearch(e.target.value)}
                placeholder={isAr ? 'ابحث في الملفات...' : 'Search files...'}
                className="w-full px-3 py-1.5 text-xs bg-[#F6F7FB] border border-[#E2E8F0] rounded-lg"
              />
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1 text-xs" dir="ltr">
              {THEME_FOLDERS.map((folder) => {
                const items = filteredTree.filter((f) => f.folder === folder);
                if (items.length === 0 && fileSearch.trim()) return null;
                const open = expandedFolders.has(folder) || Boolean(fileSearch.trim());
                return (
                  <div key={folder}>
                    <button
                      type="button"
                      onClick={() => toggleFolder(folder)}
                      className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded-lg hover:bg-[#F1F5F9] font-bold text-[#334155] text-start"
                    >
                      {open ? <FolderOpen className="w-3.5 h-3.5 text-[#2563EB]" /> : <Folder className="w-3.5 h-3.5 text-[#64748B]" />}
                      <span>{THEME_FOLDER_META[folder].labelEn}</span>
                      <span className="ms-auto text-[10px] text-[#94A3B8]">{items.length}</span>
                    </button>
                    {open && (
                      <div className="ps-4 space-y-0.5 mt-0.5">
                        {items.map((f) => {
                          const selected = activePath === f.path;
                          const dirty = dirtyPaths.has(f.path);
                          return (
                            <button
                              key={f.path}
                              type="button"
                              onClick={() => setActivePath(f.path)}
                              className={`w-full flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11.5px] font-medium text-start transition-colors ${
                                selected
                                  ? 'bg-[#0B1120] text-white'
                                  : 'text-[#475569] hover:bg-[#F1F5F9]'
                              }`}
                            >
                              <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-80" />
                              <span className="truncate flex-1">{f.name}</span>
                              {dirty && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* CodeMirror Editor */}
          <div className="xl:col-span-5 bg-[#0B1120] rounded-2xl border border-[#1E293B] overflow-hidden flex flex-col max-h-[680px]">
            <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between gap-2 text-xs text-white" dir="ltr">
              <span className="font-mono font-bold truncate">{activePath}</span>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2 py-0.5 rounded bg-white/10 text-[10px] uppercase font-bold text-[#93C5FD]">
                  {activeLanguage}
                </span>
                {isReadOnly && (
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                    READ ONLY
                  </span>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-auto min-h-[380px]" dir="ltr">
              <CodeMirror
                value={activeContent}
                height="560px"
                theme={oneDark}
                extensions={extensions}
                readOnly={isReadOnly}
                onChange={(val) => {
                  if (isReadOnly) return;
                  setFiles((prev) => ({ ...prev, [activePath]: val }));
                  setDirtyPaths((prev) => new Set(prev).add(activePath));
                }}
              />
            </div>

            {activeIssues.length > 0 && (
              <div className="p-2.5 border-t border-white/10 bg-[#111827] space-y-1 max-h-28 overflow-y-auto">
                {activeIssues.map((iss, idx) => (
                  <p
                    key={idx}
                    className={`text-[11px] font-semibold flex items-center gap-1.5 ${
                      iss.severity === 'error' ? 'text-rose-300' : 'text-amber-300'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? iss.messageAr : iss.messageEn}</span>
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* Live Sandboxed Preview */}
          <div className="xl:col-span-4 bg-white rounded-2xl border border-[#E2E8F0] flex flex-col max-h-[680px] overflow-hidden">
            <div className="p-2.5 border-b border-[#E2E8F0] space-y-2 bg-[#F8FAFC]">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex p-0.5 rounded-lg bg-white border border-[#E2E8F0]">
                  {(['home', 'product', 'category', 'cart'] as ThemePreviewPage[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPreviewPage(p)}
                      className={`px-2 py-1 rounded text-[10.5px] font-bold capitalize ${
                        previewPage === p ? 'bg-[#2563EB] text-white' : 'text-[#475569]'
                      }`}
                    >
                      {p === 'home' ? (isAr ? 'الرئيسية' : 'Home') : p === 'product' ? (isAr ? 'المنتج' : 'Product') : p === 'category' ? (isAr ? 'القسم' : 'Category') : (isAr ? 'السلة' : 'Cart')}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('desktop')}
                    className={`p-1.5 rounded-lg ${previewDevice === 'desktop' ? 'bg-[#0B1120] text-white' : 'text-[#64748B]'}`}
                    aria-label="Desktop preview"
                  >
                    <Monitor className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('tablet')}
                    className={`p-1.5 rounded-lg ${previewDevice === 'tablet' ? 'bg-[#0B1120] text-white' : 'text-[#64748B]'}`}
                    aria-label="Tablet preview"
                  >
                    <Tablet className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('mobile')}
                    className={`p-1.5 rounded-lg ${previewDevice === 'mobile' ? 'bg-[#0B1120] text-white' : 'text-[#64748B]'}`}
                    aria-label="Mobile preview"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setFullscreenPreview(true)}
                    className="p-1.5 rounded-lg text-[#2563EB] hover:bg-[#EEF2FF]"
                    aria-label="Fullscreen preview"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex-1 bg-[#E2E8F0] p-2 overflow-auto flex justify-center">
              <div className={`w-full ${previewWidthClass} bg-white rounded-xl overflow-hidden shadow-md border border-[#CBD5E1] transition-all`}>
                <iframe
                  title="Swift Store Sandboxed Preview"
                  sandbox="allow-scripts"
                  srcDoc={previewHtml}
                  className="w-full h-[560px] border-0 bg-white"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Sandboxed Preview Modal */}
      {fullscreenPreview && (
        <div className="fixed inset-0 z-50 bg-[#0B1120]/80 p-4 sm:p-6 flex flex-col gap-3">
          <div className="flex items-center justify-between text-white">
            <span className="text-sm font-extrabold">
              {isAr ? `معاينة منفصلة معزولة — ${previewPage}` : `Isolated Sandbox Preview — ${previewPage}`}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadPreview}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {isAr ? 'تحميل HTML' : 'Download HTML'}
              </button>
              <button type="button" onClick={() => setFullscreenPreview(false)} className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
          <iframe
            title="Expanded Theme Preview"
            sandbox="allow-scripts"
            srcDoc={previewHtml}
            className="flex-1 w-full bg-white rounded-2xl border-0"
          />
        </div>
      )}

      {/* Version History & Audit Log Drawer */}
      {historyOpen && workspace && (
        <div className="fixed inset-0 z-50 bg-[#0B1120]/50 flex justify-end" onClick={() => setHistoryOpen(false)}>
          <div className="w-full max-w-md bg-white h-full overflow-y-auto p-6 space-y-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#0B1120]">{isAr ? 'نسخ الثيم وسجل التعديلات' : 'Versions & Audit Log'}</h3>
              <button type="button" onClick={() => setHistoryOpen(false)}><X className="w-5 h-5 text-[#64748B]" /></button>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-bold text-[#64748B]">{isAr ? 'النسخ المحفوظة والاحتياطية' : 'Saved Snapshots'}</p>
              {workspace.versions.map((v) => (
                <div key={v.id} className="p-3.5 rounded-xl border border-[#E2E8F0] space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-[#0B1120]">{v.label}</p>
                    <span className="px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[10px] font-bold uppercase text-[#475569]">{v.kind}</span>
                  </div>
                  <p className="text-[11px] text-[#64748B]">
                    {v.author} · {new Date(v.createdAt).toLocaleString(isAr ? 'ar-EG' : 'en-US')}
                  </p>
                  {!isReadOnly && (
                    <button
                      type="button"
                      onClick={() => void handleRestore(v.id)}
                      className="text-[11px] font-bold text-[#2563EB] inline-flex items-center gap-1 hover:underline"
                    >
                      <RotateCcw className="w-3 h-3" />
                      {isAr ? 'استرجاع إلى المسودة' : 'Restore to Draft'}
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-3 border-t border-[#E2E8F0]">
              <p className="text-xs font-bold text-[#64748B]">{isAr ? 'سجل الأمان والتعديلات' : 'Audit Trail'}</p>
              {workspace.auditLogs.slice(0, 15).map((log) => (
                <div key={log.id} className="p-2.5 rounded-lg bg-[#F8FAFC] text-[11px]">
                  <p className="font-bold text-[#0B1120]">{log.summary}</p>
                  <p className="text-[#64748B]">{log.actor} · {new Date(log.createdAt).toLocaleString(isAr ? 'ar-EG' : 'en-US')}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Upload Custom Theme (ZIP) Modal */}
      {uploadOpen && (
        <div className="fixed inset-0 z-50 bg-[#0B1120]/60 flex items-center justify-center p-4" onClick={() => setUploadOpen(false)}>
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#0B1120]">{isAr ? 'رفع ثيم مخصص (ZIP)' : 'Upload Custom Theme (ZIP)'}</h3>
              <button type="button" onClick={() => setUploadOpen(false)}><X className="w-5 h-5 text-[#64748B]" /></button>
            </div>
            <p className="text-xs text-[#475569]">
              {isAr
                ? 'بيتم فحص بنية الملفات والملفات المطلوبة (layout/theme.html، templates/index.html، assets/theme.css، config/settings_data.json) وفحص الأكواد أمنيًا قبل التثبيت.'
                : 'Archives are scanned for path safety, required core files, and dangerous JS before installation.'}
            </p>
            <input
              ref={zipInputRef}
              type="file"
              accept=".zip"
              onChange={(e) => void handleZipSelected(e.target.files?.[0] || null)}
              className="w-full text-xs border border-dashed border-[#CBD5E1] rounded-xl p-4 bg-[#F8FAFC]"
            />
            {uploadBusy && <p className="text-xs font-bold text-[#2563EB]">{isAr ? 'جاري فحص ملف الثيم...' : 'Scanning theme archive...'}</p>}
            {uploadValidation && (
              <div className={`p-4 rounded-xl border text-xs space-y-2 ${uploadValidation.valid ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
                <p className="font-extrabold">
                  {uploadValidation.valid
                    ? (isAr ? `✓ الثيم آمن وجاهز (${uploadValidation.fileCount} ملف)` : `✓ Archive passed security check (${uploadValidation.fileCount} files)`)
                    : (isAr ? `✕ تم رفض الملف (${uploadValidation.errors.length} مشكلة)` : `✕ Validation failed (${uploadValidation.errors.length} error(s))`)}
                </p>
                {uploadValidation.errors.slice(0, 5).map((err, i) => (
                  <p key={i}>• {isAr ? err.messageAr : err.messageEn}</p>
                ))}
                {uploadValidation.warnings.slice(0, 3).map((w, i) => (
                  <p key={i} className="text-amber-700">⚠ {isAr ? w.messageAr : w.messageEn}</p>
                ))}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setUploadOpen(false)} className="px-4 py-2 rounded-xl border border-[#CBD5E1] text-xs font-bold">
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={!uploadValidation?.valid || uploadBusy}
                onClick={() => void handleApplyUploadedZip()}
                className="px-4 py-2 rounded-xl bg-[#2563EB] text-white disabled:opacity-50 text-xs font-bold"
              >
                {isAr ? 'تثبيت في المسودة (مع نسخة احتياطية)' : 'Load into Draft (with backup)'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create New File Modal */}
      {newFileOpen && (
        <div className="fixed inset-0 z-50 bg-[#0B1120]/60 flex items-center justify-center p-4" onClick={() => setNewFileOpen(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-extrabold text-[#0B1120]">{isAr ? 'إضافة ملف جديد للثيم' : 'Create Theme File'}</h3>
            <select
              value={newFileFolder}
              onChange={(e) => setNewFileFolder(e.target.value as ThemeFolder)}
              className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-xl"
            >
              {THEME_FOLDERS.map((f) => (
                <option key={f} value={f}>{THEME_FOLDER_META[f].labelAr}</option>
              ))}
            </select>
            <input
              dir="ltr"
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              placeholder="promo-strip.html"
              className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-xl text-start"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setNewFileOpen(false)} className="px-3 py-1.5 rounded-lg border text-xs font-bold">{isAr ? 'إلغاء' : 'Cancel'}</button>
              <button type="button" onClick={handleCreateFile} className="px-3.5 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-bold">{isAr ? 'إنشاء' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
