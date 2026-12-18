import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { RESUME_TEMPLATES, createDefaultResume } from '../data/templates';
import {
  CAREER_FIELDS,
  getTemplatesForField,
  type CareerFieldId,
} from '../lib/templateRecommendations';
import type { TemplateCategory, TemplateLayout } from '../types/craftcv';
import { ResumeSheet } from './ResumeSheet';
import { ScaledSheetFrame } from './ScaledSheetFrame';

interface TemplatesDirectoryProps {
  onUseTemplate: (templateId: string) => void;
}

const LAYOUT_OPTIONS: { id: 'all' | TemplateLayout; label: string }[] = [
  { id: 'all', label: 'All Layouts' },
  { id: 'two-column-left', label: 'Left Sidebar' },
  { id: 'two-column-right', label: 'Right Sidebar' },
  { id: 'sidebar-dark', label: 'Dark Left Sidebar' },
  { id: 'sidebar-dark-right', label: 'Dark Right Sidebar' },
  { id: 'header-banner', label: 'Dark Banner' },
  { id: 'header-soft-banner', label: 'Soft Banner Card' },
  { id: 'split-asym', label: 'Swiss Margin Grid' },
  { id: 'card-blocks', label: 'Bento Cards' },
  { id: 'timeline-vertical', label: 'Vertical Timeline' },
  { id: 'left-spine', label: 'Left Spine' },
  { id: 'framed-border', label: 'Framed Border' },
  { id: 'centered-monogram', label: 'Centered Monogram' },
  { id: 'top-bar', label: 'Top Accent Bar' },
  { id: 'editorial', label: 'Editorial' },
  { id: 'single-column', label: 'Single Column' },
];

