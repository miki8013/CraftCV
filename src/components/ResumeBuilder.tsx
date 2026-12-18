import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  Eye,
  EyeOff,
  FileText,
  FileUp,
  Link2,
  Loader2,
  Paperclip,
  PenLine,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ACCENT_SWATCHES,
  AVATAR_DANIEL,
  AVATAR_MAYA,
  AVATAR_SOPHIA,
  RESUME_FONTS,
  RESUME_TEMPLATES,
} from '../data/templates';
import { createUniqueId } from '../lib/documentSanitizers';
import {
  parseResumeTextDeterministically,
  parseUploadedFiles,
  processSupportingDocumentFile,
} from '../lib/resumeParser';
import { downloadResumePdf } from '../lib/pdfExport';
import {
  CAREER_FIELDS,
  detectCareerFieldFromResume,
  getTemplatesForField,
  type CareerFieldId,
} from '../lib/templateRecommendations';
import type {
  AttachedDocumentItem,
  DocumentCategory,
  ResumeDocument,
  ResumeSectionKey,
  TemplateCategory,
} from '../types/craftcv';
import { ResumeSheet } from './ResumeSheet';
import { ScaledSheetFrame } from './ScaledSheetFrame';

interface ResumeBuilderProps {
  resume: ResumeDocument;
  onChange: (updated: ResumeDocument) => void;
  onOpenImportWizard?: () => void;
  initialTab?: 'content' | 'design' | 'templates' | 'import';
}

const SECTION_LABELS: Record<ResumeSectionKey, string> = {
  summary: 'Professional Summary',
  experience: 'Work Experience',
  education: 'Education',
  skills: 'Skills',
  projects: 'Projects',
  certifications: 'Certifications',
  languages: 'Languages',
  documents: 'Attached Documents',
};

const DOC_CATEGORY_OPTIONS: { value: DocumentCategory; label: string }[] = [
  { value: 'education', label: 'Diploma' },
  { value: 'id', label: 'Passport / ID' },
  { value: 'certification', label: 'Certification' },
  { value: 'reference', label: 'Reference Letter' },
  { value: 'other', label: 'Document' },
];

