import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import JSZip from 'jszip';
import { createWorker } from 'tesseract.js';
import type {
  AttachedDocumentItem,
  CertificationItem,
  DocumentCategory,
  EducationItem,
  ExperienceItem,
  LanguageItem,
  ProjectItem,
  ResumeDocument,
  ResumeSectionKey,
} from '../types/craftcv';
import { createDefaultResume } from '../data/templates';
import { createUniqueId } from './documentSanitizers';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ParsedExtractionMeta {
  sourceKind: 'pdf' | 'docx' | 'image-resume' | 'image-photo' | 'json' | 'text';
  fileName?: string;
  usedOcr: boolean;
  extractedImages: string[];
  detectedSignals: string[];
  rawText: string;
}

export interface DeterministicParseResult {
  resume: ResumeDocument;
  meta: ParsedExtractionMeta;
}

const SECTION_PATTERNS: { key: ResumeSectionKey; regex: RegExp }[] = [
  {
    key: 'summary',
    regex:
      /^(?:professional\s+)?(?:summary|profile|about(?:\s+me)?|objective|career\s+summary|executive\s+summary|bio|overview)\b/i,
  },
  {
    key: 'experience',
    regex:
      /^(?:work\s+|professional\s+|relevant\s+)?(?:experience|employment(?:\s+history)?|work\s+history|career\s+history|positions\s+held|internships?)\b/i,
  },
  {
    key: 'education',
    regex:
      /^(?:education|academic(?:\s+background)?|qualifications|degrees?|schooling|training)\b/i,
  },
  {
    key: 'skills',
    regex:
      /^(?:core\s+|technical\s+|key\s+|programming\s+|coding\s+)?(?:skills|competencies|technologies|tech\s+stack|tools|expertise|capabilities|programming\s+languages|coding\s+languages|languages?\s*(?:&|and)\s*(?:frameworks|technologies|tools))\b/i,
  },
  {
    key: 'projects',
    regex: /^(?:selected\s+|key\s+|personal\s+)?(?:projects|open\s+source|publications)\b/i,
  },
  {
    key: 'certifications',
    regex: /^(?:certifications?|licenses?(?:\s*&\s*certifications?)?|credentials|awards|honors)\b/i,
  },
  {
    key: 'languages',
    regex: /^(?:spoken\s+)?languages?$/i,
  },
];

const HUMAN_LANGUAGES_SET = new Set([
  'english', 'spanish', 'french', 'german', 'italian', 'portuguese', 'dutch',
  'swedish', 'norwegian', 'danish', 'finnish', 'icelandic', 'polish', 'czech',
  'slovak', 'hungarian', 'romanian', 'bulgarian', 'ukrainian', 'russian',
  'greek', 'turkish', 'arabic', 'hebrew', 'persian', 'farsi', 'kurdish',
  'amharic', 'tigrinya', 'oromo', 'somali', 'swahili', 'yoruba', 'igbo',
  'hausa', 'zulu', 'afrikaans', 'hindi', 'urdu', 'bengali', 'punjabi',
  'tamil', 'telugu', 'marathi', 'gujarati', 'kannada', 'malayalam', 'nepali',
  'sinhala', 'chinese', 'mandarin', 'cantonese', 'japanese', 'korean',
  'vietnamese', 'thai', 'indonesian', 'malay', 'tagalog', 'filipino',
  'catalan', 'basque', 'galician', 'welsh', 'irish', 'scottish', 'latin',
  'armenian', 'georgian', 'albanian', 'serbian', 'croatian', 'bosnian',
  'slovenian', 'lithuanian', 'latvian', 'estonian', 'kazakh', 'uzbek',
  'mongolian', 'burmese', 'khmer', 'lao', 'asl', 'sign language',
]);

const TECH_CATEGORY_PREFIX_REGEX =
  /^(?:frontend|front-end|backend|back-end|full-?stack|databases?|db|tools?|dev\s*tools|devops|cloud|frameworks?|libraries|languages?|programming\s+languages|mobile|web|testing|ui\/ux|design|platforms?|other)\s*:\s*/i;

const TECH_TERMS_SET = new Set([
  'frontend', 'front-end', 'backend', 'back-end', 'fullstack', 'full-stack',
  'databases', 'database', 'tools', 'frameworks', 'libraries', 'devops',
  'cloud', 'html', 'html5', 'css', 'css3', 'scss', 'sass', 'tailwind',
  'tailwind css', 'bootstrap', 'javascript', 'js', 'typescript', 'ts',
  'react', 'react.js', 'reactjs', 'next.js', 'nextjs', 'vue', 'vue.js',
  'angular', 'svelte', 'flutter', 'dart', 'react native', 'node', 'node.js',
  'nodejs', 'express', 'express.js', 'expressjs', 'nest', 'nestjs', 'python',
  'django', 'flask', 'fastapi', 'java', 'spring', 'spring boot', 'c#', 'c++',
  'c', 'go', 'golang', 'rust', 'ruby', 'rails', 'php', 'laravel', 'swift',
  'kotlin', 'sql', 'mysql', 'postgresql', 'postgres', 'sqlite', 'mongodb',
  'mongoose', 'prisma', 'redis', 'firebase', 'supabase', 'graphql', 'rest',
  'rest api', 'rest apis', 'restful apis', 'git', 'github', 'gitlab',
  'bitbucket', 'docker', 'kubernetes', 'aws', 'gcp', 'azure', 'vercel',
  'netlify', 'linux', 'bash', 'ci/cd', 'jest', 'vitest', 'cypress',
  'playwright', 'figma', 'odoo', 'erp', 'crm', 'jira', 'postman', 'webpack',
  'vite', 'redux', 'zustand', 'stripe', 'chapa', 'android', 'ios',
]);

