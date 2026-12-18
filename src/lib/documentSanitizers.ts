import type {
  AttachedDocumentItem,
  CertificationItem,
  CoverLetterDocument,
  CustomLinkItem,
  DocumentCategory,
  EducationItem,
  ExperienceItem,
  LanguageItem,
  ProjectItem,
  ResumeDocument,
  ResumeSectionKey,
} from '../types/craftcv';

let idSequence = 0;

export function createUniqueId(prefix = 'id'): string {
  idSequence = (idSequence + 1) % 1_000_000;
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}_${Date.now()}_${idSequence}_${rand}`;
}

export function safeExternalHref(raw?: string): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;

  // Block dangerous schemes immediately
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return null;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.toString();
      }
      return null;
    } catch {
      return null;
    }
  }

  // Only auto-prefix bare domains (contains a dot, no spaces, valid leading char)
  if (!/\s/.test(trimmed) && /^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}/i.test(trimmed)) {
    try {
      const parsed = new URL(`https://${trimmed}`);
      return parsed.toString();
    } catch {
      return null;
    }
  }

  return null;
}

const VALID_SECTIONS: ResumeSectionKey[] = [
  'summary',
  'experience',
  'education',
  'skills',
  'projects',
  'certifications',
  'languages',
  'documents',
];

const VALID_DOC_CATEGORIES = new Set<DocumentCategory>([
  'education',
  'id',
  'certification',
  'reference',
  'other',
]);

function asStr(val: unknown, fallback = ''): string {
  return typeof val === 'string' ? val : fallback;
}