export const ResumeBuilder: React.FC<ResumeBuilderProps> = ({
  resume,
  onChange,
  onOpenImportWizard,
  initialTab = 'content',
}) => {
  const [activeTab, setActiveTab] = useState<'content' | 'design' | 'templates' | 'import'>(
    initialTab
  );
  const [mobilePane, setMobilePane] = useState<'edit' | 'preview'>('edit');
  const [zoom, setZoom] = useState<number>(0.76);
  const [newSkill, setNewSkill] = useState('');
  const [isBusyImport, setIsBusyImport] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null
  );
  const [rawImportText, setRawImportText] = useState('');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [tplSearch, setTplSearch] = useState('');
  const [tplCategory, setTplCategory] = useState<'all' | TemplateCategory>('all');
  const [tplLimit, setTplLimit] = useState(20);
  const [selectedFieldOverride, setSelectedFieldOverride] = useState<CareerFieldId | 'auto'>('auto');
  const [focusedTarget, setFocusedTarget] = useState<'personal' | ResumeSectionKey | null>(null);
  const [docCategoryChoice, setDocCategoryChoice] = useState<DocumentCategory | 'auto'>('auto');
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [viewingDoc, setViewingDoc] = useState<AttachedDocumentItem | null>(null);
  const sectionRefs = useRef<Partial<Record<'personal' | ResumeSectionKey, HTMLElement | null>>>({});

  const handleSelectFromPreview = (target: 'personal' | ResumeSectionKey) => {
    setMobilePane('edit');
    setActiveTab('content');
    setFocusedTarget(target);
    window.setTimeout(() => {
      const el = sectionRefs.current[target];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        const input = el.querySelector('input, textarea') as
          | HTMLInputElement
          | HTMLTextAreaElement
          | null;
        input?.focus({ preventScroll: true });
      }
    }, 60);
    window.setTimeout(() => {
      setFocusedTarget((prev) => (prev === target ? null : prev));
    }, 1800);
  };

  const focusClass = (target: 'personal' | ResumeSectionKey) =>
    focusedTarget === target ? 'rounded-xl ring-2 ring-rose-500/70 bg-rose-50/30 p-3 -m-3 transition-all' : '';

  const handleDownloadPdf = async () => {
    setIsExportingPdf(true);
    setStatusMessage(null);
    try {
      await downloadResumePdf(resume);
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to generate PDF file.',
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const updatePersonal = (field: keyof ResumeDocument['personal'], value: string) => {
    onChange({
      ...resume,
      personal: {
        ...resume.personal,
        [field]: value,
      },
    });
  };

  const handleClearSampleSections = () => {
    onChange({
      ...resume,
      summary: '',
      experience: [],
      education: [],
      skills: [],
      projects: [],
      certifications: [],
      languages: [],
      documents: [],
    });
    setStatusMessage({
      type: 'success',
      text: 'Cleared resume sections and documents. Your contact details remain.',
    });
  };

  const handleClearAllResumeData = () => {
    onChange({
      ...resume,
      personal: {
        fullName: '',
        jobTitle: '',
        email: '',
        phone: '',
        location: '',
        website: '',
        linkedin: '',
        github: '',
        twitter: '',
        customLinks: [],
        photoUrl: '',
      },
      summary: '',
      experience: [],
      education: [],
      skills: [],
      projects: [],
      certifications: [],
      languages: [],
      documents: [],
      showPhoto: false,
    });
    setStatusMessage({
      type: 'success',
      text: 'Cleared all resume data. You now have a blank slate.',
    });
  };

  const handleImportResume = () => {
    if (!rawImportText.trim()) {
      setStatusMessage({
        type: 'error',
        text: 'Paste any resume text or upload a file above.',
      });
      return;
    }
    setStatusMessage(null);

    const { resume: parsed, detectedSignals } = parseResumeTextDeterministically(
      rawImportText,
      resume,
      resume.personal.photoUrl || undefined
    );
    const detected = detectCareerFieldFromResume(parsed);
    setSelectedFieldOverride(detected.field.id);
    onChange(parsed);
    setStatusMessage({
      type: 'success',
      text: `Parsed successfully: ${detectedSignals.join(' · ') || 'Structured into editable blocks'}.`,
    });
    setActiveTab('content');
  };

  const handleSupportingDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (!files.length) return;
    setIsUploadingDoc(true);
    setStatusMessage(null);
    try {
      const newDocs: AttachedDocumentItem[] = [];
      for (const f of files) {
        const processed = await processSupportingDocumentFile(
          f,
          docCategoryChoice === 'auto' ? undefined : docCategoryChoice
        );
        newDocs.push(processed);
      }
      const nextOrder: ResumeSectionKey[] = resume.sectionOrder.includes('documents')
        ? resume.sectionOrder
        : [...resume.sectionOrder, 'documents'];
      onChange({
        ...resume,
        sectionOrder: nextOrder,
        hiddenSections: resume.hiddenSections.filter((s) => s !== 'documents'),
        documents: [...(resume.documents || []), ...newDocs],
      });
      setStatusMessage({
        type: 'success',
        text: `Attached ${newDocs.length} document${newDocs.length > 1 ? 's' : ''}, now visible on your resume view.`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to attach document.',
      });
    } finally {
      setIsUploadingDoc(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (!files.length) return;
    setIsBusyImport(true);
    setStatusMessage(null);
    try {
      const result = await parseUploadedFiles(files, resume, (msg) =>
        setStatusMessage({ type: 'success', text: msg })
      );
      if (result.meta.rawText) setRawImportText(result.meta.rawText);
      onChange(result.resume);
      setStatusMessage({
        type: 'success',
        text: `Imported: ${result.meta.detectedSignals.join(' · ') || 'Ready to customize'}.`,
      });
      setActiveTab('content');
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to read uploaded file.',
      });
    } finally {
      setIsBusyImport(false);
    }
  };

  const handleCustomPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        const maxDim = 320;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, c.width, c.height);
          onChange({
            ...resume,
            showPhoto: true,
            personal: { ...resume.personal, photoUrl: c.toDataURL('image/jpeg', 0.86) },
          });
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const effectiveSectionOrder: ResumeSectionKey[] = resume.sectionOrder.filter(
    (k) => k !== 'documents'
  );

  const moveSection = (index: number, dir: -1 | 1) => {
    const order = [...effectiveSectionOrder];
    const target = index + dir;
    if (target < 0 || target >= order.length) return;
    [order[index], order[target]] = [order[target], order[index]];
    onChange({ ...resume, sectionOrder: order });
  };

  const toggleSectionHidden = (key: ResumeSectionKey) => {
    const hidden = new Set(resume.hiddenSections);
    if (hidden.has(key)) hidden.delete(key);
    else hidden.add(key);
    onChange({
      ...resume,
      sectionOrder: effectiveSectionOrder,
      hiddenSections: Array.from(hidden),
    });
  };

  return (
    <div className="min-h-[calc(100vh-61px)] bg-[#F3F4F6]">
      {/* Studio Sub-Toolbar */}
      <div className="border-b border-slate-200 bg-white px-4 sm:px-6 py-3">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <div className="flex w-full sm:w-auto items-center gap-3 min-w-0">
            <input
              type="text"
              value={resume.title}
              onChange={(e) => onChange({ ...resume, title: e.target.value })}
              aria-label="Resume document title"
              className="w-full sm:w-72 truncate rounded-lg border border-transparent bg-slate-100/80 px-3 py-1.5 text-sm font-bold text-slate-950 focus:border-slate-300 focus:bg-white focus:outline-none"
            />
            <span className="hidden sm:inline text-xs text-slate-500 whitespace-nowrap">
              Saved locally
            </span>
          </div>

          <div className="flex w-full sm:w-auto items-center justify-between sm:justify-end gap-3">
            <div className="hidden lg:flex items-center gap-1 rounded-lg bg-slate-100 p-1 text-xs font-medium">
              {[
                { label: '55%', value: 0.55 },
                { label: '75%', value: 0.76 },
                { label: '90%', value: 0.9 },
              ].map((z) => (
                <button
                  key={z.label}
                  type="button"
                  onClick={() => setZoom(z.value)}
                  className={`cursor-pointer rounded-md px-2.5 py-1 transition-colors font-mono-tabular ${
                    Math.abs(zoom - z.value) < 0.02
                      ? 'bg-white text-slate-950 shadow-sm'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {z.label}
                </button>
              ))}
            </div>

            {/* Mobile Edit / Preview Switcher */}
            <div className="flex lg:hidden items-center gap-1 rounded-lg bg-slate-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setMobilePane('edit')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 ${
                  mobilePane === 'edit' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
                }`}
              >
                <PenLine className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => setMobilePane('preview')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 ${
                  mobilePane === 'preview' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Preview</span>
              </button>
            </div>

            <button
              type="button"
              disabled={isExportingPdf}
              onClick={() => void handleDownloadPdf()}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-rose-700 disabled:opacity-60 whitespace-nowrap"
            >
              {isExportingPdf ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              <span>{isExportingPdf ? 'Generating PDF…' : 'Download PDF'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-12">
        {/* Left Editor Panel */}
        <div
          className={`flex-col rounded-2xl border border-slate-200 bg-white lg:col-span-5 xl:col-span-5 ${
            mobilePane === 'edit' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Panel Mode Tabs */}
          <div className="grid grid-cols-4 border-b border-slate-200 p-1.5 bg-slate-50 rounded-t-2xl gap-1">
            {(
              [
                { id: 'content', label: 'Content' },
                { id: 'design', label: 'Design' },
                { id: 'templates', label: 'Templates' },
                { id: 'import', label: 'Import' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`cursor-pointer rounded-xl py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {statusMessage && (
            <div
              className={`mx-4 sm:mx-5 mt-4 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                statusMessage.type === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-800'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800'
              }`}
            >
              {statusMessage.text}
            </div>
          )}

          <div className="lg:max-h-[calc(100vh-200px)] lg:overflow-y-auto p-4 sm:p-5 space-y-7">
            {activeTab === 'content' && (
              <>
                {/* Personal Details */}
                <section
                  ref={(el) => {
                    sectionRefs.current.personal = el;
                  }}
                  className={`space-y-4 ${focusClass('personal')}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-slate-950">Personal Details</h2>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleClearSampleSections}
                        title="Clear sample summary, jobs, education, and skills while keeping your contact details"
                        className="cursor-pointer rounded-md border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                      >
                        Clear Sections
                      </button>
                      <button
                        type="button"
                        onClick={handleClearAllResumeData}
                        title="Clear all resume fields and personal details for a completely blank resume"
                        className="cursor-pointer rounded-md border border-rose-200 bg-rose-50/50 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:border-rose-300 hover:bg-rose-100"
                      >
                        Clear All Data
                      </button>
                      <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-600 ml-1">
                        <input
                          type="checkbox"
                          checked={resume.showPhoto}
                          onChange={(e) => onChange({ ...resume, showPhoto: e.target.checked })}
                          className="rounded border-slate-300 text-rose-600 focus:ring-rose-600"
                        />
                        <span>Show photo</span>
                      </label>
                    </div>
                  </div>

                  {resume.showPhoto && (
                    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <span className="text-xs font-medium text-slate-600">Portrait:</span>
                      {[AVATAR_MAYA, AVATAR_DANIEL, AVATAR_SOPHIA].map((url, idx) => (
                        <button
                          key={url}
                          type="button"
                          onClick={() => updatePersonal('photoUrl', url)}
                          className={`h-9 w-9 cursor-pointer overflow-hidden rounded-full border-2 ${
                            resume.personal.photoUrl === url
                              ? 'border-rose-600'
                              : 'border-transparent'
                          }`}
                        >
                          <img
                            src={url}
                            alt={`Portrait option ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ))}
                      <label className="ml-auto cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                        <span>Upload Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleCustomPhotoUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">Full Name</span>
                      <input
                        type="text"
                        value={resume.personal.fullName}
                        onChange={(e) => updatePersonal('fullName', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">
                        Job Title / Field
                      </span>
                      <input
                        type="text"
                        placeholder="e.g. IT Specialist, Software Developer, Accountant"
                        value={resume.personal.jobTitle}
                        onChange={(e) => updatePersonal('jobTitle', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">Email</span>
                      <input
                        type="email"
                        value={resume.personal.email}
                        onChange={(e) => updatePersonal('email', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">Phone</span>
                      <input
                        type="text"
                        value={resume.personal.phone}
                        onChange={(e) => updatePersonal('phone', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">Location</span>
                      <input
                        type="text"
                        value={resume.personal.location}
                        onChange={(e) => updatePersonal('location', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">Website / Portfolio</span>
                      <input
                        type="text"
                        value={resume.personal.website}
                        onChange={(e) => updatePersonal('website', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                      />
                    </label>
                    <label className="block sm:col-span-2">
                      <span className="text-xs font-medium text-slate-600">LinkedIn URL / Handle</span>
                      <input
                        type="text"
                        placeholder="linkedin.com/in/username"
                        value={resume.personal.linkedin}
                        onChange={(e) => updatePersonal('linkedin', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">GitHub URL / Handle</span>
                      <input
                        type="text"
                        placeholder="github.com/username"
                        value={resume.personal.github || ''}
                        onChange={(e) => updatePersonal('github', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">Twitter / X</span>
                      <input
                        type="text"
                        placeholder="twitter.com/username"
                        value={resume.personal.twitter || ''}
                        onChange={(e) => updatePersonal('twitter', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
                      />
                    </label>
                  </div>

                  {/* Custom Links (of user's own wish) */}
                  <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                        <Link2 className="h-3.5 w-3.5 text-rose-600" />
                        <span>Custom Links &amp; Profiles</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...resume,
                            personal: {
                              ...resume.personal,
                              customLinks: [
                                ...(resume.personal.customLinks || []),
                                { id: createUniqueId('link'), label: '', url: '' },
                              ],
                            },
                          })
                        }
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-950 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-600"
                      >
                        <Plus className="h-3 w-3" />
                        <span>Add Link</span>
                      </button>
                    </div>

                    {(resume.personal.customLinks || []).length === 0 ? (
                      <p className="text-[11px] text-slate-500">
                        Add any custom link you want, such as Dribbble, Behance, Google Scholar,
                        YouTube, Substack, Etsy, or another portfolio.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {(resume.personal.customLinks || []).map((link, lIdx) => (
                          <div key={link.id} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                            <input
                              type="text"
                              placeholder="Label (e.g. Behance)"
                              value={link.label}
                              onChange={(e) => {
                                const next = [...(resume.personal.customLinks || [])];
                                next[lIdx] = { ...link, label: e.target.value };
                                onChange({
                                  ...resume,
                                  personal: { ...resume.personal, customLinks: next },
                                });
                              }}
                              className="w-24 sm:w-32 min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
                            />
                            <input
                              type="text"
                              placeholder="URL or handle (e.g. behance.net/name)"
                              value={link.url}
                              onChange={(e) => {
                                const next = [...(resume.personal.customLinks || [])];
                                next[lIdx] = { ...link, url: e.target.value };
                                onChange({
                                  ...resume,
                                  personal: { ...resume.personal, customLinks: next },
                                });
                              }}
                              className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
                            />
                            <button
                              type="button"
                              aria-label="Remove custom link"
                              onClick={() =>
                                onChange({
                                  ...resume,
                                  personal: {
                                    ...resume.personal,
                                    customLinks: (resume.personal.customLinks || []).filter(
                                      (x) => x.id !== link.id
                                    ),
                                  },
                                })
                              }
                              className="shrink-0 cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>

                <hr className="border-slate-200" />

                {/* Professional Summary */}
                <section
                  ref={(el) => {
                    sectionRefs.current.summary = el;
                  }}
                  className={`space-y-2.5 ${focusClass('summary')}`}
                >
                  <h2 className="text-sm font-bold text-slate-950">Professional Summary</h2>
                  <textarea
                    rows={4}
                    placeholder="Summarize your core strengths, years of experience, and impact..."
                    value={resume.summary}
                    onChange={(e) => onChange({ ...resume, summary: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-3 text-sm leading-relaxed text-slate-800 focus:border-slate-400 focus:outline-none"
                  />
                </section>

                <hr className="border-slate-200" />

                {/* Work Experience */}
                <section
                  ref={(el) => {
                    sectionRefs.current.experience = el;
                  }}
                  className={`space-y-3 ${focusClass('experience')}`}
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-950">Work Experience</h2>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...resume,
                          experience: [
                            ...resume.experience,
                            {
                              id: createUniqueId('exp'),
                              role: '',
                              company: '',
                              location: '',
                              startDate: '',
                              endDate: 'Present',
                              highlights: '• ',
                            },
                          ],
                        })
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-950 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-600"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Role</span>
                    </button>
                  </div>

                  <div className="space-y-4">
                    {resume.experience.map((exp, idx) => (
                      <div
                        key={exp.id}
                        className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-500">
                            Position {idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onChange({
                                ...resume,
                                experience: resume.experience.filter((e) => e.id !== exp.id),
                              })
                            }
                            aria-label="Remove experience"
                            className="cursor-pointer text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          <input
                            type="text"
                            placeholder="Job Title"
                            value={exp.role}
                            onChange={(e) => {
                              const next = [...resume.experience];
                              next[idx] = { ...exp, role: e.target.value };
                              onChange({ ...resume, experience: next });
                            }}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm focus:border-slate-400 focus:outline-none"
                          />
                          <input
                            type="text"
                            placeholder="Company"
                            value={exp.company}
                            onChange={(e) => {
                              const next = [...resume.experience];
                              next[idx] = { ...exp, company: e.target.value };
                              onChange({ ...resume, experience: next });
                            }}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm focus:border-slate-400 focus:outline-none"
                          />
                          <input
                            type="text"
                            placeholder="Start (e.g. Mar 2023)"
                            value={exp.startDate}
                            onChange={(e) => {
                              const next = [...resume.experience];
                              next[idx] = { ...exp, startDate: e.target.value };
                              onChange({ ...resume, experience: next });
                            }}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm focus:border-slate-400 focus:outline-none"
                          />
                          <input
                            type="text"
                            placeholder="End (e.g. Present)"
                            value={exp.endDate}
                            onChange={(e) => {
                              const next = [...resume.experience];
                              next[idx] = { ...exp, endDate: e.target.value };
                              onChange({ ...resume, experience: next });
                            }}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm focus:border-slate-400 focus:outline-none"
                          />
                          <input
                            type="text"
                            placeholder="Location (optional)"
                            value={exp.location}
                            onChange={(e) => {
                              const next = [...resume.experience];
                              next[idx] = { ...exp, location: e.target.value };
                              onChange({ ...resume, experience: next });
                            }}
                            className="sm:col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm focus:border-slate-400 focus:outline-none"
                          />
                        </div>

                        <div>
                          <div className="mb-1 flex items-center justify-between">
                            <span className="text-xs font-medium text-slate-600">
                              Key Achievements (one bullet per line)
                            </span>
                          </div>
                          <textarea
                            rows={4}
                            value={exp.highlights}
                            onChange={(e) => {
                              const next = [...resume.experience];
                              next[idx] = { ...exp, highlights: e.target.value };
                              onChange({ ...resume, experience: next });
                            }}
                            className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs leading-relaxed focus:border-slate-400 focus:outline-none"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <hr className="border-slate-200" />

                {/* Education */}
                <section
                  ref={(el) => {
                    sectionRefs.current.education = el;
                  }}
                  className={`space-y-3 ${focusClass('education')}`}
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-950">Education</h2>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...resume,
                          education: [
                            ...resume.education,
                            {
                              id: createUniqueId('edu'),
                              degree: '',
                              school: '',
                              location: '',
                              startDate: '',
                              endDate: '',
                              details: '',
                            },
                          ],
                        })
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-950 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-600"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add School</span>
                    </button>
                  </div>

                  {resume.education.map((edu, idx) => (
                    <div
                      key={edu.id}
                      className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500">
                          Degree {idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onChange({
                              ...resume,
                              education: resume.education.filter((x) => x.id !== edu.id),
                            })
                          }
                          className="cursor-pointer text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          placeholder="Degree / Program"
                          value={edu.degree}
                          onChange={(e) => {
                            const next = [...resume.education];
                            next[idx] = { ...edu, degree: e.target.value };
                            onChange({ ...resume, education: next });
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                        />
                        <input
                          type="text"
                          placeholder="Institution (optional)"
                          value={edu.school}
                          onChange={(e) => {
                            const next = [...resume.education];
                            next[idx] = { ...edu, school: e.target.value };
                            onChange({ ...resume, education: next });
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                        />
                        <input
                          type="text"
                          placeholder="Start Year"
                          value={edu.startDate}
                          onChange={(e) => {
                            const next = [...resume.education];
                            next[idx] = { ...edu, startDate: e.target.value };
                            onChange({ ...resume, education: next });
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                        />
                        <input
                          type="text"
                          placeholder="End Year"
                          value={edu.endDate}
                          onChange={(e) => {
                            const next = [...resume.education];
                            next[idx] = { ...edu, endDate: e.target.value };
                            onChange({ ...resume, education: next });
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                        />
                        <input
                          type="text"
                          placeholder="Location (optional)"
                          value={edu.location}
                          onChange={(e) => {
                            const next = [...resume.education];
                            next[idx] = { ...edu, location: e.target.value };
                            onChange({ ...resume, education: next });
                          }}
                          className="sm:col-span-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <span className="block text-[11px] font-medium text-slate-500">
                          Coursework / Honors
                        </span>
                        <input
                          type="text"
                          placeholder="Honors, thesis, or relevant coursework"
                          value={edu.details}
                          onChange={(e) => {
                            const next = [...resume.education];
                            next[idx] = { ...edu, details: e.target.value };
                            onChange({ ...resume, education: next });
                          }}
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                        />
                      </div>
                    </div>
                  ))}
                </section>

                <hr className="border-slate-200" />

                {/* Skills */}
                <section
                  ref={(el) => {
                    sectionRefs.current.skills = el;
                  }}
                  className={`space-y-3 ${focusClass('skills')}`}
                >
                  <h2 className="text-sm font-bold text-slate-950">Skills</h2>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Add a skill (e.g. Project Management, React, Excel)"
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newSkill.trim()) {
                          e.preventDefault();
                          onChange({
                            ...resume,
                            skills: [...resume.skills, newSkill.trim()],
                          });
                          setNewSkill('');
                        }
                      }}
                      className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newSkill.trim()) return;
                        onChange({ ...resume, skills: [...resume.skills, newSkill.trim()] });
                        setNewSkill('');
                      }}
                      className="cursor-pointer rounded-lg bg-slate-950 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-600"
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {resume.skills.map((skill, idx) => (
                      <div
                        key={`${skill}-${idx}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800"
                      >
                        <span>{skill}</span>
                        <button
                          type="button"
                          onClick={() =>
                            onChange({
                              ...resume,
                              skills: resume.skills.filter((_, i) => i !== idx),
                            })
                          }
                          aria-label={`Remove ${skill}`}
                          className="cursor-pointer text-slate-400 hover:text-rose-600"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                <hr className="border-slate-200" />

                {/* Projects */}
                <section
                  ref={(el) => {
                    sectionRefs.current.projects = el;
                  }}
                  className={`space-y-3 ${focusClass('projects')}`}
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-950">Projects</h2>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...resume,
                          hiddenSections: resume.hiddenSections.filter((s) => s !== 'projects'),
                          projects: [
                            ...resume.projects,
                            {
                              id: createUniqueId('proj'),
                              name: '',
                              role: '',
                              link: '',
                              description: '',
                            },
                          ],
                        })
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-950 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-600"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Project</span>
                    </button>
                  </div>

                  {resume.projects.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No projects added yet. Click Add Project to highlight portfolio builds or case studies.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {resume.projects.map((proj, idx) => (
                        <div
                          key={proj.id}
                          className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-500">
                              Project {idx + 1}
                            </span>
                            <button
                              type="button"
                              aria-label="Remove project"
                              onClick={() =>
                                onChange({
                                  ...resume,
                                  projects: resume.projects.filter((x) => x.id !== proj.id),
                                })
                              }
                              className="cursor-pointer text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <input
                              type="text"
                              placeholder="Project Name"
                              value={proj.name}
                              onChange={(e) => {
                                const next = [...resume.projects];
                                next[idx] = { ...proj, name: e.target.value };
                                onChange({ ...resume, projects: next });
                              }}
                              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                            />
                            <input
                              type="text"
                              placeholder="Role / Stack (optional)"
                              value={proj.role}
                              onChange={(e) => {
                                const next = [...resume.projects];
                                next[idx] = { ...proj, role: e.target.value };
                                onChange({ ...resume, projects: next });
                              }}
                              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm"
                            />
                          </div>
                          <input
                            type="text"
                            placeholder="Live Demo or Repo URL (optional)"
                            value={proj.link}
                            onChange={(e) => {
                              const next = [...resume.projects];
                              next[idx] = { ...proj, link: e.target.value };
                              onChange({ ...resume, projects: next });
                            }}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                          />
                          <div className="space-y-1">
                            <span className="block text-[11px] font-medium text-slate-500">
                              Project Summary
                            </span>
                            <textarea
                              rows={2}
                              placeholder="Brief summary of what you built and the outcome..."
                              value={proj.description}
                              onChange={(e) => {
                                const next = [...resume.projects];
                                next[idx] = { ...proj, description: e.target.value };
                                onChange({ ...resume, projects: next });
                              }}
                              className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs leading-relaxed"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <hr className="border-slate-200" />

                {/* Certifications */}
                <section
                  ref={(el) => {
                    sectionRefs.current.certifications = el;
                  }}
                  className={`space-y-3 ${focusClass('certifications')}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-slate-950">Certifications</h2>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...resume,
                          hiddenSections: resume.hiddenSections.filter(
                            (s) => s !== 'certifications'
                          ),
                          certifications: [
                            ...resume.certifications,
                            { id: createUniqueId('cert'), name: '', issuer: '', year: '' },
                          ],
                        })
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-950 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-600"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add</span>
                    </button>
                  </div>

                  {resume.certifications.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No certifications added yet. Click Add above.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {resume.certifications.map((cert, idx) => (
                        <div
                          key={cert.id}
                          className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                        >
                          <input
                            type="text"
                            placeholder="Certification Name"
                            value={cert.name}
                            onChange={(e) => {
                              const next = [...resume.certifications];
                              next[idx] = { ...cert, name: e.target.value };
                              onChange({ ...resume, certifications: next });
                            }}
                            className="min-w-[160px] flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                          />
                          <input
                            type="text"
                            placeholder="Issuer"
                            value={cert.issuer}
                            onChange={(e) => {
                              const next = [...resume.certifications];
                              next[idx] = { ...cert, issuer: e.target.value };
                              onChange({ ...resume, certifications: next });
                            }}
                            className="w-32 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                          />
                          <input
                            type="text"
                            placeholder="Year"
                            value={cert.year}
                            onChange={(e) => {
                              const next = [...resume.certifications];
                              next[idx] = { ...cert, year: e.target.value };
                              onChange({ ...resume, certifications: next });
                            }}
                            className="w-20 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                          />
                          <button
                            type="button"
                            aria-label="Remove certification"
                            onClick={() =>
                              onChange({
                                ...resume,
                                certifications: resume.certifications.filter(
                                  (x) => x.id !== cert.id
                                ),
                              })
                            }
                            className="cursor-pointer p-1 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <hr className="border-slate-200" />

                {/* Spoken Languages */}
                <section
                  ref={(el) => {
                    sectionRefs.current.languages = el;
                  }}
                  className={`space-y-3 ${focusClass('languages')}`}
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-950">Spoken Languages</h2>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...resume,
                          hiddenSections: resume.hiddenSections.filter((s) => s !== 'languages'),
                          languages: [
                            ...resume.languages,
                            { id: createUniqueId('lang'), name: '', level: 'Fluent' },
                          ],
                        })
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-slate-950 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-600"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Language</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {['English', 'Amharic', 'Spanish', 'French', 'German', 'Arabic'].map((langOpt) => {
                      const exists = resume.languages.some(
                        (l) => l.name.trim().toLowerCase() === langOpt.toLowerCase()
                      );
                      if (exists) return null;
                      return (
                        <button
                          key={langOpt}
                          type="button"
                          onClick={() =>
                            onChange({
                              ...resume,
                              hiddenSections: resume.hiddenSections.filter((s) => s !== 'languages'),
                              languages: [
                                ...resume.languages,
                                {
                                  id: createUniqueId(`lang_${langOpt}`),
                                  name: langOpt,
                                  level: 'Fluent',
                                },
                              ],
                            })
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:border-slate-400"
                        >
                          <Plus className="h-2.5 w-2.5" />
                          <span>{langOpt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {resume.languages.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No spoken languages added yet.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {resume.languages.map((lang, idx) => (
                        <div
                          key={lang.id}
                          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5"
                        >
                          <input
                            type="text"
                            placeholder="Language (e.g. English, Amharic)"
                            value={lang.name}
                            onChange={(e) => {
                              const next = [...resume.languages];
                              next[idx] = { ...lang, name: e.target.value };
                              onChange({ ...resume, languages: next });
                            }}
                            className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                          />
                          <input
                            type="text"
                            placeholder="Level (e.g. Native, B2)"
                            value={lang.level}
                            onChange={(e) => {
                              const next = [...resume.languages];
                              next[idx] = { ...lang, level: e.target.value };
                              onChange({ ...resume, languages: next });
                            }}
                            className="w-28 sm:w-36 min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                          />
                          <button
                            type="button"
                            aria-label="Remove language"
                            onClick={() =>
                              onChange({
                                ...resume,
                                languages: resume.languages.filter((x) => x.id !== lang.id),
                              })
                            }
                            className="shrink-0 cursor-pointer p-1 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <hr className="border-slate-200" />

                {/* Supporting Documents (Education, ID, Certificates) */}
                <section
                  ref={(el) => {
                    sectionRefs.current.documents = el;
                  }}
                  className={`space-y-3 ${focusClass('documents')}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Paperclip className="h-4 w-4 text-rose-600" />
                      <h2 className="text-sm font-bold text-slate-950">
                        Attached Documents (Passport, Diploma, Certificates)
                      </h2>
                    </div>
                    <select
                      value={docCategoryChoice}
                      onChange={(e) =>
                        setDocCategoryChoice(e.target.value as DocumentCategory | 'auto')
                      }
                      aria-label="Default category for uploaded documents"
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700"
                    >
                      <option value="auto">Auto-detect type</option>
                      {DOC_CATEGORY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <p className="text-xs text-slate-600">
                    Attach your Passport, Diploma, or Certificates (PDF or images). Only the
                    document title you give it and the actual attached document appear at the bottom
                    of your resume and PDF.
                  </p>

                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-700 hover:border-rose-400 hover:bg-rose-50/30">
                    {isUploadingDoc ? (
                      <Loader2 className="h-4 w-4 animate-spin text-rose-600" />
                    ) : (
                      <FileUp className="h-4 w-4 text-rose-600" />
                    )}
                    <span>
                      {isUploadingDoc
                        ? 'Processing document preview…'
                        : 'Upload Diploma, ID, Transcript, or PDF'}
                    </span>
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.png,.jpg,.jpeg,.webp,image/*,application/pdf"
                      onChange={(e) => void handleSupportingDocUpload(e)}
                      className="hidden"
                    />
                  </label>

                  {(resume.documents || []).length > 0 && (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <label className="flex cursor-pointer items-center gap-2 text-slate-700">
                          <input
                            type="checkbox"
                            checked={
                              !resume.hiddenSections.includes('documents') &&
                              resume.includeDocumentsInPdf !== false
                            }
                            onChange={(e) => {
                              const checked = e.target.checked;
                              onChange({
                                ...resume,
                                includeDocumentsInPdf: checked,
                                hiddenSections: checked
                                  ? resume.hiddenSections.filter((s) => s !== 'documents')
                                  : Array.from(new Set([...resume.hiddenSections, 'documents'])),
                              });
                            }}
                            className="rounded border-slate-300 text-rose-600 focus:ring-rose-600"
                          />
                          <span>Show attached documents at the bottom of view &amp; PDF</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            onChange({ ...resume, documents: [] });
                            setStatusMessage({
                              type: 'success',
                              text: 'Removed all attached documents.',
                            });
                          }}
                          className="cursor-pointer text-[11px] font-semibold text-rose-600 hover:text-rose-700 underline underline-offset-2"
                        >
                          Remove all documents ({resume.documents?.length || 0})
                        </button>
                      </div>

                      <div className="space-y-2.5">
                        {(resume.documents || []).map((docItem, dIdx) => (
                          <div
                            key={docItem.id}
                            className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                          >
                            {docItem.previewImageUrl ? (
                              <button
                                type="button"
                                onClick={() => setViewingDoc(docItem)}
                                className="h-16 w-12 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-slate-200 bg-white hover:border-rose-400"
                                title="Click to preview full size"
                              >
                                <img
                                  src={docItem.previewImageUrl}
                                  alt={docItem.title}
                                  className="h-full w-full object-cover"
                                />
                              </button>
                            ) : (
                              <div className="flex h-16 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400">
                                <FileText className="h-5 w-5" />
                              </div>
                            )}

                            <div className="min-w-0 flex-1 space-y-1.5">
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  placeholder="Document Title (e.g. National ID, B.S. Diploma)"
                                  value={docItem.title}
                                  onChange={(e) => {
                                    const next = [...(resume.documents || [])];
                                    next[dIdx] = { ...docItem, title: e.target.value };
                                    onChange({ ...resume, documents: next });
                                  }}
                                  className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900"
                                />
                                <select
                                  value={docItem.category}
                                  onChange={(e) => {
                                    const next = [...(resume.documents || [])];
                                    next[dIdx] = {
                                      ...docItem,
                                      category: e.target.value as DocumentCategory,
                                    };
                                    onChange({ ...resume, documents: next });
                                  }}
                                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700"
                                >
                                  {DOC_CATEGORY_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  placeholder="Note (optional, e.g. Official copy)"
                                  value={docItem.notes || ''}
                                  onChange={(e) => {
                                    const next = [...(resume.documents || [])];
                                    next[dIdx] = { ...docItem, notes: e.target.value };
                                    onChange({ ...resume, documents: next });
                                  }}
                                  className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-700"
                                />
                                {docItem.previewImageUrl && (
                                  <button
                                    type="button"
                                    onClick={() => setViewingDoc(docItem)}
                                    className="cursor-pointer rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                                  >
                                    View
                                  </button>
                                )}
                                <button
                                  type="button"
                                  aria-label="Remove attached document"
                                  onClick={() =>
                                    onChange({
                                      ...resume,
                                      documents: (resume.documents || []).filter(
                                        (x) => x.id !== docItem.id
                                      ),
                                    })
                                  }
                                  className="cursor-pointer p-1 text-slate-400 hover:text-rose-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </section>

                <hr className="border-slate-200" />

                {/* Section Order & Visibility */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-950">Section Order &amp; Visibility</h2>
                  </div>
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {effectiveSectionOrder.map((key, idx) => {
                      const isHidden = resume.hiddenSections.includes(key);
                      return (
                        <div
                          key={key}
                          className="flex items-center justify-between px-3.5 py-2.5 text-xs"
                        >
                          <span
                            className={`font-semibold ${
                              isHidden ? 'text-slate-400 line-through' : 'text-slate-800'
                            }`}
                          >
                            {SECTION_LABELS[key]}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => moveSection(idx, -1)}
                              disabled={idx === 0}
                              aria-label="Move up"
                              className="cursor-pointer rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveSection(idx, 1)}
                              disabled={idx === effectiveSectionOrder.length - 1}
                              aria-label="Move down"
                              className="cursor-pointer rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleSectionHidden(key)}
                              aria-label={isHidden ? 'Show section' : 'Hide section'}
                              className="cursor-pointer rounded p-1 text-slate-500 hover:bg-slate-100"
                            >
                              {isHidden ? (
                                <EyeOff className="h-3.5 w-3.5" />
                              ) : (
                                <Eye className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </>
            )}

            {activeTab === 'design' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-bold text-slate-950">Accent Color</h3>
                  <div className="mt-3 flex flex-wrap items-center gap-2.5">
                    {ACCENT_SWATCHES.map((swatch) => (
                      <button
                        key={swatch.hex}
                        type="button"
                        title={swatch.name}
                        onClick={() => onChange({ ...resume, accentColor: swatch.hex })}
                        className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 transition-transform ${
                          resume.accentColor === swatch.hex
                            ? 'scale-110 border-slate-950'
                            : 'border-white shadow-sm'
                        }`}
                        style={{ backgroundColor: swatch.hex }}
                      >
                        {resume.accentColor === swatch.hex && (
                          <Check className="h-4 w-4 text-white" />
                        )}
                      </button>
                    ))}
                    <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600">
                      <span>Custom</span>
                      <input
                        type="color"
                        value={resume.accentColor}
                        onChange={(e) => onChange({ ...resume, accentColor: e.target.value })}
                        className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-950">Typography</h3>
                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    {RESUME_FONTS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => onChange({ ...resume, fontFamily: f.id })}
                        className={`cursor-pointer rounded-xl border p-3 text-left transition-colors ${
                          resume.fontFamily === f.id
                            ? 'border-slate-950 bg-slate-50'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="text-sm font-bold text-slate-950">{f.label}</div>
                        <div className="text-xs text-slate-500">{f.style}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-950">Type Scale</h3>
                    <div className="mt-2 flex flex-col gap-1.5">
                      {(['compact', 'standard', 'comfortable'] as const).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => onChange({ ...resume, fontSize: sz })}
                          className={`cursor-pointer rounded-lg border px-3 py-2 text-left text-xs font-semibold capitalize ${
                            resume.fontSize === sz
                              ? 'border-slate-950 bg-slate-950 text-white'
                              : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-950">Paper Format</h3>
                    <div className="mt-2 flex flex-col gap-1.5">
                      {(
                        [
                          { id: 'a4', label: 'A4 (210 × 297 mm)' },
                          { id: 'letter', label: 'US Letter (8.5 × 11 in)' },
                        ] as const
                      ).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => onChange({ ...resume, paperSize: p.id })}
                          className={`cursor-pointer rounded-lg border px-3 py-2 text-left text-xs font-semibold ${
                            resume.paperSize === p.id
                              ? 'border-slate-950 bg-slate-950 text-white'
                              : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-950">Header Alignment</h3>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {(['left', 'centered', 'split'] as const).map((layout) => (
                      <button
                        key={layout}
                        type="button"
                        onClick={() => onChange({ ...resume, headerLayout: layout })}
                        className={`cursor-pointer rounded-lg border py-2 text-xs font-semibold capitalize ${
                          resume.headerLayout === layout
                            ? 'border-slate-950 bg-slate-950 text-white'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {layout}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'templates' && (() => {
              const q = tplSearch.trim().toLowerCase();
              const activeFieldId: CareerFieldId =
                selectedFieldOverride === 'auto'
                  ? detectCareerFieldFromResume(resume).field.id
                  : selectedFieldOverride;
              const { field: recField, templates: recTpls } = getTemplatesForField(activeFieldId, 4);

              const filteredTpls = RESUME_TEMPLATES.filter((t) => {
                if (tplCategory !== 'all' && t.category !== tplCategory) return false;
                if (!q) return true;
                return (
                  t.name.toLowerCase().includes(q) ||
                  t.recommendedFor.toLowerCase().includes(q) ||
                  t.description.toLowerCase().includes(q)
                );
              });
              const shownTpls = filteredTpls.slice(0, tplLimit);
              return (
                <div className="space-y-4">
                  {/* Field Recommendation Box */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-950">
                        Recommended for Field
                      </span>
                      <select
                        value={activeFieldId}
                        onChange={(e) => setSelectedFieldOverride(e.target.value as CareerFieldId)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 focus:outline-none"
                      >
                        {CAREER_FIELDS.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <p className="text-[11px] leading-relaxed text-slate-600">{recField.rationale}</p>
                    <div className="grid grid-cols-2 gap-2">
                      {recTpls.map((tpl) => {
                        const selected = resume.templateId === tpl.id;
                        return (
                          <button
                            key={`sb-rec-${tpl.id}`}
                            type="button"
                            onClick={() =>
                              onChange({
                                ...resume,
                                templateId: tpl.id,
                                accentColor: tpl.defaultAccent,
                                fontFamily: tpl.defaultFont,
                                headerLayout: tpl.defaultHeaderLayout,
                              })
                            }
                            className={`cursor-pointer rounded-lg border p-2 text-left text-xs transition-colors ${
                              selected
                                ? 'border-rose-600 bg-rose-50/60 font-bold text-rose-900'
                                : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                            }`}
                          >
                            <div className="font-bold text-slate-950">{tpl.name}</div>
                            <div className="text-[10px] text-slate-500 truncate">
                              {tpl.recommendedFor}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={tplSearch}
                      onChange={(e) => {
                        setTplSearch(e.target.value);
                        setTplLimit(20);
                      }}
                      placeholder={`Search ${RESUME_TEMPLATES.length} templates (e.g. Zurich, Finance, Minimalist)…`}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(['all', 'modern', 'simple', 'creative', 'executive', 'academic'] as const).map(
                      (cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setTplCategory(cat);
                            setTplLimit(20);
                          }}
                          className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold capitalize ${
                            tplCategory === cat
                              ? 'bg-slate-950 text-white'
                              : 'bg-slate-100 text-slate-600 hover:text-slate-950'
                          }`}
                        >
                          {cat}
                        </button>
                      )
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {shownTpls.map((tpl) => {
                      const selected = resume.templateId === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() =>
                            onChange({
                              ...resume,
                              templateId: tpl.id,
                              accentColor: tpl.defaultAccent,
                              fontFamily: tpl.defaultFont,
                              headerLayout: tpl.defaultHeaderLayout,
                            })
                          }
                          className={`cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
                            selected
                              ? 'border-rose-600 bg-rose-50/40'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-slate-950">{tpl.name}</span>
                            <span className="text-[11px] capitalize text-slate-500">
                              {tpl.category}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11px] font-medium text-slate-500">
                            {tpl.recommendedFor}
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600 line-clamp-2">
                            {tpl.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                  {filteredTpls.length > shownTpls.length && (
                    <button
                      type="button"
                      onClick={() => setTplLimit((prev) => prev + 20)}
                      className="w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                    >
                      Show More ({filteredTpls.length - shownTpls.length} remaining)
                    </button>
                  )}
                </div>
              );
            })()}

            {activeTab === 'import' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-950">Import Resume or Paste Text</h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      Upload PDF, DOCX, screenshots/images (with local OCR &amp; portrait extraction),
                      JSON, or paste raw text directly in your browser.
                    </p>
                  </div>
                  <select
                    value={selectedFieldOverride}
                    onChange={(e) =>
                      setSelectedFieldOverride(e.target.value as CareerFieldId | 'auto')
                    }
                    aria-label="Target career field"
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700"
                  >
                    <option value="auto">Auto-detect field</option>
                    {CAREER_FIELDS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>

                {onOpenImportWizard && (
                  <button
                    type="button"
                    onClick={onOpenImportWizard}
                    className="w-full cursor-pointer rounded-xl border border-slate-950 bg-slate-950 px-4 py-2.5 text-xs font-bold text-white hover:bg-rose-600 hover:border-rose-600"
                  >
                    Open Full Upload, Reorganize &amp; Template Wizard
                  </button>
                )}

                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-700 hover:border-slate-400">
                  <Upload className="h-4 w-4 text-slate-500" />
                  <span>Upload PDF, DOCX, Image, TXT, or JSON</span>
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.docx,.txt,.md,.json,.html,.htm,.rtf,.png,.jpg,.jpeg,.webp,image/*,application/pdf"
                    onChange={(e) => void handleFileUpload(e)}
                    className="hidden"
                  />
                </label>

                <textarea
                  rows={8}
                  placeholder="Or paste your existing resume text, bio, or notes here..."
                  value={rawImportText}
                  onChange={(e) => setRawImportText(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-3 text-xs leading-relaxed text-slate-800 focus:border-slate-400 focus:outline-none"
                />

                <button
                  type="button"
                  disabled={isBusyImport}
                  onClick={() => void handleImportResume()}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  {isBusyImport ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  <span>{isBusyImport ? 'Reading File…' : 'Parse & Populate'}</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Live Document Canvas */}
        <div
          className={`flex-col items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-200/60 p-3 sm:p-6 lg:col-span-7 xl:col-span-7 ${
            mobilePane === 'preview' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <p className="text-[11px] font-medium text-slate-600 text-center">
            Tap any section on the document preview to edit it
          </p>
          <ScaledSheetFrame maxScale={zoom} paperSize={resume.paperSize}>
            {(effectiveScale) => (
              <ResumeSheet
                resume={resume}
                printable
                scale={effectiveScale}
                onSelectSection={handleSelectFromPreview}
                onPreviewDocument={(doc) => setViewingDoc(doc)}
              />
            )}
          </ScaledSheetFrame>
        </div>
      </div>

      {viewingDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => setViewingDoc(null)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-bold text-slate-950">
                  {viewingDoc.title ||
                    DOC_CATEGORY_OPTIONS.find((o) => o.value === viewingDoc.category)?.label ||
                    'Document'}
                </h3>
                {viewingDoc.notes?.trim() && (
                  <p className="text-xs text-slate-500">{viewingDoc.notes.trim()}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setViewingDoc(null)}
                aria-label="Close document preview"
                className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-950"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-auto bg-slate-100 p-4 flex items-center justify-center">
              {viewingDoc.previewImageUrl ? (
                <img
                  src={viewingDoc.previewImageUrl}
                  alt={viewingDoc.title || viewingDoc.fileName}
                  className="max-h-[75vh] w-auto rounded-lg border border-slate-200 bg-white shadow-sm"
                />
              ) : (
                <div className="text-center text-sm text-slate-600 p-8">
                  No visual preview available for this file format.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