const KNOWN_SKILLS_TAXONOMY = [
  'TypeScript',
  'JavaScript',
  'React',
  'Next.js',
  'Vue',
  'Angular',
  'Node.js',
  'Python',
  'Java',
  'C#',
  'Go',
  'Rust',
  'SQL',
  'PostgreSQL',
  'MongoDB',
  'Firebase',
  'AWS',
  'GCP',
  'Azure',
  'Docker',
  'Kubernetes',
  'GraphQL',
  'REST APIs',
  'Tailwind CSS',
  'HTML',
  'CSS',
  'Figma',
  'Sketch',
  'Adobe XD',
  'Photoshop',
  'Illustrator',
  'Design Systems',
  'Product Strategy',
  'User Research',
  'UX Design',
  'UI Design',
  'Wireframing',
  'Prototyping',
  'Accessibility',
  'WCAG',
  'Data Analysis',
  'Tableau',
  'Power BI',
  'Excel',
  'Salesforce',
  'HubSpot',
  'SEO',
  'SEM',
  'Google Analytics',
  'Content Strategy',
  'Project Management',
  'Agile',
  'Scrum',
  'Jira',
  'Product Management',
  'A/B Testing',
  'Financial Modeling',
  'Accounting',
  'Leadership',
  'Public Speaking',
  'Git',
  'CI/CD',
  'Machine Learning',
  'TensorFlow',
  'PyTorch',
];

const DATE_RANGE_REGEX =
  /((?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{4}|\d{4})\s*(?:-|\u2013|\u2014|to)\s*((?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{4}|\d{4}|present|current|now|ongoing)/i;

const SINGLE_YEAR_REGEX = /\b(19\d{2}|20\d{2})\b/;

const DEGREE_KEYWORD_REGEX =
  /\b(b\.?s\.?|b\.?a\.?|b\.?eng\.?|m\.?s\.?|m\.?a\.?|m\.?b\.?a\.?|ph\.?d\.?|bachelor|master|doctorate|associate|diploma|certificate|bootcamp|university|college|institute|polytechnic|school)\b/i;

function cleanHeadingCandidate(line: string): string {
  return line
    .replace(/^[\d.\-#*•]+\s*/, '')
    .replace(/[:_\-\u2013\u2014|]+$/g, '')
    .trim();
}

function detectSectionHeading(line: string): ResumeSectionKey | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 52) return null;
  // Headings rarely end in periods or contain multiple sentences
  if (/[.!?]$/.test(trimmed) && trimmed.split(/\s+/).length > 4) return null;
  // Inline "Key: value1, value2" lines (like "Languages: Python, JS" or "GitHub: ...") are content lines, not section headers
  if (/^[^:]+:\s*\S+/.test(trimmed)) return null;
  const cleaned = cleanHeadingCandidate(trimmed);
  for (const pat of SECTION_PATTERNS) {
    if (pat.regex.test(cleaned)) {
      return pat.key;
    }
  }
  return null;
}

function stripHtmlAndRtf(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{\\rtf')) {
    return trimmed
      .replace(/\\par[d]?/g, '\n')
      .replace(/\\tab/g, ' ')
      .replace(/\{\\[^{}]*\}/g, '')
      .replace(/\\[a-z]+\d*\s?/gi, '')
      .replace(/[{}]/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }
  if (/<(html|body|div|p|br|li|h[1-6]|table)/i.test(trimmed)) {
    const doc = new DOMParser().parseFromString(trimmed, 'text/html');
    doc.querySelectorAll('script,style,noscript').forEach((el) => el.remove());
    doc.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
    doc.querySelectorAll('p,div,li,h1,h2,h3,h4,h5,h6,tr').forEach((el) => {
      el.append('\n');
    });
    return (doc.body.textContent || '')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }
  return raw;
}

function tryParseJsonResume(raw: string, base: ResumeDocument): ResumeDocument | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('{')) return null;
  try {
    const data = JSON.parse(trimmed) as Record<string, unknown>;
    if (!data || typeof data !== 'object') return null;

    // Support both CraftCV native JSON and standard JSON Resume format
    const basics = (data.basics as Record<string, unknown> | undefined) || {};
    const personalSrc = (data.personal as Record<string, unknown> | undefined) || {};

    const fullName = String(
      personalSrc.fullName || basics.name || data.fullName || data.name || base.personal.fullName
    );
    const jobTitle = String(
      personalSrc.jobTitle || basics.label || data.jobTitle || data.title || ''
    );
    const email = String(personalSrc.email || basics.email || data.email || '');
    const phone = String(personalSrc.phone || basics.phone || data.phone || '');
    const locationObj = basics.location as Record<string, unknown> | undefined;
    const location = String(
      personalSrc.location ||
        (locationObj ? [locationObj.city, locationObj.countryCode].filter(Boolean).join(', ') : '') ||
        data.location ||
        ''
    );
    const website = String(personalSrc.website || basics.url || data.website || '');
    const summary = String(data.summary || basics.summary || '');

    const rawExp = Array.isArray(data.experience)
      ? data.experience
      : Array.isArray(data.work)
        ? data.work
        : [];
    const experience: ExperienceItem[] = rawExp.map((item: unknown) => {
      const e = (item || {}) as Record<string, unknown>;
      const highlightsList = Array.isArray(e.highlights)
        ? e.highlights.map((h) => `• ${String(h)}`).join('\n')
        : String(e.highlights || e.summary || '');
      return {
        id: createUniqueId('exp_json'),
        role: String(e.role || e.position || e.title || 'Role'),
        company: String(e.company || e.name || ''),
        location: String(e.location || ''),
        startDate: String(e.startDate || ''),
        endDate: String(e.endDate || 'Present'),
        highlights: highlightsList,
      };
    });

    const rawEdu = Array.isArray(data.education) ? data.education : [];
    const education: EducationItem[] = rawEdu.map((item: unknown) => {
      const ed = (item || {}) as Record<string, unknown>;
      return {
        id: createUniqueId('edu_json'),
        degree: String(
          ed.degree || [ed.studyType, ed.area].filter(Boolean).join(' ') || 'Degree'
        ),
        school: String(ed.school || ed.institution || ''),
        location: String(ed.location || ''),
        startDate: String(ed.startDate || ''),
        endDate: String(ed.endDate || ''),
        details: String(ed.details || ''),
      };
    });

    const rawSkills = Array.isArray(data.skills) ? data.skills : [];
    const skills: string[] = [];
    for (const sk of rawSkills) {
      if (typeof sk === 'string') {
        skills.push(sk);
      } else if (sk && typeof sk === 'object') {
        const sObj = sk as Record<string, unknown>;
        if (typeof sObj.name === 'string') skills.push(sObj.name);
        if (Array.isArray(sObj.keywords)) {
          sObj.keywords.forEach((kw) => skills.push(String(kw)));
        }
      }
    }

    return {
      ...base,
      title: fullName ? `${fullName} Resume` : base.title,
      personal: {
        ...base.personal,
        fullName,
        jobTitle,
        email,
        phone,
        location,
        website,
        linkedin: String(personalSrc.linkedin || ''),
      },
      summary,
      experience: experience.length ? experience : base.experience,
      education: education.length ? education : base.education,
      skills: skills.length ? Array.from(new Set(skills)) : base.skills,
    };
  } catch {
    return null;
  }
}

function parseExperienceLines(lines: string[]): ExperienceItem[] {
  if (!lines.length) return [];

  // Split into role blocks whenever a line contains a date range or looks like a fresh "Role · Company" header after bullet points
  const blocks: string[][] = [];
  let current: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const hasDate = DATE_RANGE_REGEX.test(line);
    const isBullet = /^[•\-*▪◦o]\s+/.test(line);

    if (hasDate && current.length > 0) {
      // If the previous line was a role/company title without a date, attach it to this new block
      const prevLine = current[current.length - 1];
      const prevIsBullet = /^[•\-*▪◦o]\s+/.test(prevLine);
      if (!prevIsBullet && !DATE_RANGE_REGEX.test(prevLine) && current.length > 1) {
        current.pop();
        blocks.push(current);
        current = [prevLine, line];
      } else if (current.length >= 2 || prevIsBullet) {
        blocks.push(current);
        current = [line];
      } else {
        current.push(line);
      }
    } else if (!isBullet && current.some((c) => /^[•\-*▪◦o]\s+/.test(c)) && line.length < 90) {
      // Starting a new non-bullet header after bullets
      blocks.push(current);
      current = [line];
    } else {
      current.push(line);
    }
  }
  if (current.length) blocks.push(current);

  return blocks
    .map((blk): ExperienceItem | null => {
      let startDate = '';
      let endDate = '';
      let role = '';
      let company = '';
      let location = '';
      const bulletLines: string[] = [];

      for (const rawLine of blk) {
        let line = rawLine.trim();
        const dateMatch = line.match(DATE_RANGE_REGEX);
        if (dateMatch && !startDate) {
          startDate = dateMatch[1].trim();
          endDate = dateMatch[2].trim();
          line = line.replace(DATE_RANGE_REGEX, '').replace(/[|·,\u2013\u2014-]+$/g, '').trim();
        }
        if (!line) continue;

        if (/^[•\-*▪◦]\s+/.test(line)) {
          bulletLines.push(`• ${line.replace(/^[•\-*▪◦]\s+/, '')}`);
          continue;
        }

        if (!role && !company) {
          const splitMatch = line.split(/\s+(?:at|@|\||·|\u2014|\u2013|-)\s+/);
          if (splitMatch.length >= 2) {
            role = splitMatch[0].trim();
            company = splitMatch[1].trim();
            if (splitMatch[2]) location = splitMatch[2].trim();
          } else {
            role = line;
          }
        } else if (!company && line.length < 75 && !/[.!?]$/.test(line)) {
          const locSplit = line.split(/\s*[|·]\s*/);
          company = locSplit[0].trim();
          if (locSplit[1]) location = locSplit[1].trim();
        } else {
          bulletLines.push(`• ${line.replace(/^[•\-*▪◦]\s+/, '')}`);
        }
      }

      if (!role && !company && !bulletLines.length) return null;
      return {
        id: createUniqueId('exp_parsed'),
        role: role || company || 'Team Member',
        company: company && company !== role ? company : '',
        location,
        startDate,
        endDate,
        highlights: bulletLines.join('\n'),
      };
    })
    .filter((item): item is ExperienceItem => Boolean(item));
}

