import { jsPDF } from 'jspdf';
import { RESUME_TEMPLATES } from '../data/templates';
import type {
  CoverLetterDocument,
  DocumentCategory,
  ResumeDocument,
  ResumeSectionKey,
} from '../types/craftcv';
import { recordPdfDownload } from './downloadStats';

type Rgb = [number, number, number];

function hexToRgb(hex: string): Rgb {
  const clean = (hex || '#0F172A').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [15, 23, 42];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function blendWithWhite(rgb: Rgb, alpha: number): Rgb {
  return [
    Math.round(rgb[0] * alpha + 255 * (1 - alpha)),
    Math.round(rgb[1] * alpha + 255 * (1 - alpha)),
    Math.round(rgb[2] * alpha + 255 * (1 - alpha)),
  ];
}

function sanitizePdfText(input: string): string {
  return (input || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/[\u2713\u2714]/g, '*')
    .replace(/[^\x20-\x7E\xA0-\xFF\u2013\u2014\u2022\n]/g, ' ')
    .replace(/[ \t]+\n/g, '\n');
}

function mapPdfFont(fontFamily: string): 'helvetica' | 'times' {
  const lower = (fontFamily || '').toLowerCase();
  if (lower.includes('lora') || lower.includes('merriweather') || lower.includes('serif')) {
    return 'times';
  }
  return 'helvetica';
}

function safeFileName(base: string, suffix: string): string {
  const clean = (base || 'CraftCV_Document')
    .trim()
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 48);
  return `${clean || 'CraftCV_Document'}_${suffix}.pdf`;
}

function triggerPdfDownload(doc: jsPDF, filename: string): void {
  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  recordPdfDownload();
}

function getInitials(fullName: string): string {
  const parts = (fullName || 'YN')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'CV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

async function loadPhotoAsSquareJpeg(url: string): Promise<string | null> {
  if (!url) return null;
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      if (!url.startsWith('data:')) {
        el.crossOrigin = 'anonymous';
      }
      const timeout = window.setTimeout(() => reject(new Error('Image timeout')), 3500);
      el.onload = () => {
        window.clearTimeout(timeout);
        resolve(el);
      };
      el.onerror = () => {
        window.clearTimeout(timeout);
        reject(new Error('Image load failed'));
      };
      el.src = url;
    });

    const side = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
    if (!side) return null;
    const sx = Math.max(0, Math.floor(((img.naturalWidth || img.width) - side) / 2));
    const sy = Math.max(0, Math.floor(((img.naturalHeight || img.height) - side) / 2));

    const canvas = document.createElement('canvas');
    canvas.width = 240;
    canvas.height = 240;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 240, 240);
    ctx.drawImage(img, sx, sy, side, side, 0, 0, 240, 240);
    return canvas.toDataURL('image/jpeg', 0.9);
  } catch {
    return null;
  }
}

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

