import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Download,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  Link2,
  Loader2,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { ACCENT_SWATCHES, RESUME_TEMPLATES } from '../data/templates';
import { createUniqueId } from '../lib/documentSanitizers';
import {
  parseResumeTextDeterministically,
  parseUploadedFiles,
  type ParsedExtractionMeta,
} from '../lib/resumeParser';
import { downloadResumePdf } from '../lib/pdfExport';
import {
  CAREER_FIELDS,
  detectCareerFieldFromResume,
  getTemplatesForField,
  type CareerFieldId,
} from '../lib/templateRecommendations';
import type { ResumeDocument, ResumeSectionKey, TemplateCategory } from '../types/craftcv';
import { ResumeSheet } from './ResumeSheet';
import { ScaledSheetFrame } from './ScaledSheetFrame';

interface ImportWizardProps {
  baseResume: ResumeDocument;
  onComplete: (finalResume: ResumeDocument) => void;
  onCancel: () => void;
}

const SECTION_LABELS: Record<ResumeSectionKey, string> = {
  summary: 'Professional Summary',
  experience: 'Work Experience',
  education: 'Education',
  skills: 'Skills',
  projects: 'Projects',
  certifications: 'Certifications',
  languages: 'Languages',
  documents: 'Supporting Documents',
};

const SAMPLE_RAW_RESUME = `Jordan Mercer
Lead Full-Stack Engineer
jordan.mercer@example.com | +1 (415) 555-0194 | San Francisco, CA | linkedin.com/in/jordanmercer | jordanmercer.dev

Summary
Full-stack software engineer with 8 years of experience building high-traffic TypeScript and Python web applications. Led frontend platform migrations serving 2M+ monthly users.

Experience
Staff Software Engineer, Meridian Cloud | San Francisco, CA
Mar 2022 - Present
• Built a real-time collaborative canvas in React and TypeScript, reducing p95 interaction latency by 42%.
• Mentored 7 engineers and introduced automated accessibility + visual regression pipelines.

Senior Software Engineer, Harbor Labs
Jan 2019 - Feb 2022
• Built billing and usage analytics APIs handling 14M daily events on Node.js and PostgreSQL.
• Reduced build and deployment times from 18 minutes to 3 minutes.

Education
B.S. Computer Science, University of California, Berkeley
2014 - 2018
Graduated Cum Laude · Distributed Systems concentration

Skills
TypeScript, React, Node.js, Python, PostgreSQL, AWS, Docker, Tailwind CSS, GraphQL, System Design

Languages
English (Native), Spanish (Conversational)`;