function parseEducationLines(lines: string[]): EducationItem[] {
  if (!lines.length) return [];
  const blocks: string[][] = [];
  let current: string[] = [];

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const startsNew =
      current.length > 0 &&
      (DEGREE_KEYWORD_REGEX.test(line) || DATE_RANGE_REGEX.test(line)) &&
      current.length >= 2;
    if (startsNew) {
      blocks.push(current);
      current = [line];
    } else {
      current.push(line);
    }
  }
  if (current.length) blocks.push(current);

  return blocks.map((blk) => {
    let startDate = '';
    let endDate = '';
    let degree = '';
    let school = '';
    const detailParts: string[] = [];

    for (const rawLine of blk) {
      let line = rawLine.trim();
      const dr = line.match(DATE_RANGE_REGEX);
      if (dr && !startDate) {
        startDate = dr[1].trim();
        endDate = dr[2].trim();
        line = line.replace(DATE_RANGE_REGEX, '').replace(/[|·,\u2013\u2014-]+$/g, '').trim();
      } else if (!endDate) {
        const yr = line.match(SINGLE_YEAR_REGEX);
        if (yr && line.length < 60) {
          endDate = yr[1];
          line = line.replace(SINGLE_YEAR_REGEX, '').replace(/[|·,\u2013\u2014-]+$/g, '').trim();
        }
      }
      if (!line) continue;

      if (!degree && DEGREE_KEYWORD_REGEX.test(line)) {
        const parts = line.split(/\s*[|·\u2014\u2013-]\s*/);
        degree = parts[0].trim();
        if (parts[1] && !school) school = parts[1].trim();
      } else if (!school && line.length < 85) {
        school = line;
      } else if (!degree) {
        degree = line;
      } else {
        detailParts.push(line.replace(/^[•\-*]\s+/, ''));
      }
    }

    return {
      id: createUniqueId('edu_parsed'),
      degree: degree || school || 'Degree / Certification',
      school: school && school !== degree ? school : '',
      location: '',
      startDate,
      endDate,
      details: detailParts.join(' · '),
    };
  });
}