export const TemplatesDirectory: React.FC<TemplatesDirectoryProps> = ({ onUseTemplate }) => {
  const [filter, setFilter] = useState<'all' | TemplateCategory>('all');
  const [layoutFilter, setLayoutFilter] = useState<'all' | TemplateLayout>('all');
  const [fieldFilter, setFieldFilter] = useState<'all' | CareerFieldId>('all');
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(24);

  const sample = useMemo(() => createDefaultResume(), []);

  const countsByCategory = useMemo(() => {
    const counts: Record<'all' | TemplateCategory, number> = {
      all: RESUME_TEMPLATES.length,
      modern: 0,
      simple: 0,
      creative: 0,
      executive: 0,
      academic: 0,
    };
    for (const tpl of RESUME_TEMPLATES) {
      counts[tpl.category] += 1;
    }
    return counts;
  }, []);

  const fieldRecommendation = useMemo(() => {
    if (fieldFilter === 'all') return null;
    return getTemplatesForField(fieldFilter, 4);
  }, [fieldFilter]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return RESUME_TEMPLATES.filter((t) => {
      if (filter !== 'all' && t.category !== filter) return false;
      if (layoutFilter !== 'all' && t.layout !== layoutFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.recommendedFor.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [filter, layoutFilter, query]);

  const displayed = filtered.slice(0, visibleCount);
  const remaining = Math.max(0, filtered.length - displayed.length);

  return (
    <div className="min-h-[calc(100vh-61px)] bg-[#FAFAFC] px-4 sm:px-6 py-8 sm:py-12">
      <div className="mx-auto max-w-[1360px]">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              {RESUME_TEMPLATES.length} Resume &amp; CV Templates
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
              Pick any layout or select your career field below for tailored template
              recommendations. Every template supports A4 and US Letter PDF exports without
              watermarks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-200/70 p-1">
            {(
              [
                { id: 'all', label: `All (${countsByCategory.all})` },
                { id: 'modern', label: `Modern (${countsByCategory.modern})` },
                { id: 'simple', label: `Simple (${countsByCategory.simple})` },
                { id: 'creative', label: `Creative (${countsByCategory.creative})` },
                { id: 'executive', label: `Executive (${countsByCategory.executive})` },
                { id: 'academic', label: `Academic (${countsByCategory.academic})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilter(tab.id);
                  setVisibleCount(24);
                }}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                  filter === tab.id ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search, Field Recommendation & Layout Structure Filter */}
        <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(24);
              }}
              placeholder="Search templates by name or role (e.g. Software, Finance, Zurich)…"
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
            />
          </div>

          <div className="flex w-full lg:w-auto flex-wrap items-center gap-3">
            <label className="flex w-full sm:w-auto flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 text-xs font-semibold text-slate-700">
              <span>Recommend for Field:</span>
              <select
                value={fieldFilter}
                onChange={(e) => setFieldFilter(e.target.value as 'all' | CareerFieldId)}
                className="w-full sm:w-auto rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-slate-400 focus:outline-none"
              >
                <option value="all">Choose a field (CS, Accountant, Nursing…)</option>
                {CAREER_FIELDS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex w-full sm:w-auto flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 text-xs font-semibold text-slate-600">
              <span>Structure:</span>
              <select
                value={layoutFilter}
                onChange={(e) => {
                  setLayoutFilter(e.target.value as 'all' | TemplateLayout);
                  setVisibleCount(24);
                }}
                className="w-full sm:w-auto rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-slate-400 focus:outline-none"
              >
                {LAYOUT_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              Showing {displayed.length} of {filtered.length}
            </span>
          </div>
        </div>

        {/* Recommended Field Picks Spotlight */}
        {fieldRecommendation && (
          <div className="mt-7 rounded-2xl border border-rose-200 bg-rose-50/40 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-950">
                  Top Recommended for {fieldRecommendation.field.label}
                </h2>
                <p className="mt-1 text-xs text-slate-700">{fieldRecommendation.field.rationale}</p>
              </div>
              <button
                type="button"
                onClick={() => setFieldFilter('all')}
                className="cursor-pointer text-xs font-semibold text-slate-600 hover:text-slate-950"
              >
                Clear field filter
              </button>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {fieldRecommendation.templates.map((tpl) => {
                const preview = {
                  ...sample,
                  templateId: tpl.id,
                  accentColor: tpl.defaultAccent,
                  fontFamily: tpl.defaultFont,
                  headerLayout: tpl.defaultHeaderLayout,
                };
                return (
                  <div
                    key={`field-rec-${tpl.id}`}
                    className="flex flex-col justify-between rounded-2xl border border-rose-200/80 bg-white p-4 shadow-sm"
                  >
                    <div>
                      <div className="flex justify-center overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100 p-2.5">
                        <ScaledSheetFrame maxScale={0.25} maxHeight={245} className="rounded shadow-sm">
                          {(effectiveScale) => <ResumeSheet resume={preview} scale={effectiveScale} />}
                        </ScaledSheetFrame>
                      </div>
                      <div className="mt-3 flex items-baseline justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-950">{tpl.name}</h3>
                        <span className="text-[11px] font-semibold text-rose-600">
                          Recommended
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600 line-clamp-2">{tpl.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onUseTemplate(tpl.id)}
                      className="mt-3 w-full cursor-pointer rounded-xl bg-rose-600 py-2 text-xs font-bold text-white hover:bg-rose-700"
                    >
                      Use {tpl.name}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {displayed.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <p className="text-sm font-semibold text-slate-900">No templates match your search.</p>
            <button
              type="button"
              onClick={() => {
                setFilter('all');
                setLayoutFilter('all');
                setQuery('');
              }}
              className="mt-3 cursor-pointer rounded-xl bg-slate-950 px-4 py-2 text-xs font-bold text-white hover:bg-rose-600"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {displayed.map((tpl) => {
              const preview = {
                ...sample,
                templateId: tpl.id,
                accentColor: tpl.defaultAccent,
                fontFamily: tpl.defaultFont,
                headerLayout: tpl.defaultHeaderLayout,
              };
              return (
                <div
                  key={tpl.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <div>
                    <div className="flex justify-center overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100 p-3">
                      <ScaledSheetFrame maxScale={0.32} maxHeight={320} className="rounded shadow-sm">
                        {(effectiveScale) => <ResumeSheet resume={preview} scale={effectiveScale} />}
                      </ScaledSheetFrame>
                    </div>
                    <div className="mt-4">
                      <div className="flex items-baseline justify-between gap-2">
                        <h2 className="text-base font-bold text-slate-950">{tpl.name}</h2>
                        <span className="text-xs capitalize text-slate-500">{tpl.category}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                        {tpl.recommendedFor}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {tpl.description}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onUseTemplate(tpl.id)}
                    className="mt-4 w-full cursor-pointer rounded-xl bg-slate-950 py-2.5 text-xs font-bold text-white transition-colors hover:bg-rose-600"
                  >
                    Use {tpl.name}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {remaining > 0 && (
          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 24)}
              className="cursor-pointer rounded-xl border border-slate-300 bg-white px-6 py-3 text-xs font-bold text-slate-900 shadow-sm hover:border-slate-400 hover:bg-slate-50"
            >
              Show More Templates ({remaining} remaining)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