export const ImportWizard: React.FC<ImportWizardProps> = ({
  baseResume,
  onComplete,
  onCancel,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [rawText, setRawText] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressNote, setProgressNote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [parsedResume, setParsedResume] = useState<ResumeDocument>(baseResume);
  const [meta, setMeta] = useState<ParsedExtractionMeta | null>(null);
  const [templateFilter, setTemplateFilter] = useState<'all' | TemplateCategory>('all');
  const [templateQuery, setTemplateQuery] = useState('');
  const [templateVisible, setTemplateVisible] = useState(12);
  const [selectedFieldId, setSelectedFieldId] = useState<CareerFieldId | 'auto'>('auto');
  const [newSkill, setNewSkill] = useState('');
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const handleFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (!files.length) return;
    setErrorMsg(null);
    setIsProcessing(true);
    setProgressNote('Inspecting uploaded files locally…');
    try {
      const result = await parseUploadedFiles(files, baseResume, (msg) => setProgressNote(msg));
      if (result.meta.rawText) setRawText(result.meta.rawText);
      const detected = detectCareerFieldFromResume(result.resume);
      setParsedResume(result.resume);
      setSelectedFieldId(
        detected.confidence === 'detected' ? detected.field.id : 'computer-science'
      );
      setMeta(result.meta);
      setStep(2);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not read this file. Try pasting your text below.'
      );
    } finally {
      setIsProcessing(false);
      setProgressNote('');
    }
  };
  const handleParseText = async () => {
    setErrorMsg(null);
    if (!rawText.trim()) {
      setErrorMsg('Upload a file or paste any resume text, bio, or notes to continue.');
      return;
    }

    const { resume, detectedSignals } = parseResumeTextDeterministically(rawText, baseResume);
    const detected = detectCareerFieldFromResume(resume);
    const autoTpl = getTemplatesForField(detected.field.id, 1).templates[0];
    const enrichedResume =
      detected.confidence === 'detected' && autoTpl
        ? {
            ...resume,
            templateId: autoTpl.id,
            accentColor: autoTpl.defaultAccent,
            fontFamily: autoTpl.defaultFont,
            headerLayout: autoTpl.defaultHeaderLayout,
          }
        : resume;

    setParsedResume(enrichedResume);
    setSelectedFieldId(detected.field.id);
    setMeta({
      sourceKind: 'text',
      usedOcr: false,
      extractedImages: [],
      detectedSignals: [...detectedSignals, `Field: ${detected.field.label}`],
      rawText,
    });
    setStep(2);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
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
            const dataUrl = c.toDataURL('image/jpeg', 0.86);
            setParsedResume((prev) => ({
              ...prev,
              showPhoto: true,
              personal: { ...prev.personal, photoUrl: dataUrl },
            }));
          }
        };
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const moveSection = (index: number, dir: -1 | 1) => {
    const nextOrder = [...parsedResume.sectionOrder];
    const target = index + dir;
    if (target < 0 || target >= nextOrder.length) return;
    [nextOrder[index], nextOrder[target]] = [nextOrder[target], nextOrder[index]];
    setParsedResume({ ...parsedResume, sectionOrder: nextOrder });
  };

  const toggleSection = (key: ResumeSectionKey) => {
    const hidden = new Set(parsedResume.hiddenSections);
    if (hidden.has(key)) hidden.delete(key);
    else hidden.add(key);
    setParsedResume({ ...parsedResume, hiddenSections: Array.from(hidden) });
  };

  const filteredTemplates = RESUME_TEMPLATES.filter((t) => {
    if (templateFilter !== 'all' && t.category !== templateFilter) return false;
    const q = templateQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      t.name.toLowerCase().includes(q) ||
      t.recommendedFor.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q)
    );
  });
  const shownTemplates = filteredTemplates.slice(0, templateVisible);

  return (
    <div className="min-h-[calc(100vh-61px)] bg-[#FAFAFC] px-4 sm:px-6 py-6 sm:py-8">
      <div className="mx-auto max-w-[1360px] space-y-6">
        {/* Stepper Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-center">
          <div>
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-950"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Workspace</span>
            </button>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              Import &amp; Format Your Resume
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Upload a PDF, Word (.docx), screenshot/image, JSON, or paste raw text, reorganize
              sections, and pick your template.
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 rounded-xl bg-slate-200/70 p-1 text-xs font-semibold">
            {[
              { num: 1 as const, label: '1. Upload or Paste' },
              { num: 2 as const, label: '2. Reorganize' },
              { num: 3 as const, label: '3. Pick Template' },
            ].map((s) => (
              <button
                key={s.num}
                type="button"
                disabled={s.num > 1 && !meta && s.num !== step}
                onClick={() => {
                  if (s.num === 1 || meta) setStep(s.num);
                }}
                className={`cursor-pointer rounded-lg px-3 py-2 transition-colors whitespace-nowrap ${
                  step === s.num
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-950 disabled:opacity-40'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* STEP 1: UPLOAD OR PASTE ANYTHING */}
        {step === 1 && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Dropzone */}
            <div className="space-y-4 lg:col-span-5">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (e.dataTransfer.files?.length) {
                    void handleFiles(e.dataTransfer.files);
                  }
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`flex min-h-[320px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
                  isDragging
                    ? 'border-rose-500 bg-rose-50/60'
                    : 'border-slate-300 bg-white hover:border-slate-400'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.docx,.txt,.md,.json,.html,.htm,.rtf,.png,.jpg,.jpeg,.webp,image/*,application/pdf"
                  onChange={(e) => {
                    if (e.target.files?.length) void handleFiles(e.target.files);
                  }}
                  className="hidden"
                />

                {isProcessing ? (
                  <>
                    <Loader2 className="h-10 w-10 animate-spin text-rose-600" />
                    <h2 className="mt-4 text-base font-bold text-slate-950">
                      Recognizing document content…
                    </h2>
                    <p className="mt-1 text-xs text-slate-600">{progressNote}</p>
                  </>
                ) : (
                  <>
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-900">
                      <Upload className="h-6 w-6" />
                    </div>
                    <h2 className="mt-4 text-base font-bold text-slate-950">
                      Drop your resume, image, or document here
                    </h2>
                    <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-600">
                      Supports PDF, DOCX, PNG/JPG screenshots or headshots (local browser OCR),
                      TXT, Markdown, HTML, RTF, and JSON Resume. You can also drop a resume + photo
                      together.
                    </p>
                    <span className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2 text-xs font-bold text-white">
                      Choose Files
                    </span>
                  </>
                )}
              </div>

              {errorMsg && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
                  {errorMsg}
                </div>
              )}
            </div>

            {/* Raw Paste Text Box */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-7">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-950">
                    <FileText className="h-4 w-4 text-rose-600" />
                    <span>Or paste any resume text, LinkedIn bio, or notes</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <select
                      value={selectedFieldId}
                      onChange={(e) => setSelectedFieldId(e.target.value as CareerFieldId | 'auto')}
                      aria-label="Target career field"
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-slate-400 focus:outline-none"
                    >
                      <option value="auto">Auto-detect field</option>
                      {CAREER_FIELDS.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setRawText(SAMPLE_RAW_RESUME)}
                      className="cursor-pointer text-xs font-semibold text-rose-600 hover:text-rose-700"
                    >
                      Load Sample Text
                    </button>
                  </div>
                </div>

                <textarea
                  rows={12}
                  placeholder="Paste anything here: a full CV, profile summary, JSON, HTML, or career notes..."
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  className="mt-3 w-full rounded-xl border border-slate-200 p-3.5 text-xs leading-relaxed text-slate-800 focus:border-slate-400 focus:outline-none"
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <span className="text-xs text-slate-500">
                  Processed locally in your browser
                </span>
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => void handleParseText()}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60 whitespace-nowrap"
                >
                  {isProcessing && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Parse &amp; Reorganize</span>
                  {!isProcessing && <ArrowRight className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: REVIEW, RECOGNIZED IMAGES & REORGANIZE */}
        {step === 2 && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left: Parsed Details + Image Recognition */}
            <div className="space-y-6 lg:col-span-7">
              {meta && (
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="text-xs font-bold text-slate-950">
                    Detected Elements ({meta.sourceKind.toUpperCase()}
                    {meta.usedOcr ? ' · Offline OCR' : ''})
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600 break-words [overflow-wrap:anywhere]">
                    {meta.detectedSignals.length
                      ? meta.detectedSignals.join('  ·  ')
                      : 'Parsed into editable resume blocks'}
                  </p>
                </div>
              )}

              {/* Photo / Recognized Image Panel */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="h-4 w-4 text-rose-600" />
                    <h2 className="text-sm font-bold text-slate-950">
                      Recognized Photo / Portrait
                    </h2>
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={parsedResume.showPhoto}
                        onChange={(e) =>
                          setParsedResume({ ...parsedResume, showPhoto: e.target.checked })
                        }
                        className="rounded border-slate-300 text-rose-600"
                      />
                      <span>Include photo in resume</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="cursor-pointer rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      {parsedResume.personal.photoUrl ? 'Replace Photo' : 'Add Photo'}
                    </button>
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </div>
                </div>

                {parsedResume.personal.photoUrl ? (
                  <div className="flex flex-wrap items-center gap-4">
                    <img
                      src={parsedResume.personal.photoUrl}
                      alt="Recognized candidate portrait"
                      className="h-16 w-16 rounded-xl object-cover border border-slate-200"
                    />
                    {meta && meta.extractedImages.length > 1 && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500">Other detected images:</span>
                        {meta.extractedImages.map((imgUrl, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() =>
                              setParsedResume({
                                ...parsedResume,
                                showPhoto: true,
                                personal: { ...parsedResume.personal, photoUrl: imgUrl },
                              })
                            }
                            className={`h-11 w-11 cursor-pointer overflow-hidden rounded-lg border-2 ${
                              parsedResume.personal.photoUrl === imgUrl
                                ? 'border-rose-600'
                                : 'border-slate-200'
                            }`}
                          >
                            <img src={imgUrl} alt="" className="h-full w-full object-cover" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    No portrait image was embedded in this file. You can upload one above if your
                    target region uses photo resumes.
                  </p>
                )}
              </section>

              {/* Contact & Summary Quick Edit */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                <h2 className="text-sm font-bold text-slate-950">Parsed Contact &amp; Summary</h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600">Full Name</span>
                    <input
                      type="text"
                      value={parsedResume.personal.fullName}
                      onChange={(e) =>
                        setParsedResume({
                          ...parsedResume,
                          personal: { ...parsedResume.personal, fullName: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600">Headline / Role</span>
                    <input
                      type="text"
                      value={parsedResume.personal.jobTitle}
                      onChange={(e) =>
                        setParsedResume({
                          ...parsedResume,
                          personal: { ...parsedResume.personal, jobTitle: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600">Email</span>
                    <input
                      type="email"
                      value={parsedResume.personal.email}
                      onChange={(e) =>
                        setParsedResume({
                          ...parsedResume,
                          personal: { ...parsedResume.personal, email: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600">Phone</span>
                    <input
                      type="text"
                      value={parsedResume.personal.phone}
                      onChange={(e) =>
                        setParsedResume({
                          ...parsedResume,
                          personal: { ...parsedResume.personal, phone: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600">Location</span>
                    <input
                      type="text"
                      value={parsedResume.personal.location}
                      onChange={(e) =>
                        setParsedResume({
                          ...parsedResume,
                          personal: { ...parsedResume.personal, location: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600">Website / Portfolio</span>
                    <input
                      type="text"
                      value={parsedResume.personal.website}
                      onChange={(e) =>
                        setParsedResume({
                          ...parsedResume,
                          personal: { ...parsedResume.personal, website: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600">LinkedIn</span>
                    <input
                      type="text"
                      value={parsedResume.personal.linkedin}
                      onChange={(e) =>
                        setParsedResume({
                          ...parsedResume,
                          personal: { ...parsedResume.personal, linkedin: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600">GitHub</span>
                    <input
                      type="text"
                      value={parsedResume.personal.github || ''}
                      onChange={(e) =>
                        setParsedResume({
                          ...parsedResume,
                          personal: { ...parsedResume.personal, github: e.target.value },
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                  </label>
                </div>

                {/* Custom Links */}
                <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <Link2 className="h-3.5 w-3.5 text-rose-600" />
                      <span>Custom Links</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setParsedResume({
                          ...parsedResume,
                          personal: {
                            ...parsedResume.personal,
                            customLinks: [
                              ...(parsedResume.personal.customLinks || []),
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
                  {(parsedResume.personal.customLinks || []).map((link, lIdx) => (
                    <div key={link.id} className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Label (e.g. Behance)"
                        value={link.label}
                        onChange={(e) => {
                          const next = [...(parsedResume.personal.customLinks || [])];
                          next[lIdx] = { ...link, label: e.target.value };
                          setParsedResume({
                            ...parsedResume,
                            personal: { ...parsedResume.personal, customLinks: next },
                          });
                        }}
                        className="w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="URL or handle"
                        value={link.url}
                        onChange={(e) => {
                          const next = [...(parsedResume.personal.customLinks || [])];
                          next[lIdx] = { ...link, url: e.target.value };
                          setParsedResume({
                            ...parsedResume,
                            personal: { ...parsedResume.personal, customLinks: next },
                          });
                        }}
                        className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        aria-label="Remove custom link"
                        onClick={() =>
                          setParsedResume({
                            ...parsedResume,
                            personal: {
                              ...parsedResume.personal,
                              customLinks: (parsedResume.personal.customLinks || []).filter(
                                (x) => x.id !== link.id
                              ),
                            },
                          })
                        }
                        className="cursor-pointer p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <label className="block">
                  <span className="text-xs font-medium text-slate-600">Summary</span>
                  <textarea
                    rows={3}
                    value={parsedResume.summary}
                    onChange={(e) =>
                      setParsedResume({ ...parsedResume, summary: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 text-xs leading-relaxed"
                  />
                </label>
              </section>

              {/* Parsed Experience & Skills */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-950">
                    Parsed Experience ({parsedResume.experience.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      setParsedResume({
                        ...parsedResume,
                        experience: [
                          ...parsedResume.experience,
                          {
                            id: createUniqueId('exp'),
                            role: '',
                            company: '',
                            location: '',
                            startDate: '',
                            endDate: '',
                            highlights: '',
                          },
                        ],
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-rose-600"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Role</span>
                  </button>
                </div>

                {parsedResume.experience.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No dated roles detected yet. Add a role above or edit your summary.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {parsedResume.experience.map((exp, idx) => (
                      <div
                        key={exp.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
                            <input
                              type="text"
                              placeholder="Role"
                              value={exp.role}
                              onChange={(e) => {
                                const next = [...parsedResume.experience];
                                next[idx] = { ...exp, role: e.target.value };
                                setParsedResume({ ...parsedResume, experience: next });
                              }}
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                            />
                            <input
                              type="text"
                              placeholder="Company"
                              value={exp.company}
                              onChange={(e) => {
                                const next = [...parsedResume.experience];
                                next[idx] = { ...exp, company: e.target.value };
                                setParsedResume({ ...parsedResume, experience: next });
                              }}
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                            />
                            <input
                              type="text"
                              placeholder="Start Date (e.g. Jan 2021)"
                              value={exp.startDate}
                              onChange={(e) => {
                                const next = [...parsedResume.experience];
                                next[idx] = { ...exp, startDate: e.target.value };
                                setParsedResume({ ...parsedResume, experience: next });
                              }}
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                            />
                            <input
                              type="text"
                              placeholder="End Date (e.g. Present)"
                              value={exp.endDate}
                              onChange={(e) => {
                                const next = [...parsedResume.experience];
                                next[idx] = { ...exp, endDate: e.target.value };
                                setParsedResume({ ...parsedResume, experience: next });
                              }}
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setParsedResume({
                                ...parsedResume,
                                experience: parsedResume.experience.filter((x) => x.id !== exp.id),
                              })
                            }
                            aria-label="Remove role"
                            className="cursor-pointer p-1 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={exp.highlights}
                          onChange={(e) => {
                            const next = [...parsedResume.experience];
                            next[idx] = { ...exp, highlights: e.target.value };
                            setParsedResume({ ...parsedResume, experience: next });
                          }}
                          className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-2">
                  <div className="text-xs font-bold text-slate-950">
                    Skills ({parsedResume.skills.length})
                  </div>
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      placeholder="Add skill…"
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newSkill.trim()) {
                          e.preventDefault();
                          setParsedResume({
                            ...parsedResume,
                            skills: [...parsedResume.skills, newSkill.trim()],
                          });
                          setNewSkill('');
                        }
                      }}
                      className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newSkill.trim()) return;
                        setParsedResume({
                          ...parsedResume,
                          skills: [...parsedResume.skills, newSkill.trim()],
                        });
                        setNewSkill('');
                      }}
                      className="cursor-pointer rounded-lg bg-slate-950 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Add
                    </button>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {parsedResume.skills.map((sk, idx) => (
                      <span
                        key={`${sk}-${idx}`}
                        className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-800"
                      >
                        {sk}
                        <button
                          type="button"
                          onClick={() =>
                            setParsedResume({
                              ...parsedResume,
                              skills: parsedResume.skills.filter((_, i) => i !== idx),
                            })
                          }
                          className="cursor-pointer text-slate-400 hover:text-rose-600"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </section>
            </div>

            {/* Right: Reorganize Section Order */}
            <div className="space-y-6 lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                <div>
                  <h2 className="text-base font-extrabold text-slate-950">Reorganize Sections</h2>
                  <p className="mt-1 text-xs text-slate-600">
                    Reorder or toggle sections before picking your final template layout.
                  </p>
                </div>

                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {parsedResume.sectionOrder.map((key, idx) => {
                    const isHidden = parsedResume.hiddenSections.includes(key);
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between px-4 py-3 text-xs"
                      >
                        <span
                          className={`font-semibold ${
                            isHidden ? 'text-slate-400 line-through' : 'text-slate-900'
                          }`}
                        >
                          {idx + 1}. {SECTION_LABELS[key]}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => moveSection(idx, -1)}
                            disabled={idx === 0}
                            className="cursor-pointer rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveSection(idx, 1)}
                            disabled={idx === parsedResume.sectionOrder.length - 1}
                            className="cursor-pointer rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleSection(key)}
                            className="cursor-pointer rounded p-1.5 text-slate-500 hover:bg-slate-100"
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

                <div className="flex items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Re-upload / Edit Raw
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-rose-700"
                  >
                    <span>Next: Pick a Template</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: PICK YOUR TEMPLATE (RENDERED LIVE WITH YOUR PARSED DATA!) */}
        {step === 3 && (() => {
          const activeFieldId: CareerFieldId =
            selectedFieldId === 'auto'
              ? detectCareerFieldFromResume(parsedResume).field.id
              : selectedFieldId;
          const { field: recField, templates: recTemplates } = getTemplatesForField(
            activeFieldId,
            4
          );

          return (
          <div className="space-y-6">
            {/* Field-Based Recommendations */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-950">
                    Recommended Templates for {recField.label}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-600">{recField.rationale}</p>
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <span>Your field:</span>
                  <select
                    value={activeFieldId}
                    onChange={(e) => setSelectedFieldId(e.target.value as CareerFieldId)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-slate-400 focus:outline-none"
                  >
                    {CAREER_FIELDS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {recTemplates.map((tpl) => {
                  const selected = parsedResume.templateId === tpl.id;
                  return (
                    <button
                      key={`rec-${tpl.id}`}
                      type="button"
                      onClick={() =>
                        setParsedResume({
                          ...parsedResume,
                          templateId: tpl.id,
                          accentColor: tpl.defaultAccent,
                          fontFamily: tpl.defaultFont,
                          headerLayout: tpl.defaultHeaderLayout,
                        })
                      }
                      className={`cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
                        selected
                          ? 'border-rose-600 bg-rose-50/50 ring-1 ring-rose-600'
                          : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-950">{tpl.name}</span>
                        <span className="text-[11px] font-semibold capitalize text-rose-600">
                          Top Pick
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-600 line-clamp-2">
                        {tpl.recommendedFor} · {tpl.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Controls Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
                {(
                  [
                    { id: 'all', label: 'All Styles' },
                    { id: 'modern', label: 'Modern' },
                    { id: 'simple', label: 'Simple' },
                    { id: 'creative', label: 'Creative' },
                    { id: 'executive', label: 'Executive' },
                    { id: 'academic', label: 'Academic' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setTemplateFilter(tab.id);
                      setTemplateVisible(12);
                    }}
                    className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      templateFilter === tab.id
                        ? 'bg-white text-slate-950 shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative min-w-[210px] flex-1 max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={templateQuery}
                  onChange={(e) => {
                    setTemplateQuery(e.target.value);
                    setTemplateVisible(12);
                  }}
                  placeholder={`Search ${RESUME_TEMPLATES.length} templates…`}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs focus:border-slate-400 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Accent:</span>
                {ACCENT_SWATCHES.slice(0, 6).map((sw) => (
                  <button
                    key={sw.hex}
                    type="button"
                    title={sw.name}
                    onClick={() => setParsedResume({ ...parsedResume, accentColor: sw.hex })}
                    className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-2 ${
                      parsedResume.accentColor === sw.hex
                        ? 'scale-110 border-slate-950'
                        : 'border-white'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  >
                    {parsedResume.accentColor === sw.hex && (
                      <Check className="h-3 w-3 text-white" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* Template Grid using LIVE parsed content */}
              <div className="space-y-4 lg:col-span-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {shownTemplates.map((tpl) => {
                    const selected = parsedResume.templateId === tpl.id;
                    const cardResume: ResumeDocument = {
                      ...parsedResume,
                      templateId: tpl.id,
                      fontFamily: tpl.defaultFont,
                      headerLayout: tpl.defaultHeaderLayout,
                    };
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() =>
                          setParsedResume({
                            ...parsedResume,
                            templateId: tpl.id,
                            accentColor: tpl.defaultAccent,
                            fontFamily: tpl.defaultFont,
                            headerLayout: tpl.defaultHeaderLayout,
                          })
                        }
                        className={`flex cursor-pointer flex-col rounded-2xl border p-3.5 text-left transition-colors ${
                          selected
                            ? 'border-rose-600 bg-rose-50/40 ring-1 ring-rose-600'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex justify-center overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100 p-2.5">
                          <ScaledSheetFrame
                            maxScale={0.25}
                            maxHeight={245}
                            paperSize={cardResume.paperSize}
                            className="rounded shadow-sm"
                          >
                            {(effectiveScale) => (
                              <ResumeSheet resume={cardResume} scale={effectiveScale} />
                            )}
                          </ScaledSheetFrame>
                        </div>
                        <div className="mt-3 flex items-center justify-between">
                          <span className="text-sm font-bold text-slate-950">{tpl.name}</span>
                          <span className="text-xs capitalize text-slate-500">{tpl.category}</span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">
                          {tpl.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
                {filteredTemplates.length > shownTemplates.length && (
                  <button
                    type="button"
                    onClick={() => setTemplateVisible((prev) => prev + 12)}
                    className="w-full cursor-pointer rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
                  >
                    Load More Templates ({filteredTemplates.length - shownTemplates.length} remaining)
                  </button>
                )}
              </div>

              {/* Large Selected Template Live Result */}
              <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-200/60 p-3 sm:p-6 lg:col-span-6">
                <div className="mb-4 flex w-full flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-extrabold text-slate-950">
                      Your Formatted Resume
                    </div>
                    <div className="text-xs text-slate-600">
                      Template:{' '}
                      {RESUME_TEMPLATES.find((t) => t.id === parsedResume.templateId)?.name}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isExportingPdf}
                      onClick={() => {
                        setIsExportingPdf(true);
                        void downloadResumePdf(parsedResume).finally(() =>
                          setIsExportingPdf(false)
                        );
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
                    >
                      {isExportingPdf ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      <span>{isExportingPdf ? 'Generating…' : 'Download PDF'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onComplete(parsedResume)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
                    >
                      <span>Open in Studio</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <ScaledSheetFrame maxScale={0.68} paperSize={parsedResume.paperSize}>
                  {(effectiveScale) => (
                    <ResumeSheet resume={parsedResume} printable scale={effectiveScale} />
                  )}
                </ScaledSheetFrame>
              </div>
            </div>
          </div>
          );
        })()}
      </div>
    </div>
  );
};
