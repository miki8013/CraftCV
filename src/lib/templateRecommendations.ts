import { RESUME_TEMPLATES } from '../data/templates';
import type { ResumeDocument, TemplateDefinition } from '../types/craftcv';

export type CareerFieldId =
  | 'computer-science'
  | 'data-ai'
  | 'accounting-finance'
  | 'product-design'
  | 'healthcare-medical'
  | 'legal-policy'
  | 'marketing-sales'
  | 'engineering-hardware'
  | 'executive-consulting'
  | 'academic-research';

export interface CareerFieldSpec {
  id: CareerFieldId;
  label: string;
  rationale: string;
  keywords: string[];
  topTemplateIds: string[];
  fallbackCategories: TemplateDefinition['category'][];
}

export const CAREER_FIELDS: CareerFieldSpec[] = [
  {
    id: 'computer-science',
    label: 'Computer Science & Software',
    rationale:
      'Highlights technical stacks, GitHub/portfolio links, and shipped projects clearly for both engineering leads and ATS parsers.',
    keywords: [
      'computer science',
      'software',
      'developer',
      'programmer',
      'full stack',
      'full-stack',
      'frontend',
      'front-end',
      'backend',
      'back-end',
      'react',
      'typescript',
      'javascript',
      'node.js',
      'python',
      'java',
      'c++',
      'rust',
      'golang',
      'flutter',
      'devops',
      'sre',
      'cloud',
      'kubernetes',
      'docker',
      'github',
      'api',
      'cybersecurity',
    ],
    topTemplateIds: ['zurich', 'seattle', 'atlantic', 'helvetia', 'nordic-grid', 'tokyo'],
    fallbackCategories: ['modern', 'simple'],
  },
  {
    id: 'data-ai',
    label: 'Data Science, Analytics & AI',
    rationale:
      'Balances quantitative project outcomes, modeling frameworks, and clean metric alignment without visual clutter.',
    keywords: [
      'data science',
      'data scientist',
      'data analyst',
      'machine learning',
      'artificial intelligence',
      'deep learning',
      'nlp',
      'llm',
      'pytorch',
      'tensorflow',
      'pandas',
      'tableau',
      'power bi',
      'sql',
      'analytics',
      'statistics',
      'quantitative',
    ],
    topTemplateIds: ['toronto', 'mit-lab', 'compact', 'tokyo', 'chicago', 'minimalist'],
    fallbackCategories: ['modern', 'academic'],
  },
  {
    id: 'accounting-finance',
    label: 'Accounting, Finance & Banking',
    rationale:
      'Prioritizes structured single-column ATS accuracy, conservative typography, and clear chronological accountability.',
    keywords: [
      'accountant',
      'accounting',
      'cpa',
      'audit',
      'auditor',
      'tax',
      'bookkeeping',
      'finance',
      'financial',
      'controller',
      'treasury',
      'ifrs',
      'gaap',
      'quickbooks',
      'xero',
      'sap',
      'erp',
      'investment',
      'banking',
      'equity',
      'payroll',
      'reconciliation',
      'cfa',
    ],
    topTemplateIds: ['ledger', 'geneva', 'grid-ats', 'minimalist', 'frankfurt', 'manhattan'],
    fallbackCategories: ['simple', 'executive'],
  },
  {
    id: 'product-design',
    label: 'Product, UI/UX & Creative Design',
    rationale:
      'Demonstrates visual hierarchy, typography sensibility, and generous whitespace while keeping case studies scannable.',
    keywords: [
      'designer',
      'product design',
      'ux',
      'ui',
      'figma',
      'sketch',
      'design system',
      'graphic',
      'brand',
      'creative director',
      'art director',
      'illustration',
      'motion',
      'typography',
      'prototyping',
      'wireframe',
    ],
    topTemplateIds: ['creative-rose', 'soho', 'helsinki', 'modern-split', 'milan', 'editorial'],
    fallbackCategories: ['creative', 'modern'],
  },
  {
    id: 'healthcare-medical',
    label: 'Healthcare, Nursing & Clinical',
    rationale:
      'Surfaces licenses, board certifications, clinical rotations, and patient-care achievements cleanly.',
    keywords: [
      'nurse',
      'rn',
      'bsn',
      'nursing',
      'doctor',
      'physician',
      'md',
      'clinical',
      'medical',
      'hospital',
      'patient',
      'pharmacy',
      'pharmacist',
      'therapist',
      'healthcare',
      'public health',
      'hipaa',
      'epic',
      'biotech',
    ],
    topTemplateIds: ['clinic', 'clarity', 'heidelberg', 'beacon', 'boston', 'classic-sans'],
    fallbackCategories: ['academic', 'simple'],
  },
  {
    id: 'legal-policy',
    label: 'Law, Legal & Public Policy',
    rationale:
      'Traditional serif gravitas and disciplined single-column margins tailored for legal briefs, bar admissions, and policy.',
    keywords: [
      'lawyer',
      'attorney',
      'legal',
      'counsel',
      'paralegal',
      'jd',
      'llb',
      'llm',
      'litigation',
      'compliance',
      'regulatory',
      'policy',
      'contract',
      'arbitration',
      'bar admission',
    ],
    topTemplateIds: ['vienna', 'executive', 'dossier', 'brussels', 'oxford', 'luxembourg'],
    fallbackCategories: ['executive', 'academic'],
  },
  {
    id: 'marketing-sales',
    label: 'Marketing, Growth & Sales',
    rationale:
      'Spotlights revenue quotas, campaign ROI, and brand fluency with high-impact split headers and banners.',
    keywords: [
      'marketing',
      'growth',
      'seo',
      'sem',
      'social media',
      'content',
      'copywriter',
      'pr',
      'communications',
      'sales',
      'account executive',
      'sdr',
      'bdr',
      'crm',
      'hubspot',
      'salesforce',
      'revenue',
      'partnerships',
    ],
    topTemplateIds: ['madrid', 'graphite', 'lisbon', 'amsterdam', 'apex', 'prism'],
    fallbackCategories: ['creative', 'modern'],
  },
  {
    id: 'engineering-hardware',
    label: 'Hardware, Civil & Mechanical Eng',
    rationale:
      'Precision-structured sections emphasize CAD tools, technical certifications, and regulated project delivery.',
    keywords: [
      'mechanical',
      'civil',
      'electrical',
      'structural',
      'hardware',
      'embedded',
      'cad',
      'autocad',
      'solidworks',
      'robotics',
      'semiconductor',
      'pcb',
      'matlab',
      'manufacturing',
      'aerospace',
    ],
    topTemplateIds: ['blueprint', 'munich', 'delft', 'seoul', 'taipei', 'obsidian'],
    fallbackCategories: ['modern', 'simple'],
  },
  {
    id: 'executive-consulting',
    label: 'Executive, Consulting & Operations',
    rationale:
      'Commanding leadership headers emphasize P&L scope, multi-year client engagements, and board readiness.',
    keywords: [
      'ceo',
      'coo',
      'cfo',
      'cto',
      'vp',
      'vice president',
      'director',
      'chief',
      'partner',
      'consultant',
      'consulting',
      'strategy',
      'operations',
      'supply chain',
      'program manager',
      'mba',
    ],
    topTemplateIds: ['executive', 'vanguard', 'summit', 'manhattan', 'charter', 'singapore'],
    fallbackCategories: ['executive', 'modern'],
  },
  {
    id: 'academic-research',
    label: 'Academic, Teaching & Research',
    rationale:
      'Dedicated multi-page scholarly spacing built for degrees, fellowships, grants, teaching, and publications.',
    keywords: [
      'phd',
      'postdoc',
      'professor',
      'faculty',
      'research',
      'researcher',
      'lecturer',
      'fellowship',
      'thesis',
      'dissertation',
      'publication',
      'journal',
      'teacher',
      'academic',
      'university',
      'grant',
    ],
    topTemplateIds: ['academic', 'oxford', 'stanford', 'eth', 'sorbonne', 'tenure'],
    fallbackCategories: ['academic', 'simple'],
  },
];

