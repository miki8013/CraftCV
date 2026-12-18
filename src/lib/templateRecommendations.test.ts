import test from 'node:test';
import assert from 'node:assert/strict';
import { RESUME_TEMPLATES, createDefaultCoverLetter, createDefaultResume } from '../data/templates';
import {
  detectCareerFieldFromResume,
  detectCareerFieldFromText,
  getTemplatesForField,
} from './templateRecommendations';

test('detectCareerFieldFromText identifies engineering vs finance resumes', () => {
  const cs = detectCareerFieldFromText(
    'Senior Full-Stack Software Engineer working with TypeScript, React, Kubernetes, and PostgreSQL'
  );
  assert.equal(cs.confidence, 'detected');
  assert.equal(cs.field.id, 'computer-science');

  const fin = detectCareerFieldFromText(
    'Certified Public Accountant CPA specializing in financial audit, IFRS GAAP reporting, and SEC tax modeling'
  );
  assert.equal(fin.confidence, 'detected');
  assert.equal(fin.field.id, 'accounting-finance');
});

test('detectCareerFieldFromResume matches fields from structured resume sections', () => {
  const resume = createDefaultResume('test_r1', 'guest');
  resume.personal.jobTitle = 'Registered Nurse BSN';
  resume.summary = 'ICU triage nurse experienced with Epic EHR clinical triage and telemetry.';
  resume.skills = ['ICU', 'Patient Care', 'Triage'];

  const detected = detectCareerFieldFromResume(resume);
  assert.equal(detected.confidence, 'detected');
  assert.equal(detected.field.id, 'healthcare-medical');
});

test('getTemplatesForField returns valid distinct templates up to limit', () => {
  const { templates } = getTemplatesForField('computer-science', 4);
  assert.equal(templates.length, 4);
  const validIds = new Set(RESUME_TEMPLATES.map((t) => t.id));
  for (const tpl of templates) {
    assert.ok(validIds.has(tpl.id));
  }
  assert.equal(new Set(templates.map((t) => t.id)).size, 4);
});

test('default session factories initialize local guest owner documents', () => {
  const resume = createDefaultResume('r_local', 'guest');
  const letter = createDefaultCoverLetter('cl_local', 'guest', resume.id);
  assert.equal(resume.ownerId, 'guest');
  assert.equal(letter.ownerId, 'guest');
  assert.equal(letter.linkedResumeId, 'r_local');
});
