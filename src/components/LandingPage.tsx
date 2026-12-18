import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Download,
  FileText,
  Layers,
  ShieldCheck,
  Star,
  Upload,
} from 'lucide-react';
import {
  AVATAR_DANIEL,
  AVATAR_MAYA,
  AVATAR_SOPHIA,
  HERO_WORKSPACE_IMAGE,
  RESUME_TEMPLATES,
  createDefaultResume,
} from '../data/templates';
import type { AppView, TemplateCategory } from '../types/flowcv';
import craftcvIcon from '../assets/images/craftcv_app_icon_1797575481611.jpg';
import { ResumeSheet } from './ResumeSheet';
import { ScaledSheetFrame } from './ScaledSheetFrame';

interface LandingPageProps {
  onStartBuilding: (templateId?: string) => void;
  onNavigate: (view: AppView) => void;
  onOpenImport: () => void;
}

const FAQS = [
  {
    q: 'Is CraftCV really free?',
    a: 'Yes. Your resumes and matching cover letters are free forever, with full access to every template, font, color palette, and unlimited watermark-free PDF downloads. No credit card is required.',
  },
  {
    q: 'Are there any watermarks or download paywalls?',
    a: 'Never. CraftCV lets you download crisp, print-ready PDFs as many times as you need for free.',
  },
  {
    q: 'Are CraftCV resumes ATS-friendly?',
    a: 'Yes. Every export generates selectable vector text with clear heading structure so Applicant Tracking Systems parse your roles, dates, and skills cleanly. For strict corporate ATS portals, we recommend single-column layouts like Minimalist, Executive, or Compact Pro.',
  },
  {
    q: 'Can I import an existing resume?',
    a: 'Yes. Upload a PDF, Word (.docx) file, image, or paste text from any existing document and our importer structures your work experience, education, and skills directly into editable CraftCV blocks in seconds.',
  },
  {
    q: 'How is my personal data protected?',
    a: 'CraftCV follows strict privacy-first standards: zero third-party ad trackers, no selling candidate profiles to recruiters, and local browser storage.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartBuilding,
  onNavigate,
  onOpenImport,
}) => {
  const [heroTemplateId, setHeroTemplateId] = useState<string>('atlantic');
  const [templateFilter, setTemplateFilter] = useState<'all' | TemplateCategory>('all');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [miniAccent, setMiniAccent] = useState<string>('#E11D48');

  const sampleResume = createDefaultResume();
  const heroResume = {
    ...sampleResume,
    templateId: heroTemplateId,
    accentColor:
      RESUME_TEMPLATES.find((t) => t.id === heroTemplateId)?.defaultAccent || '#0F172A',
  };

  const filteredTemplates =
    templateFilter === 'all'
      ? RESUME_TEMPLATES
      : RESUME_TEMPLATES.filter((t) => t.category === templateFilter);

  return (
    <main className="bg-[#FAFAFC]">
      {/* 1. HERO SECTION */}
      <section className="mx-auto max-w-[1360px] px-4 sm:px-6 pt-8 pb-12 sm:pt-12 sm:pb-16 lg:pt-16 lg:pb-24">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:gap-12 lg:grid-cols-12">
          {/* Left Column: Core Proposition */}
          <div className="flex flex-col justify-center lg:col-span-6">
            <h1 className="text-[clamp(2.1rem,4.2vw,3.85rem)] font-extrabold leading-[1.08] tracking-tight text-slate-950 text-balance">
              Build a job-winning resume for free.
            </h1>
            <p className="mt-4 sm:mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Create clean resumes and matching cover letters in one browser workspace. Download
              unlimited print-ready PDFs with zero hidden paywalls.
            </p>

            <div className="mt-7 sm:mt-8 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => onStartBuilding(heroTemplateId)}
                className="inline-flex justify-center cursor-pointer items-center gap-2.5 rounded-xl bg-rose-600 px-6 py-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-rose-700 whitespace-nowrap shrink-0"
              >
                <span>Create Your Resume</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onOpenImport}
                className="inline-flex justify-center cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-300 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Upload className="h-4 w-4 text-slate-500" />
                <span>Import Existing Resume</span>
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
              <span>No sign-up required</span>
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="cursor-pointer font-semibold text-slate-700 underline decoration-slate-300 underline-offset-4 hover:text-rose-600"
              >
                Open your saved browser documents
              </button>
            </div>

            {/* Editorial Workspace Photo Strip */}
            <div className="mt-8 sm:mt-10 overflow-hidden rounded-2xl border border-slate-200/90 bg-white">
              <div className="grid grid-cols-12 items-center">
                <div className="col-span-5 h-28 sm:h-32 overflow-hidden bg-slate-100">
                  <img
                    src={HERO_WORKSPACE_IMAGE}
                    alt="Printed minimalist resume on sunlit oak desk"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="col-span-7 p-4 sm:p-5">
                  <div className="flex items-center gap-1 text-amber-500">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-current" />
                    ))}
                    <span className="ml-1.5 text-xs font-bold text-slate-900 font-mono-tabular">
                      4.9 / 5
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    Trusted by 3.2M+ job seekers worldwide across tech, design, finance, and
                    academia.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Live Interactive Template Switcher Preview */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-100/70 p-4 sm:p-7 lg:col-span-6">
            <div className="mb-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5">
              <span className="text-xs font-semibold text-slate-600">
                Live Preview
              </span>
              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-white p-1 border border-slate-200/80">
                {['atlantic', 'creative-rose', 'minimalist', 'executive'].map((tid) => {
                  const tpl = RESUME_TEMPLATES.find((t) => t.id === tid)!;
                  const active = heroTemplateId === tid;
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => setHeroTemplateId(tid)}
                      className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-slate-950 text-white'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
                      }`}
                    >
                      {tpl.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-center overflow-hidden rounded-xl border border-slate-200/80 bg-slate-200/50 p-3 sm:p-4">
              <ScaledSheetFrame maxScale={0.56} paperSize={heroResume.paperSize} maxHeight={540}>
                {(effectiveScale) => (
                  <div className="overflow-hidden rounded shadow-sm">
                    <ResumeSheet resume={heroResume} scale={effectiveScale} />
                  </div>
                )}
              </ScaledSheetFrame>
            </div>
          </div>
        </div>

        {/* 2. QUANTIFIED PROOF STRIP */}
        <div className="mt-10 sm:mt-14 grid grid-cols-2 gap-6 border-y border-slate-200 py-6 sm:py-7 md:grid-cols-4">
          <div>
            <div className="text-xl sm:text-2xl font-extrabold text-slate-950 font-mono-tabular">3.2M+</div>
            <p className="mt-1 text-xs text-slate-600">Resumes exported in A4 &amp; US Letter</p>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-extrabold text-slate-950 font-mono-tabular">4.9 / 5</div>
            <p className="mt-1 text-xs text-slate-600">Verified rating across 14,200+ reviews</p>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-extrabold text-slate-950 font-mono-tabular">$0</div>
            <p className="mt-1 text-xs text-slate-600">Unlimited templates &amp; PDF exports</p>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-extrabold text-slate-950 font-mono-tabular">100%</div>
            <p className="mt-1 text-xs text-slate-600">Private local browser storage</p>
          </div>
        </div>
      </section>

      {/* 3. TEMPLATE GALLERY SHOWCASE */}
      <section id="templates" className="border-b border-slate-200 bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl text-balance">
                Templates built for readability and ATS parsing
              </h2>
              <p className="mt-3 max-w-2xl text-base text-slate-600">
                Switch layouts at any time without retyping a single word. Customize colors, fonts,
                and spacing on the fly.
              </p>
            </div>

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
                  onClick={() => setTemplateFilter(tab.id)}
                  className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    templateFilter === tab.id
                      ? 'bg-white text-slate-950 shadow-sm'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {filteredTemplates.slice(0, 8).map((tpl) => {
              const previewResume = {
                ...sampleResume,
                templateId: tpl.id,
                accentColor: tpl.defaultAccent,
                fontFamily: tpl.defaultFont,
                headerLayout: tpl.defaultHeaderLayout,
              };
              return (
                <article
                  key={tpl.id}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-[#FAFAFC] p-4 transition-colors hover:border-slate-300"
                >
                  <div>
                    <div className="relative flex justify-center overflow-hidden rounded-xl border border-slate-200/80 bg-slate-200/50 p-3">
                      <ScaledSheetFrame
                        maxScale={0.32}
                        maxHeight={320}
                        paperSize={previewResume.paperSize}
                        className="rounded shadow-sm"
                      >
                        {(effectiveScale) => (
                          <ResumeSheet resume={previewResume} scale={effectiveScale} />
                        )}
                      </ScaledSheetFrame>
                      <div className="absolute inset-x-3 bottom-3 flex justify-center opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => onStartBuilding(tpl.id)}
                          className="cursor-pointer rounded-lg bg-slate-950 px-4 py-2 text-xs font-bold text-white shadow-md hover:bg-rose-600 whitespace-nowrap"
                        >
                          Use This Template
                        </button>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-base font-bold text-slate-950">{tpl.name}</h3>
                        <span className="text-xs text-slate-500 capitalize">{tpl.category}</span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {tpl.description}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-200/70 pt-3 text-xs">
                    <span className="text-slate-500 truncate">{tpl.recommendedFor}</span>
                    <button
                      type="button"
                      onClick={() => onStartBuilding(tpl.id)}
                      className="cursor-pointer font-semibold text-rose-600 hover:text-rose-700 whitespace-nowrap shrink-0"
                    >
                      Customize →
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={() => onNavigate('templates')}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-950 transition-colors hover:border-slate-400 hover:bg-slate-50"
            >
              <span>Browse all {RESUME_TEMPLATES.length} templates</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 4. CORE ECOSYSTEM ASYMMETRIC BENTO */}
      <section className="mx-auto max-w-[1360px] px-4 sm:px-6 py-14 sm:py-20">
        <div className="max-w-2xl">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 lg:text-4xl text-balance">
            One unified toolkit for resumes and cover letters
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Beyond templates, CraftCV keeps your resumes, matching cover letters, and custom layout
            styling organized in one place.
          </p>
        </div>

        <div className="mt-8 sm:mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Marquee Card (2 cols) */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-2">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-rose-600">
                <Layers className="h-4 w-4" />
                <span>Real-Time Resume Studio</span>
              </div>
              <h3 className="mt-3 text-2xl font-bold tracking-tight text-slate-950">
                Granular layout control without fighting Word margins
              </h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
                Reorder sections with a click, toggle A4 or US Letter formatting, fine-tune type
                scale, and preview live changes side-by-side before exporting crisp vector PDFs.
              </p>
            </div>

            {/* Interactive Micro-Demo inside card */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-[#FAFAFC] p-5">
              <div>
                <p className="text-xs font-semibold text-slate-700">Try instant accent tuning</p>
                <div className="mt-2.5 flex items-center gap-2">
                  {['#E11D48', '#0F172A', '#1D4ED8', '#047857', '#4338CA'].map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Select accent ${hex}`}
                      onClick={() => setMiniAccent(hex)}
                      className={`h-7 w-7 cursor-pointer rounded-full border-2 transition-transform ${
                        miniAccent === hex ? 'scale-110 border-slate-950' : 'border-white'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div
                  className="h-10 w-1.5 rounded-full transition-colors"
                  style={{ backgroundColor: miniAccent }}
                />
                <div>
                  <div className="text-sm font-bold text-slate-950">Maya Lindqvist</div>
                  <div className="text-xs font-semibold" style={{ color: miniAccent }}>
                    Senior Product Designer
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onStartBuilding()}
                className="cursor-pointer rounded-lg bg-slate-950 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-600 whitespace-nowrap"
              >
                Open Studio
              </button>
            </div>
          </div>

          {/* Secondary Card 1: Matching Cover Letter */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-8">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <FileText className="h-4 w-4 text-rose-600" />
                <span>Cover Letter Maker</span>
              </div>
              <h3 className="mt-3 text-xl font-bold tracking-tight text-slate-950">
                Visually synced to your resume
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Your cover letter automatically copies your resume&apos;s header font, accent color,
                and paper size so both documents match in one click.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('cover-letter')}
              className="mt-8 inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-rose-600 hover:text-rose-700"
            >
              <span>Create Cover Letter</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Secondary Card 2: Document & Resume Importer (full width) */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-950 p-6 sm:p-8 text-white lg:col-span-3">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-rose-400">
                  <Upload className="h-4 w-4" />
                  <span>Instant Resume &amp; Document Importer</span>
                </div>
                <h3 className="mt-3 text-xl sm:text-2xl font-bold tracking-tight">
                  Import an existing CV in seconds and reorganize every section
                </h3>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">
                  Upload a PDF, Word (.docx) file, image, or paste raw text directly in your
                  browser to extract your experience, education, and skills into editable blocks.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenImport}
                className="cursor-pointer rounded-xl bg-rose-600 px-5 py-3 text-xs font-bold text-white transition-colors hover:bg-rose-500 whitespace-nowrap shrink-0"
              >
                Import Resume
              </button>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-4 border-t border-white/10 pt-6 sm:grid-cols-2">
              <div>
                <div className="text-xs font-medium text-slate-400">Supported Formats</div>
                <p className="mt-1 text-xs text-slate-300">
                  PDF, Word (.docx), PNG/JPG scans with local OCR, Markdown, RTF, and JSON Resume.
                </p>
              </div>
              <div>
                <div className="text-xs font-medium text-rose-400">100% Private Browser Parsing</div>
                <p className="mt-1 text-xs text-white">
                  Extracts contact links, work history, and headshots locally on your device before
                  switching templates.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. HOW IT WORKS (4-STEP FLOW) */}
      <section className="border-y border-slate-200 bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 lg:text-4xl">
            From blank page to interview-ready in minutes
          </h2>

          <div className="mt-8 sm:mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-4">
            {[
              {
                num: '01.',
                title: 'Pick a template',
                desc: 'Choose from modern, minimal, executive, or academic designs built for clean ATS scanning.',
              },
              {
                num: '02.',
                title: 'Add or import content',
                desc: 'Fill in structured sections step-by-step or paste an existing CV to populate every field.',
              },
              {
                num: '03.',
                title: 'Customize layout & style',
                desc: 'Adjust accent colors, typography, paper size, and section order with real-time live preview.',
              },
              {
                num: '04.',
                title: 'Download print-ready PDF',
                desc: 'Export unlimited watermark-free PDFs of both your resume and cover letter in seconds.',
              },
            ].map((step) => (
              <div key={step.num} className="border-t border-slate-200 pt-5">
                <span className="text-sm font-bold text-rose-600 font-mono-tabular">{step.num}</span>
                <h3 className="mt-2 text-lg font-bold text-slate-950">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. ATTRIBUTABLE TESTIMONIALS */}
      <section className="mx-auto max-w-[1360px] px-4 sm:px-6 py-14 sm:py-20">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 lg:text-4xl">
              Loved by applicants who hate paywalls
            </h2>
            <p className="mt-2 text-base text-slate-600">
              Real outcomes from designers, engineers, and product leaders who switched to CraftCV.
            </p>
          </div>
          <div className="text-sm font-semibold text-slate-700 font-mono-tabular">
            4.9 / 5 average from 14,200+ reviews
          </div>
        </div>

        <div className="mt-8 sm:mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              avatar: AVATAR_DANIEL,
              name: 'Daniel Lindholm',
              role: 'Engineering Manager, Stockholm',
              quote:
                'After spending an hour in another builder only to hit a $24 export wall, I imported my text into CraftCV, picked the Minimalist layout, and downloaded a clean PDF in 10 minutes. I got 4 onsite interviews in three weeks.',
            },
            {
              avatar: AVATAR_MAYA,
              name: 'Maya Lindqvist',
              role: 'Senior Product Designer, Berlin',
              quote:
                'The layout spacing and font proportions look clean right out of the box. Matching my cover letter color and typography to my Atlantic resume took one click.',
            },
            {
              avatar: AVATAR_SOPHIA,
              name: 'Sophia Castellano',
              role: 'Director of Growth, Amsterdam',
              quote:
                'Keeping tailored resume versions and matching cover letters side-by-side in one browser workspace saved me during back-to-back interviews. No more hunting through folders for "CV_final_v7.pdf".',
            },
          ].map((item) => (
            <figure
              key={item.name}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 sm:p-7"
            >
              <blockquote className="text-sm leading-relaxed text-slate-700">
                &ldquo;{item.quote}&rdquo;
              </blockquote>
              <figcaption className="mt-6 flex items-center gap-3.5 border-t border-slate-100 pt-5">
                <img
                  src={item.avatar}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="h-11 w-11 rounded-full object-cover"
                />
                <div>
                  <div className="text-sm font-bold text-slate-950">{item.name}</div>
                  <div className="text-xs text-slate-500">{item.role}</div>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* 8. FAQ SECTION */}
      <section id="faq" className="mx-auto max-w-[900px] px-4 sm:px-6 py-14 sm:py-20">
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 lg:text-4xl text-center">
          Frequently asked questions
        </h2>

        <div className="mt-8 sm:mt-10 divide-y divide-slate-200 border-y border-slate-200">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 py-5 text-left"
                >
                  <span className="text-base font-bold text-slate-950">{item.q}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-slate-500 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="pb-5 text-sm leading-relaxed text-slate-600">{item.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 9. FINAL CONVERSION BANNER */}
      <section className="mx-auto max-w-[1360px] px-4 sm:px-6 pb-14 sm:pb-20">
        <div className="flex flex-col items-start justify-between gap-6 sm:gap-8 rounded-2xl bg-slate-950 p-6 sm:p-10 text-white md:flex-row md:items-center md:p-14">
          <div className="max-w-xl">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl text-balance">
              Ready to craft a resume hiring managers actually enjoy reading?
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Start in under 30 seconds. Download unlimited watermark-free PDFs anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onStartBuilding()}
            className="inline-flex w-full sm:w-auto justify-center cursor-pointer items-center gap-2 rounded-xl bg-rose-600 px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-rose-500 whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" />
            <span>Create Your Resume Now</span>
          </button>
        </div>
      </section>

      {/* 10. QUIET FOOTER */}
      <footer className="border-t border-slate-200 bg-white py-12">
        <div className="mx-auto flex max-w-[1360px] flex-col justify-between gap-10 px-4 sm:px-6 md:flex-row">
          <div className="max-w-xs">
            <div className="flex items-center gap-2.5 text-base font-extrabold text-slate-950">
              <img
                src={craftcvIcon}
                alt=""
                referrerPolicy="no-referrer"
                className="h-7 w-7 rounded-md object-cover shadow-xs"
              />
              <span>CraftCV</span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              Privacy-first online resume builder and matching cover letter studio.
            </p>
            <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>GDPR Compliant, no tracking cookies</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:gap-10 text-xs sm:grid-cols-3">
            <div className="space-y-2.5">
              <div className="font-bold text-slate-950">Product</div>
              <button
                type="button"
                onClick={() => onStartBuilding()}
                className="block cursor-pointer text-slate-600 hover:text-slate-950"
              >
                Resume Builder
              </button>
              <button
                type="button"
                onClick={() => onNavigate('templates')}
                className="block cursor-pointer text-slate-600 hover:text-slate-950"
              >
                Resume Templates
              </button>
              <button
                type="button"
                onClick={() => onNavigate('cover-letter')}
                className="block cursor-pointer text-slate-600 hover:text-slate-950"
              >
                Cover Letter Maker
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="font-bold text-slate-950">Resources</div>
              <a href="#faq" className="block text-slate-600 hover:text-slate-950">
                FAQ &amp; ATS Tips
              </a>
              <button
                type="button"
                onClick={onOpenImport}
                className="block cursor-pointer text-slate-600 hover:text-slate-950"
              >
                Import Existing Resume
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="font-bold text-slate-950">Workspace</div>
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="block cursor-pointer text-slate-600 hover:text-slate-950"
              >
                My Documents
              </button>
              <span className="block text-slate-400">© {new Date().getFullYear()} CraftCV Studio</span>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
};
