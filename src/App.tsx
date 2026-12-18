import { useEffect, useState } from 'react';
import {
  RESUME_TEMPLATES,
  createDefaultCoverLetter,
  createDefaultResume,
} from './data/templates';
import {
  createUniqueId,
  sanitizeStoredCoverLetters,
  sanitizeStoredResumes,
} from './lib/documentSanitizers';
import {
  generateSmartCoverLetterFromResume,
  syncCoverLetterToResumeSmart,
} from './lib/coverLetterDrafting';
import type {
  AppView,
  CoverLetterDocument,
  ResumeDocument,
} from './types/craftcv';
import { CoverLetterBuilder } from './components/CoverLetterBuilder';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ImportWizard } from './components/ImportWizard';
import { LandingPage } from './components/LandingPage';
import { ResumeBuilder } from './components/ResumeBuilder';
import { TemplatesDirectory } from './components/TemplatesDirectory';
import { TopNav } from './components/TopNav';
import { WorkspaceDashboard } from './components/WorkspaceDashboard';

const STORAGE_KEYS = {
  resumes: 'craftcv_resumes_v1',
  letters: 'craftcv_cover_letters_v1',
};

function readRawLocal(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return undefined;
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

export default function App() {
  const [view, setView] = useState<AppView>('landing');
  const [builderInitialTab, setBuilderInitialTab] = useState<
    'content' | 'design' | 'templates' | 'import'
  >('content');

  const [resumes, setResumes] = useState<ResumeDocument[]>(() =>
    sanitizeStoredResumes(readRawLocal(STORAGE_KEYS.resumes), () => createDefaultResume())
  );
  const [coverLetters, setCoverLetters] = useState<CoverLetterDocument[]>(() =>
    sanitizeStoredCoverLetters(
      readRawLocal(STORAGE_KEYS.letters),
      () => createDefaultCoverLetter(),
      resumes.map((r) => r.id)
    )
  );
  const [activeResumeId, setActiveResumeId] = useState<string>(() => resumes[0]?.id || 'resume_primary');
  const [activeLetterId, setActiveLetterId] = useState<string>(() => coverLetters[0]?.id || 'cl_primary');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.resumes, JSON.stringify(resumes));
    } catch {
      // Ignore quota errors
    }
  }, [resumes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.letters, JSON.stringify(coverLetters));
    } catch {
      // Ignore quota errors
    }
  }, [coverLetters]);

  const activeResume = resumes.find((r) => r.id === activeResumeId) || resumes[0];
  const activeLetter = coverLetters.find((c) => c.id === activeLetterId) || coverLetters[0];

  const handleNavigate = (nextView: AppView, anchor?: string) => {
    if (nextView === 'resume-builder' && resumes.length === 0) {
      const newId = createUniqueId('resume');
      const fresh = createDefaultResume(newId, 'guest');
      fresh.title = 'Untitled Resume';
      setResumes([fresh]);
      setActiveResumeId(newId);
    }

    if (nextView === 'cover-letter') {
      if (coverLetters.length === 0) {
        handleCreateCoverLetter();
        return;
      }
      if (
        activeResume &&
        activeLetter &&
        (activeLetter.syncWithResume || activeLetter.syncProfile !== false)
      ) {
        setCoverLetters((prev) =>
          prev.map((l) =>
            l.id === activeLetter.id ? syncCoverLetterToResumeSmart(l, activeResume) : l
          )
        );
      }
    }

    setView(nextView);
    if (nextView === 'landing' && anchor) {
      window.setTimeout(() => {
        const el = document.getElementById(anchor);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleStartBuilding = (templateId?: string) => {
    setBuilderInitialTab('content');
    let target = activeResume;
    if (!target) {
      const newId = createUniqueId('resume');
      target = createDefaultResume(newId, 'guest');
      target.title = 'Untitled Resume';
      setResumes([target]);
      setActiveResumeId(newId);
    }
    if (templateId) {
      const tpl = RESUME_TEMPLATES.find((t) => t.id === templateId);
      if (tpl) {
        updateActiveResume({
          ...target,
          templateId: tpl.id,
          accentColor: tpl.defaultAccent,
          fontFamily: tpl.defaultFont,
          headerLayout: tpl.defaultHeaderLayout,
        });
      }
    }
    handleNavigate('resume-builder');
  };

  const handleOpenImport = () => {
    handleNavigate('import-wizard');
  };

  const updateActiveResume = (updated: ResumeDocument) => {
    setResumes((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  };

  const updateActiveLetter = (updated: CoverLetterDocument) => {
    setCoverLetters((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
  };

  const handleCreateResume = () => {
    const newId = createUniqueId('resume');
    const next = createDefaultResume(newId, 'guest');
    next.title = `Tailored Resume ${resumes.length + 1}`;
    setResumes((prev) => [next, ...prev]);
    setActiveResumeId(newId);
    handleNavigate('resume-builder');
  };

  const handleDuplicateResume = (id: string) => {
    const src = resumes.find((r) => r.id === id);
    if (!src) return;
    const copyId = createUniqueId('resume');
    const copy: ResumeDocument = {
      ...src,
      id: copyId,
      ownerId: 'guest',
      title: `${src.title} (Copy)`,
    };
    setResumes((prev) => [copy, ...prev]);
  };

  const handleDeleteResume = (id: string) => {
    const remaining = resumes.filter((r) => r.id !== id);
    setResumes(remaining);
    if (remaining.length > 0) {
      const fallbackId = remaining[0].id;
      if (activeResumeId === id) setActiveResumeId(fallbackId);
      setCoverLetters((prev) =>
        prev.map((l) => (l.linkedResumeId === id ? { ...l, linkedResumeId: fallbackId } : l))
      );
    } else {
      setActiveResumeId('');
    }
  };

  const handleCreateCoverLetter = () => {
    const newId = createUniqueId('cl');
    const draft = activeResume ? generateSmartCoverLetterFromResume(activeResume) : {};
    const next: CoverLetterDocument = {
      ...createDefaultCoverLetter(newId, 'guest', activeResume?.id || ''),
      ...draft,
      syncWithResume: true,
      syncProfile: true,
      title: `Cover Letter ${coverLetters.length + 1}`,
      senderName: activeResume?.personal.fullName || '',
      senderTitle: activeResume?.personal.jobTitle || '',
      senderEmail: activeResume?.personal.email || '',
      senderPhone: activeResume?.personal.phone || '',
      senderLocation: activeResume?.personal.location || '',
      senderWebsite: activeResume?.personal.website || '',
      senderLinkedin: activeResume?.personal.linkedin || '',
      senderPhotoUrl: activeResume?.personal.photoUrl || '',
      showPhoto: Boolean(activeResume?.showPhoto),
      templateId: activeResume?.templateId || 'atlantic',
      accentColor: activeResume?.accentColor || '#0F172A',
      fontFamily: activeResume?.fontFamily || 'Plus Jakarta Sans',
      paperSize: activeResume?.paperSize || 'a4',
      headerLayout: activeResume?.headerLayout || 'left',
    };
    setCoverLetters((prev) => [next, ...prev]);
    setActiveLetterId(newId);
    handleNavigate('cover-letter');
  };

  const handleDeleteCoverLetter = (id: string) => {
    const remaining = coverLetters.filter((l) => l.id !== id);
    setCoverLetters(remaining);
    if (remaining.length > 0) {
      if (activeLetterId === id) setActiveLetterId(remaining[0].id);
    } else {
      setActiveLetterId('');
    }
  };

  const handleClearAllData = () => {
    try {
      localStorage.removeItem(STORAGE_KEYS.resumes);
      localStorage.removeItem(STORAGE_KEYS.letters);
    } catch {
      // Ignore quota/storage errors
    }
    const freshResumeId = createUniqueId('resume');
    const freshResume = createDefaultResume(freshResumeId, 'guest');
    freshResume.title = 'Untitled Resume';
    const freshLetterId = createUniqueId('cl');
    const freshLetter = createDefaultCoverLetter(freshLetterId, 'guest', freshResumeId);
    freshLetter.title = 'Untitled Cover Letter';
    setResumes([freshResume]);
    setCoverLetters([freshLetter]);
    setActiveResumeId(freshResumeId);
    setActiveLetterId(freshLetterId);
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#FAFAFC] text-slate-900">
        <TopNav currentView={view} onNavigate={handleNavigate} />

        {view === 'landing' && (
          <LandingPage
            onStartBuilding={handleStartBuilding}
            onNavigate={handleNavigate}
            onOpenImport={handleOpenImport}
          />
        )}

        {view === 'templates' && (
          <TemplatesDirectory onUseTemplate={handleStartBuilding} />
        )}

        {view === 'dashboard' && (
          <WorkspaceDashboard
            resumes={resumes}
            coverLetters={coverLetters}
            onOpenResume={(id) => {
              setActiveResumeId(id);
              setBuilderInitialTab('content');
              handleNavigate('resume-builder');
            }}
            onCreateResume={handleCreateResume}
            onOpenImport={handleOpenImport}
            onDuplicateResume={handleDuplicateResume}
            onDeleteResume={handleDeleteResume}
            onOpenCoverLetter={(id) => {
              setActiveLetterId(id);
              setView('cover-letter');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onCreateCoverLetter={handleCreateCoverLetter}
            onDeleteCoverLetter={handleDeleteCoverLetter}
            onClearAllData={handleClearAllData}
          />
        )}

        {view === 'import-wizard' && activeResume && (
          <ImportWizard
            baseResume={activeResume}
            onComplete={(finalResume) => {
              updateActiveResume(finalResume);
              setBuilderInitialTab('content');
              handleNavigate('resume-builder');
            }}
            onCancel={() => handleNavigate('dashboard')}
          />
        )}

        {view === 'resume-builder' && activeResume && (
          <ResumeBuilder
            key={`${activeResume.id}-${builderInitialTab}`}
            resume={activeResume}
            onChange={updateActiveResume}
            onOpenImportWizard={handleOpenImport}
            initialTab={builderInitialTab}
          />
        )}

        {view === 'cover-letter' && activeLetter && (
          <CoverLetterBuilder
            letter={activeLetter}
            resumes={resumes}
            onChange={updateActiveLetter}
            onSelectResume={(resumeId) => setActiveResumeId(resumeId)}
          />
        )}
      </div>
    </ErrorBoundary>
  );
}
