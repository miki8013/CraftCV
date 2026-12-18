import React, { useMemo, useState } from 'react';
import { Check, Download, Eye, PenLine, RefreshCw, Search, Trash2 } from 'lucide-react';
import { ACCENT_SWATCHES, RESUME_FONTS, RESUME_TEMPLATES } from '../data/templates';
import {
  buildClearedCoverLetterFields,
  generateSmartCoverLetterFromResume,
  syncCoverLetterToResumeSmart,
} from '../lib/coverLetterDrafting';
import { resolveSyncedCoverLetter } from '../lib/documentSanitizers';
import { downloadCoverLetterPdf } from '../lib/pdfExport';
import type { CoverLetterDocument, ResumeDocument } from '../types/craftcv';
import { CoverLetterSheet } from './CoverLetterSheet';
import { ScaledSheetFrame } from './ScaledSheetFrame';

interface CoverLetterBuilderProps {
  letter: CoverLetterDocument;
  resumes: ResumeDocument[];
  onChange: (updated: CoverLetterDocument) => void;
  onSelectResume?: (resumeId: string) => void;
}

export const CoverLetterBuilder: React.FC<CoverLetterBuilderProps> = ({
  letter,
  resumes,
  onChange,
  onSelectResume,
}) => {
  const [activeTab, setActiveTab] = useState<'content' | 'design' | 'templates'>('content');
  const [zoom, setZoom] = useState(0.76);
  const [mobilePane, setMobilePane] = useState<'edit' | 'preview'>('edit');
  const [tplSearch, setTplSearch] = useState('');
  const [exportError, setExportError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const { linkedResume, effectiveLetter } = resolveSyncedCoverLetter(letter, resumes);
  const syncProfile = effectiveLetter.syncProfile ?? letter.syncWithResume;

  const updateSenderField = (
    field:
      | 'senderName'
      | 'senderTitle'
      | 'senderEmail'
      | 'senderPhone'
      | 'senderLocation'
      | 'senderWebsite'
      | 'senderLinkedin',
    value: string
  ) => {
    onChange({
      ...letter,
      syncProfile: false,
      senderName: effectiveLetter.senderName,
      senderTitle: effectiveLetter.senderTitle,
      senderEmail: effectiveLetter.senderEmail,
      senderPhone: effectiveLetter.senderPhone,
      senderLocation: effectiveLetter.senderLocation,
      senderWebsite: effectiveLetter.senderWebsite || '',
      senderLinkedin: effectiveLetter.senderLinkedin || '',
      [field]: value,
    });
  };

  const updateDesignField = (patch: Partial<CoverLetterDocument>) => {
    onChange({
      ...letter,
      syncWithResume: false,
      syncProfile,
      senderName: effectiveLetter.senderName,
      senderTitle: effectiveLetter.senderTitle,
      senderEmail: effectiveLetter.senderEmail,
      senderPhone: effectiveLetter.senderPhone,
      senderLocation: effectiveLetter.senderLocation,
      senderWebsite: effectiveLetter.senderWebsite || '',
      senderLinkedin: effectiveLetter.senderLinkedin || '',
      templateId: effectiveLetter.templateId,
      accentColor: effectiveLetter.accentColor,
      fontFamily: effectiveLetter.fontFamily,
      paperSize: effectiveLetter.paperSize,
      headerLayout: effectiveLetter.headerLayout || 'left',
      showPhoto: effectiveLetter.showPhoto ?? false,
      senderPhotoUrl: effectiveLetter.senderPhotoUrl || '',
      ...patch,
    });
  };

  const handleDraftFromResume = () => {
    if (!linkedResume) return;
    const draft = generateSmartCoverLetterFromResume(linkedResume, {
      companyName: letter.companyName,
      recipientName: letter.recipientName,
      recipientTitle: letter.recipientTitle,
      companyAddress: letter.companyAddress,
      date: letter.date,
    });
    onChange({
      ...letter,
      ...draft,
    });
    setStatusMessage(`Draft updated from ${linkedResume.title}.`);
  };

  const handleClearLetter = () => {
    onChange({
      ...letter,
      syncProfile,
      senderName: effectiveLetter.senderName,
      senderTitle: effectiveLetter.senderTitle,
      senderEmail: effectiveLetter.senderEmail,
      senderPhone: effectiveLetter.senderPhone,
      senderLocation: effectiveLetter.senderLocation,
      senderWebsite: effectiveLetter.senderWebsite || '',
      senderLinkedin: effectiveLetter.senderLinkedin || '',
      ...buildClearedCoverLetterFields(),
    });
    setStatusMessage('Cleared recipient and letter text. Only your synced header remains.');
  };

  const handleClearAllLetterData = () => {
    onChange({
      ...letter,
      syncWithResume: false,
      syncProfile: false,
      senderName: '',
      senderTitle: '',
      senderEmail: '',
      senderPhone: '',
      senderLocation: '',
      senderWebsite: '',
      senderLinkedin: '',
      senderPhotoUrl: '',
      showPhoto: false,
      ...buildClearedCoverLetterFields(),
    });
    setStatusMessage('Cleared all cover letter data. You now have a blank slate.');
  };

  const filteredTemplates = useMemo(() => {
    const q = tplSearch.trim().toLowerCase();
    if (!q) return RESUME_TEMPLATES.slice(0, 24);
    return RESUME_TEMPLATES.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.recommendedFor.toLowerCase().includes(q)
    ).slice(0, 30);
  }, [tplSearch]);

  return (
    <div className="min-h-[calc(100vh-61px)] bg-[#F3F4F6] overflow-x-hidden">
      {/* Studio Toolbar */}
      <div className="border-b border-slate-200 bg-white px-4 sm:px-6 py-3">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <div className="flex w-full sm:w-auto min-w-0 flex-wrap items-center gap-3">
            <input
              type="text"
              value={letter.title}
              onChange={(e) => onChange({ ...letter, title: e.target.value })}
              aria-label="Cover letter title"
              className="w-full sm:w-72 min-w-0 truncate rounded-lg border border-transparent bg-slate-100/80 px-3 py-1.5 text-sm font-bold text-slate-950 focus:border-slate-300 focus:bg-white focus:outline-none"
            />
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
              <input
                type="checkbox"
                checked={letter.syncWithResume && syncProfile}
                onChange={(e) => {
                  const checked = e.target.checked;
                  const next = {
                    ...letter,
                    syncWithResume: checked,
                    syncProfile: checked,
                  };
                  onChange(
                    checked && linkedResume ? syncCoverLetterToResumeSmart(next, linkedResume) : next
                  );
                }}
                className="rounded border-slate-300 text-rose-600 focus:ring-rose-600"
              />
              <RefreshCw className="h-3.5 w-3.5 text-slate-400" />
              <span>Sync with resume</span>
            </label>
          </div>

          <div className="flex w-full sm:w-auto flex-wrap items-center justify-between sm:justify-end gap-2 sm:gap-3">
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
                  className={`cursor-pointer rounded-md px-2.5 py-1 font-mono-tabular ${
                    Math.abs(zoom - z.value) < 0.02
                      ? 'bg-white text-slate-950 shadow-sm'
                      : 'text-slate-600'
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
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 ${
                  mobilePane === 'edit' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
                }`}
              >
                <PenLine className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => setMobilePane('preview')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 ${
                  mobilePane === 'preview' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Preview</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setExportError(null);
                try {
                  downloadCoverLetterPdf(effectiveLetter);
                } catch (err) {
                  setExportError(err instanceof Error ? err.message : 'Unable to generate PDF.');
                }
              }}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-rose-600 px-3.5 sm:px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download PDF</span>
            </button>
          </div>
        </div>
      </div>

      {exportError && (
        <div className="border-b border-rose-200 bg-rose-50 px-4 sm:px-6 py-2 text-xs text-rose-800 text-center">
          {exportError}
        </div>
      )}

      {/* Main Split Workspace matching ResumeBuilder */}
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-6 p-3 sm:p-6 lg:grid-cols-12">
        <div
          className={`flex-col min-w-0 rounded-2xl border border-slate-200 bg-white lg:col-span-5 ${
            mobilePane === 'edit' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Panel Mode Tabs */}
          <div className="grid grid-cols-3 border-b border-slate-200 p-1.5 bg-slate-50 rounded-t-2xl gap-1">
            {(
              [
                { id: 'content', label: 'Content' },
                { id: 'design', label: 'Design' },
                { id: 'templates', label: 'Templates' },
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
            <div className="mx-4 sm:mx-5 mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              {statusMessage}
            </div>
          )}

          <div className="lg:max-h-[calc(100vh-200px)] lg:overflow-y-auto p-4 sm:p-5 space-y-6">
            {activeTab === 'content' && (
              <>
                {/* Top Quick Actions */}
                <section className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">Resume Sync</span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleDraftFromResume}
                        className="cursor-pointer rounded-lg bg-slate-950 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-600"
                      >
                        Draft from Resume
                      </button>
                      <button
                        type="button"
                        onClick={handleClearLetter}
                        title="Remove recipient and body copy while keeping your synced header"
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Clear Letter</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleClearAllLetterData}
                        title="Clear all fields including sender contact details for a completely blank letter"
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-rose-50/50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:border-rose-300 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3 w-3 text-rose-600" />
                        <span>Clear All Data</span>
                      </button>
                    </div>
                  </div>

                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">Synced Resume</span>
                    <select
                      value={effectiveLetter.linkedResumeId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        const target = resumes.find((r) => r.id === nextId);
                        const baseUpdated: CoverLetterDocument = {
                          ...letter,
                          linkedResumeId: nextId,
                          syncWithResume: true,
                          syncProfile: true,
                        };
                        onChange(
                          target ? syncCoverLetterToResumeSmart(baseUpdated, target) : baseUpdated
                        );
                        onSelectResume?.(nextId);
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                    >
                      {resumes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-0.5 text-xs">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={letter.syncWithResume}
                        onChange={(e) =>
                          onChange({ ...letter, syncWithResume: e.target.checked })
                        }
                        className="rounded border-slate-300 text-rose-600 focus:ring-rose-600"
                      />
                      <span>Sync style &amp; layout</span>
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={syncProfile}
                        onChange={(e) => onChange({ ...letter, syncProfile: e.target.checked })}
                        className="rounded border-slate-300 text-rose-600 focus:ring-rose-600"
                      />
                      <span>Sync sender profile</span>
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={Boolean(effectiveLetter.showPhoto)}
                        onChange={(e) =>
                          updateDesignField({ showPhoto: e.target.checked })
                        }
                        className="rounded border-slate-300 text-rose-600 focus:ring-rose-600"
                      />
                      <span>Show photo</span>
                    </label>
                  </div>

                  {linkedResume && (letter.syncWithResume || syncProfile) && (
                    <p className="text-[11px] text-slate-500">
                      Pulling live from{' '}
                      <span className="font-semibold text-slate-700">{linkedResume.title}</span>.
                    </p>
                  )}
                </section>

                {/* Sender Details */}
                <section className="space-y-3">
                  <h2 className="text-sm font-bold text-slate-950">Sender Details</h2>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">Your Name</span>
                      <input
                        type="text"
                        value={effectiveLetter.senderName}
                        onChange={(e) => updateSenderField('senderName', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">Your Title</span>
                      <input
                        type="text"
                        value={effectiveLetter.senderTitle}
                        onChange={(e) => updateSenderField('senderTitle', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">Your Email</span>
                      <input
                        type="email"
                        value={effectiveLetter.senderEmail}
                        onChange={(e) => updateSenderField('senderEmail', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">Your Phone</span>
                      <input
                        type="text"
                        value={effectiveLetter.senderPhone}
                        onChange={(e) => updateSenderField('senderPhone', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">Your Location</span>
                      <input
                        type="text"
                        value={effectiveLetter.senderLocation}
                        onChange={(e) => updateSenderField('senderLocation', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">Website / Portfolio</span>
                      <input
                        type="text"
                        value={effectiveLetter.senderWebsite || ''}
                        onChange={(e) => updateSenderField('senderWebsite', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      />
                    </label>
                    <label className="block sm:col-span-2">
                      <span className="text-xs font-medium text-slate-600">LinkedIn</span>
                      <input
                        type="text"
                        value={effectiveLetter.senderLinkedin || ''}
                        onChange={(e) => updateSenderField('senderLinkedin', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      />
                    </label>
                  </div>
                </section>

                <hr className="border-slate-200" />

                {/* Recipient & Company */}
                <section className="space-y-3">
                  <h2 className="text-sm font-bold text-slate-950">Recipient &amp; Company</h2>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">Recipient Name</span>
                      <input
                        type="text"
                        placeholder="Optional (e.g. Hiring Team)"
                        value={letter.recipientName}
                        onChange={(e) => onChange({ ...letter, recipientName: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">Recipient Title</span>
                      <input
                        type="text"
                        placeholder="Optional (e.g. Engineering Manager)"
                        value={letter.recipientTitle}
                        onChange={(e) => onChange({ ...letter, recipientTitle: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">Company Name</span>
                      <input
                        type="text"
                        placeholder="Target company"
                        value={letter.companyName}
                        onChange={(e) => onChange({ ...letter, companyName: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">Company Address</span>
                      <input
                        type="text"
                        placeholder="Optional city or address"
                        value={letter.companyAddress}
                        onChange={(e) => onChange({ ...letter, companyAddress: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      />
                    </label>
                    <label className="block sm:col-span-2">
                      <span className="text-xs font-medium text-slate-600">
                        Subject / Target Role
                      </span>
                      <input
                        type="text"
                        placeholder="Leave blank to omit subject box"
                        value={letter.subject}
                        onChange={(e) => onChange({ ...letter, subject: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">Date</span>
                      <input
                        type="text"
                        value={letter.date}
                        onChange={(e) => onChange({ ...letter, date: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-slate-600">Salutation</span>
                      <input
                        type="text"
                        placeholder="Dear Hiring Manager,"
                        value={letter.salutation}
                        onChange={(e) => onChange({ ...letter, salutation: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                      />
                    </label>
                  </div>
                </section>

                <hr className="border-slate-200" />

                {/* Letter Body */}
                <section className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-slate-950">Letter Body</h2>
                    <button
                      type="button"
                      onClick={handleDraftFromResume}
                      className="cursor-pointer text-xs font-semibold text-rose-600 hover:text-rose-700"
                    >
                      Tailor from Resume
                    </button>
                  </div>

                  <textarea
                    rows={10}
                    placeholder="Write your cover letter paragraphs or click Draft from Resume above..."
                    value={letter.body}
                    onChange={(e) => onChange({ ...letter, body: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-3 text-sm leading-relaxed text-slate-800 focus:border-slate-400 focus:outline-none"
                  />

                  <label className="block">
                    <span className="text-xs font-medium text-slate-600">Closing</span>
                    <input
                      type="text"
                      placeholder="Sincerely,"
                      value={letter.closing}
                      onChange={(e) => onChange({ ...letter, closing: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                  </label>
                </section>
              </>
            )}

            {activeTab === 'design' && (
              <div className="space-y-6">
                <p className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                  Editing controls below customizes this cover letter directly. Re-enable{' '}
                  <span className="font-semibold text-slate-800">Sync style &amp; layout</span>{' '}
                  in Content anytime to mirror your active resume again.
                </p>

                <div>
                  <h3 className="text-sm font-bold text-slate-950">Accent Color</h3>
                  <div className="mt-3 flex flex-wrap items-center gap-2.5">
                    {ACCENT_SWATCHES.map((swatch) => (
                      <button
                        key={swatch.hex}
                        type="button"
                        title={swatch.name}
                        onClick={() => updateDesignField({ accentColor: swatch.hex })}
                        className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 transition-transform ${
                          effectiveLetter.accentColor === swatch.hex
                            ? 'scale-110 border-slate-950'
                            : 'border-white shadow-sm'
                        }`}
                        style={{ backgroundColor: swatch.hex }}
                      >
                        {effectiveLetter.accentColor === swatch.hex && (
                          <Check className="h-4 w-4 text-white" />
                        )}
                      </button>
                    ))}
                    <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600">
                      <span>Custom</span>
                      <input
                        type="color"
                        value={effectiveLetter.accentColor}
                        onChange={(e) => updateDesignField({ accentColor: e.target.value })}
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
                        onClick={() => updateDesignField({ fontFamily: f.id })}
                        className={`cursor-pointer rounded-xl border p-3 text-left transition-colors ${
                          effectiveLetter.fontFamily === f.id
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

                <div>
                  <h3 className="text-sm font-bold text-slate-950">Paper Format</h3>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'a4', label: 'A4 (210 × 297 mm)' },
                        { id: 'letter', label: 'US Letter (8.5 × 11 in)' },
                      ] as const
                    ).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => updateDesignField({ paperSize: p.id })}
                        className={`cursor-pointer rounded-lg border px-3 py-2 text-left text-xs font-semibold ${
                          effectiveLetter.paperSize === p.id
                            ? 'border-slate-950 bg-slate-950 text-white'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-950">Header Alignment</h3>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {(['left', 'centered', 'split'] as const).map((layout) => (
                      <button
                        key={layout}
                        type="button"
                        onClick={() => updateDesignField({ headerLayout: layout })}
                        className={`cursor-pointer rounded-lg border py-2 text-xs font-semibold capitalize ${
                          (effectiveLetter.headerLayout || 'left') === layout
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

            {activeTab === 'templates' && (
              <div className="space-y-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={tplSearch}
                    onChange={(e) => setTplSearch(e.target.value)}
                    placeholder="Search template styles..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {filteredTemplates.map((tpl) => {
                    const selected = effectiveLetter.templateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() =>
                          updateDesignField({
                            templateId: tpl.id,
                            accentColor: tpl.defaultAccent,
                            fontFamily: tpl.defaultFont,
                            headerLayout: tpl.defaultHeaderLayout,
                          })
                        }
                        className={`cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
                          selected
                            ? 'border-slate-950 bg-slate-50'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-950">{tpl.name}</span>
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-white shadow-xs shrink-0"
                            style={{ backgroundColor: tpl.defaultAccent }}
                          />
                        </div>
                        <p className="mt-1 text-[11px] text-slate-500">{tpl.recommendedFor}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Live Scaled Preview Panel */}
        <div
          className={`flex-col items-center min-w-0 rounded-2xl border border-slate-200/80 bg-slate-200/60 p-3 sm:p-6 lg:col-span-7 ${
            mobilePane === 'preview' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <ScaledSheetFrame maxScale={zoom} paperSize={effectiveLetter.paperSize}>
            {(effectiveScale) => (
              <CoverLetterSheet letter={effectiveLetter} printable scale={effectiveScale} />
            )}
          </ScaledSheetFrame>
        </div>
      </div>
    </div>
  );
};
