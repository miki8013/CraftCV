import type { CoverLetterDocument, ResumeDocument } from '../types/craftcv';

const STARTER_SAMPLE_MARKERS = [
  'elena vance',
  'craftline software',
  'nordicflow systems',
  'klarwerk studio',
  'torstraße 112',
  'design systems & editor experience',
];

export function formatTodayCoverDate(): string {
  return new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function isStarterSampleResume(resume: ResumeDocument | undefined): boolean {
  if (!resume) return false;
  const fullName = (resume.personal?.fullName || '').trim();
  const title = (resume.personal?.jobTitle || '').trim();
  const firstCompany = (resume.experience?.[0]?.company || '').trim();
  return (
    fullName === 'Maya Lindqvist' &&
    title === 'Senior Product Designer' &&
    firstCompany === 'NordicFlow Systems'
  );
}

export function isStarterSampleCoverLetter(letter: CoverLetterDocument | undefined): boolean {
  if (!letter) return false;
  const haystack = [
    letter.title,
    letter.recipientName,
    letter.recipientTitle,
    letter.companyName,
    letter.companyAddress,
    letter.subject,
    letter.salutation,
    letter.body,
  ]
    .join('\n')
    .toLowerCase();

  return STARTER_SAMPLE_MARKERS.some((marker) => haystack.includes(marker));
}

function cleanSentenceList(rawHighlights: string, maxLines = 2): string[] {
  return (rawHighlights || '')
    .split(/\r?\n/)
    .map((line) => line.replace(/^[•\-*▪◦]+\s*/, '').trim())
    .filter(Boolean)
    .slice(0, maxLines);
}

function ensurePeriod(text: string): string {
  const clean = text.trim();
  if (!clean) return '';
  return /[.!?]$/.test(clean) ? clean : `${clean}.`;
}

function firstSentence(text: string): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  const match = clean.match(/^.*?[.!?](?:\s|$)/);
  return (match ? match[0] : clean).trim();
}

export interface SmartDraftOptions {
  companyName?: string;
  recipientName?: string;
  recipientTitle?: string;
  companyAddress?: string;
  targetRole?: string;
  date?: string;
}

