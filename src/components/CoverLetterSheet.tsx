import React from 'react';
import { Globe, Linkedin, Mail, MapPin, Phone } from 'lucide-react';
import { RESUME_TEMPLATES } from '../data/templates';
import type { CoverLetterDocument } from '../types/craftcv';

interface CoverLetterSheetProps {
  letter: CoverLetterDocument;
  printable?: boolean;
  scale?: number;
}

const FONT_CSS_MAP: Record<string, string> = {
  'Plus Jakarta Sans': "'Plus Jakarta Sans', system-ui, sans-serif",
  'DM Sans': "'DM Sans', system-ui, sans-serif",
  Lora: "'Lora', Georgia, serif",
  Merriweather: "'Merriweather', Georgia, serif",
};

function getInitials(fullName: string): string {
  const parts = (fullName || 'YN')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'CV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const CoverLetterSheet: React.FC<CoverLetterSheetProps> = ({
  letter,
  printable = false,
  scale = 1,
}) => {
  const template =
    RESUME_TEMPLATES.find((t) => t.id === letter.templateId) || RESUME_TEMPLATES[0];
  const accent = letter.accentColor || '#0F172A';
  const fontFamily = FONT_CSS_MAP[letter.fontFamily] || FONT_CSS_MAP['Plus Jakarta Sans'];
  const dims =
    letter.paperSize === 'letter'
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

  const isBanner =
    template.layout === 'header-banner' ||
    template.layout === 'sidebar-dark' ||
    template.layout === 'sidebar-dark-right';
  const isSoftBanner = template.layout === 'header-soft-banner';
  const isLeftSpine = template.layout === 'left-spine';
  const isFramed = template.layout === 'framed-border';
  const isCenteredMonogram = template.layout === 'centered-monogram';
  const isCentered = isCenteredMonogram || letter.headerLayout === 'centered';
  const isSplit = !isCentered && letter.headerLayout === 'split';

  const contactItems = [
    letter.senderEmail && { icon: Mail, text: letter.senderEmail },
    letter.senderPhone && { icon: Phone, text: letter.senderPhone },
    letter.senderLocation && { icon: MapPin, text: letter.senderLocation },
    letter.senderWebsite && { icon: Globe, text: letter.senderWebsite },
    letter.senderLinkedin && { icon: Linkedin, text: letter.senderLinkedin },
  ].filter(Boolean) as { icon: React.ComponentType<{ className?: string }>; text: string }[];

  const paragraphs = (letter.body || '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const hasHeader = Boolean(
    letter.senderName?.trim() ||
      letter.senderTitle?.trim() ||
      contactItems.length > 0 ||
      (letter.showPhoto && letter.senderPhotoUrl)
  );
  const hasRecipient = Boolean(
    letter.recipientName?.trim() ||
      letter.recipientTitle?.trim() ||
      letter.companyName?.trim() ||
      letter.companyAddress?.trim()
  );
  const hasMetaRow = Boolean(hasRecipient || letter.date?.trim());
  const hasBody = Boolean(letter.salutation?.trim() || paragraphs.length > 0);
  const hasFooter = Boolean(
    letter.closing?.trim() || (hasBody && letter.senderName?.trim())
  );
  const hasBelowHeader = Boolean(hasMetaRow || letter.subject?.trim() || hasBody || hasFooter);

  const renderHeaderBlock = (inverse = false) => {
    if (!hasHeader) return null;
    const nameClass = inverse ? 'text-white' : 'text-slate-950';
    const titleStyle = inverse ? undefined : { color: accent };
    const titleClass = inverse ? 'text-white/90' : '';
    const contactClass = inverse ? 'text-white/85' : 'text-slate-600';

    return (
      <header
        className={`flex min-w-0 ${
          isCentered
            ? 'flex-col items-center text-center gap-3'
            : isSplit
              ? 'items-start justify-between gap-6'
              : 'flex-col items-start gap-2.5'
        }`}
      >
        <div
          className={`flex items-center gap-4 min-w-0 ${
            isCentered ? 'flex-col w-full text-center' : isSplit ? 'flex-1' : 'w-full'
          }`}
        >
          {letter.showPhoto && letter.senderPhotoUrl && (
            <img
              src={letter.senderPhotoUrl}
              alt={letter.senderName || 'Profile'}
              referrerPolicy="no-referrer"
              className={`h-14 w-14 ${photoShapeClass} object-cover border-2 shrink-0`}
              style={{ borderColor: inverse ? 'rgba(255,255,255,0.4)' : `${accent}44` }}
            />
          )}
          <div className={isCentered ? 'w-full min-w-0' : 'flex-1 min-w-0'}>
            {letter.senderName?.trim() && (
              <h1
                className={`text-[25px] font-extrabold tracking-tight leading-tight break-words ${nameClass}`}
              >
                {letter.senderName}
              </h1>
            )}
            {letter.senderTitle?.trim() && (
              <p
                className={`mt-0.5 text-[14px] font-semibold break-words ${titleClass}`}
                style={titleStyle}
              >
                {letter.senderTitle}
              </p>
            )}
          </div>
        </div>

        {contactItems.length > 0 && (
          <div
            className={`text-[11.5px] min-w-0 ${contactClass} ${
              isCentered
                ? 'flex w-full flex-wrap justify-center gap-x-4 gap-y-1'
                : isSplit
                  ? 'w-[225px] shrink-0 space-y-1 text-right'
                  : 'flex w-full flex-wrap items-center gap-x-4 gap-y-1'
            }`}
          >
            {contactItems.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={idx}
                  className={`flex items-center gap-1.5 min-w-0 max-w-full ${
                    isSplit ? 'justify-end' : ''
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 opacity-75" />
                  <span className="break-words [overflow-wrap:anywhere]">{item.text}</span>
                </div>
              );
            })}
          </div>
        )}
      </header>
    );
  };

  const renderLetterBody = () => (
    <>
      {hasMetaRow && (
        <div className="flex flex-wrap items-start justify-between gap-4 text-[12px] text-slate-600 min-w-0">
          {hasRecipient && (
            <div className="min-w-0 flex-1 space-y-0.5">
              {letter.recipientName?.trim() && (
                <p className="font-semibold text-slate-900 break-words [overflow-wrap:anywhere]">
                  {letter.recipientName}
                </p>
              )}
              {letter.recipientTitle?.trim() && (
                <p className="break-words [overflow-wrap:anywhere]">{letter.recipientTitle}</p>
              )}
              {letter.companyName?.trim() && (
                <p className="font-medium text-slate-800 break-words [overflow-wrap:anywhere]">
                  {letter.companyName}
                </p>
              )}
              {letter.companyAddress?.trim() && (
                <p className="break-words [overflow-wrap:anywhere]">{letter.companyAddress}</p>
              )}
            </div>
          )}
          {letter.date?.trim() && (
            <p className="text-slate-500 tabular-nums shrink-0 ml-auto">{letter.date}</p>
          )}
        </div>
      )}

      {letter.subject?.trim() && (
        <div
          className="py-2 px-3.5 rounded-md text-[12.5px] font-semibold text-slate-900 break-words [overflow-wrap:anywhere]"
          style={{ backgroundColor: `${accent}0D` }}
        >
          Re: {letter.subject}
        </div>
      )}

      {hasBody && (
        <div className="space-y-4 text-slate-800 min-w-0">
          {letter.salutation?.trim() && (
            <p className="font-medium text-slate-900 break-words [overflow-wrap:anywhere]">
              {letter.salutation}
            </p>
          )}
          {paragraphs.map((para, idx) => (
            <p key={idx} className="whitespace-pre-line break-words [overflow-wrap:anywhere]">
              {para}
            </p>
          ))}
        </div>
      )}

      {hasFooter && (
        <footer className="pt-2 space-y-2 min-w-0">
          {letter.closing?.trim() && (
            <p className="text-slate-700 break-words [overflow-wrap:anywhere]">
              {letter.closing}
            </p>
          )}
          {letter.senderName?.trim() && (
            <p className="font-bold text-slate-950 text-[14px] break-words [overflow-wrap:anywhere]">
              {letter.senderName}
            </p>
          )}
        </footer>
      )}
    </>
  );

  return (
    <div
      style={{
        width: dims.width * scale,
        minHeight: dims.minHeight * scale,
      }}
      className="relative shrink-0"
    >
      <div
        id={printable ? 'print-document-sheet' : undefined}
        style={{
          width: dims.width,
          minHeight: dims.minHeight,
          fontFamily,
          backgroundColor: paperBgColor,
          transform: scale !== 1 ? `scale(${scale})` : undefined,
          transformOrigin: 'top left',
        }}
        className="text-slate-900 shadow-[0_14px_40px_-12px_rgba(15,23,42,0.18)] ring-1 ring-slate-900/5 overflow-hidden text-[12.5px] leading-[1.68]"
      >
        {isBanner ? (
          <div className="flex flex-col" style={{ minHeight: dims.minHeight }}>
            {hasHeader && (
              <div className="px-14 py-8 text-white" style={{ backgroundColor: accent }}>
                {renderHeaderBlock(true)}
              </div>
            )}
            <div className="px-14 py-10 space-y-7">{renderLetterBody()}</div>
          </div>
        ) : isLeftSpine ? (
          <div className="flex" style={{ minHeight: dims.minHeight }}>
            <div className="w-4 shrink-0" style={{ backgroundColor: accent }} />
            <div className="w-1 shrink-0" style={{ backgroundColor: `${accent}35` }} />
            <div className="flex-1 min-w-0 px-12 py-11 space-y-7">
              {hasHeader && (
                <div className={hasBelowHeader ? 'border-b border-slate-200 pb-6' : ''}>
                  {renderHeaderBlock(false)}
                </div>
              )}
              {renderLetterBody()}
            </div>
          </div>
        ) : isFramed ? (
          <div className="p-5 flex" style={{ minHeight: dims.minHeight }}>
            <div
              className="flex-1 min-w-0 border-2 px-11 py-10 space-y-7"
              style={{ borderColor: accent }}
            >
              {hasHeader && (
                <div
                  className={hasBelowHeader ? 'border-b pb-6' : ''}
                  style={hasBelowHeader ? { borderColor: `${accent}44` } : undefined}
                >
                  {renderHeaderBlock(false)}
                </div>
              )}
              {renderLetterBody()}
            </div>
          </div>
        ) : (
          <>
            <div className="h-2.5 w-full" style={{ backgroundColor: accent }} />
            <div className="px-14 py-11 space-y-7">
              {isCenteredMonogram && letter.senderName?.trim() && (
                <div className="flex w-full items-center gap-4 -mb-2">
                  <div className="h-px flex-1" style={{ backgroundColor: `${accent}44` }} />
                  <div
                    className="flex h-11 w-11 items-center justify-center border-2 text-[14px] font-extrabold tracking-widest"
                    style={{ borderColor: accent, color: accent }}
                  >
                    {getInitials(letter.senderName)}
                  </div>
                  <div className="h-px flex-1" style={{ backgroundColor: `${accent}44` }} />
                </div>
              )}

              {hasHeader &&
                (isSoftBanner ? (
                  <div
                    className="rounded-lg border px-6 py-5"
                    style={{
                      backgroundColor: `${accent}12`,
                      borderColor: `${accent}30`,
                      borderLeftWidth: 5,
                      borderLeftColor: accent,
                    }}
                  >
                    {renderHeaderBlock(false)}
                  </div>
                ) : (
                  <div className={hasBelowHeader ? 'border-b border-slate-200 pb-6' : ''}>
                    {renderHeaderBlock(false)}
                  </div>
                ))}

              {renderLetterBody()}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
