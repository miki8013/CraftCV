import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildClearedCoverLetterFields,
  generateSmartCoverLetterFromResume,
  isStarterSampleCoverLetter,
  syncCoverLetterToResumeSmart,
} from './coverLetterDrafting';
import { createDefaultCoverLetter, createDefaultResume } from '../data/templates';

test('generateSmartCoverLetterFromResume uses strictly real resume data with zero leftover starter copy', () => {
  const resume = createDefaultResume('r_sec');
  resume.personal = {
    ...resume.personal,
    fullName: 'Alex Chaos Tester',
    jobTitle: 'Principal Security Architect',
    email: 'alex.chaos@example.org',
    phone: '+1 415 555 0199',
    location: 'Austin, TX',
  };
  resume.summary = 'Designed zero-trust authentication platforms for regulated cloud workloads.';
  resume.experience = [
    {
      id: 'exp_1',
      role: 'Staff Security Engineer',
      company: 'Horizon Cloud',
      location: 'Austin, TX',
      startDate: '2022',
      endDate: 'Present',
      highlights: '• Migrated 40 services to mutual TLS and automated key rotation.\n• Cut auth latency by 35%.',
    },
  ];
  resume.skills = ['Zero Trust', 'Kubernetes', 'Go', 'IAM', 'Terraform'];

  const draft = generateSmartCoverLetterFromResume(resume, {
    companyName: 'ShieldWorks',
    recipientName: 'Morgan Reid',
  });

  assert.equal(draft.recipientName, 'Morgan Reid');
  assert.equal(draft.recipientTitle, '');
  assert.equal(draft.companyName, 'ShieldWorks');
  assert.equal(draft.companyAddress, '');
  assert.equal(draft.subject, 'Application for Principal Security Architect');
  assert.equal(draft.salutation, 'Dear Morgan,');
  assert.ok(draft.body?.includes('Principal Security Architect'));
  assert.ok(draft.body?.includes('ShieldWorks'));
  assert.ok(draft.body?.includes('Horizon Cloud'));
  assert.ok(draft.body?.includes('Zero Trust'));
  assert.equal(draft.body?.includes('NordicFlow'), false);
  assert.equal(draft.body?.includes('Craftline'), false);
  assert.equal(draft.body?.includes('Klarwerk'), false);
  assert.equal(draft.body?.includes('\u2014'), false);
});

test('syncCoverLetterToResumeSmart replaces untouched Maya/Craftline starter lines when linked to customized resume', () => {
  const customResume = createDefaultResume('r_custom');
  customResume.personal.fullName = 'Second Resume Person';
  customResume.personal.jobTitle = 'Staff Systems Designer';
  customResume.experience[0].company = 'Apex Systems';

  const starterLetter = createDefaultCoverLetter('cl_1', 'guest', 'resume_primary');
  assert.equal(isStarterSampleCoverLetter(starterLetter), true);

  const synced = syncCoverLetterToResumeSmart(starterLetter, customResume);
  assert.equal(synced.linkedResumeId, 'r_custom');
  assert.equal(synced.recipientName, '');
  assert.equal(synced.recipientTitle, '');
  assert.equal(synced.companyName, '');
  assert.equal(synced.companyAddress, '');
  assert.equal(synced.subject, 'Application for Staff Systems Designer');
  assert.equal(synced.body.includes('Craftline'), false);
  assert.equal(synced.body.includes('NordicFlow'), false);
  assert.equal(synced.body.includes('Elena'), false);
});

test('syncCoverLetterToResumeSmart preserves user-authored cover letter body', () => {
  const customResume = createDefaultResume('r_custom');
  customResume.personal.fullName = 'Jordan Lee';
  customResume.personal.jobTitle = 'Data Engineer';

  const authored = {
    ...createDefaultCoverLetter('cl_2'),
    title: 'Data Engineer - Orbital',
    recipientName: 'Sam',
    recipientTitle: 'VP Data',
    companyName: 'Orbital Labs',
    companyAddress: 'Seattle, WA',
    subject: 'Data Platform Role',
    salutation: 'Hi Sam,',
    body: 'I wrote this custom note specifically for Orbital Labs.',
  };

  assert.equal(isStarterSampleCoverLetter(authored), false);
  const synced = syncCoverLetterToResumeSmart(authored, customResume);
  assert.equal(synced.companyName, 'Orbital Labs');
  assert.equal(synced.body, 'I wrote this custom note specifically for Orbital Labs.');
});

test('buildClearedCoverLetterFields empties all trailing recipient/company/body lines', () => {
  const cleared = buildClearedCoverLetterFields();
  assert.equal(cleared.recipientName, '');
  assert.equal(cleared.recipientTitle, '');
  assert.equal(cleared.companyName, '');
  assert.equal(cleared.companyAddress, '');
  assert.equal(cleared.subject, '');
  assert.equal(cleared.body, '');
});
