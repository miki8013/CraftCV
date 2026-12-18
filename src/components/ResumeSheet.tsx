import React from 'react';
import { FileText, Globe, Link2, Mail, MapPin, Phone, Linkedin } from 'lucide-react';
import { RESUME_TEMPLATES } from '../data/templates';
import type {
  AttachedDocumentItem,
  DocumentCategory,
  ResumeDocument,
  ResumeSectionKey,
} from '../types/craftcv';

interface ResumeSheetProps {
  resume: ResumeDocument;
  printable?: boolean;
  scale?: number;
  className?: string;
  onSelectSection?: (target: 'personal' | ResumeSectionKey) => void;
  onPreviewDocument?: (doc: AttachedDocumentItem) => void;
}

const FONT_CSS_MAP: Record<string, string> = {
  'Plus Jakarta Sans': "'Plus Jakarta Sans', system-ui, sans-serif",
  'DM Sans': "'DM Sans', system-ui, sans-serif",
  Lora: "'Lora', Georgia, serif",
  Merriweather: "'Merriweather', Georgia, serif",
};

const SIZE_CLASSES = {
  compact: {
    base: 'text-[10.5px] leading-[1.45]',
    name: 'text-[22px]',
    title: 'text-[12.5px]',
    sectionTitle: 'text-[11px]',
    gap: 'space-y-3',
    padding: 'p-8',
  },
  standard: {
    base: 'text-[11.5px] leading-[1.52]',
    name: 'text-[25px]',
    title: 'text-[13.5px]',
    sectionTitle: 'text-[11.5px]',
    gap: 'space-y-4',
    padding: 'p-10',
  },
  comfortable: {
    base: 'text-[12.5px] leading-[1.58]',
    name: 'text-[28px]',
    title: 'text-[14.5px]',
    sectionTitle: 'text-[12.5px]',
    gap: 'space-y-5',
    padding: 'p-11',
  },
};

const SECTION_LABELS: Record<ResumeSectionKey, string> = {
  summary: 'Profile',
  experience: 'Experience',
  education: 'Education',
  skills: 'Skills',
  projects: 'Projects',
  certifications: 'Certifications',
  languages: 'Languages',
  documents: 'Attached Documents',
};

const DOC_CATEGORY_LABELS: Record<DocumentCategory, string> = {
  education: 'Diploma',
  id: 'Passport / ID',
  certification: 'Certification',
  reference: 'Reference',
  other: 'Document',
};

const SKILL_BAR_LEVELS = [94, 88, 84, 91, 79, 86, 82, 90];

