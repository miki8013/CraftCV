import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createUniqueId,
  resolveSyncedCoverLetter,
  safeExternalHref,
  sanitizeStoredCoverLetters,
  sanitizeStoredResumes,
} from './documentSanitizers';
import {
  createDefaultCoverLetter,
  createDefaultResume,
} from '../data/templates';

test('createUniqueId generates distinct IDs in tight synchronous loops', () => {
  const ids = new Set<string>();
  for (let i = 0; i < 250; i++) {
    ids.add(createUniqueId('resume'));
  }
  assert.equal(ids.size, 250);
});

test('safeExternalHref blocks dangerous schemes and normalizes domains', () => {
  assert.equal(safeExternalHref('javascript:alert(1)'), null);
  assert.equal(safeExternalHref('JAVASCRIPT:void(0)'), null);
  assert.equal(safeExternalHref('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(safeExternalHref('vbscript:msgbox(1)'), null);
  assert.equal(safeExternalHref('file:///etc/passwd'), null);
  assert.equal(safeExternalHref('not a url with spaces'), null);
  assert.equal(safeExternalHref('https://example.com/jobs/1'), 'https://example.com/jobs/1');
  assert.equal(safeExternalHref('careers.acme.io/role'), 'https://careers.acme.io/role');
});

test('sanitizeStoredResumes recovers safely from corrupt or empty inputs', () => {
  assert.equal(sanitizeStoredResumes(null, createDefaultResume).length, 1);
  assert.equal(sanitizeStoredResumes(undefined, createDefaultResume).length, 1);
  assert.equal(sanitizeStoredResumes({}, createDefaultResume).length, 1);
  assert.equal(sanitizeStoredResumes([], createDefaultResume).length, 1);

  const partial = sanitizeStoredResumes(
    [{ id: 'dup', personal: { fullName: 'Ada' } }, { id: 'dup', title: 'Second' }, null],
    createDefaultResume
  );
  assert.equal(partial.length, 2);
  assert.notEqual(partial[0].id, partial[1].id);
  assert.equal(partial[0].personal.fullName, 'Ada');
  assert.ok(Array.isArray(partial[0].experience));
  assert.ok(Array.isArray(partial[0].sectionOrder));
});

test('sanitizeStoredCoverLetters handles invalid payloads cleanly', () => {
  const letters = sanitizeStoredCoverLetters(null, createDefaultCoverLetter, ['resume_a']);
  assert.equal(letters.length, 1);
  assert.equal(letters[0].linkedResumeId, 'resume_a');

  const repaired = sanitizeStoredCoverLetters(
    [{ id: 'cl1', linkedResumeId: 'missing_resume', senderName: 'Custom' }],
    createDefaultCoverLetter,
    ['resume_a']
  );
  assert.equal(repaired[0].linkedResumeId, 'resume_a');
});

test('resolveSyncedCoverLetter pulls live identity, links, header layout, and styling from linked resume', () => {
  const resumeA = createDefaultResume('resume_a');
  resumeA.templateId = 'zurich-header-banner';
  resumeA.accentColor = '#0D9488';
  resumeA.fontFamily = 'Lora';
  resumeA.paperSize = 'letter';
  resumeA.headerLayout = 'centered';
  resumeA.showPhoto = true;
  resumeA.personal = {
    ...resumeA.personal,
    fullName: 'Alex Chaos Tester',
    jobTitle: 'Principal Security Architect',
    email: 'alex.chaos@example.org',
    phone: '+1 415 555 0199',
    location: 'Austin, TX',
    website: 'alex.dev',
    linkedin: 'linkedin.com/in/alexchaos',
    photoUrl: 'data:image/jpeg;base64,test',
  };

  const letter = createDefaultCoverLetter('cl_1');
  letter.linkedResumeId = 'resume_a';
  letter.syncWithResume = true;
  letter.syncProfile = true;

  const { effectiveLetter } = resolveSyncedCoverLetter(letter, [resumeA]);
  assert.equal(effectiveLetter.senderName, 'Alex Chaos Tester');
  assert.equal(effectiveLetter.senderTitle, 'Principal Security Architect');
  assert.equal(effectiveLetter.senderEmail, 'alex.chaos@example.org');
  assert.equal(effectiveLetter.senderPhone, '+1 415 555 0199');
  assert.equal(effectiveLetter.senderLocation, 'Austin, TX');
  assert.equal(effectiveLetter.senderWebsite, 'alex.dev');
  assert.equal(effectiveLetter.senderLinkedin, 'linkedin.com/in/alexchaos');
  assert.equal(effectiveLetter.templateId, 'zurich-header-banner');
  assert.equal(effectiveLetter.accentColor, '#0D9488');
  assert.equal(effectiveLetter.fontFamily, 'Lora');
  assert.equal(effectiveLetter.paperSize, 'letter');
  assert.equal(effectiveLetter.headerLayout, 'centered');
  assert.equal(effectiveLetter.showPhoto, true);

  // When user overrides sender profile manually, design stays synced while custom sender name sticks
  const overridden = { ...letter, syncProfile: false, senderName: 'Custom Pen Name' };
  const { effectiveLetter: customEffective } = resolveSyncedCoverLetter(overridden, [resumeA]);
  assert.equal(customEffective.senderName, 'Custom Pen Name');
  assert.equal(customEffective.templateId, 'zurich-header-banner');
  assert.equal(customEffective.accentColor, '#0D9488');
});