function isLikelyContactOrUrlLine(line: string): boolean {
  const lower = line.toLowerCase();
  if (
    /@/.test(line) ||
    /(?:github\.com|linkedin\.com|portfolio:|http:\/\/|https:\/\/|\.[a-z]{2,}\/)/i.test(lower)
  ) {
    return true;
  }
  return false;
}

function isTechToken(rawToken: string): boolean {
  const clean = rawToken.trim().toLowerCase();
  if (TECH_TERMS_SET.has(clean)) return true;
  if (TECH_CATEGORY_PREFIX_REGEX.test(rawToken.trim())) return true;
  if (/\.(js|ts|py)$/i.test(clean)) return true;
  return false;
}

function isHumanLanguageName(rawName: string): boolean {
  const clean = rawName
    .trim()
    .toLowerCase()
    .replace(/\s*\([^)]*\)/g, '')
    .trim();
  return HUMAN_LANGUAGES_SET.has(clean);
}

function parseSkillsLines(lines: string[], fullText: string): string[] {
  const tokens: string[] = [];
  for (const line of lines) {
    if (isLikelyContactOrUrlLine(line)) continue;
    const cleaned = line
      .replace(/^[•\-*▪◦]\s*/, '')
      .replace(TECH_CATEGORY_PREFIX_REGEX, '')
      .replace(/^[^:]{2,28}:\s*/, '');
    cleaned
      .split(/[,|•·;/]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 1 && s.length <= 45 && !isLikelyContactOrUrlLine(s))
      .forEach((s) => tokens.push(s));
  }

  if (tokens.length > 0) {
    return Array.from(new Set(tokens)).slice(0, 45);
  }

  // Fallback: match known skills taxonomy across any pasted prose
  const lower = fullText.toLowerCase();
  const matched = KNOWN_SKILLS_TAXONOMY.filter((skill) => {
    const escaped = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(lower);
  });

  return matched.slice(0, 20);
}

function parseProjectsLines(lines: string[]): ProjectItem[] {
  if (!lines.length) return [];
  const items: ProjectItem[] = [];
  let current: ProjectItem | null = null;
  let lastLineEndedOpen = false;

  const flushCurrent = () => {
    if (current && (current.name || current.description)) {
      items.push(current);
    }
    current = null;
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flushCurrent();
      lastLineEndedOpen = false;
      continue;
    }

    const isBullet = /^[•\-*▪◦]\s+/.test(line);
    const cleanLine = line.replace(/^[•\-*▪◦]\s*/, '');
    const startsLowercase = /^[a-z]/.test(cleanLine);
    const looksLikeDescriptionSentence =
      cleanLine.length > 72 ||
      /[.,;]$/.test(cleanLine) ||
      /^(?:developed|built|created|designed|implemented|integrated|launched|led|architected|engineered)\b/i.test(
        cleanLine
      );

    // Continuation of active project description
    if (current && (lastLineEndedOpen || startsLowercase || (isBullet && current.description))) {
      current.description = current.description
        ? `${current.description} ${cleanLine}`
        : cleanLine;
      lastLineEndedOpen = /[,;:\-]$/.test(cleanLine);
      continue;
    }

    // If we have a project title with no description yet and this line looks like description prose
    if (current && !current.description && looksLikeDescriptionSentence) {
      current.description = cleanLine;
      lastLineEndedOpen = /[,;:\-]$/.test(cleanLine);
      continue;
    }

    // Otherwise start a new project entry
    flushCurrent();
    const [namePart, ...rest] = cleanLine.split(/\s*[\u2014\u2013|·]\s*/);
    const titleCandidate = (namePart || cleanLine).trim();
    const roleOrSub = rest.join(' · ').trim();
    current = {
      id: createUniqueId('proj_parsed'),
      name: titleCandidate.slice(0, 90),
      role: roleOrSub,
      link: '',
      description: titleCandidate.length > 90 ? cleanLine : '',
    };
    lastLineEndedOpen = /[,;:\-]$/.test(cleanLine);
  }

  flushCurrent();
  return items.slice(0, 10);
}