function getInitials(fullName: string): string {
  const parts = (fullName || 'YN')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'CV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const ResumeSheet: React.FC<ResumeSheetProps> = ({
  resume,
  printable = false,
  scale = 1,
  className = '',
  onSelectSection,
  onPreviewDocument,
}) => {
  const template =
    RESUME_TEMPLATES.find((t) => t.id === resume.templateId) || RESUME_TEMPLATES[0];
  const sizes = SIZE_CLASSES[resume.fontSize] || SIZE_CLASSES.standard;
  const fontFamily = FONT_CSS_MAP[resume.fontFamily] || FONT_CSS_MAP['Plus Jakarta Sans'];
  const accent = resume.accentColor || '#0F172A';
  const hiddenSet = new Set(resume.hiddenSections || []);

  const isVisible = (key: ResumeSectionKey) => !hiddenSet.has(key);

  const paperDimensions =
    resume.paperSize === 'letter'
      ? { width: 816, minHeight: 1056 }
      : { width: 794, minHeight: 1123 };

  const paperTone = template.paperTone || 'pure-white';
  const paperBgColor =
    paperTone === 'warm-ivory'
      ? '#FBF9F5'
      : paperTone === 'cool-paper'
        ? '#F8FAFC'
        : paperTone === 'tinted-soft'
          ? `${accent}08`
          : '#FFFFFF';

  const photoShape = template.photoShape || 'circle';
  const photoShapeClass =
    photoShape === 'square'
      ? 'rounded-none'
      : photoShape === 'rounded-square'
        ? 'rounded-xl'
        : 'rounded-full';

  const headingStyle =
    template.headingStyle || (template.layout === 'editorial' ? 'editorial-line' : 'underline');
  const skillStyle = template.skillStyle || 'inline';

  const customLinkItems = (resume.personal.customLinks || [])
    .filter((l) => l.url?.trim() || l.label?.trim())
    .map((l) => ({
      icon: Link2,
      text: l.label?.trim() && l.url?.trim() ? `${l.label.trim()}: ${l.url.trim()}` : (l.url || l.label || '').trim(),
    }));

  const contactItems = [
    resume.personal.email && { icon: Mail, text: resume.personal.email },
    resume.personal.phone && { icon: Phone, text: resume.personal.phone },
    resume.personal.location && { icon: MapPin, text: resume.personal.location },
    resume.personal.website && { icon: Globe, text: resume.personal.website },
    resume.personal.linkedin && { icon: Linkedin, text: resume.personal.linkedin },
    resume.personal.github && { icon: Globe, text: resume.personal.github },
    resume.personal.twitter && { icon: Globe, text: resume.personal.twitter },
    ...customLinkItems,
  ].filter(Boolean) as { icon: React.ComponentType<{ className?: string }>; text: string }[];

  const interactiveProps = (target: 'personal' | ResumeSectionKey, dark = false) =>
    onSelectSection
      ? {
          onClick: (e: React.MouseEvent) => {
            e.stopPropagation();
            onSelectSection(target);
          },
          title: `Click to edit ${target === 'personal' ? 'Personal Details & Links' : SECTION_LABELS[target]}`,
          className: `cursor-pointer rounded-md transition-all ${
            dark
              ? 'hover:bg-white/10 hover:ring-1 hover:ring-white/40'
              : 'hover:bg-rose-50/40 hover:ring-1 hover:ring-rose-400/50'
          }`,
        }
      : {};

  const renderBullets = (text: string) => {
    const lines = text
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    return (
      <ul className="mt-1.5 space-y-1 text-slate-700 min-w-0">
        {lines.map((line, idx) => {
          const clean = line.replace(/^[•\-*]\s*/, '');
          return (
            <li key={idx} className="flex items-start gap-2 min-w-0">
              <span
                className="mt-[0.42em] h-1 w-1 shrink-0 rounded-full"
                style={{ backgroundColor: accent }}
              />
              <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">{clean}</span>
            </li>
          );
        })}
      </ul>
    );
  };

  const SectionHeading: React.FC<{ label: string; darkBg?: boolean }> = ({
    label,
    darkBg = false,
  }) => {
    const titleColor = darkBg ? '#FFFFFF' : accent;
    if (headingStyle === 'editorial-line') {
      return (
        <div className="mb-2 flex items-center gap-3">
          <h3
            className={`${sizes.sectionTitle} font-bold tracking-[0.06em] uppercase shrink-0`}
            style={{ color: titleColor }}
          >
            {label}
          </h3>
          <div className={`h-px flex-1 ${darkBg ? 'bg-white/25' : 'bg-slate-200'}`} />
        </div>
      );
    }
    if (headingStyle === 'left-border') {
      return (
        <h3
          className={`${sizes.sectionTitle} mb-2 border-l-[3px] pl-2.5 font-bold tracking-[0.06em] uppercase`}
          style={{
            color: titleColor,
            borderColor: darkBg ? 'rgba(255,255,255,0.75)' : accent,
          }}
        >
          {label}
        </h3>
      );
    }
    if (headingStyle === 'shaded-band') {
      return (
        <h3
          className={`${sizes.sectionTitle} mb-2 rounded px-2.5 py-1 font-bold tracking-[0.07em] uppercase`}
          style={{
            color: titleColor,
            backgroundColor: darkBg ? 'rgba(255,255,255,0.14)' : `${accent}14`,
          }}
        >
          {label}
        </h3>
      );
    }
    if (headingStyle === 'pill-badge') {
      return (
        <div className="mb-2">
          <span
            className="inline-block rounded-sm px-2.5 py-0.5 text-[0.9em] font-bold tracking-[0.08em] uppercase"
            style={{
              backgroundColor: darkBg ? 'rgba(255,255,255,0.18)' : accent,
              color: '#FFFFFF',
            }}
          >
            {label}
          </span>
        </div>
      );
    }
    if (headingStyle === 'double-rule') {
      return (
        <h3
          className={`${sizes.sectionTitle} mb-2 py-1 font-bold tracking-[0.09em] uppercase`}
          style={{
            color: titleColor,
            borderTop: `1px solid ${darkBg ? 'rgba(255,255,255,0.3)' : `${accent}55`}`,
            borderBottom: `1.5px solid ${darkBg ? 'rgba(255,255,255,0.55)' : accent}`,
          }}
        >
          {label}
        </h3>
      );
    }
    if (headingStyle === 'uppercase-clean') {
      return (
        <h3
          className={`${sizes.sectionTitle} mb-2 font-extrabold tracking-[0.12em] uppercase`}
          style={{ color: titleColor }}
        >
          {label}
        </h3>
      );
    }
    return (
      <h3
        className={`${sizes.sectionTitle} mb-2 border-b pb-1 font-bold tracking-[0.08em] uppercase`}
        style={{
          color: titleColor,
          borderColor: darkBg ? 'rgba(255,255,255,0.28)' : `${accent}33`,
        }}
      >
        {label}
      </h3>
    );
  };

  const hasSectionContent = (key: ResumeSectionKey): boolean => {
    if (!isVisible(key)) return false;
    switch (key) {
      case 'summary':
        return Boolean(resume.summary.trim());
      case 'experience':
        return resume.experience.length > 0;
      case 'education':
        return resume.education.length > 0;
      case 'skills':
        return resume.skills.length > 0;
      case 'projects':
        return resume.projects.length > 0;
      case 'certifications':
        return resume.certifications.length > 0;
      case 'languages':
        return resume.languages.length > 0;
      case 'documents':
        return (resume.documents || []).length > 0;
    }
  };

  const renderSectionContent = (
    key: ResumeSectionKey,
    compactSidebar = false,
    darkBg = false,
    timelineMode = false
  ): React.ReactNode => {
    const bodyText = darkBg ? 'text-white/90' : 'text-slate-700';
    const primaryText = darkBg ? 'text-white' : 'text-slate-900';
    const mutedText = darkBg ? 'text-white/75' : 'text-slate-500';
    const subText = darkBg ? 'text-white/80' : 'text-slate-600';

    switch (key) {
      case 'summary':
        return (
          <p className={`${bodyText} whitespace-pre-line break-words [overflow-wrap:anywhere]`}>
            {resume.summary}
          </p>
        );

      case 'experience': {
        const expItems = resume.experience.map((exp) => {
          const role = exp.role?.trim() || '';
          const company = exp.company?.trim() || '';
          const dates = [exp.startDate?.trim(), exp.endDate?.trim()].filter(Boolean).join(' – ');
          const loc = exp.location?.trim() || '';
          return { exp, role, company, dates, loc };
        });

        if (timelineMode) {
          return (
            <div
              className="relative ml-1.5 space-y-3.5 border-l-2 pl-4 min-w-0"
              style={{ borderColor: `${accent}35` }}
            >
              {expItems.map(({ exp, role, company, dates, loc }) => (
                <div key={exp.id} className="relative min-w-0">
                  <span
                    className="absolute -left-[22px] top-[5px] h-2.5 w-2.5 rounded-full border-2 border-white shadow-sm"
                    style={{ backgroundColor: accent }}
                  />
                  {(role || company || dates) && (
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 min-w-0">
                      {(role || company) && (
                        <div className={`font-bold min-w-0 break-words [overflow-wrap:anywhere] ${primaryText}`}>
                          {role}
                          {company && (
                            <span className={role ? `font-medium ${subText}` : ''}>
                              {role ? ` · ${company}` : company}
                            </span>
                          )}
                        </div>
                      )}
                      {dates && (
                        <div className={`text-[0.88em] font-medium ${mutedText} tabular-nums shrink-0`}>
                          {dates}
                        </div>
                      )}
                    </div>
                  )}
                  {loc && (
                    <div className={`text-[0.88em] ${mutedText} break-words [overflow-wrap:anywhere]`}>
                      {loc}
                    </div>
                  )}
                  {exp.highlights?.trim() && renderBullets(exp.highlights)}
                </div>
              ))}
            </div>
          );
        }
        return (
          <div className="space-y-3.5 min-w-0">
            {expItems.map(({ exp, role, company, dates, loc }) => (
              <div key={exp.id} className="min-w-0">
                {(role || company || dates) && (
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 min-w-0">
                    {(role || company) && (
                      <div className={`font-bold min-w-0 break-words [overflow-wrap:anywhere] ${primaryText}`}>
                        {role}
                        {company && (
                          <span className={role ? `font-medium ${subText}` : ''}>
                            {role ? ` · ${company}` : company}
                          </span>
                        )}
                      </div>
                    )}
                    {dates && (
                      <div className={`text-[0.88em] font-medium ${mutedText} tabular-nums shrink-0`}>
                        {dates}
                      </div>
                    )}
                  </div>
                )}
                {loc && (
                  <div className={`text-[0.88em] ${mutedText} break-words [overflow-wrap:anywhere]`}>
                    {loc}
                  </div>
                )}
                {exp.highlights?.trim() && renderBullets(exp.highlights)}
              </div>
            ))}
          </div>
        );
      }

      case 'education': {
        const eduItems = resume.education.map((edu) => {
          const degree = edu.degree?.trim() || '';
          const schoolLine = [edu.school?.trim(), edu.location?.trim()].filter(Boolean).join(', ');
          const dates = [edu.startDate?.trim(), edu.endDate?.trim()].filter(Boolean).join(' – ');
          const details = edu.details?.trim() || '';
          return { edu, degree, schoolLine, dates, details };
        });

        if (timelineMode) {
          return (
            <div
              className="relative ml-1.5 space-y-2.5 border-l-2 pl-4 min-w-0"
              style={{ borderColor: `${accent}35` }}
            >
              {eduItems.map(({ edu, degree, schoolLine, dates, details }) => (
                <div key={edu.id} className="relative min-w-0">
                  <span
                    className="absolute -left-[22px] top-[5px] h-2.5 w-2.5 rounded-full border-2 border-white shadow-sm"
                    style={{ backgroundColor: accent }}
                  />
                  {(degree || dates) && (
                    <div className="flex flex-wrap items-baseline justify-between gap-x-2 min-w-0">
                      {degree && (
                        <div className={`font-bold min-w-0 break-words [overflow-wrap:anywhere] ${primaryText}`}>
                          {degree}
                        </div>
                      )}
                      {dates && (
                        <div className={`text-[0.88em] ${mutedText} tabular-nums shrink-0`}>{dates}</div>
                      )}
                    </div>
                  )}
                  {schoolLine && (
                    <div className={`${subText} break-words [overflow-wrap:anywhere]`}>
                      {schoolLine}
                    </div>
                  )}
                  {details && (
                    <p className={`mt-1 text-[0.92em] ${subText} break-words [overflow-wrap:anywhere]`}>
                      {details}
                    </p>
                  )}
                </div>
              ))}
            </div>
          );
        }
        return (
          <div className="space-y-2.5 min-w-0">
            {eduItems.map(({ edu, degree, schoolLine, dates, details }) => (
              <div key={edu.id} className="min-w-0">
                {(degree || (!compactSidebar && dates)) && (
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 min-w-0">
                    {degree && (
                      <div className={`font-bold min-w-0 break-words [overflow-wrap:anywhere] ${primaryText}`}>
                        {degree}
                      </div>
                    )}
                    {!compactSidebar && dates && (
                      <div className={`text-[0.88em] ${mutedText} tabular-nums shrink-0`}>{dates}</div>
                    )}
                  </div>
                )}
                {schoolLine && (
                  <div className={`${subText} break-words [overflow-wrap:anywhere]`}>
                    {schoolLine}
                  </div>
                )}
                {compactSidebar && dates && (
                  <div className={`text-[0.86em] ${mutedText} tabular-nums`}>{dates}</div>
                )}
                {details && (
                  <p className={`mt-1 text-[0.92em] ${subText} break-words [overflow-wrap:anywhere]`}>
                    {details}
                  </p>
                )}
              </div>
            ))}
          </div>
        );
      }

      case 'skills':
        if (skillStyle === 'chips') {
          return (
            <div className="flex flex-wrap gap-1.5 min-w-0">
              {resume.skills.map((skill, idx) => (
                <span
                  key={idx}
                  className={`max-w-full break-words [overflow-wrap:anywhere] rounded px-2 py-0.5 text-[0.88em] font-medium ${
                    darkBg
                      ? 'border border-white/25 bg-white/10 text-white'
                      : 'border border-slate-200 bg-white/80 text-slate-800'
                  }`}
                >
                  {skill}
                </span>
              ))}
            </div>
          );
        }
        if (skillStyle === 'bars') {
          return (
            <div
              className={
                compactSidebar ? 'space-y-2 min-w-0' : 'grid grid-cols-2 gap-x-5 gap-y-2 min-w-0'
              }
            >
              {resume.skills.map((skill, idx) => {
                const pct = SKILL_BAR_LEVELS[idx % SKILL_BAR_LEVELS.length];
                return (
                  <div key={idx} className="min-w-0">
                    <div className={`flex justify-between text-[0.88em] font-medium ${primaryText}`}>
                      <span className="truncate">{skill}</span>
                    </div>
                    <div
                      className={`mt-1 h-1.5 w-full overflow-hidden rounded-full ${
                        darkBg ? 'bg-white/20' : 'bg-slate-200/80'
                      }`}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: darkBg ? '#FFFFFF' : accent,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          );
        }
        if (skillStyle === 'grid-boxed') {
          return (
            <div
              className={
                compactSidebar ? 'grid grid-cols-1 gap-1.5 min-w-0' : 'grid grid-cols-2 gap-1.5 min-w-0'
              }
            >
              {resume.skills.map((skill, idx) => (
                <div
                  key={idx}
                  className={`min-w-0 break-words [overflow-wrap:anywhere] rounded border px-2 py-1 text-[0.88em] font-medium ${
                    darkBg
                      ? 'border-white/25 bg-white/5 text-white'
                      : 'border-slate-200/90 bg-white/70 text-slate-800'
                  }`}
                  style={darkBg ? undefined : { borderLeftWidth: 3, borderLeftColor: accent }}
                >
                  {skill}
                </div>
              ))}
            </div>
          );
        }
        if (compactSidebar || skillStyle === 'dots') {
          return (
            <ul
              className={`${
                compactSidebar ? 'space-y-1 min-w-0' : 'grid grid-cols-2 gap-x-4 gap-y-1 min-w-0'
              } ${bodyText}`}
            >
              {resume.skills.map((skill, idx) => (
                <li key={idx} className="flex items-start gap-2 min-w-0">
                  <span
                    className="mt-[0.45em] h-1.5 w-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: darkBg ? '#FFFFFF' : accent }}
                  />
                  <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">{skill}</span>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p className={`${bodyText} break-words [overflow-wrap:anywhere]`}>
            {resume.skills.join('  ·  ')}
          </p>
        );

      case 'projects':
        return (
          <div className="space-y-2.5 min-w-0">
            {resume.projects.map((proj) => {
              const name = proj.name?.trim() || '';
              const role = proj.role?.trim() || '';
              return (
                <div key={proj.id} className="min-w-0">
                  {(name || role || proj.link?.trim()) && (
                    <div className="flex flex-wrap items-baseline justify-between gap-x-2 min-w-0">
                      {(name || role) && (
                        <span className={`font-bold min-w-0 break-words [overflow-wrap:anywhere] ${primaryText}`}>
                          {name}
                          {role && (
                            <span className={name ? `font-normal ${subText}` : ''}>
                              {name ? ` · ${role}` : role}
                            </span>
                          )}
                        </span>
                      )}
                      {proj.link?.trim() && (
                        <span className={`text-[0.88em] ${mutedText} break-words [overflow-wrap:anywhere]`}>
                          {proj.link.trim()}
                        </span>
                      )}
                    </div>
                  )}
                  {proj.description?.trim() && (
                    <p className={`mt-0.5 ${bodyText} break-words [overflow-wrap:anywhere]`}>
                      {proj.description.trim()}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        );

      case 'certifications':
        return (
          <div className="space-y-1.5 min-w-0">
            {resume.certifications.map((cert) => {
              const name = cert.name?.trim() || '';
              const issuer = cert.issuer?.trim() || '';
              const year = cert.year?.trim() || '';
              return (
                <div key={cert.id} className="flex items-baseline justify-between gap-2 min-w-0">
                  <div className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">
                    {name && <span className={`font-semibold ${primaryText}`}>{name}</span>}
                    {issuer && (
                      <span className={subText}>{name ? ` · ${issuer}` : issuer}</span>
                    )}
                  </div>
                  {year && (
                    <span className={`text-[0.88em] ${mutedText} tabular-nums shrink-0`}>{year}</span>
                  )}
                </div>
              );
            })}
          </div>
        );

      case 'languages':
        return (
          <div className={compactSidebar ? 'space-y-1 min-w-0' : 'flex flex-wrap gap-x-6 gap-y-1 min-w-0'}>
            {resume.languages.map((lang) => (
              <div key={lang.id} className={`${bodyText} min-w-0 break-words [overflow-wrap:anywhere]`}>
                <span className={`font-semibold ${primaryText}`}>{lang.name?.trim()}</span>
                {lang.level?.trim() && <span className={mutedText}> ({lang.level.trim()})</span>}
              </div>
            ))}
          </div>
        );

      case 'documents':
        return null;
    }
  };

  const renderSection = (
    key: ResumeSectionKey,
    compactSidebar = false,
    darkBg = false,
    timelineMode = false
  ) => {
    if (!hasSectionContent(key)) return null;
    const iProps = interactiveProps(key, darkBg);
    return (
      <section key={key} {...iProps}>
        <SectionHeading label={SECTION_LABELS[key]} darkBg={darkBg} />
        {renderSectionContent(key, compactSidebar, darkBg, timelineMode)}
      </section>
    );
  };

  const renderHeader = (inverse = false, forcedCentered = false) => {
    const isCentered = forcedCentered || resume.headerLayout === 'centered';
    const isSplit = !forcedCentered && resume.headerLayout === 'split';
    const nameColor = inverse ? 'text-white' : 'text-slate-950';
    const titleColor = inverse ? 'text-white/90' : '';
    const metaColor = inverse ? 'text-white/85' : 'text-slate-600';
    const iProps = interactiveProps('personal', inverse);

    return (
      <header
        onClick={iProps.onClick}
        title={iProps.title}
        className={`flex min-w-0 ${
          isCentered
            ? 'flex-col items-center text-center gap-3'
            : isSplit
              ? 'items-start justify-between gap-6'
              : 'flex-col items-start gap-2.5'
        } ${iProps.className || ''}`}
      >
        <div
          className={`flex items-center gap-4 min-w-0 ${
            isCentered ? 'flex-col w-full' : isSplit ? 'flex-1' : 'w-full'
          }`}
        >
          {resume.showPhoto && resume.personal.photoUrl && (
            <img
              src={resume.personal.photoUrl}
              alt={resume.personal.fullName || 'Profile'}
              referrerPolicy="no-referrer"
              className={`h-16 w-16 ${photoShapeClass} object-cover border-2 shrink-0`}
              style={{ borderColor: inverse ? 'rgba(255,255,255,0.4)' : `${accent}44` }}
            />
          )}
          <div className={isCentered ? 'w-full min-w-0' : 'flex-1 min-w-0'}>
            <h1
              className={`${sizes.name} font-extrabold tracking-tight leading-tight break-words ${nameColor}`}
            >
              {resume.personal.fullName || 'Your Name'}
            </h1>
            {resume.personal.jobTitle && (
              <p
                className={`${sizes.title} mt-0.5 font-semibold break-words ${titleColor}`}
                style={inverse ? undefined : { color: accent }}
              >
                {resume.personal.jobTitle}
              </p>
            )}
          </div>
        </div>

        {contactItems.length > 0 && (
          <div
            className={`text-[0.88em] min-w-0 ${metaColor} ${
              isCentered
                ? 'flex w-full flex-wrap justify-center gap-x-4 gap-y-1'
                : isSplit
                  ? 'w-[215px] shrink-0 flex flex-col items-end gap-1 text-right'
                  : 'flex w-full flex-wrap items-center gap-x-4 gap-y-1'
            }`}
          >
            {contactItems.map((item, idx) => {
              const Icon = item.icon;
              return (
                <span
                  key={idx}
                  className={`inline-flex items-center gap-1.5 min-w-0 max-w-full ${
                    isSplit ? 'justify-end' : ''
                  }`}
                >
                  <Icon className="h-3 w-3 shrink-0 opacity-75" />
                  <span className="break-words [overflow-wrap:anywhere]">{item.text}</span>
                </span>
              );
            })}
          </div>
        )}
      </header>
    );
  };

  const orderedAll: ResumeSectionKey[] = (resume.sectionOrder || []).filter(
    (k) => k !== 'documents'
  );
  const sidebarKeys: ResumeSectionKey[] = ['skills', 'languages', 'certifications'];
  const mainKeys = orderedAll.filter((k) => !sidebarKeys.includes(k));
  const orderedSidebarKeys = orderedAll.filter((k) => sidebarKeys.includes(k));
  const attachedDocuments = !resume.hiddenSections.includes('documents')
    ? resume.documents || []
    : [];

  const renderDarkSidebarBlock = () => {
    const personalIProps = interactiveProps('personal', true);
    return (
      <aside
        className="w-[33%] shrink-0 min-w-0 p-7 space-y-5 text-white"
        style={{ backgroundColor: accent }}
      >
        <div
          onClick={personalIProps.onClick}
          title={personalIProps.title}
          className={`space-y-4 min-w-0 ${personalIProps.className || ''}`}
        >
          {resume.showPhoto && resume.personal.photoUrl && (
            <img
              src={resume.personal.photoUrl}
              alt={resume.personal.fullName}
              referrerPolicy="no-referrer"
              className={`h-20 w-20 ${photoShapeClass} object-cover border border-white/35`}
            />
          )}
          <div className="min-w-0">
            <h1 className="text-[20px] font-extrabold tracking-tight text-white leading-tight break-words [overflow-wrap:anywhere]">
              {resume.personal.fullName || 'Your Name'}
            </h1>
            {resume.personal.jobTitle && (
              <p className="mt-1 text-[12.5px] font-semibold text-white/85 break-words [overflow-wrap:anywhere]">
                {resume.personal.jobTitle}
              </p>
            )}
          </div>
          <div className="space-y-1.5 text-[0.88em] text-white/85 border-t border-white/20 pt-3 min-w-0">
            {contactItems.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div key={idx} className="flex items-start gap-2 min-w-0">
                  <Icon className="h-3.5 w-3.5 mt-0.5 shrink-0 opacity-80" />
                  <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">
                    {item.text}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="space-y-4 min-w-0">
          {orderedSidebarKeys.map((key) => renderSection(key, true, true))}
        </div>
      </aside>
    );
  };

  const renderSoftSidebarBlock = () => {
    const personalIProps = interactiveProps('personal', false);
    return (
      <aside
        className="w-[33%] shrink-0 min-w-0 p-7 space-y-5"
        style={{ backgroundColor: `${accent}0E` }}
      >
        <div
          onClick={personalIProps.onClick}
          title={personalIProps.title}
          className={`space-y-4 min-w-0 ${personalIProps.className || ''}`}
        >
          {resume.showPhoto && resume.personal.photoUrl && (
            <img
              src={resume.personal.photoUrl}
              alt={resume.personal.fullName}
              referrerPolicy="no-referrer"
              className={`h-20 w-20 ${photoShapeClass} object-cover border`}
              style={{ borderColor: `${accent}44` }}
            />
          )}
          <div className="min-w-0">
            <h1 className="text-[20px] font-extrabold tracking-tight text-slate-950 leading-tight break-words [overflow-wrap:anywhere]">
              {resume.personal.fullName || 'Your Name'}
            </h1>
            {resume.personal.jobTitle && (
              <p
                className="mt-1 text-[12.5px] font-semibold break-words [overflow-wrap:anywhere]"
                style={{ color: accent }}
              >
                {resume.personal.jobTitle}
              </p>
            )}
          </div>
          <div className="space-y-1.5 text-[0.88em] text-slate-700 border-t border-slate-200/80 pt-3 min-w-0">
            {contactItems.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div key={idx} className="flex items-start gap-2 min-w-0">
                  <Icon className="h-3.5 w-3.5 mt-0.5 shrink-0 opacity-75" />
                  <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">
                    {item.text}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="space-y-4 min-w-0">
          {orderedSidebarKeys.map((key) => renderSection(key, true, false))}
        </div>
      </aside>
    );
  };

  const sheetBody = () => {
    // 1 & 2. Dark Sidebars (Left or Right)
    if (template.layout === 'sidebar-dark' || template.layout === 'sidebar-dark-right') {
      const darkLeft = template.layout === 'sidebar-dark';
      const mainBlock = (
        <div className={`flex-1 min-w-0 p-8 ${sizes.gap}`}>
          {mainKeys.map((key) => renderSection(key, false, false))}
        </div>
      );
      return (
        <div className="flex min-h-full min-w-0">
          {darkLeft ? (
            <>
              {renderDarkSidebarBlock()}
              {mainBlock}
            </>
          ) : (
            <>
              {mainBlock}
              {renderDarkSidebarBlock()}
            </>
          )}
        </div>
      );
    }

    // 3 & 4. Soft Tinted Two-Column Sidebars (Left or Right)
    if (template.layout === 'two-column-left' || template.layout === 'two-column-right') {
      const leftRail = template.layout === 'two-column-left';
      const mainBlock = (
        <div className={`flex-1 min-w-0 p-8 ${sizes.gap}`}>
          {mainKeys.map((key) => renderSection(key, false, false))}
        </div>
      );
      return (
        <div className="flex min-h-full min-w-0">
          {leftRail ? (
            <>
              {renderSoftSidebarBlock()}
              {mainBlock}
            </>
          ) : (
            <>
              {mainBlock}
              {renderSoftSidebarBlock()}
            </>
          )}
        </div>
      );
    }

    // 5. Full-Bleed Solid Dark Header Banner + 2/3 & 1/3 Body
    if (template.layout === 'header-banner') {
      return (
        <div className="flex flex-col min-h-full min-w-0">
          <div className="px-10 py-7 text-white min-w-0" style={{ backgroundColor: accent }}>
            {renderHeader(true)}
          </div>
          <div className="grid grid-cols-3 gap-7 p-9 flex-1 min-w-0">
            <div className={`col-span-2 min-w-0 ${sizes.gap}`}>
              {mainKeys.map((key) => renderSection(key, false))}
            </div>
            <div className="col-span-1 min-w-0 space-y-5">
              {orderedSidebarKeys.map((key) => renderSection(key, true))}
            </div>
          </div>
        </div>
      );
    }

    // 6. Soft Tinted Boxed Header Banner + 2/3 & 1/3 Body
    if (template.layout === 'header-soft-banner') {
      return (
        <div className={`${sizes.padding} flex flex-col min-h-full min-w-0 space-y-6`}>
          <div
            className="rounded-lg border px-6 py-5 min-w-0"
            style={{
              backgroundColor: `${accent}12`,
              borderColor: `${accent}30`,
              borderLeftWidth: 5,
              borderLeftColor: accent,
            }}
          >
            {renderHeader(false)}
          </div>
          <div className="grid grid-cols-3 gap-7 flex-1 min-w-0">
            <div className={`col-span-2 min-w-0 ${sizes.gap}`}>
              {mainKeys.map((key) => renderSection(key, false))}
            </div>
            <div className="col-span-1 min-w-0 space-y-5 border-l border-slate-200/80 pl-5">
              {orderedSidebarKeys.map((key) => renderSection(key, true))}
            </div>
          </div>
        </div>
      );
    }

    // 7. Swiss Asymmetric Left-Margin Column Grid
    if (template.layout === 'split-asym') {
      return (
        <div className={`${sizes.padding} ${sizes.gap} min-w-0`}>
          <div
            className="pb-4 border-b-2 min-w-0"
            style={{ borderColor: accent }}
          >
            {renderHeader(false)}
          </div>
          <div className="space-y-4 min-w-0">
            {orderedAll.map((key) => {
              if (!hasSectionContent(key)) return null;
              const iProps = interactiveProps(key, false);
              return (
                <section
                  key={key}
                  onClick={iProps.onClick}
                  title={iProps.title}
                  className={`flex items-start gap-5 pt-1 min-w-0 ${iProps.className || ''}`}
                >
                  <div className="w-[24%] shrink-0 pt-0.5">
                    <h3
                      className={`${sizes.sectionTitle} font-extrabold tracking-[0.11em] uppercase leading-snug`}
                      style={{ color: accent }}
                    >
                      {SECTION_LABELS[key]}
                    </h3>
                  </div>
                  <div className="flex-1 min-w-0 border-l border-slate-200 pl-5">
                    {renderSectionContent(key, false, false)}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      );
    }

    // 8. Modular Bento Cards
    if (template.layout === 'card-blocks') {
      const topCards = mainKeys.filter(hasSectionContent);
      const bottomCards = orderedSidebarKeys.filter(hasSectionContent);
      return (
        <div
          className="min-h-full min-w-0 p-7 space-y-3.5"
          style={{ backgroundColor: paperTone === 'pure-white' ? '#F1F5F9' : paperBgColor }}
        >
          <div
            className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs min-w-0"
            style={{ borderTopWidth: 4, borderTopColor: accent }}
          >
            {renderHeader(false)}
          </div>
          {topCards.map((key) => (
            <div
              key={key}
              className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs min-w-0"
            >
              {renderSection(key, false)}
            </div>
          ))}
          {bottomCards.length > 0 && (
            <div className="grid grid-cols-2 gap-3.5 min-w-0">
              {bottomCards.map((key, idx) => (
                <div
                  key={key}
                  className={`rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs min-w-0 ${
                    bottomCards.length === 1 || (bottomCards.length === 3 && idx === 0)
                      ? 'col-span-2'
                      : ''
                  }`}
                >
                  {renderSection(key, false)}
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    // 9. Continuous Vertical Timeline
    if (template.layout === 'timeline-vertical') {
      return (
        <div className={`${sizes.padding} ${sizes.gap} min-w-0`}>
          <div className="pb-4 border-b border-slate-200 min-w-0">{renderHeader(false)}</div>
          {orderedAll.map((key) =>
            renderSection(
              key,
              false,
              false,
              key === 'experience' || key === 'education'
            )
          )}
        </div>
      );
    }

    // 10. Bold Left Spine Stripe
    if (template.layout === 'left-spine') {
      return (
        <div className="flex min-h-full min-w-0">
          <div className="w-4 shrink-0" style={{ backgroundColor: accent }} />
          <div className="w-1 shrink-0" style={{ backgroundColor: `${accent}35` }} />
          <div className={`flex-1 min-w-0 ${sizes.padding} ${sizes.gap}`}>
            <div className="pb-4 border-b border-slate-200 min-w-0">{renderHeader(false)}</div>
            {orderedAll.map((key) => renderSection(key, false))}
          </div>
        </div>
      );
    }

    // 11. Full-Page Perimeter Accent Frame
    if (template.layout === 'framed-border') {
      return (
        <div className="min-h-full min-w-0 p-4">
          <div
            className="min-h-full min-w-0 border-2 p-7 flex flex-col space-y-4"
            style={{ borderColor: accent }}
          >
            <div
              className="pb-4 border-b min-w-0"
              style={{ borderColor: `${accent}44` }}
            >
              {renderHeader(false)}
            </div>
            <div className={`${sizes.gap} min-w-0`}>
              {orderedAll.map((key) => renderSection(key, false))}
            </div>
          </div>
        </div>
      );
    }

    // 12. Centered Initials Monogram
    if (template.layout === 'centered-monogram') {
      const initials = getInitials(resume.personal.fullName);
      return (
        <div className={`${sizes.padding} ${sizes.gap} min-w-0`}>
          <div className="flex flex-col items-center text-center pb-4 border-b border-slate-200 min-w-0">
            <div className="flex w-full items-center gap-4 mb-3">
              <div className="h-px flex-1" style={{ backgroundColor: `${accent}44` }} />
              <div
                className="flex h-11 w-11 items-center justify-center border-2 text-[14px] font-extrabold tracking-widest"
                style={{ borderColor: accent, color: accent }}
              >
                {initials}
              </div>
              <div className="h-px flex-1" style={{ backgroundColor: `${accent}44` }} />
            </div>
            {renderHeader(false, true)}
          </div>
          {orderedAll.map((key) => renderSection(key, false))}
        </div>
      );
    }

    // 13. Top Accent Bar
    if (template.layout === 'top-bar') {
      return (
        <div className="flex flex-col min-h-full min-w-0">
          <div className="h-3 w-full" style={{ backgroundColor: accent }} />
          <div className={`${sizes.padding} ${sizes.gap} min-w-0`}>
            <div className="pb-4 border-b border-slate-200 min-w-0">{renderHeader(false)}</div>
            {orderedAll.map((key) => renderSection(key, false))}
          </div>
        </div>
      );
    }

    // 14. Editorial Proportions
    if (template.layout === 'editorial') {
      return (
        <div className={`${sizes.padding} ${sizes.gap} min-w-0`}>
          <div
            className="pb-5 border-b-2 min-w-0"
            style={{ borderColor: `${accent}55` }}
          >
            {renderHeader(false)}
          </div>
          {orderedAll.map((key) => renderSection(key, false))}
        </div>
      );
    }

    // 15. Clean Single-Column
    return (
      <div className={`${sizes.padding} ${sizes.gap} min-w-0`}>
        <div className="pb-4 border-b border-slate-200 min-w-0">{renderHeader(false)}</div>
        {orderedAll.map((key) => renderSection(key, false))}
      </div>
    );
  };

  return (
    <div className={`flex flex-col items-start gap-5 ${className}`}>
      <div
        style={{
          width: paperDimensions.width * scale,
          height: paperDimensions.minHeight * scale,
        }}
        className="relative shrink-0"
      >
        <div
          id={printable ? 'print-document-sheet' : undefined}
          style={{
            width: paperDimensions.width,
            minHeight: paperDimensions.minHeight,
            fontFamily,
            backgroundColor: paperBgColor,
            transform: scale !== 1 ? `scale(${scale})` : undefined,
            transformOrigin: 'top left',
          }}
          className={`text-slate-900 shadow-[0_14px_40px_-12px_rgba(15,23,42,0.18)] ring-1 ring-slate-900/5 overflow-hidden ${sizes.base}`}
        >
          {sheetBody()}
        </div>
      </div>

      {attachedDocuments.map((docItem) => {
        const displayTitle =
          docItem.title?.trim() || DOC_CATEGORY_LABELS[docItem.category] || 'Document';
        const displayNote = docItem.notes?.trim() || '';
        return (
          <div
            key={docItem.id}
            style={{
              width: paperDimensions.width * scale,
              height: paperDimensions.minHeight * scale,
            }}
            className="relative shrink-0"
          >
            <div
              onClick={(e) => {
                if (onPreviewDocument) {
                  e.stopPropagation();
                  onPreviewDocument(docItem);
                } else if (onSelectSection) {
                  e.stopPropagation();
                  onSelectSection('documents');
                }
              }}
              title={onPreviewDocument ? 'Click to view full size' : undefined}
              style={{
                width: paperDimensions.width,
                height: paperDimensions.minHeight,
                fontFamily,
                backgroundColor: paperBgColor,
                transform: scale !== 1 ? `scale(${scale})` : undefined,
                transformOrigin: 'top left',
              }}
              className={`flex flex-col text-slate-900 shadow-[0_14px_40px_-12px_rgba(15,23,42,0.18)] ring-1 ring-slate-900/5 overflow-hidden ${
                onPreviewDocument || onSelectSection ? 'cursor-pointer hover:ring-rose-400/60' : ''
              }`}
            >
              <div className="h-2 w-full shrink-0" style={{ backgroundColor: accent }} />
              <div className="flex flex-1 flex-col p-10 overflow-hidden">
                <div className="mb-5 border-b border-slate-200 pb-3">
                  <div className="text-[16px] font-bold text-slate-950">{displayTitle}</div>
                  {displayNote && (
                    <div className="mt-1 text-[11.5px] text-slate-600">{displayNote}</div>
                  )}
                </div>
                <div className="flex flex-1 items-center justify-center overflow-hidden">
                  {docItem.previewImageUrl ? (
                    <img
                      src={docItem.previewImageUrl}
                      alt={displayTitle}
                      className="max-h-full max-w-full rounded border border-slate-200 bg-white object-contain shadow-xs"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-2 text-slate-400">
                      <FileText className="h-10 w-10" />
                      <span className="text-sm font-semibold text-slate-700">{displayTitle}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