export function generateSmartCoverLetterFromResume(
  resume: ResumeDocument,
  options: SmartDraftOptions = {}
): Partial<CoverLetterDocument> {
  const company = (options.companyName || '').trim();
  const recipient = (options.recipientName || '').trim();
  const recipientTitle = (options.recipientTitle || '').trim();
  const companyAddress = (options.companyAddress || '').trim();
  const inferredRole = (
    options.targetRole ||
    resume.personal.jobTitle ||
    resume.experience[0]?.role ||
    ''
  ).trim();

  const fullName = (resume.personal.fullName || '').trim();
  const firstRecipient = recipient.split(/\s+/)[0] || '';
  const salutation = firstRecipient ? `Dear ${firstRecipient},` : 'Dear Hiring Manager,';

  const hidden = new Set(resume.hiddenSections || []);
  const visibleExperiences = hidden.has('experience')
    ? []
    : (resume.experience || []).filter((e) => e.role.trim() || e.company.trim() || e.highlights.trim());
  const visibleSkills = hidden.has('skills')
    ? []
    : (resume.skills || []).map((s) => s.trim()).filter(Boolean);
  const visibleProjects = hidden.has('projects')
    ? []
    : (resume.projects || []).filter((p) => p.name.trim() || p.description.trim());
  const visibleEducation = hidden.has('education')
    ? []
    : (resume.education || []).filter((ed) => ed.degree.trim() || ed.school.trim());
  const summaryText = hidden.has('summary') ? '' : (resume.summary || '').trim();

  const paragraphs: string[] = [];

  // Paragraph 1: Opening anchored strictly in role + company + real summary/title
  const rolePhrase = inferredRole ? `the ${inferredRole} position` : 'this opportunity';
  const orgPhrase = company ? ` at ${company}` : '';
  const introBase = `I am writing to express my interest in ${rolePhrase}${orgPhrase}.`;
  const summaryLead = firstSentence(summaryText);

  if (summaryLead) {
    paragraphs.push(`${introBase} ${ensurePeriod(summaryLead)}`);
  } else if (resume.personal.jobTitle.trim() && visibleSkills.length > 0) {
    paragraphs.push(
      `${introBase} With hands-on background as a ${resume.personal.jobTitle.trim()} working across ${visibleSkills.slice(0, 4).join(', ')}, I focus on delivering reliable, high-impact work.`
    );
  } else if (visibleSkills.length > 0) {
    paragraphs.push(
      `${introBase} My background spans ${visibleSkills.slice(0, 4).join(', ')}, with a focus on practical execution and clear collaboration.`
    );
  } else {
    paragraphs.push(introBase);
  }

  // Paragraph 2: Real work experience or project highlights
  if (visibleExperiences.length > 0) {
    const expParts: string[] = [];
    const primary = visibleExperiences[0];
    const primaryRoleCompany = [
      primary.role.trim() ? `as ${primary.role.trim()}` : '',
      primary.company.trim() ? `at ${primary.company.trim()}` : '',
    ]
      .filter(Boolean)
      .join(' ');
    const primaryBullets = cleanSentenceList(primary.highlights, 2);

    if (primaryRoleCompany && primaryBullets.length > 0) {
      expParts.push(
        `In my role ${primaryRoleCompany}, I ${primaryBullets[0].charAt(0).toLowerCase()}${primaryBullets[0].slice(1)}`
      );
      if (primaryBullets[1]) {
        expParts[0] = `${ensurePeriod(expParts[0])} ${ensurePeriod(primaryBullets[1])}`;
      } else {
        expParts[0] = ensurePeriod(expParts[0]);
      }
    } else if (primaryRoleCompany) {
      expParts.push(`Most recently, I worked ${primaryRoleCompany}.`);
    } else if (primaryBullets.length > 0) {
      expParts.push(ensurePeriod(primaryBullets.join('. ')));
    }

    const secondary = visibleExperiences[1];
    if (secondary) {
      const secTitle = [secondary.role.trim(), secondary.company.trim()].filter(Boolean).join(' at ');
      const secBullets = cleanSentenceList(secondary.highlights, 1);
      if (secTitle && secBullets.length > 0) {
        expParts.push(
          `Previously as ${secTitle}, I ${secBullets[0].charAt(0).toLowerCase()}${ensurePeriod(secBullets[0].slice(1))}`
        );
      } else if (secTitle) {
        expParts.push(`Previously, I contributed as ${secTitle}.`);
      }
    }

    if (expParts.length > 0) {
      paragraphs.push(expParts.join(' '));
    }
  } else if (visibleProjects.length > 0) {
    const proj = visibleProjects[0];
    const desc = ensurePeriod(proj.description.trim());
    if (proj.name.trim() && desc) {
      paragraphs.push(`Recently, I worked on ${proj.name.trim()}, where ${desc.charAt(0).toLowerCase()}${desc.slice(1)}`);
    } else if (proj.name.trim()) {
      paragraphs.push(`Recently, I built and delivered ${proj.name.trim()}.`);
    }
  } else if (visibleEducation.length > 0) {
    const ed = visibleEducation[0];
    const degreeLine = [ed.degree.trim(), ed.school.trim()].filter(Boolean).join(' from ');
    if (degreeLine) {
      paragraphs.push(`My academic training includes ${degreeLine}.`);
    }
  }

  // Paragraph 3: Skills / closing invitation
  const closingTarget = company ? `${company}'s team` : 'your team';
  if (visibleSkills.length >= 3) {
    paragraphs.push(
      `With strengths in ${visibleSkills.slice(0, 5).join(', ')}, I would welcome the chance to discuss how I can contribute to ${closingTarget}. Thank you for your time and consideration.`
    );
  } else {
    paragraphs.push(
      `I would welcome the opportunity to discuss how my background aligns with what ${closingTarget} needs. Thank you for your time and consideration.`
    );
  }

  const cleanTitle = [
    inferredRole || (fullName ? `${fullName} Cover Letter` : 'Cover Letter'),
    company,
  ]
    .filter(Boolean)
    .join(' - ');

  return {
    title: cleanTitle || 'Cover Letter',
    recipientName: recipient,
    recipientTitle,
    companyName: company,
    companyAddress,
    date: options.date !== undefined ? options.date : formatTodayCoverDate(),
    subject: inferredRole ? `Application for ${inferredRole}` : '',
    salutation,
    body: paragraphs.join('\n\n'),
    closing: 'Sincerely,',
  };
}

export function buildClearedCoverLetterFields(): Partial<CoverLetterDocument> {
  return {
    recipientName: '',
    recipientTitle: '',
    companyName: '',
    companyAddress: '',
    date: formatTodayCoverDate(),
    subject: '',
    salutation: '',
    body: '',
    closing: '',
  };
}

export function syncCoverLetterToResumeSmart(
  letter: CoverLetterDocument,
  targetResume: ResumeDocument
): CoverLetterDocument {
  const shouldSyncProfile =
    typeof letter.syncProfile === 'boolean' ? letter.syncProfile : letter.syncWithResume;

  const next: CoverLetterDocument = {
    ...letter,
    linkedResumeId: targetResume.id,
    syncProfile: shouldSyncProfile,
    ...(shouldSyncProfile
      ? {
          senderName: targetResume.personal.fullName,
          senderTitle: targetResume.personal.jobTitle,
          senderEmail: targetResume.personal.email,
          senderPhone: targetResume.personal.phone,
          senderLocation: targetResume.personal.location,
          senderWebsite: targetResume.personal.website,
          senderLinkedin: targetResume.personal.linkedin,
          senderPhotoUrl: targetResume.personal.photoUrl,
        }
      : {}),
    ...(letter.syncWithResume
      ? {
          templateId: targetResume.templateId,
          accentColor: targetResume.accentColor,
          fontFamily: targetResume.fontFamily,
          paperSize: targetResume.paperSize,
          headerLayout: targetResume.headerLayout,
          showPhoto: targetResume.showPhoto,
          senderPhotoUrl: targetResume.personal.photoUrl,
        }
      : {}),
  };

  if (!isStarterSampleResume(targetResume) && isStarterSampleCoverLetter(letter)) {
    return {
      ...next,
      ...generateSmartCoverLetterFromResume(targetResume),
    };
  }

  return next;
}