function splitLanguageVsSkillLines(lines: string[]): {
  spokenLanguageLines: string[];
  reclassifiedSkillLines: string[];
} {
  const spokenLanguageLines: string[] = [];
  const reclassifiedSkillLines: string[] = [];

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;

    // If line starts with Frontend:, Backend:, Databases:, Tools:, Programming Languages:, etc. -> definitely Skills!
    if (TECH_CATEGORY_PREFIX_REGEX.test(line)) {
      reclassifiedSkillLines.push(line);
      continue;
    }

    const parts = line
      .split(/[,|•·;/]+/)
      .map((p) => p.trim().replace(/^[•\-*]\s*/, ''))
      .filter(Boolean);

    const hasAnyTech = parts.some((p) => {
      const base = p.split(/[:(\-\u2013]/)[0].trim();
      return isTechToken(base) || isTechToken(p);
    });
    const hasAnyHumanLang = parts.some((p) => {
      const base = p.split(/[:(\-\u2013]/)[0].trim();
      return isHumanLanguageName(base);
    });

    if (hasAnyTech && !hasAnyHumanLang) {
      reclassifiedSkillLines.push(line);
    } else if (hasAnyHumanLang) {
      // Keep only human-language tokens on spokenLanguageLines, move any mixed tech tokens to skills
      const humanParts: string[] = [];
      const techParts: string[] = [];
      for (const p of parts) {
        const base = p.split(/[:(\-\u2013]/)[0].trim();
        if (isHumanLanguageName(base)) humanParts.push(p);
        else if (isTechToken(base) || isTechToken(p)) techParts.push(p);
      }
      if (humanParts.length) spokenLanguageLines.push(humanParts.join(', '));
      if (techParts.length) reclassifiedSkillLines.push(techParts.join(', '));
    } else {
      // Ambiguous: check if it looks like spoken proficiency
      if (/\b(native|fluent|bilingual|conversational|mother tongue|c1|c2|b1|b2|a1|a2)\b/i.test(line)) {
        spokenLanguageLines.push(line);
      } else {
        reclassifiedSkillLines.push(line);
      }
    }
  }

  return { spokenLanguageLines, reclassifiedSkillLines };
}

function parseLanguageLines(lines: string[]): LanguageItem[] {
  const items: LanguageItem[] = [];
  const joined = lines.join(', ');
  joined
    .split(/[,|•·;\n]+/)
    .map((s) => s.trim().replace(/^[•\-*]\s*/, ''))
    .filter(Boolean)
    .forEach((entry) => {
      const paren = entry.match(/^([^(:-]+)\s*(?:\(([^)]+)\)|[:\-\u2013]\s*(.+))$/);
      const name = (paren ? paren[1] : entry).trim();
      if (!isHumanLanguageName(name)) return;
      if (paren) {
        items.push({
          id: createUniqueId('lang_parsed'),
          name,
          level: (paren[2] || paren[3] || 'Proficient').trim(),
        });
      } else if (entry.length < 36) {
        items.push({
          id: createUniqueId('lang_parsed'),
          name,
          level: 'Proficient',
        });
      }
    });
  return items.slice(0, 12);
}

function parseCertificationLines(lines: string[]): CertificationItem[] {
  return lines
    .map((l) => l.trim().replace(/^[•\-*]\s*/, ''))
    .filter(Boolean)
    .slice(0, 15)
    .map((line) => {
      const yearMatch = line.match(SINGLE_YEAR_REGEX);
      const year = yearMatch ? yearMatch[1] : '';
      const clean = line.replace(SINGLE_YEAR_REGEX, '').replace(/[()|,\u2013\u2014-]+$/g, '').trim();
      const [name, issuer] = clean.split(/\s*[·|\-\u2013\u2014]\s*/);
      return {
        id: createUniqueId('cert_parsed'),
        name: (name || clean).trim(),
        issuer: issuer ? issuer.trim() : '',
        year,
      };
    });
}

export function parseResumeTextDeterministically(
  inputRaw: string,
  baseTemplateResume?: ResumeDocument,
  extractedPhotoUrl?: string
): { resume: ResumeDocument; detectedSignals: string[] } {
  const base = createDefaultResume(
    baseTemplateResume?.id || createUniqueId('resume'),
    baseTemplateResume?.ownerId || 'guest'
  );

  const normalizedInput = stripHtmlAndRtf(inputRaw);
  const jsonParsed = tryParseJsonResume(normalizedInput, base);
  if (jsonParsed) {
    if (extractedPhotoUrl) {
      jsonParsed.personal.photoUrl = extractedPhotoUrl;
      jsonParsed.showPhoto = true;
    }
    return {
      resume: jsonParsed,
      detectedSignals: ['Structured JSON Resume parsed offline'],
    };
  }

  const lines = normalizedInput
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l, i, arr) => l !== '' || (i > 0 && arr[i - 1] !== ''));

  const signals: string[] = [];

  // Extract contact primitives across entire text (favoring top lines first)
  const emailMatch = normalizedInput.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = normalizedInput.match(
    /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)\d{3,4}[\s.-]?\d{3,4}/
  );
  const linkedinMatch = normalizedInput.match(
    /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i
  );
  const urlMatches = normalizedInput.match(
    /(?:https?:\/\/)?(?:www\.)?[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(?:\/[^\s,)]*)?/gi
  );
  const websiteMatch = (urlMatches || []).find(
    (u) => !u.toLowerCase().includes('linkedin.com') && !u.includes('@')
  );

  // Segment lines by detected headings
  const sections: Partial<Record<ResumeSectionKey, string[]>> = {};
  const headerLines: string[] = [];
  let activeSection: ResumeSectionKey | null = null;
  const discoveredOrder: ResumeSectionKey[] = [];

  // Preserve blank lines inside sections so wrapped paragraphs vs new blocks stay clear
  for (const line of lines) {
    if (!line) {
      if (activeSection && sections[activeSection]?.length) {
        sections[activeSection]!.push('');
      }
      continue;
    }
    const heading = detectSectionHeading(line);
    if (heading) {
      activeSection = heading;
      if (!sections[heading]) sections[heading] = [];
      if (!discoveredOrder.includes(heading)) discoveredOrder.push(heading);
      continue;
    }
    if (!activeSection) {
      headerLines.push(line);
    } else {
      sections[activeSection]!.push(line);
    }
  }

  // Reclassify programming languages / frameworks misfiled under "Languages" back into Skills
  const { spokenLanguageLines, reclassifiedSkillLines } = splitLanguageVsSkillLines(
    sections.languages || []
  );
  const mergedSkillsLines = [...(sections.skills || []), ...reclassifiedSkillLines];

  // Extract Full Name, Job Title, Location from top header lines
  let fullName = '';
  let jobTitle = '';
  let location = '';
  const extraProseInHeader: string[] = [];

  for (const line of headerLines) {
    const cleanLine = line
      .replace(emailMatch?.[0] || '', '')
      .replace(phoneMatch?.[0] || '', '')
      .replace(linkedinMatch?.[0] || '', '')
      .replace(websiteMatch || '', '')
      .replace(/[|•·]+/g, ' ')
      .trim();

    if (!cleanLine) continue;

    if (!fullName && cleanLine.split(/\s+/).length <= 6 && !/[.!?]$/.test(cleanLine)) {
      const splitTitle = cleanLine.split(/\s*[\u2014\u2013\-|·]\s*/);
      fullName = splitTitle[0].trim();
      if (splitTitle[1] && !jobTitle) jobTitle = splitTitle[1].trim();
      continue;
    }

    if (
      !location &&
      /,/.test(cleanLine) &&
      cleanLine.length <= 48 &&
      !/\d{4}/.test(cleanLine) &&
      cleanLine.split(/\s+/).length <= 5
    ) {
      location = cleanLine;
      continue;
    }

    if (!jobTitle && cleanLine.split(/\s+/).length <= 8 && !/[.!?]$/.test(cleanLine)) {
      jobTitle = cleanLine;
      continue;
    }

    extraProseInHeader.push(line);
  }

  // Build sections
  const summaryLines = (sections.summary || []).filter(Boolean);
  let summary = [...summaryLines, ...extraProseInHeader].join('\n').trim();

  // If no structured sections were found at all (unstructured text/bio), still build a rich resume!
  const experience = parseExperienceLines((sections.experience || []).filter(Boolean));
  const education = parseEducationLines((sections.education || []).filter(Boolean));
  const skills = parseSkillsLines(mergedSkillsLines.filter(Boolean), normalizedInput);
  const projects = parseProjectsLines(sections.projects || []);
  const languages = parseLanguageLines(spokenLanguageLines);
  const certifications = parseCertificationLines((sections.certifications || []).filter(Boolean));

  if (!experience.length && !sections.experience && normalizedInput.length > 40) {
    // Check if any non-header lines contain date ranges -> extract as experience automatically!
    const datedLines = lines.filter((l) => DATE_RANGE_REGEX.test(l));
    if (datedLines.length) {
      experience.push(...parseExperienceLines(datedLines));
    }
  }

  if (!summary && headerLines.length === 0 && !experience.length) {
    summary = normalizedInput.slice(0, 1200);
  } else if (!summary && extraProseInHeader.length === 0 && lines.length > 0 && !sections.summary) {
    // Take non-contact narrative lines if user pasted a bio
    const narrative = lines.filter(
      (l) => l.length > 55 && !DATE_RANGE_REGEX.test(l) && !detectSectionHeading(l)
    );
    if (narrative.length && !experience.length) {
      summary = narrative.slice(0, 3).join(' ');
    }
  }

  if (emailMatch) signals.push(`Email: ${emailMatch[0]}`);
  if (phoneMatch) signals.push(`Phone: ${phoneMatch[0]}`);
  if (experience.length) signals.push(`${experience.length} experience role(s)`);
  if (education.length) signals.push(`${education.length} education entry`);
  if (skills.length) signals.push(`${skills.length} skills extracted`);
  if (extractedPhotoUrl) signals.push('Profile image recognized');

  const defaultOrder: ResumeSectionKey[] = [
    'summary',
    'experience',
    'education',
    'skills',
    'projects',
    'certifications',
    'languages',
    'documents',
  ];
  const mergedOrder = [
    ...discoveredOrder,
    ...defaultOrder.filter((k) => !discoveredOrder.includes(k)),
  ];

  const hiddenSections: ResumeSectionKey[] = [];
  if (!summary) hiddenSections.push('summary');
  if (!projects.length) hiddenSections.push('projects');
  if (!certifications.length) hiddenSections.push('certifications');
  if (!languages.length) hiddenSections.push('languages');

  const result: ResumeDocument = {
    ...base,
    templateId: baseTemplateResume?.templateId || base.templateId,
    accentColor: baseTemplateResume?.accentColor || base.accentColor,
    fontFamily: baseTemplateResume?.fontFamily || base.fontFamily,
    paperSize: baseTemplateResume?.paperSize || base.paperSize,
    fontSize: baseTemplateResume?.fontSize || base.fontSize,
    headerLayout: baseTemplateResume?.headerLayout || base.headerLayout,
    title: fullName ? `${fullName} Resume` : 'Imported Resume',
    showPhoto: Boolean(extractedPhotoUrl),
    personal: {
      fullName: fullName || 'Candidate Name',
      jobTitle: jobTitle || '',
      email: emailMatch?.[0] || '',
      phone: phoneMatch?.[0] || '',
      location: location || '',
      website: websiteMatch || '',
      linkedin: linkedinMatch?.[0] || '',
      photoUrl: extractedPhotoUrl || '',
    },
    summary,
    experience,
    education,
    skills,
    projects,
    languages,
    certifications,
    sectionOrder: mergedOrder,
    hiddenSections,
  };

  return { resume: result, detectedSignals: signals };
}