export async function downloadResumePdf(resume: ResumeDocument): Promise<void> {
  const template =
    RESUME_TEMPLATES.find((t) => t.id === resume.templateId) || RESUME_TEMPLATES[0];
  const format = resume.paperSize === 'letter' ? 'letter' : 'a4';
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format,
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const pdfFont = mapPdfFont(resume.fontFamily);
  const accentRgb = hexToRgb(resume.accentColor || '#0F172A');
  const railBgRgb = blendWithWhite(accentRgb, 0.06);
  const ruleTintRgb = blendWithWhite(accentRgb, 0.25);
  const shadedBgRgb = blendWithWhite(accentRgb, 0.08);

  const paperTone = template.paperTone || 'pure-white';
  const paperBgRgb: Rgb | null =
    template.layout === 'card-blocks' && paperTone === 'pure-white'
      ? [241, 245, 249]
      : paperTone === 'warm-ivory'
        ? [251, 249, 245]
        : paperTone === 'cool-paper'
          ? [248, 250, 252]
          : paperTone === 'tinted-soft'
            ? blendWithWhite(accentRgb, 0.035)
            : null;

  const scaleFactor =
    resume.fontSize === 'compact' ? 0.92 : resume.fontSize === 'comfortable' ? 1.07 : 1;
  const fsBody = 9.5 * scaleFactor;
  const fsSmall = 8.4 * scaleFactor;
  const fsSection = 9.2 * scaleFactor;
  const fsName = 19 * scaleFactor;
  const fsTitle = 11 * scaleFactor;
  const lineH = fsBody * 1.42;
  const smallLineH = fsSmall * 1.38;

  const hiddenSet = new Set(resume.hiddenSections || []);
  const isVisible = (k: ResumeSectionKey) => !hiddenSet.has(k);
  const sectionOrder = (resume.sectionOrder || []).filter((k) => k !== 'documents' && isVisible(k));

  const photoDataUrl =
    resume.showPhoto && resume.personal.photoUrl
      ? await loadPhotoAsSquareJpeg(resume.personal.photoUrl)
      : null;

  const customLinkStrings = (resume.personal.customLinks || [])
    .filter((l) => l.url?.trim() || l.label?.trim())
    .map((l) => (l.label?.trim() && l.url?.trim() ? `${l.label.trim()}: ${l.url.trim()}` : (l.url || l.label || '').trim()));

  const contactStrings = [
    resume.personal.email,
    resume.personal.phone,
    resume.personal.location,
    resume.personal.website,
    resume.personal.linkedin,
    resume.personal.github,
    resume.personal.twitter,
    ...customLinkStrings,
  ]
    .map((s) => sanitizePdfText(s || '').trim())
    .filter(Boolean);

  const isDarkSidebar =
    template.layout === 'sidebar-dark' || template.layout === 'sidebar-dark-right';
  const isTwoCol =
    template.layout === 'two-column-left' ||
    template.layout === 'two-column-right' ||
    isDarkSidebar;
  const isBanner = template.layout === 'header-banner';
  const isSoftBanner = template.layout === 'header-soft-banner';
  const isTopBar = template.layout === 'top-bar';
  const isLeftSpine = template.layout === 'left-spine';
  const isFramed = template.layout === 'framed-border';
  const isSplitAsym = template.layout === 'split-asym';
  const isCardBlocks = template.layout === 'card-blocks';
  const isTimeline = template.layout === 'timeline-vertical';
  const isCenteredMonogram = template.layout === 'centered-monogram';

  const headingStyle =
    template.headingStyle || (template.layout === 'editorial' ? 'editorial-line' : 'underline');
  const skillStyle = template.skillStyle || 'inline';

  const paintPageBackdrop = () => {
    if (paperBgRgb) {
      doc.setFillColor(paperBgRgb[0], paperBgRgb[1], paperBgRgb[2]);
      doc.rect(0, 0, pageW, pageH, 'F');
    }
    if (isFramed) {
      doc.setDrawColor(accentRgb[0], accentRgb[1], accentRgb[2]);
      doc.setLineWidth(1.8);
      doc.rect(18, 18, pageW - 36, pageH - 36, 'S');
    }
    if (isLeftSpine) {
      doc.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
      doc.rect(0, 0, 14, pageH, 'F');
      const spineTint = blendWithWhite(accentRgb, 0.25);
      doc.setFillColor(spineTint[0], spineTint[1], spineTint[2]);
      doc.rect(14, 0, 3, pageH, 'F');
    }
  };

  const drawWrapped = (
    text: string,
    x: number,
    y: number,
    maxW: number,
    fontSize: number,
    lh: number,
    color: Rgb,
    style: 'normal' | 'bold' | 'italic' = 'normal',
    bottomMargin: number,
    onNewPage?: () => number,
    dryRun = false
  ): number => {
    const clean = sanitizePdfText(text).trim();
    if (!clean) return y;
    doc.setFont(pdfFont, style);
    doc.setFontSize(fontSize);
    if (!dryRun) doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(clean, maxW) as string[];
    let cursor = y;
    for (const line of lines) {
      if (!dryRun && cursor + lh > pageH - bottomMargin) {
        doc.addPage();
        cursor = onNewPage ? onNewPage() : 42;
        doc.setFont(pdfFont, style);
        doc.setFontSize(fontSize);
        doc.setTextColor(color[0], color[1], color[2]);
      }
      if (!dryRun) {
        doc.text(line, x, cursor);
      }
      cursor += lh;
    }
    return cursor;
  };

  const drawSectionHeading = (
    label: string,
    x: number,
    y: number,
    w: number,
    bottomMargin: number,
    onNewPage?: () => number,
    darkBg = false,
    dryRun = false
  ): number => {
    let cursor = y;
    if (!dryRun && cursor + 28 > pageH - bottomMargin) {
      doc.addPage();
      cursor = onNewPage ? onNewPage() : 42;
    }
    const headColor: Rgb = darkBg ? [255, 255, 255] : accentRgb;
    const upper = label.toUpperCase();

    if (headingStyle === 'pill-badge') {
      doc.setFont(pdfFont, 'bold');
      doc.setFontSize(fsSmall);
      const badgeW = doc.getTextWidth(upper) + 12;
      if (!dryRun) {
        const bgCol: Rgb = darkBg ? blendWithWhite(accentRgb, 0.72) : accentRgb;
        doc.setFillColor(bgCol[0], bgCol[1], bgCol[2]);
        doc.roundedRect(x, cursor - 9, badgeW, 13, 2, 2, 'F');
        doc.setTextColor(255, 255, 255);
        doc.text(upper, x + 6, cursor + 0.5);
      }
      return cursor + 16;
    }

    if (headingStyle === 'double-rule') {
      if (!dryRun) {
        doc.setDrawColor(ruleTintRgb[0], ruleTintRgb[1], ruleTintRgb[2]);
        doc.setLineWidth(0.5);
        doc.line(x, cursor - 10, x + w, cursor - 10);
        doc.setFont(pdfFont, 'bold');
        doc.setFontSize(fsSection);
        doc.setTextColor(headColor[0], headColor[1], headColor[2]);
        doc.text(upper, x, cursor);
        doc.setDrawColor(headColor[0], headColor[1], headColor[2]);
        doc.setLineWidth(1.1);
        doc.line(x, cursor + 4, x + w, cursor + 4);
      }
      return cursor + 17;
    }

    if (headingStyle === 'shaded-band') {
      if (!dryRun) {
        const bandColor: Rgb = darkBg ? blendWithWhite(accentRgb, 0.8) : shadedBgRgb;
        doc.setFillColor(bandColor[0], bandColor[1], bandColor[2]);
        doc.roundedRect(x, cursor - 10, w, 15, 2, 2, 'F');
        doc.setFont(pdfFont, 'bold');
        doc.setFontSize(fsSection);
        doc.setTextColor(headColor[0], headColor[1], headColor[2]);
        doc.text(upper, x + 5, cursor + 1);
      }
      return cursor + 16;
    }

    if (headingStyle === 'left-border') {
      if (!dryRun) {
        doc.setFillColor(headColor[0], headColor[1], headColor[2]);
        doc.rect(x, cursor - 8, 2.5, 10, 'F');
        doc.setFont(pdfFont, 'bold');
        doc.setFontSize(fsSection);
        doc.setTextColor(headColor[0], headColor[1], headColor[2]);
        doc.text(upper, x + 7, cursor);
      }
      return cursor + 14;
    }

    if (!dryRun) {
      doc.setFont(pdfFont, 'bold');
      doc.setFontSize(fsSection);
      doc.setTextColor(headColor[0], headColor[1], headColor[2]);
      doc.text(upper, x, cursor);

      if (headingStyle === 'editorial-line') {
        const labelW = doc.getTextWidth(upper);
        if (darkBg) doc.setDrawColor(203, 213, 225);
        else doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.75);
        if (x + labelW + 8 < x + w) {
          doc.line(x + labelW + 8, cursor - 3, x + w, cursor - 3);
        }
      } else if (headingStyle === 'underline') {
        if (darkBg) doc.setDrawColor(203, 213, 225);
        else doc.setDrawColor(ruleTintRgb[0], ruleTintRgb[1], ruleTintRgb[2]);
        doc.setLineWidth(0.85);
        doc.line(x, cursor + 4, x + w, cursor + 4);
      }
    }
    return cursor + 16;
  };

  const hasSectionData = (key: ResumeSectionKey): boolean => {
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

  const renderSectionToColumn = (
    key: ResumeSectionKey,
    colX: number,
    startY: number,
    colW: number,
    compactSidebar: boolean,
    bottomMargin: number,
    onNewPage?: () => number,
    darkBg = false,
    options: { skipHeading?: boolean; dryRun?: boolean; timeline?: boolean } = {}
  ): number => {
    if (!hasSectionData(key)) return startY;
    const { skipHeading = false, dryRun = false, timeline = false } = options;
    let y = startY;

    const ensureSpace = (needed: number) => {
      if (!dryRun && y + needed > pageH - bottomMargin) {
        doc.addPage();
        y = onNewPage ? onNewPage() : 42;
      }
    };

    if (!skipHeading) {
      y = drawSectionHeading(
        SECTION_LABELS[key],
        colX,
        y,
        colW,
        bottomMargin,
        onNewPage,
        darkBg,
        dryRun
      );
    }

    switch (key) {
      case 'summary': {
        const paras = resume.summary.split('\n').filter((p) => p.trim());
        for (const p of paras) {
          y = drawWrapped(
            p,
            colX,
            y,
            colW,
            fsBody,
            lineH,
            darkBg ? [241, 245, 249] : [51, 65, 85],
            'normal',
            bottomMargin,
            onNewPage,
            dryRun
          );
          y += 3;
        }
        return y + 7;
      }

      case 'experience': {
        const indentX = timeline ? colX + 14 : colX;
        const innerW = timeline ? colW - 14 : colW;
        const spineStartY = y - 2;
        for (const exp of resume.experience) {
          ensureSpace(34);
          if (timeline && !dryRun) {
            doc.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
            doc.circle(colX + 4, y - 3, 2.5, 'F');
          }
          const role = sanitizePdfText(exp.role || '').trim();
          const company = sanitizePdfText(exp.company || '').trim();
          const dateRange = sanitizePdfText(
            [exp.startDate?.trim(), exp.endDate?.trim()].filter(Boolean).join(' - ')
          ).trim();

          doc.setFont(pdfFont, 'normal');
          doc.setFontSize(fsSmall);
          const dateW = dateRange ? doc.getTextWidth(dateRange) + 8 : 0;
          const titleMaxW = Math.max(100, innerW - dateW);

          doc.setFont(pdfFont, 'bold');
          doc.setFontSize(fsBody);
          const headline = [role, company].filter(Boolean).join(' · ');
          const headLines = headline ? (doc.splitTextToSize(headline, titleMaxW) as string[]) : [];

          if (dateRange && !dryRun) {
            doc.setFont(pdfFont, 'normal');
            doc.setFontSize(fsSmall);
            doc.setTextColor(100, 116, 139);
            doc.text(dateRange, indentX + innerW, y, { align: 'right' });
          }

          doc.setFont(pdfFont, 'bold');
          doc.setFontSize(fsBody);
          if (!dryRun) doc.setTextColor(15, 23, 42);
          for (const hl of headLines) {
            if (!dryRun) doc.text(hl, indentX, y);
            y += lineH;
          }
          if (!headLines.length && dateRange) {
            y += lineH;
          }

          if (exp.location?.trim()) {
            if (!dryRun) {
              doc.setFont(pdfFont, 'normal');
              doc.setFontSize(fsSmall);
              doc.setTextColor(100, 116, 139);
              doc.text(sanitizePdfText(exp.location.trim()), indentX, y);
            }
            y += smallLineH;
          }

          const bullets = (exp.highlights || '')
            .split('\n')
            .map((l) => l.trim().replace(/^[•\-*]\s*/, ''))
            .filter(Boolean);

          for (const b of bullets) {
            ensureSpace(lineH);
            if (!dryRun) {
              doc.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
              doc.circle(indentX + 3, y - 3, 1.5, 'F');
            }
            y = drawWrapped(
              b,
              indentX + 11,
              y,
              innerW - 11,
              fsBody,
              lineH,
              [51, 65, 85],
              'normal',
              bottomMargin,
              onNewPage,
              dryRun
            );
          }
          y += 7;
        }
        if (timeline && !dryRun && y > spineStartY + 10) {
          doc.setDrawColor(ruleTintRgb[0], ruleTintRgb[1], ruleTintRgb[2]);
          doc.setLineWidth(1.1);
          doc.line(colX + 4, spineStartY, colX + 4, y - 10);
        }
        return y + 4;
      }

      case 'education': {
        const indentX = timeline ? colX + 14 : colX;
        const innerW = timeline ? colW - 14 : colW;
        const spineStartY = y - 2;
        for (const edu of resume.education) {
          ensureSpace(28);
          if (timeline && !dryRun) {
            doc.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
            doc.circle(colX + 4, y - 3, 2.5, 'F');
          }
          const deg = sanitizePdfText(edu.degree || '').trim();
          const dateRange = sanitizePdfText(
            [edu.startDate?.trim(), edu.endDate?.trim()].filter(Boolean).join(' - ')
          ).trim();

          if (!compactSidebar && dateRange && !dryRun) {
            doc.setFont(pdfFont, 'normal');
            doc.setFontSize(fsSmall);
            doc.setTextColor(100, 116, 139);
            doc.text(dateRange, indentX + innerW, y, { align: 'right' });
          }

          if (deg) {
            const degMaxW = !compactSidebar && dateRange ? innerW - 85 : innerW;
            y = drawWrapped(
              deg,
              indentX,
              y,
              degMaxW,
              fsBody,
              lineH,
              [15, 23, 42],
              'bold',
              bottomMargin,
              onNewPage,
              dryRun
            );
          } else if (!compactSidebar && dateRange) {
            y += lineH;
          }

          const schoolLine = [edu.school?.trim(), edu.location?.trim()].filter(Boolean).join(', ');
          if (schoolLine) {
            y = drawWrapped(
              schoolLine,
              indentX,
              y,
              innerW,
              fsBody,
              lineH,
              [71, 85, 105],
              'normal',
              bottomMargin,
              onNewPage,
              dryRun
            );
          }
          if (compactSidebar && dateRange) {
            y = drawWrapped(
              dateRange,
              indentX,
              y,
              innerW,
              fsSmall,
              smallLineH,
              [100, 116, 139],
              'normal',
              bottomMargin,
              onNewPage,
              dryRun
            );
          }
          if (edu.details?.trim()) {
            y = drawWrapped(
              edu.details.trim(),
              indentX,
              y,
              innerW,
              fsSmall,
              smallLineH,
              [71, 85, 105],
              'normal',
              bottomMargin,
              onNewPage,
              dryRun
            );
          }
          y += 5;
        }
        if (timeline && !dryRun && y > spineStartY + 10) {
          doc.setDrawColor(ruleTintRgb[0], ruleTintRgb[1], ruleTintRgb[2]);
          doc.setLineWidth(1.1);
          doc.line(colX + 4, spineStartY, colX + 4, y - 8);
        }
        return y + 5;
      }

      case 'skills': {
        const textCol: Rgb = darkBg ? [241, 245, 249] : [51, 65, 85];
        const dotCol: Rgb = darkBg ? [255, 255, 255] : accentRgb;

        if (skillStyle === 'chips') {
          doc.setFont(pdfFont, 'normal');
          doc.setFontSize(fsSmall);
          let cx = colX;
          const chipH = 14;
          for (const sk of resume.skills) {
            const clean = sanitizePdfText(sk);
            const chipW = Math.min(colW, doc.getTextWidth(clean) + 12);
            if (cx + chipW > colX + colW) {
              cx = colX;
              y += chipH + 4;
            }
            ensureSpace(chipH + 4);
            if (!dryRun) {
              if (darkBg) {
                const bg = blendWithWhite(accentRgb, 0.85);
                doc.setFillColor(bg[0], bg[1], bg[2]);
                doc.setDrawColor(203, 213, 225);
              } else {
                doc.setFillColor(248, 250, 252);
                doc.setDrawColor(203, 213, 225);
              }
              doc.setLineWidth(0.5);
              doc.roundedRect(cx, y - 9.5, chipW, chipH, 2.5, 2.5, 'FD');
              doc.setTextColor(darkBg ? 255 : 30, darkBg ? 255 : 41, darkBg ? 255 : 59);
              doc.text(clean, cx + 6, y);
            }
            cx += chipW + 5;
          }
          return y + 14;
        }

        if (skillStyle === 'bars') {
          const cols = compactSidebar ? 1 : 2;
          const cellGap = 14;
          const cellW = cols === 1 ? colW : (colW - cellGap) / 2;
          for (let i = 0; i < resume.skills.length; i += cols) {
            ensureSpace(20);
            for (let c = 0; c < cols; c++) {
              const sk = resume.skills[i + c];
              if (!sk) continue;
              const bx = colX + c * (cellW + cellGap);
              const pct = SKILL_BAR_LEVELS[(i + c) % SKILL_BAR_LEVELS.length] / 100;
              if (!dryRun) {
                doc.setFont(pdfFont, 'normal');
                doc.setFontSize(fsSmall);
                doc.setTextColor(textCol[0], textCol[1], textCol[2]);
                doc.text(sanitizePdfText(sk).slice(0, 26), bx, y);

                const trackCol: Rgb = darkBg ? blendWithWhite(accentRgb, 0.78) : [226, 232, 240];
                doc.setFillColor(trackCol[0], trackCol[1], trackCol[2]);
                doc.roundedRect(bx, y + 3, cellW, 3.5, 1.5, 1.5, 'F');
                doc.setFillColor(dotCol[0], dotCol[1], dotCol[2]);
                doc.roundedRect(bx, y + 3, cellW * pct, 3.5, 1.5, 1.5, 'F');
              }
            }
            y += 17;
          }
          return y + 6;
        }

        if (skillStyle === 'grid-boxed') {
          const cols = compactSidebar ? 1 : 2;
          const cellGap = 6;
          const cellW = cols === 1 ? colW : (colW - cellGap) / 2;
          for (let i = 0; i < resume.skills.length; i += cols) {
            ensureSpace(19);
            for (let c = 0; c < cols; c++) {
              const sk = resume.skills[i + c];
              if (!sk) continue;
              const bx = colX + c * (cellW + cellGap);
              if (!dryRun) {
                if (darkBg) {
                  const bg = blendWithWhite(accentRgb, 0.85);
                  doc.setFillColor(bg[0], bg[1], bg[2]);
                  doc.setDrawColor(203, 213, 225);
                } else {
                  doc.setFillColor(255, 255, 255);
                  doc.setDrawColor(226, 232, 240);
                }
                doc.setLineWidth(0.5);
                doc.roundedRect(bx, y - 9.5, cellW, 14.5, 2, 2, 'FD');
                if (!darkBg) {
                  doc.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
                  doc.rect(bx, y - 9.5, 2.2, 14.5, 'F');
                }
                doc.setFont(pdfFont, 'normal');
                doc.setFontSize(fsSmall);
                doc.setTextColor(textCol[0], textCol[1], textCol[2]);
                doc.text(sanitizePdfText(sk).slice(0, 24), bx + 6, y + 0.5);
              }
            }
            y += 18;
          }
          return y + 5;
        }

        if (compactSidebar || skillStyle === 'dots') {
          for (const sk of resume.skills) {
            ensureSpace(lineH);
            if (!dryRun) {
              doc.setFillColor(dotCol[0], dotCol[1], dotCol[2]);
              doc.circle(colX + 3, y - 3, 1.5, 'F');
            }
            y = drawWrapped(
              sk,
              colX + 10,
              y,
              colW - 10,
              fsSmall,
              smallLineH,
              textCol,
              'normal',
              bottomMargin,
              onNewPage,
              dryRun
            );
          }
          return y + 8;
        }

        y = drawWrapped(
          resume.skills.join('  ·  '),
          colX,
          y,
          colW,
          fsBody,
          lineH,
          textCol,
          'normal',
          bottomMargin,
          onNewPage,
          dryRun
        );
        return y + 8;
      }

      case 'projects': {
        for (const proj of resume.projects) {
          ensureSpace(26);
          const nameLine = [proj.name?.trim(), proj.role?.trim()].filter(Boolean).join(' · ');
          if (proj.link?.trim() && !dryRun) {
            doc.setFont(pdfFont, 'normal');
            doc.setFontSize(fsSmall);
            doc.setTextColor(100, 116, 139);
            doc.text(sanitizePdfText(proj.link.trim()), colX + colW, y, { align: 'right' });
          }
          if (nameLine) {
            const titleW = proj.link?.trim() ? colW - 120 : colW;
            y = drawWrapped(
              nameLine,
              colX,
              y,
              Math.max(90, titleW),
              fsBody,
              lineH,
              [15, 23, 42],
              'bold',
              bottomMargin,
              onNewPage,
              dryRun
            );
          }
          if (proj.description?.trim()) {
            y = drawWrapped(
              proj.description.trim(),
              colX,
              y,
              colW,
              fsBody,
              lineH,
              [51, 65, 85],
              'normal',
              bottomMargin,
              onNewPage,
              dryRun
            );
          }
          y += 6;
        }
        return y + 4;
      }

      case 'certifications': {
        const primaryCol: Rgb = darkBg ? [255, 255, 255] : [15, 23, 42];
        const yearCol: Rgb = darkBg ? [203, 213, 225] : [100, 116, 139];
        for (const cert of resume.certifications) {
          ensureSpace(18);
          if (cert.year?.trim() && !dryRun) {
            doc.setFont(pdfFont, 'normal');
            doc.setFontSize(fsSmall);
            doc.setTextColor(yearCol[0], yearCol[1], yearCol[2]);
            doc.text(sanitizePdfText(cert.year.trim()), colX + colW, y, { align: 'right' });
          }
          const certLabel = [cert.name?.trim(), cert.issuer?.trim()].filter(Boolean).join(' · ');
          if (certLabel) {
            y = drawWrapped(
              certLabel,
              colX,
              y,
              cert.year?.trim() ? colW - 42 : colW,
              fsBody,
              lineH,
              primaryCol,
              'normal',
              bottomMargin,
              onNewPage,
              dryRun
            );
          }
          y += 2;
        }
        return y + 6;
      }

      case 'languages': {
        const langCol: Rgb = darkBg ? [241, 245, 249] : [51, 65, 85];
        if (compactSidebar) {
          for (const lang of resume.languages) {
            const label = lang.level?.trim()
              ? `${lang.name?.trim()} (${lang.level.trim()})`
              : lang.name?.trim() || '';
            if (!label) continue;
            y = drawWrapped(
              label,
              colX,
              y,
              colW,
              fsSmall,
              smallLineH,
              langCol,
              'normal',
              bottomMargin,
              onNewPage,
              dryRun
            );
          }
        } else {
          const joined = resume.languages
            .map((l) => (l.level?.trim() ? `${l.name?.trim()} (${l.level.trim()})` : l.name?.trim() || ''))
            .filter(Boolean)
            .join('   ·   ');
          if (joined) {
            y = drawWrapped(
              joined,
              colX,
              y,
              colW,
              fsBody,
              lineH,
              langCol,
              'normal',
              bottomMargin,
              onNewPage,
              dryRun
            );
          }
        }
        return y + 7;
      }

      case 'documents':
        return y;
    }
  };

  // Shared standard header renderer for single-col/framed/spine/split/cards
  const drawStandardHeader = (
    marginX: number,
    startY: number,
    contentW: number,
    forcedCentered = false
  ): number => {
    let y = startY;
    const isCentered = forcedCentered || resume.headerLayout === 'centered';
    const isSplit = !forcedCentered && resume.headerLayout === 'split';

    if (isCentered) {
      if (photoDataUrl) {
        doc.addImage(photoDataUrl, 'JPEG', marginX + contentW / 2 - 28, y, 56, 56);
        y += 68;
      }
      doc.setFont(pdfFont, 'bold');
      doc.setFontSize(fsName);
      doc.setTextColor(15, 23, 42);
      const nameLines = doc.splitTextToSize(
        sanitizePdfText(resume.personal.fullName || 'Your Name'),
        contentW
      ) as string[];
      let ny = y + 12;
      for (const nl of nameLines.slice(0, 3)) {
        doc.text(nl, marginX + contentW / 2, ny, { align: 'center' });
        ny += fsName * 1.18;
      }
      y = ny + 4;

      if (resume.personal.jobTitle) {
        doc.setFont(pdfFont, 'bold');
        doc.setFontSize(fsTitle);
        doc.setTextColor(accentRgb[0], accentRgb[1], accentRgb[2]);
        const titleLines = doc.splitTextToSize(
          sanitizePdfText(resume.personal.jobTitle),
          contentW
        ) as string[];
        for (const tl of titleLines.slice(0, 3)) {
          doc.text(tl, marginX + contentW / 2, y, { align: 'center' });
          y += fsTitle * 1.25;
        }
        y += 4;
      }

      if (contactStrings.length) {
        doc.setFont(pdfFont, 'normal');
        doc.setFontSize(fsSmall);
        doc.setTextColor(71, 85, 105);
        const contactLines = doc.splitTextToSize(contactStrings.join('  ·  '), contentW) as string[];
        for (const cl of contactLines) {
          doc.text(cl, marginX + contentW / 2, y, { align: 'center' });
          y += smallLineH;
        }
      }
      return y;
    }

    if (isSplit) {
      let headerLeftX = marginX;
      if (photoDataUrl) {
        doc.addImage(photoDataUrl, 'JPEG', marginX, y, 52, 52);
        headerLeftX += 64;
      }
      const rightContactW = Math.min(185, contentW * 0.38);
      const leftTextMaxW = Math.max(120, marginX + contentW - headerLeftX - rightContactW - 14);

      doc.setFont(pdfFont, 'bold');
      doc.setFontSize(fsName);
      doc.setTextColor(15, 23, 42);
      const nameLines = doc.splitTextToSize(
        sanitizePdfText(resume.personal.fullName || 'Your Name'),
        leftTextMaxW
      ) as string[];
      let leftY = y + 16;
      for (const nl of nameLines.slice(0, 3)) {
        doc.text(nl, headerLeftX, leftY);
        leftY += fsName * 1.15;
      }

      if (resume.personal.jobTitle) {
        doc.setFont(pdfFont, 'bold');
        doc.setFontSize(fsTitle);
        doc.setTextColor(accentRgb[0], accentRgb[1], accentRgb[2]);
        const titleLines = doc.splitTextToSize(
          sanitizePdfText(resume.personal.jobTitle),
          leftTextMaxW
        ) as string[];
        for (const tl of titleLines.slice(0, 3)) {
          doc.text(tl, headerLeftX, leftY);
          leftY += fsTitle * 1.25;
        }
      }

      let contactY = y + 10;
      doc.setFont(pdfFont, 'normal');
      doc.setFontSize(fsSmall);
      doc.setTextColor(71, 85, 105);
      for (const c of contactStrings.slice(0, 5)) {
        const cWrapped = doc.splitTextToSize(c, rightContactW) as string[];
        for (const cl of cWrapped.slice(0, 2)) {
          doc.text(cl, marginX + contentW, contactY, { align: 'right' });
          contactY += smallLineH;
        }
      }
      return Math.max(y + (photoDataUrl ? 58 : 48), leftY + 4, contactY + 4);
    }

    let headerLeftX = marginX;
    if (photoDataUrl) {
      doc.addImage(photoDataUrl, 'JPEG', marginX, y, 54, 54);
      headerLeftX += 66;
    }
    const maxHeaderW = Math.max(120, marginX + contentW - headerLeftX);
    doc.setFont(pdfFont, 'bold');
    doc.setFontSize(fsName);
    doc.setTextColor(15, 23, 42);
    const nameLines = doc.splitTextToSize(
      sanitizePdfText(resume.personal.fullName || 'Your Name'),
      maxHeaderW
    ) as string[];
    let ny = y + 18;
    for (const nl of nameLines.slice(0, 3)) {
      doc.text(nl, headerLeftX, ny);
      ny += fsName * 1.15;
    }

    let textBottom = ny + 4;
    if (resume.personal.jobTitle) {
      doc.setFont(pdfFont, 'bold');
      doc.setFontSize(fsTitle);
      doc.setTextColor(accentRgb[0], accentRgb[1], accentRgb[2]);
      const titleLines = doc.splitTextToSize(
        sanitizePdfText(resume.personal.jobTitle),
        maxHeaderW
      ) as string[];
      for (const tl of titleLines.slice(0, 3)) {
        doc.text(tl, headerLeftX, textBottom);
        textBottom += fsTitle * 1.25;
      }
      textBottom += 4;
    }

    if (contactStrings.length) {
      doc.setFont(pdfFont, 'normal');
      doc.setFontSize(fsSmall);
      doc.setTextColor(71, 85, 105);
      const lines = doc.splitTextToSize(
        contactStrings.join('  ·  '),
        maxHeaderW
      ) as string[];
      let cy = textBottom + 4;
      for (const cl of lines) {
        doc.text(cl, headerLeftX, cy);
        cy += smallLineH;
      }
      textBottom = cy;
    }
    return Math.max(textBottom, photoDataUrl ? y + 60 : y + 48);
  };

  const sidebarKeys: ResumeSectionKey[] = ['skills', 'languages', 'certifications'];
  const mainKeys = sectionOrder.filter((k) => !sidebarKeys.includes(k));
  const orderedSidebarKeys = sectionOrder.filter((k) => sidebarKeys.includes(k));

  paintPageBackdrop();

  if (isTwoCol) {
    const leftRail =
      template.layout === 'two-column-left' || template.layout === 'sidebar-dark';
    const railW = Math.round(pageW * 0.33);
    const railX = leftRail ? 0 : pageW - railW;
    const mainX = leftRail ? railW + 28 : 34;
    const mainW = pageW - railW - 62;

    const paintRailBackground = () => {
      if (isDarkSidebar) {
        doc.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
      } else {
        doc.setFillColor(railBgRgb[0], railBgRgb[1], railBgRgb[2]);
      }
      doc.rect(railX, 0, railW, pageH, 'F');
    };

    paintRailBackground();

    let railY = 36;
    const railPadX = railX + 24;
    const railInnerW = railW - 48;

    if (photoDataUrl) {
      doc.addImage(photoDataUrl, 'JPEG', railPadX, railY, 58, 58);
      railY += 72;
    }

    railY = drawWrapped(
      resume.personal.fullName || 'Your Name',
      railPadX,
      railY + 8,
      railInnerW,
      16 * scaleFactor,
      19 * scaleFactor,
      isDarkSidebar ? [255, 255, 255] : [15, 23, 42],
      'bold',
      30
    );

    if (resume.personal.jobTitle) {
      railY = drawWrapped(
        resume.personal.jobTitle,
        railPadX,
        railY,
        railInnerW,
        10.2 * scaleFactor,
        13.5 * scaleFactor,
        isDarkSidebar ? [226, 232, 240] : accentRgb,
        'bold',
        30
      );
    }

    railY += 6;
    doc.setDrawColor(
      isDarkSidebar ? 148 : 203,
      isDarkSidebar ? 163 : 213,
      isDarkSidebar ? 184 : 225
    );
    doc.setLineWidth(0.6);
    doc.line(railPadX, railY, railPadX + railInnerW, railY);
    railY += 14;

    for (const c of contactStrings) {
      railY = drawWrapped(
        c,
        railPadX,
        railY,
        railInnerW,
        fsSmall,
        smallLineH,
        isDarkSidebar ? [241, 245, 249] : [51, 65, 85],
        'normal',
        24
      );
      railY += 1.5;
    }

    railY += 10;
    for (const skey of orderedSidebarKeys) {
      if (railY > pageH - 48) break;
      railY = renderSectionToColumn(
        skey,
        railPadX,
        railY,
        railInnerW,
        true,
        24,
        undefined,
        isDarkSidebar
      );
    }

    let mainY = 40;
    const onMainNewPage = () => {
      paintPageBackdrop();
      paintRailBackground();
      return 40;
    };
    for (const mkey of mainKeys) {
      mainY = renderSectionToColumn(mkey, mainX, mainY, mainW, false, 36, onMainNewPage);
    }
  } else if (isBanner || isSoftBanner) {
    if (isBanner) {
      const bannerH = 104;
      doc.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
      doc.rect(0, 0, pageW, bannerH, 'F');

      let textX = 38;
      if (photoDataUrl) {
        doc.addImage(photoDataUrl, 'JPEG', 38, 22, 58, 58);
        textX = 110;
      }
      const bannerTextW = pageW - textX - 38;

      doc.setFont(pdfFont, 'bold');
      doc.setFontSize(fsName);
      doc.setTextColor(255, 255, 255);
      const bannerNameLines = doc.splitTextToSize(
        sanitizePdfText(resume.personal.fullName || 'Your Name'),
        bannerTextW
      ) as string[];
      doc.text(bannerNameLines.slice(0, 2), textX, 42);

      if (resume.personal.jobTitle) {
        doc.setFont(pdfFont, 'normal');
        doc.setFontSize(fsTitle);
        doc.setTextColor(241, 245, 249);
        const bannerTitleLines = doc.splitTextToSize(
          sanitizePdfText(resume.personal.jobTitle),
          bannerTextW
        ) as string[];
        doc.text(bannerTitleLines.slice(0, 1), textX, 64);
      }

      if (contactStrings.length) {
        doc.setFont(pdfFont, 'normal');
        doc.setFontSize(fsSmall);
        doc.setTextColor(226, 232, 240);
        const contactLine = contactStrings.join('  ·  ');
        const wrappedContact = doc.splitTextToSize(contactLine, bannerTextW) as string[];
        doc.text(wrappedContact.slice(0, 2), textX, 82);
      }

      const leftX = 38;
      const rightColW = 162;
      const leftColW = pageW - 76 - rightColW - 24;
      const rightX = leftX + leftColW + 24;

      let rightY = bannerH + 28;
      for (const skey of orderedSidebarKeys) {
        if (rightY > pageH - 48) break;
        rightY = renderSectionToColumn(skey, rightX, rightY, rightColW, true, 32);
      }

      let leftY = bannerH + 28;
      const onNewPage = () => {
        paintPageBackdrop();
        return 40;
      };
      for (const mkey of mainKeys) {
        leftY = renderSectionToColumn(mkey, leftX, leftY, leftColW, false, 36, onNewPage);
      }
    } else {
      // Soft tinted boxed header banner
      const boxX = 36;
      const boxY = 32;
      const boxW = pageW - 72;
      const boxH = 86;
      const softBg = blendWithWhite(accentRgb, 0.08);
      doc.setFillColor(softBg[0], softBg[1], softBg[2]);
      doc.setDrawColor(ruleTintRgb[0], ruleTintRgb[1], ruleTintRgb[2]);
      doc.setLineWidth(0.7);
      doc.roundedRect(boxX, boxY, boxW, boxH, 5, 5, 'FD');
      doc.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
      doc.rect(boxX, boxY, 4, boxH, 'F');

      drawStandardHeader(boxX + 16, boxY + 14, boxW - 30);

      const leftX = 36;
      const rightColW = 162;
      const leftColW = pageW - 72 - rightColW - 24;
      const rightX = leftX + leftColW + 24;

      let rightY = boxY + boxH + 24;
      for (const skey of orderedSidebarKeys) {
        if (rightY > pageH - 48) break;
        rightY = renderSectionToColumn(skey, rightX, rightY, rightColW, true, 32);
      }

      let leftY = boxY + boxH + 24;
      const onNewPage = () => {
        paintPageBackdrop();
        return 40;
      };
      for (const mkey of mainKeys) {
        leftY = renderSectionToColumn(mkey, leftX, leftY, leftColW, false, 36, onNewPage);
      }
    }
  } else if (isSplitAsym) {
    // Swiss Left-Margin Grid
    const marginX = 38;
    const contentW = pageW - marginX * 2;
    let y = drawStandardHeader(marginX, 40, contentW);
    y += 4;
    doc.setDrawColor(accentRgb[0], accentRgb[1], accentRgb[2]);
    doc.setLineWidth(1.4);
    doc.line(marginX, y, pageW - marginX, y);
    y += 20;

    const labelColW = 112;
    const rightColX = marginX + labelColW + 18;
    const rightColW = contentW - labelColW - 18;
    const onNewPage = () => {
      paintPageBackdrop();
      return 42;
    };

    for (const skey of sectionOrder) {
      if (!hasSectionData(skey)) continue;
      if (y + 38 > pageH - 36) {
        doc.addPage();
        y = onNewPage();
      }
      const secStartY = y;
      doc.setFont(pdfFont, 'bold');
      doc.setFontSize(fsSection);
      doc.setTextColor(accentRgb[0], accentRgb[1], accentRgb[2]);
      doc.text(SECTION_LABELS[skey].toUpperCase(), marginX, secStartY + 1);

      const endY = renderSectionToColumn(
        skey,
        rightColX,
        secStartY,
        rightColW,
        false,
        36,
        onNewPage,
        false,
        { skipHeading: true }
      );
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.6);
      if (endY > secStartY + 6) {
        doc.line(marginX + labelColW + 6, secStartY - 8, marginX + labelColW + 6, endY - 8);
      }
      y = endY + 4;
    }
  } else if (isCardBlocks) {
    // Modular Bento Cards
    const marginX = 34;
    const contentW = pageW - marginX * 2;
    const pad = 14;
    const headerH = 88;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.75);
    doc.roundedRect(marginX, 28, contentW, headerH, 6, 6, 'FD');
    doc.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
    doc.rect(marginX, 28, contentW, 3.5, 'F');
    drawStandardHeader(marginX + pad, 40, contentW - pad * 2);

    let y = 28 + headerH + 12;
    const onNewPage = () => {
      paintPageBackdrop();
      return 34;
    };

    for (const skey of sectionOrder) {
      if (!hasSectionData(skey)) continue;
      const estimatedEnd = renderSectionToColumn(
        skey,
        marginX + pad,
        y + pad,
        contentW - pad * 2,
        false,
        34,
        onNewPage,
        false,
        { dryRun: true }
      );
      const cardH = Math.max(36, estimatedEnd - (y + pad) + pad * 1.3);
      if (cardH < pageH - 72 && y + cardH > pageH - 34) {
        doc.addPage();
        y = onNewPage();
      }
      if (y + cardH <= pageH - 28) {
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.75);
        doc.roundedRect(marginX, y, contentW, cardH, 6, 6, 'FD');
      }
      const nextY = renderSectionToColumn(
        skey,
        marginX + pad,
        y + pad + 4,
        contentW - pad * 2,
        false,
        34,
        onNewPage
      );
      y = Math.max(y + cardH + 10, nextY + 8);
    }
  } else {
    // Single-column, Editorial, Top-bar, Left-spine, Framed-border, Timeline-vertical, Centered-monogram
    if (isTopBar) {
      doc.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
      doc.rect(0, 0, pageW, 9, 'F');
    }

    const marginX = isLeftSpine ? 50 : isFramed ? 44 : 42;
    const contentW = pageW - marginX - (isFramed ? 44 : 42);
    let y = isTopBar ? 48 : isFramed ? 46 : 44;

    if (isCenteredMonogram) {
      const initials = getInitials(resume.personal.fullName);
      const midX = pageW / 2;
      doc.setDrawColor(ruleTintRgb[0], ruleTintRgb[1], ruleTintRgb[2]);
      doc.setLineWidth(0.7);
      doc.line(marginX, y + 15, midX - 24, y + 15);
      doc.line(midX + 24, y + 15, pageW - marginX, y + 15);

      doc.setDrawColor(accentRgb[0], accentRgb[1], accentRgb[2]);
      doc.setLineWidth(1.4);
      doc.rect(midX - 16, y, 32, 30, 'S');
      doc.setFont(pdfFont, 'bold');
      doc.setFontSize(12);
      doc.setTextColor(accentRgb[0], accentRgb[1], accentRgb[2]);
      doc.text(initials, midX, y + 19, { align: 'center' });
      y += 40;
      y = drawStandardHeader(marginX, y, contentW, true);
    } else {
      y = drawStandardHeader(marginX, y, contentW, false);
    }

    y += 4;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.8);
    doc.line(marginX, y, marginX + contentW, y);
    y += 18;

    const onNewPage = () => {
      paintPageBackdrop();
      return isFramed ? 46 : 42;
    };

    for (const skey of sectionOrder) {
      y = renderSectionToColumn(
        skey,
        marginX,
        y,
        contentW,
        false,
        isFramed ? 42 : 36,
        onNewPage,
        false,
        {
          timeline: isTimeline && (skey === 'experience' || skey === 'education'),
        }
      );
    }
  }

  // Append attached supporting document scans as clean appendix pages when enabled
  const docsWithScans =
    resume.includeDocumentsInPdf !== false && !hiddenSet.has('documents')
      ? (resume.documents || []).filter((d) => Boolean(d.previewImageUrl))
      : [];

  for (const d of docsWithScans) {
    if (!d.previewImageUrl) continue;
    doc.addPage();
    doc.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
    doc.rect(0, 0, pageW, 6, 'F');
    const docTitle = d.title?.trim() || DOC_CATEGORY_LABELS[d.category] || 'Document';
    doc.setFont(pdfFont, 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text(sanitizePdfText(docTitle), 40, 34);

    const docNote = d.notes?.trim() || '';
    if (docNote) {
      doc.setFont(pdfFont, 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(100, 116, 139);
      doc.text(sanitizePdfText(docNote), 40, 49);
    }

    const imgTop = docNote ? 66 : 52;
    try {
      const props = doc.getImageProperties(d.previewImageUrl);
      const maxW = pageW - 80;
      const maxH = pageH - imgTop - 36;
      const ratio = Math.min(maxW / Math.max(props.width, 1), maxH / Math.max(props.height, 1));
      const drawW = props.width * ratio;
      const drawH = props.height * ratio;
      const drawX = (pageW - drawW) / 2;
      doc.addImage(d.previewImageUrl, 'JPEG', drawX, imgTop, drawW, drawH);
    } catch {
      // Skip image embedding if malformed
    }
  }

  const filename = safeFileName(resume.personal.fullName || resume.title, 'Resume');
  triggerPdfDownload(doc, filename);
}

export function downloadCoverLetterPdf(letter: CoverLetterDocument): void {
  const template =
    RESUME_TEMPLATES.find((t) => t.id === letter.templateId) || RESUME_TEMPLATES[0];
  const format = letter.paperSize === 'letter' ? 'letter' : 'a4';
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format,
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const pdfFont = mapPdfFont(letter.fontFamily);
  const accentRgb = hexToRgb(letter.accentColor || '#0F172A');
  const subjectBg = blendWithWhite(accentRgb, 0.06);
  const ruleTintRgb = blendWithWhite(accentRgb, 0.25);

  const paperTone = template.paperTone || 'pure-white';
  const paperBgRgb: Rgb | null =
    paperTone === 'warm-ivory'
      ? [251, 249, 245]
      : paperTone === 'cool-paper'
        ? [248, 250, 252]
        : paperTone === 'tinted-soft'
          ? blendWithWhite(accentRgb, 0.035)
          : null;

  const isBanner =
    template.layout === 'header-banner' ||
    template.layout === 'sidebar-dark' ||
    template.layout === 'sidebar-dark-right';
  const isSoftBanner = template.layout === 'header-soft-banner';
  const isLeftSpine = template.layout === 'left-spine';
  const isFramed = template.layout === 'framed-border';
  const isCenteredMonogram = template.layout === 'centered-monogram';
  const isCentered = isCenteredMonogram || letter.headerLayout === 'centered';

  const paintBackdrop = () => {
    if (paperBgRgb) {
      doc.setFillColor(paperBgRgb[0], paperBgRgb[1], paperBgRgb[2]);
      doc.rect(0, 0, pageW, pageH, 'F');
    }
    if (isFramed) {
      doc.setDrawColor(accentRgb[0], accentRgb[1], accentRgb[2]);
      doc.setLineWidth(1.6);
      doc.rect(18, 18, pageW - 36, pageH - 36, 'S');
    }
    if (isLeftSpine) {
      doc.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
      doc.rect(0, 0, 12, pageH, 'F');
      doc.setFillColor(ruleTintRgb[0], ruleTintRgb[1], ruleTintRgb[2]);
      doc.rect(12, 0, 3, pageH, 'F');
    }
  };

  paintBackdrop();

  const marginX = isLeftSpine ? 54 : 50;
  const rightMarginX = 50;
  const contentW = pageW - marginX - rightMarginX;
  let y = isFramed ? 50 : 48;

  const senderContacts = [
    letter.senderEmail,
    letter.senderPhone,
    letter.senderLocation,
    letter.senderWebsite,
    letter.senderLinkedin,
  ]
    .map((s) => sanitizePdfText(s || '').trim())
    .filter(Boolean);

  const hasHeader = Boolean(
    letter.senderName?.trim() || letter.senderTitle?.trim() || senderContacts.length > 0
  );
  const recipientLines = [
    { text: letter.recipientName, bold: true, color: [15, 23, 42] as Rgb },
    { text: letter.recipientTitle, bold: false, color: [71, 85, 105] as Rgb },
    { text: letter.companyName, bold: true, color: [30, 41, 59] as Rgb },
    { text: letter.companyAddress, bold: false, color: [71, 85, 105] as Rgb },
  ].filter((item) => item.text && item.text.trim());
  const paragraphs = (letter.body || '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const hasBelowHeader = Boolean(
    recipientLines.length ||
      letter.date?.trim() ||
      letter.subject?.trim() ||
      letter.salutation?.trim() ||
      paragraphs.length ||
      letter.closing?.trim() ||
      letter.senderName?.trim()
  );

  if (isBanner) {
    if (hasHeader) {
      const senderNameText = sanitizePdfText(letter.senderName || '');
      const nameLines = senderNameText
        ? (doc.splitTextToSize(senderNameText, contentW * 0.62) as string[])
        : [];
      const titleLines = letter.senderTitle?.trim()
        ? (doc.splitTextToSize(sanitizePdfText(letter.senderTitle), contentW * 0.62) as string[])
        : [];
      const headerH = Math.max(
        92,
        46 + nameLines.slice(0, 2).length * 22 + titleLines.slice(0, 2).length * 14
      );
      doc.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
      doc.rect(0, 0, pageW, headerH, 'F');

      let hy = 38;
      if (nameLines.length) {
        doc.setFont(pdfFont, 'bold');
        doc.setFontSize(18);
        doc.setTextColor(255, 255, 255);
        for (const nl of nameLines.slice(0, 2)) {
          doc.text(
            nl,
            isCentered ? pageW / 2 : marginX,
            hy,
            isCentered ? { align: 'center' } : undefined
          );
          hy += 21;
        }
      }

      if (titleLines.length) {
        doc.setFont(pdfFont, 'normal');
        doc.setFontSize(10.5);
        doc.setTextColor(241, 245, 249);
        for (const tl of titleLines.slice(0, 2)) {
          doc.text(
            tl,
            isCentered ? pageW / 2 : marginX,
            hy,
            isCentered ? { align: 'center' } : undefined
          );
          hy += 14;
        }
      }

      if (!isCentered && senderContacts.length) {
        let ry = 32;
        doc.setFont(pdfFont, 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(226, 232, 240);
        for (const c of senderContacts.slice(0, 5)) {
          const wrapped = doc.splitTextToSize(c, contentW * 0.34) as string[];
          for (const wl of wrapped.slice(0, 2)) {
            doc.text(wl, pageW - rightMarginX, ry, { align: 'right' });
            ry += 12;
          }
        }
      } else if (isCentered && senderContacts.length) {
        doc.setFont(pdfFont, 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(226, 232, 240);
        const line = doc.splitTextToSize(senderContacts.join('  ·  '), contentW) as string[];
        doc.text(line.slice(0, 1), pageW / 2, headerH - 14, { align: 'center' });
      }

      y = headerH + 26;
    }
  } else {
    if (!isFramed && !isLeftSpine) {
      doc.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
      doc.rect(0, 0, pageW, 6, 'F');
    }

    if (isCenteredMonogram && letter.senderName?.trim()) {
      const initials = getInitials(letter.senderName);
      const midX = pageW / 2;
      doc.setDrawColor(ruleTintRgb[0], ruleTintRgb[1], ruleTintRgb[2]);
      doc.setLineWidth(0.7);
      doc.line(marginX, y + 14, midX - 24, y + 14);
      doc.line(midX + 24, y + 14, pageW - rightMarginX, y + 14);
      doc.setDrawColor(accentRgb[0], accentRgb[1], accentRgb[2]);
      doc.setLineWidth(1.4);
      doc.rect(midX - 15, y, 30, 28, 'S');
      doc.setFont(pdfFont, 'bold');
      doc.setFontSize(11);
      doc.setTextColor(accentRgb[0], accentRgb[1], accentRgb[2]);
      doc.text(initials, midX, y + 18, { align: 'center' });
      y += 42;
    }

    if (hasHeader && isSoftBanner) {
      const softBg = blendWithWhite(accentRgb, 0.08);
      doc.setFillColor(softBg[0], softBg[1], softBg[2]);
      doc.setDrawColor(ruleTintRgb[0], ruleTintRgb[1], ruleTintRgb[2]);
      doc.setLineWidth(0.7);
      doc.roundedRect(marginX - 10, y - 16, contentW + 20, 74, 5, 5, 'FD');
      doc.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
      doc.rect(marginX - 10, y - 16, 4, 74, 'F');
    }

    if (hasHeader) {
      if (isCentered) {
        if (letter.senderName?.trim()) {
          doc.setFont(pdfFont, 'bold');
          doc.setFontSize(18);
          doc.setTextColor(15, 23, 42);
          const nameLines = doc.splitTextToSize(
            sanitizePdfText(letter.senderName),
            contentW
          ) as string[];
          for (const nl of nameLines.slice(0, 3)) {
            doc.text(nl, marginX + contentW / 2, y, { align: 'center' });
            y += 21;
          }
        }

        if (letter.senderTitle?.trim()) {
          doc.setFont(pdfFont, 'bold');
          doc.setFontSize(11);
          doc.setTextColor(accentRgb[0], accentRgb[1], accentRgb[2]);
          const titleLines = doc.splitTextToSize(
            sanitizePdfText(letter.senderTitle),
            contentW
          ) as string[];
          for (const tl of titleLines.slice(0, 2)) {
            doc.text(tl, marginX + contentW / 2, y, { align: 'center' });
            y += 14;
          }
        }

        if (senderContacts.length) {
          y += 4;
          doc.setFont(pdfFont, 'normal');
          doc.setFontSize(9);
          doc.setTextColor(71, 85, 105);
          const cLines = doc.splitTextToSize(senderContacts.join('  ·  '), contentW) as string[];
          for (const cl of cLines) {
            doc.text(cl, marginX + contentW / 2, y, { align: 'center' });
            y += 13;
          }
        }
      } else {
        const leftW = contentW * 0.6;
        const rightW = contentW * 0.36;
        let leftY = y;

        if (letter.senderName?.trim()) {
          doc.setFont(pdfFont, 'bold');
          doc.setFontSize(18);
          doc.setTextColor(15, 23, 42);
          const nameLines = doc.splitTextToSize(
            sanitizePdfText(letter.senderName),
            leftW
          ) as string[];
          for (const nl of nameLines.slice(0, 3)) {
            doc.text(nl, marginX, leftY);
            leftY += 21;
          }
        }

        if (letter.senderTitle?.trim()) {
          doc.setFont(pdfFont, 'bold');
          doc.setFontSize(11);
          doc.setTextColor(accentRgb[0], accentRgb[1], accentRgb[2]);
          const titleLines = doc.splitTextToSize(
            sanitizePdfText(letter.senderTitle),
            leftW
          ) as string[];
          for (const tl of titleLines.slice(0, 3)) {
            doc.text(tl, marginX, leftY);
            leftY += 14;
          }
        }

        let rightY = y - 6;
        doc.setFont(pdfFont, 'normal');
        doc.setFontSize(9);
        doc.setTextColor(71, 85, 105);
        for (const c of senderContacts.slice(0, 5)) {
          const cLines = doc.splitTextToSize(c, rightW) as string[];
          for (const cl of cLines.slice(0, 2)) {
            doc.text(cl, pageW - rightMarginX, rightY, { align: 'right' });
            rightY += 13;
          }
        }

        y = Math.max(leftY + 6, rightY + 6);
      }

      if (!isSoftBanner && hasBelowHeader) {
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.8);
        doc.line(marginX, y, pageW - rightMarginX, y);
        y += 22;
      } else if (hasBelowHeader) {
        y += 18;
      }
    }
  }

  if (letter.date?.trim() || recipientLines.length > 0) {
    if (letter.date?.trim()) {
      doc.setFont(pdfFont, 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(100, 116, 139);
      doc.text(sanitizePdfText(letter.date), pageW - rightMarginX, y, { align: 'right' });
      if (!recipientLines.length) y += 14;
    }

    const recipientMaxW = letter.date?.trim() ? contentW * 0.72 : contentW;
    for (const item of recipientLines) {
      doc.setFont(pdfFont, item.bold ? 'bold' : 'normal');
      doc.setFontSize(9.8);
      doc.setTextColor(item.color[0], item.color[1], item.color[2]);
      const wrapped = doc.splitTextToSize(sanitizePdfText(item.text), recipientMaxW) as string[];
      for (const wl of wrapped) {
        doc.text(wl, marginX, y);
        y += 14;
      }
    }

    y += 10;
  }

  if (letter.subject?.trim()) {
    const subjLines = doc.splitTextToSize(
      `Re: ${sanitizePdfText(letter.subject)}`,
      contentW - 20
    ) as string[];
    const boxH = subjLines.length * 14 + 14;
    doc.setFillColor(subjectBg[0], subjectBg[1], subjectBg[2]);
    doc.roundedRect(marginX, y, contentW, boxH, 4, 4, 'F');
    doc.setFont(pdfFont, 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    let sy = y + 17;
    for (const sl of subjLines) {
      doc.text(sl, marginX + 10, sy);
      sy += 14;
    }
    y += boxH + 18;
  }

  if (letter.salutation?.trim()) {
    doc.setFont(pdfFont, 'bold');
    doc.setFontSize(10.2);
    doc.setTextColor(15, 23, 42);
    const salLines = doc.splitTextToSize(sanitizePdfText(letter.salutation), contentW) as string[];
    for (const sl of salLines) {
      doc.text(sl, marginX, y);
      y += 16;
    }
    y += 4;
  }

  doc.setFont(pdfFont, 'normal');
  doc.setFontSize(10.2);
  doc.setTextColor(30, 41, 59);
  const paraLineH = 16;

  for (const para of paragraphs) {
    const lines = doc.splitTextToSize(sanitizePdfText(para), contentW) as string[];
    for (const line of lines) {
      if (y + paraLineH > pageH - 46) {
        doc.addPage();
        paintBackdrop();
        y = 48;
        doc.setFont(pdfFont, 'normal');
        doc.setFontSize(10.2);
        doc.setTextColor(30, 41, 59);
      }
      doc.text(line, marginX, y);
      y += paraLineH;
    }
    y += 10;
  }

  if (letter.closing?.trim() || ((paragraphs.length > 0 || letter.salutation?.trim()) && letter.senderName?.trim())) {
    if (y + 48 > pageH - 40) {
      doc.addPage();
      paintBackdrop();
      y = 48;
    }
    y += 6;
    if (letter.closing?.trim()) {
      doc.setFont(pdfFont, 'normal');
      doc.setFontSize(10.2);
      doc.setTextColor(51, 65, 85);
      const closingLines = doc.splitTextToSize(
        sanitizePdfText(letter.closing),
        contentW
      ) as string[];
      for (const cl of closingLines) {
        doc.text(cl, marginX, y);
        y += 15;
      }
      y += 6;
    }
    if (letter.senderName?.trim()) {
      doc.setFont(pdfFont, 'bold');
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      const sigLines = doc.splitTextToSize(sanitizePdfText(letter.senderName), contentW) as string[];
      for (const sl of sigLines.slice(0, 2)) {
        doc.text(sl, marginX, y);
        y += 15;
      }
    }
  }

  const filename = safeFileName(letter.senderName || letter.title, 'Cover_Letter');
  triggerPdfDownload(doc, filename);
}
