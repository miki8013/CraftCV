export type TemplateCategory = 'modern' | 'simple' | 'creative' | 'executive' | 'academic';

export type ResumeSectionKey =
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'languages'
  | 'documents';

export interface CustomLinkItem {
  id: string;
  label: string;
  url: string;
}

export interface PersonalDetails {
  fullName: string;
  jobTitle: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  linkedin: string;
  github?: string;
  twitter?: string;
  customLinks?: CustomLinkItem[];
  photoUrl: string;
}

export interface CustomSectionItem {
  id: string;
  title: string;
  subtitle: string;
  date: string;
  description: string;
}

export interface CustomSectionBlock {
  id: string;
  key: string;
  title: string;
  items: CustomSectionItem[];
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  highlights: string;
}

export interface EducationItem {
  id: string;
  degree: string;
  school: string;
  location: string;
  startDate: string;
  endDate: string;
  details: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  role: string;
  link: string;
  description: string;
}

export interface LanguageItem {
  id: string;
  name: string;
  level: string;
}

export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  year: string;
}

export type DocumentCategory = 'education' | 'id' | 'certification' | 'reference' | 'other';

export interface AttachedDocumentItem {
  id: string;
  title: string;
  category: DocumentCategory;
  fileName: string;
  mimeType: string;
  fileSizeLabel: string;
  previewImageUrl?: string;
  notes?: string;
}

export interface ResumeDocument {
  id: string;
  ownerId: string;
  title: string;
  templateId: string;
  accentColor: string;
  fontFamily: string;
  paperSize: 'a4' | 'letter';
  fontSize: 'compact' | 'standard' | 'comfortable';
  headerLayout: 'left' | 'centered' | 'split';
  showPhoto: boolean;
  personal: PersonalDetails;
  summary: string;
  experience: ExperienceItem[];
  education: EducationItem[];
  skills: string[];
  projects: ProjectItem[];
  languages: LanguageItem[];
  certifications: CertificationItem[];
  documents?: AttachedDocumentItem[];
  includeDocumentsInPdf?: boolean;
  customSections?: CustomSectionBlock[];
  sectionOrder: ResumeSectionKey[];
  hiddenSections: ResumeSectionKey[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CoverLetterDocument {
  id: string;
  ownerId: string;
  title: string;
  linkedResumeId: string;
  syncWithResume: boolean;
  syncProfile?: boolean;
  templateId: string;
  accentColor: string;
  fontFamily: string;
  paperSize: 'a4' | 'letter';
  headerLayout?: 'left' | 'centered' | 'split';
  showPhoto?: boolean;
  senderPhotoUrl?: string;
  senderName: string;
  senderTitle: string;
  senderEmail: string;
  senderPhone: string;
  senderLocation: string;
  senderWebsite?: string;
  senderLinkedin?: string;
  recipientName: string;
  recipientTitle: string;
  companyName: string;
  companyAddress: string;
  date: string;
  subject: string;
  salutation: string;
  body: string;
  closing: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type TemplateLayout =
  | 'single-column'
  | 'two-column-left'
  | 'two-column-right'
  | 'header-banner'
  | 'header-soft-banner'
  | 'editorial'
  | 'sidebar-dark'
  | 'sidebar-dark-right'
  | 'top-bar'
  | 'framed-border'
  | 'left-spine'
  | 'split-asym'
  | 'card-blocks'
  | 'timeline-vertical'
  | 'centered-monogram';

export type TemplateHeadingStyle =
  | 'underline'
  | 'left-border'
  | 'shaded-band'
  | 'editorial-line'
  | 'uppercase-clean'
  | 'pill-badge'
  | 'double-rule';

export type TemplateSkillStyle = 'dots' | 'inline' | 'chips' | 'bars' | 'grid-boxed';
export type TemplatePaperTone = 'pure-white' | 'warm-ivory' | 'cool-paper' | 'tinted-soft';
export type TemplatePhotoShape = 'circle' | 'rounded-square' | 'square';

export interface TemplateDefinition {
  id: string;
  name: string;
  category: TemplateCategory;
  description: string;
  layout: TemplateLayout;
  headingStyle?: TemplateHeadingStyle;
  skillStyle?: TemplateSkillStyle;
  paperTone?: TemplatePaperTone;
  photoShape?: TemplatePhotoShape;
  defaultAccent: string;
  defaultFont: string;
  defaultHeaderLayout: 'left' | 'centered' | 'split';
  recommendedFor: string;
}

export type AppView =
  | 'landing'
  | 'dashboard'
  | 'resume-builder'
  | 'cover-letter'
  | 'templates'
  | 'import-wizard';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  plan: 'free' | 'pro';
}