function asObj(val: unknown): Record<string, unknown> | null {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function dedupeById<T extends { id: string }>(items: T[], prefix: string): T[] {
  const seen = new Set<string>();
  return items.map((item) => {
    const cleanId = item.id && item.id.trim() ? item.id.trim() : createUniqueId(prefix);
    if (!seen.has(cleanId)) {
      seen.add(cleanId);
      return cleanId === item.id ? item : { ...item, id: cleanId };
    }
    const nextId = createUniqueId(prefix);
    seen.add(nextId);
    return { ...item, id: nextId };
  });
}

export function sanitizeResumeDocument(
  raw: unknown,
  fallbackFactory: () => ResumeDocument
): ResumeDocument | null {
  const obj = asObj(raw);
  if (!obj) return null;

  const base = fallbackFactory();
  const personalObj = asObj(obj.personal) || {};

  const customLinks: CustomLinkItem[] = Array.isArray(personalObj.customLinks)
    ? dedupeById(
        personalObj.customLinks
          .map((item) => asObj(item))
          .filter((x): x is Record<string, unknown> => x !== null)
          .map((x) => ({
            id: asStr(x.id) || createUniqueId('link'),
            label: asStr(x.label),
            url: asStr(x.url),
          })),
        'link'
      )
    : base.personal.customLinks || [];

  const experience: ExperienceItem[] = Array.isArray(obj.experience)
    ? dedupeById(
        obj.experience
          .map((item) => asObj(item))
          .filter((x): x is Record<string, unknown> => x !== null)
          .map((x) => ({
            id: asStr(x.id) || createUniqueId('exp'),
            role: asStr(x.role),
            company: asStr(x.company),
            location: asStr(x.location),
            startDate: asStr(x.startDate),
            endDate: asStr(x.endDate),
            highlights: asStr(x.highlights),
          })),
        'exp'
      )
    : base.experience;

  const education: EducationItem[] = Array.isArray(obj.education)
    ? dedupeById(
        obj.education
          .map((item) => asObj(item))
          .filter((x): x is Record<string, unknown> => x !== null)
          .map((x) => ({
            id: asStr(x.id) || createUniqueId('edu'),
            degree: asStr(x.degree),
            school: asStr(x.school),
            location: asStr(x.location),
            startDate: asStr(x.startDate),
            endDate: asStr(x.endDate),
            details: asStr(x.details),
          })),
        'edu'
      )
    : base.education;

  const skills: string[] = Array.isArray(obj.skills)
    ? obj.skills.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    : base.skills;

  const projects: ProjectItem[] = Array.isArray(obj.projects)
    ? dedupeById(
        obj.projects
          .map((item) => asObj(item))
          .filter((x): x is Record<string, unknown> => x !== null)
          .map((x) => ({
            id: asStr(x.id) || createUniqueId('proj'),
            name: asStr(x.name),
            role: asStr(x.role),
            link: asStr(x.link),
            description: asStr(x.description),
          })),
        'proj'
      )
    : base.projects;

  const languages: LanguageItem[] = Array.isArray(obj.languages)
    ? dedupeById(
        obj.languages
          .map((item) => asObj(item))
          .filter((x): x is Record<string, unknown> => x !== null)
          .map((x) => ({
            id: asStr(x.id) || createUniqueId('lang'),
            name: asStr(x.name),
            level: asStr(x.level),
          })),
        'lang'
      )
    : base.languages;

  const certifications: CertificationItem[] = Array.isArray(obj.certifications)
    ? dedupeById(
        obj.certifications
          .map((item) => asObj(item))
          .filter((x): x is Record<string, unknown> => x !== null)
          .map((x) => ({
            id: asStr(x.id) || createUniqueId('cert'),
            name: asStr(x.name),
            issuer: asStr(x.issuer),
            year: asStr(x.year),
          })),
        'cert'
      )
    : base.certifications;

  const documents: AttachedDocumentItem[] = Array.isArray(obj.documents)
    ? dedupeById(
        obj.documents
          .map((item) => asObj(item))
          .filter((x): x is Record<string, unknown> => x !== null)
          .map((x) => {
            const cat = asStr(x.category) as DocumentCategory;
            return {
              id: asStr(x.id) || createUniqueId('doc'),
              title: asStr(x.title),
              category: VALID_DOC_CATEGORIES.has(cat) ? cat : 'other',
              fileName: asStr(x.fileName),
              mimeType: asStr(x.mimeType),
              fileSizeLabel: asStr(x.fileSizeLabel),
              previewImageUrl: typeof x.previewImageUrl === 'string' ? x.previewImageUrl : undefined,
              notes: typeof x.notes === 'string' ? x.notes : undefined,
            };
          }),
        'doc'
      )
    : base.documents || [];

  const rawOrder = Array.isArray(obj.sectionOrder)
    ? obj.sectionOrder.filter(
        (k): k is ResumeSectionKey =>
          typeof k === 'string' && VALID_SECTIONS.includes(k as ResumeSectionKey)
      )
    : [];
  const mergedOrder: ResumeSectionKey[] = Array.from(
    new Set([...rawOrder, ...VALID_SECTIONS])
  );

  const hiddenSections: ResumeSectionKey[] = Array.isArray(obj.hiddenSections)
    ? Array.from(
        new Set(
          obj.hiddenSections.filter(
            (k): k is ResumeSectionKey =>
              typeof k === 'string' && VALID_SECTIONS.includes(k as ResumeSectionKey)
          )
        )
      )
    : [];

  const paperSize = obj.paperSize === 'letter' ? 'letter' : 'a4';
  const fontSize =
    obj.fontSize === 'compact' || obj.fontSize === 'comfortable' ? obj.fontSize : 'standard';
  const headerLayout =
    obj.headerLayout === 'centered' || obj.headerLayout === 'split' ? obj.headerLayout : 'left';

  return {
    id: asStr(obj.id).trim() || createUniqueId('resume'),
    ownerId: asStr(obj.ownerId, 'guest'),
    title: asStr(obj.title, base.title),
    templateId: asStr(obj.templateId, base.templateId),
    accentColor: asStr(obj.accentColor, base.accentColor),
    fontFamily: asStr(obj.fontFamily, base.fontFamily),
    paperSize,
    fontSize,
    headerLayout,
    showPhoto: typeof obj.showPhoto === 'boolean' ? obj.showPhoto : base.showPhoto,
    personal: {
      fullName: asStr(personalObj.fullName),
      jobTitle: asStr(personalObj.jobTitle),
      email: asStr(personalObj.email),
      phone: asStr(personalObj.phone),
      location: asStr(personalObj.location),
      website: asStr(personalObj.website),
      linkedin: asStr(personalObj.linkedin),
      github: asStr(personalObj.github),
      twitter: asStr(personalObj.twitter),
      customLinks,
      photoUrl: asStr(personalObj.photoUrl, base.personal.photoUrl),
    },
    summary: typeof obj.summary === 'string' ? obj.summary : base.summary,
    experience,
    education,
    skills,
    projects,
    languages,
    certifications,
    documents,
    includeDocumentsInPdf:
      typeof obj.includeDocumentsInPdf === 'boolean' ? obj.includeDocumentsInPdf : true,
    sectionOrder: mergedOrder,
    hiddenSections,
  };
}

export function sanitizeStoredResumes(
  raw: unknown,
  fallbackFactory: () => ResumeDocument
): ResumeDocument[] {
  if (!Array.isArray(raw)) {
    return [fallbackFactory()];
  }
  const parsed = raw
    .map((item) => sanitizeResumeDocument(item, fallbackFactory))
    .filter((item): item is ResumeDocument => item !== null);
  if (parsed.length === 0) {
    return [fallbackFactory()];
  }
  return dedupeById(parsed, 'resume');
}

export function sanitizeStoredCoverLetters(
  raw: unknown,
  fallbackFactory: () => CoverLetterDocument,
  validResumeIds: string[]
): CoverLetterDocument[] {
  const defaultResumeId = validResumeIds[0] || '';
  const createSafeFallback = (): CoverLetterDocument => {
    const base = fallbackFactory();
    return {
      ...base,
      linkedResumeId:
        validResumeIds.includes(base.linkedResumeId)
          ? base.linkedResumeId
          : defaultResumeId || base.linkedResumeId,
    };
  };

  if (!Array.isArray(raw)) {
    return [createSafeFallback()];
  }
  const parsed = raw
    .map((item): CoverLetterDocument | null => {
      const obj = asObj(item);
      if (!obj) return null;
      const base = fallbackFactory();
      const rawLinked = asStr(obj.linkedResumeId);
      const linkedResumeId = validResumeIds.includes(rawLinked) ? rawLinked : defaultResumeId;
      const syncWithResume =
        typeof obj.syncWithResume === 'boolean' ? obj.syncWithResume : base.syncWithResume;
      const syncProfile =
        typeof obj.syncProfile === 'boolean' ? obj.syncProfile : syncWithResume;
      return {
        id: asStr(obj.id).trim() || createUniqueId('cl'),
        ownerId: asStr(obj.ownerId, 'guest'),
        title: asStr(obj.title, base.title),
        linkedResumeId,
        syncWithResume,
        syncProfile,
        templateId: asStr(obj.templateId, base.templateId),
        accentColor: asStr(obj.accentColor, base.accentColor),
        fontFamily: asStr(obj.fontFamily, base.fontFamily),
        paperSize: (obj.paperSize === 'letter' ? 'letter' : 'a4') as 'a4' | 'letter',
        headerLayout:
          obj.headerLayout === 'centered' || obj.headerLayout === 'split'
            ? obj.headerLayout
            : 'left',
        showPhoto: typeof obj.showPhoto === 'boolean' ? obj.showPhoto : false,
        senderPhotoUrl: asStr(obj.senderPhotoUrl),
        senderName: typeof obj.senderName === 'string' ? obj.senderName : base.senderName,
        senderTitle: typeof obj.senderTitle === 'string' ? obj.senderTitle : base.senderTitle,
        senderEmail: typeof obj.senderEmail === 'string' ? obj.senderEmail : base.senderEmail,
        senderPhone: typeof obj.senderPhone === 'string' ? obj.senderPhone : base.senderPhone,
        senderLocation:
          typeof obj.senderLocation === 'string' ? obj.senderLocation : base.senderLocation,
        senderWebsite: asStr(obj.senderWebsite),
        senderLinkedin: asStr(obj.senderLinkedin),
        recipientName: typeof obj.recipientName === 'string' ? obj.recipientName : base.recipientName,
        recipientTitle:
          typeof obj.recipientTitle === 'string' ? obj.recipientTitle : base.recipientTitle,
        companyName: typeof obj.companyName === 'string' ? obj.companyName : base.companyName,
        companyAddress:
          typeof obj.companyAddress === 'string' ? obj.companyAddress : base.companyAddress,
        date: typeof obj.date === 'string' ? obj.date : base.date,
        subject: typeof obj.subject === 'string' ? obj.subject : base.subject,
        salutation: typeof obj.salutation === 'string' ? obj.salutation : base.salutation,
        body: typeof obj.body === 'string' ? obj.body : base.body,
        closing: typeof obj.closing === 'string' ? obj.closing : base.closing,
      };
    })
    .filter((item): item is CoverLetterDocument => item !== null);

  if (parsed.length === 0) {
    return [createSafeFallback()];
  }
  return dedupeById(parsed, 'cl');
}

export function resolveSyncedCoverLetter(
  letter: CoverLetterDocument,
  resumes: ResumeDocument[]
): { linkedResume: ResumeDocument | undefined; effectiveLetter: CoverLetterDocument } {
  const linkedResume =
    resumes.find((r) => r.id === letter.linkedResumeId) || resumes[0];
  if (!linkedResume) {
    return { linkedResume: undefined, effectiveLetter: letter };
  }

  const syncDesign = letter.syncWithResume;
  const syncProfile =
    typeof letter.syncProfile === 'boolean' ? letter.syncProfile : syncDesign;

  const effectiveLetter: CoverLetterDocument = {
    ...letter,
    linkedResumeId: linkedResume.id,
    syncProfile,
    ...(syncDesign
      ? {
          templateId: linkedResume.templateId,
          accentColor: linkedResume.accentColor,
          fontFamily: linkedResume.fontFamily,
          paperSize: linkedResume.paperSize,
          headerLayout: linkedResume.headerLayout,
          showPhoto: linkedResume.showPhoto,
          senderPhotoUrl: linkedResume.personal.photoUrl,
        }
      : {}),
    ...(syncProfile
      ? {
          senderName: linkedResume.personal.fullName,
          senderTitle: linkedResume.personal.jobTitle,
          senderEmail: linkedResume.personal.email,
          senderPhone: linkedResume.personal.phone,
          senderLocation: linkedResume.personal.location,
          senderWebsite: linkedResume.personal.website,
          senderLinkedin: linkedResume.personal.linkedin,
        }
      : {}),
  };

  return { linkedResume, effectiveLetter };
}