async function runLocalOcrOnCanvas(
  canvas: HTMLCanvasElement,
  onProgress?: (msg: string) => void
): Promise<string> {
  onProgress?.('Running offline OCR recognition on image…');
  const worker = await createWorker('eng');
  try {
    const {
      data: { text },
    } = await worker.recognize(canvas);
    return text || '';
  } finally {
    await worker.terminate();
  }
}

function fileToImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.src = url;
  });
}

function resizeCanvasToDataUrl(
  source: HTMLCanvasElement | HTMLImageElement,
  maxSize = 360
): string {
  const sw = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
  const sh = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
  const scale = Math.min(1, maxSize / Math.max(sw, sh, 1));
  const w = Math.max(1, Math.round(sw * scale));
  const h = Math.max(1, Math.round(sh * scale));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(source, 0, 0, w, h);
  return c.toDataURL('image/jpeg', 0.86);
}

async function extractPdfContent(
  file: File,
  onProgress?: (msg: string) => void
): Promise<{ text: string; images: string[]; usedOcr: boolean }> {
  onProgress?.('Reading PDF document structure…');
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  const pageTexts: string[] = [];
  const extractedImages: string[] = [];

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 1 });
    const textContent = await page.getTextContent();

    type TextItemObj = { str: string; transform: number[] };
    const items: TextItemObj[] = textContent.items
      .filter((it) => 'str' in it && 'transform' in it && Boolean(String(it.str).trim()))
      .map((it) => it as unknown as TextItemObj);

    // Detect two-column layout split near left 36% of page
    const leftItems = items.filter((it) => it.transform[4] < viewport.width * 0.36);
    const rightItems = items.filter((it) => it.transform[4] >= viewport.width * 0.36);
    const isLikelyTwoColumn =
      leftItems.length >= 8 &&
      rightItems.length >= 12 &&
      Math.abs(leftItems.length - rightItems.length) < items.length * 0.8;

    const groupLines = (list: TextItemObj[]) => {
      const sorted = [...list].sort((a, b) => {
        const yDiff = b.transform[5] - a.transform[5];
        if (Math.abs(yDiff) > 4) return yDiff;
        return a.transform[4] - b.transform[4];
      });
      const lines: string[] = [];
      let currentY: number | null = null;
      let buf: string[] = [];
      for (const item of sorted) {
        const y = item.transform[5];
        if (currentY !== null && Math.abs(y - currentY) > 5) {
          lines.push(buf.join(' ').trim());
          buf = [];
        }
        currentY = y;
        buf.push(item.str);
      }
      if (buf.length) lines.push(buf.join(' ').trim());
      return lines.join('\n');
    };

    if (isLikelyTwoColumn) {
      pageTexts.push(`${groupLines(rightItems)}\n\n${groupLines(leftItems)}`);
    } else {
      pageTexts.push(groupLines(items));
    }

    // Attempt embedded image extraction from page 1
    if (p === 1) {
      try {
        const opList = await page.getOperatorList();
        const OPS = pdfjsLib.OPS;
        for (let i = 0; i < opList.fnArray.length; i++) {
          if (opList.fnArray[i] === OPS.paintImageXObject) {
            const imgName = opList.argsArray[i]?.[0];
            if (typeof imgName === 'string' && page.objs.has(imgName)) {
              const imgObj = page.objs.get(imgName) as {
                width?: number;
                height?: number;
                data?: Uint8ClampedArray;
                bitmap?: ImageBitmap;
              };
              if (imgObj && imgObj.width && imgObj.height) {
                const ratio = imgObj.width / imgObj.height;
                // Likely portrait/avatar (not a tiny icon or full-page banner)
                if (
                  imgObj.width >= 60 &&
                  imgObj.height >= 60 &&
                  imgObj.width <= 1800 &&
                  ratio >= 0.55 &&
                  ratio <= 1.6
                ) {
                  const c = document.createElement('canvas');
                  c.width = imgObj.width;
                  c.height = imgObj.height;
                  const ctx = c.getContext('2d');
                  if (ctx) {
                    if (imgObj.bitmap) {
                      ctx.drawImage(imgObj.bitmap, 0, 0);
                      extractedImages.push(resizeCanvasToDataUrl(c, 320));
                    } else if (imgObj.data) {
                      const imgData = new ImageData(
                        new Uint8ClampedArray(imgObj.data),
                        imgObj.width,
                        imgObj.height
                      );
                      ctx.putImageData(imgData, 0, 0);
                      extractedImages.push(resizeCanvasToDataUrl(c, 320));
                    }
                  }
                }
              }
            }
          }
        }
      } catch {
        // Ignore non-extractable XObjects safely
      }
    }
  }

  let combinedText = pageTexts.join('\n\n').trim();
  let usedOcr = false;

  // Fallback for scanned/image-only PDFs
  if (combinedText.replace(/\s+/g, '').length < 40 && pdf.numPages >= 1) {
    usedOcr = true;
    const ocrPages: string[] = [];
    const maxOcrPages = Math.min(2, pdf.numPages);
    for (let p = 1; p <= maxOcrPages; p++) {
      onProgress?.(`Scanned PDF detected. Running local OCR (page ${p}/${maxOcrPages})...`);
      const page = await pdf.getPage(p);
      const vp = page.getViewport({ scale: 1.8 });
      const canvas = document.createElement('canvas');
      canvas.width = vp.width;
      canvas.height = vp.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
        const pageOcr = await runLocalOcrOnCanvas(canvas, onProgress);
        if (pageOcr.trim()) ocrPages.push(pageOcr);
      }
    }
    combinedText = ocrPages.join('\n\n').trim();
  }

  return { text: combinedText, images: extractedImages, usedOcr };
}