export function detectCareerFieldFromText(text: string): {
  field: CareerFieldSpec;
  confidence: 'detected' | 'default';
  matchedKeywords: string[];
} {
  const lower = (text || '').toLowerCase();
  let bestField = CAREER_FIELDS[0];
  let bestScore = 0;
  let bestMatches: string[] = [];

  for (const field of CAREER_FIELDS) {
    const matches: string[] = [];
    let score = 0;
    for (const kw of field.keywords) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i');
      if (regex.test(lower)) {
        matches.push(kw);
        score += kw.includes(' ') ? 2 : 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestField = field;
      bestMatches = matches;
    }
  }

  return {
    field: bestField,
    confidence: bestScore > 0 ? 'detected' : 'default',
    matchedKeywords: bestMatches.slice(0, 4),
  };
}

export function detectCareerFieldFromResume(resume: ResumeDocument): {
  field: CareerFieldSpec;
  confidence: 'detected' | 'default';
  matchedKeywords: string[];
} {
  const combined = [
    resume.personal.jobTitle,
    resume.summary,
    resume.skills.join(' '),
    resume.experience.map((e) => `${e.role} ${e.company} ${e.highlights}`).join(' '),
    resume.education.map((e) => `${e.degree} ${e.school} ${e.details}`).join(' '),
    resume.projects.map((p) => `${p.name} ${p.description}`).join(' '),
  ].join('\n');
  return detectCareerFieldFromText(combined);
}

export function getTemplatesForField(
  fieldId: CareerFieldId,
  limit = 6
): { field: CareerFieldSpec; templates: TemplateDefinition[] } {
  const field = CAREER_FIELDS.find((f) => f.id === fieldId) || CAREER_FIELDS[0];
  const byId = new Map(RESUME_TEMPLATES.map((t) => [t.id, t]));
  const picked: TemplateDefinition[] = [];
  const seen = new Set<string>();

  for (const id of field.topTemplateIds) {
    const tpl = byId.get(id);
    if (tpl && !seen.has(tpl.id)) {
      picked.push(tpl);
      seen.add(tpl.id);
    }
  }

  // Fill remaining slots if needed using category + keyword affinity
  if (picked.length < limit) {
    for (const tpl of RESUME_TEMPLATES) {
      if (seen.has(tpl.id)) continue;
      if (field.fallbackCategories.includes(tpl.category)) {
        picked.push(tpl);
        seen.add(tpl.id);
        if (picked.length >= limit) break;
      }
    }
  }

  return { field, templates: picked.slice(0, limit) };
}