async function extractDocxContent(file: File): Promise<{ text: string; images: string[] }> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const docXmlFile = zip.file('word/document.xml');
  if (!docXmlFile) {
    throw new Error('Could not find document.xml inside DOCX archive.');
  }
  const xmlText = await docXmlFile.async('string');
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlText, 'application/xml');
  const paragraphs = Array.from(xmlDoc.getElementsByTagName('w:p'));
  const lines = paragraphs
    .map((p) => {
      const texts = Array.from(p.getElementsByTagName('w:t')).map((t) => t.textContent || '');
      return texts.join('').trim();
    })
    .filter(Boolean);

  const images: string[] = [];
  const mediaEntries = Object.keys(zip.files).filter((name) =>
    /^word\/media\/.*\.(png|jpe?g|webp)$/i.test(name)
  );
  for (const entryName of mediaEntries.slice(0, 3)) {
    const blob = await zip.file(entryName)!.async('blob');
    const url = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = url;
      });
      if (img.naturalWidth >= 60 && img.naturalHeight >= 60) {
        images.push(resizeCanvasToDataUrl(img, 320));
      }
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  return { text: lines.join('\n'), images };
}

export async function parseUploadedFiles(
  files: File[],
  baseTemplateResume?: ResumeDocument,
  onProgress?: (msg: string) => void
): Promise<DeterministicParseResult> {
  const textChunks: string[] = [];
  const extractedImages: string[] = [];
  let primaryKind: ParsedExtractionMeta['sourceKind'] = 'text';
  let usedOcr = false;
  const extraSignals: string[] = [];

  for (const file of files) {
    const lower = file.name.toLowerCase();

    if (lower.endsWith('.pdf') || file.type === 'application/pdf') {
      primaryKind = 'pdf';
      const pdfRes = await extractPdfContent(file, onProgress);
      if (pdfRes.text) textChunks.push(pdfRes.text);
      extractedImages.push(...pdfRes.images);
      if (pdfRes.usedOcr) usedOcr = true;
      extraSignals.push(`PDF parsed (${file.name})`);
      continue;
    }

    if (
      lower.endsWith('.docx') ||
      file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ) {
      primaryKind = 'docx';
      onProgress?.('Extracting DOCX text & embedded media…');
      const docxRes = await extractDocxContent(file);
      if (docxRes.text) textChunks.push(docxRes.text);
      extractedImages.push(...docxRes.images);
      extraSignals.push(`DOCX parsed (${file.name})`);
      continue;
    }

    if (
      file.type.startsWith('image/') ||
      /\.(png|jpe?g|webp|bmp|gif)$/i.test(lower)
    ) {
      onProgress?.(`Analyzing image (${file.name})…`);
      const imgEl = await fileToImageElement(file);
      const canvas = document.createElement('canvas');
      canvas.width = imgEl.naturalWidth;
      canvas.height = imgEl.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(imgEl, 0, 0);
        const ocrText = await runLocalOcrOnCanvas(canvas, onProgress);
        const wordCount = ocrText.trim().split(/\s+/).filter(Boolean).length;
        const looksLikeResume =
          wordCount >= 14 ||
          /@/.test(ocrText) ||
          /experience|education|skills|summary|resume|curriculum/i.test(ocrText);

        if (looksLikeResume) {
          primaryKind = 'image-resume';
          usedOcr = true;
          textChunks.push(ocrText);
          extraSignals.push(`Resume text recognized from image (${wordCount} words)`);
        } else {
          // Treat as a portrait / headshot photo!
          primaryKind = primaryKind === 'text' ? 'image-photo' : primaryKind;
          const resizedPhoto = resizeCanvasToDataUrl(imgEl, 320);
          extractedImages.unshift(resizedPhoto);
          extraSignals.push(`Profile photo recognized (${file.name})`);
        }
      }
      continue;
    }

    // Text / Markdown / JSON / HTML / RTF / anything else readable as UTF-8 text
    const raw = await file.text();
    if (lower.endsWith('.json') || raw.trim().startsWith('{')) {
      primaryKind = 'json';
    }
    textChunks.push(raw);
    extraSignals.push(`File loaded (${file.name})`);
  }

  const combinedRaw = textChunks.join('\n\n').trim();
  const primaryPhoto = extractedImages[0];

  if (!combinedRaw && !primaryPhoto) {
    throw new Error(
      'The uploaded file did not contain readable text or an image. Try another file or paste your resume text.'
    );
  }

  if (!combinedRaw && primaryPhoto) {
    // Only a photo was uploaded
    const base = createDefaultResume(
      baseTemplateResume?.id || createUniqueId('resume'),
      baseTemplateResume?.ownerId || 'guest'
    );
    return {
      resume: {
        ...base,
        showPhoto: true,
        personal: {
          ...base.personal,
          photoUrl: primaryPhoto,
        },
      },
      meta: {
        sourceKind: 'image-photo',
        fileName: files[0]?.name,
        usedOcr: false,
        extractedImages,
        detectedSignals: extraSignals,
        rawText: '',
      },
    };
  }

  const { resume, detectedSignals } = parseResumeTextDeterministically(
    combinedRaw,
    baseTemplateResume,
    primaryPhoto
  );

  return {
    resume,
    meta: {
      sourceKind: primaryKind,
      fileName: files[0]?.name,
      usedOcr,
      extractedImages,
      detectedSignals: [...extraSignals, ...detectedSignals],
      rawText: combinedRaw,
    },
  };
}

function formatBytesLabel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function guessDocumentCategory(fileName: string): DocumentCategory {
  const lower = fileName.toLowerCase();
  if (/\b(id|passport|license|driver|national|identity|aadhaar|ssn|card)\b/.test(lower)) {
    return 'id';
  }
  if (/\b(cert|certificate|aws|comptia|license|credential)\b/.test(lower)) {
    return 'certification';
  }
  if (/\b(ref|reference|recommendation|letter)\b/.test(lower)) {
    return 'reference';
  }
  if (/\b(diploma|degree|transcript|bachelor|master|phd|edu|school|university|grade)\b/.test(lower)) {
    return 'education';
  }
  return 'education';
}

const CLEAN_CATEGORY_TITLES: Record<DocumentCategory, string> = {
  education: 'Diploma',
  id: 'Passport / ID',
  certification: 'Certification',
  reference: 'Reference Letter',
  other: 'Document',
};

export async function processSupportingDocumentFile(
  file: File,
  categoryOverride?: DocumentCategory
): Promise<AttachedDocumentItem> {
  const lower = file.name.toLowerCase();
  const rawStem = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
  const category = categoryOverride || guessDocumentCategory(file.name);
  const looksGeneric =
    !rawStem ||
    /^(img|dsc|pxl|screenshot|screen shot|scan|scanned|doc|document|photo|file|whatsapp image|image)[\s_-]*[\d\s_-]*$/i.test(
      rawStem
    ) ||
    /^\d+$/.test(rawStem);
  const baseTitle = looksGeneric ? CLEAN_CATEGORY_TITLES[category] : rawStem;
  let previewImageUrl: string | undefined;

  if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(lower)) {
    const imgEl = await fileToImageElement(file);
    previewImageUrl = resizeCanvasToDataUrl(imgEl, 1100);
  } else if (lower.endsWith('.pdf') || file.type === 'application/pdf') {
    try {
      const buffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
      if (pdf.numPages >= 1) {
        const page = await pdf.getPage(1);
        const vp = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        canvas.width = vp.width;
        canvas.height = vp.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
          previewImageUrl = resizeCanvasToDataUrl(canvas, 1100);
        }
      }
    } catch {
      // Fallback gracefully without visual thumbnail if PDF cannot be rasterized
    }
  }

  return {
    id: createUniqueId('doc'),
    title: baseTitle,
    category,
    fileName: file.name,
    mimeType: file.type || (lower.endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream'),
    fileSizeLabel: formatBytesLabel(file.size),
    previewImageUrl,
    notes: '',
  };
}
