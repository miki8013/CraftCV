import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  FileText,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  CoverLetterDocument,
  ResumeDocument,
} from '../types/craftcv';
import { ResumeSheet } from './ResumeSheet';
import { ScaledSheetFrame } from './ScaledSheetFrame';

interface WorkspaceDashboardProps {
  resumes: ResumeDocument[];
  coverLetters: CoverLetterDocument[];
  onOpenResume: (id: string) => void;
  onCreateResume: () => void;
  onOpenImport: () => void;
  onDuplicateResume: (id: string) => void;
  onDeleteResume: (id: string) => void;
  onOpenCoverLetter: (id: string) => void;
  onCreateCoverLetter: () => void;
  onDeleteCoverLetter: (id: string) => void;
  onClearAllData?: () => void;
}

export const WorkspaceDashboard: React.FC<WorkspaceDashboardProps> = ({
  resumes,
  coverLetters,
  onOpenResume,
  onCreateResume,
  onOpenImport,
  onDuplicateResume,
  onDeleteResume,
  onOpenCoverLetter,
  onCreateCoverLetter,
  onDeleteCoverLetter,
  onClearAllData,
}) => {
  const [docToDelete, setDocToDelete] = useState<{
    type: 'resume' | 'coverLetter';
    id: string;
    title: string;
  } | null>(null);
  const [showClearAllModal, setShowClearAllModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const confirmDeleteDoc = () => {
    if (!docToDelete) return;
    if (docToDelete.type === 'resume') {
      onDeleteResume(docToDelete.id);
      setToastMessage(`Removed resume "${docToDelete.title}".`);
    } else {
      onDeleteCoverLetter(docToDelete.id);
      setToastMessage(`Removed cover letter "${docToDelete.title}".`);
    }
    setDocToDelete(null);
  };

  const confirmClearAllData = () => {
    if (onClearAllData) {
      onClearAllData();
      setToastMessage('All stored documents and session data have been cleared.');
    }
    setShowClearAllModal(false);
  };

  return (
    <div className="min-h-[calc(100vh-61px)] bg-[#FAFAFC] px-4 sm:px-6 py-6 sm:py-8">
      <div className="mx-auto max-w-[1360px] space-y-8 sm:space-y-10">
        {/* Toast feedback */}
        {toastMessage && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 shadow-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{toastMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              aria-label="Dismiss message"
              className="cursor-pointer text-emerald-700 hover:text-emerald-950"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Workspace Banner with Clear Data Action */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950">
              Your CraftCV Workspace
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              All resumes and cover letters are saved locally in your browser session.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onClearAllData && (
              <button
                type="button"
                onClick={() => setShowClearAllModal(true)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-rose-200 bg-rose-50/60 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 hover:border-rose-300 transition-colors"
                title="Reset all documents and browser data"
              >
                <RotateCcw className="h-3.5 w-3.5 text-rose-600" />
                <span>Clear All Data</span>
              </button>
            )}
          </div>
        </div>

        {/* Resumes Section */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold text-slate-950">
              Resumes ({resumes.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenImport}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 sm:px-4 py-2 text-xs font-bold text-slate-900 hover:bg-slate-50"
              >
                <Upload className="h-4 w-4" />
                <span>Import &amp; Pick Template</span>
              </button>
              <button
                type="button"
                onClick={onCreateResume}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 sm:px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                <Plus className="h-4 w-4" />
                <span>New Resume</span>
              </button>
            </div>
          </div>

          {resumes.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white p-8 sm:p-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400 mb-3">
                <FileText className="h-6 w-6" />
              </div>
              <h3 className="text-base font-bold text-slate-950">No resumes in your workspace</h3>
              <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
                Create a blank resume or import an existing CV to start customizing your document.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onOpenImport}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-900 hover:bg-slate-50"
                >
                  <Upload className="h-4 w-4" />
                  <span>Import Existing CV</span>
                </button>
                <button
                  type="button"
                  onClick={onCreateResume}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-rose-700"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create New Resume</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {resumes.map((r) => (
                <div
                  key={r.id}
                  className="flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <button
                    type="button"
                    onClick={() => onOpenResume(r.id)}
                    className="flex w-full cursor-pointer justify-center overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100 p-3 hover:border-slate-300"
                  >
                    <ScaledSheetFrame maxScale={0.28} paperSize={r.paperSize} maxHeight={240}>
                      {(effectiveScale) => (
                        <div className="overflow-hidden rounded shadow-sm">
                          <ResumeSheet resume={r} scale={effectiveScale} />
                        </div>
                      )}
                    </ScaledSheetFrame>
                  </button>

                  <div className="mt-4 flex items-start justify-between gap-2 min-w-0">
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onOpenResume(r.id)}
                        className="cursor-pointer truncate block max-w-full text-left text-sm font-bold text-slate-950 hover:text-rose-600"
                      >
                        {r.title || 'Untitled Resume'}
                      </button>
                      <div className="mt-0.5 truncate text-xs text-slate-500 capitalize">
                        {r.templateId} ({r.paperSize.toUpperCase()})
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onDuplicateResume(r.id)}
                        title="Duplicate resume"
                        className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDocToDelete({
                            type: 'resume',
                            id: r.id,
                            title: r.title || 'Untitled Resume',
                          })
                        }
                        title="Remove resume"
                        aria-label={`Remove resume ${r.title || ''}`}
                        className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Cover Letters Section */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold text-slate-950">
              Cover Letters ({coverLetters.length})
            </h2>
            <button
              type="button"
              onClick={onCreateCoverLetter}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-900 hover:bg-slate-50"
            >
              <Plus className="h-4 w-4" />
              <span>New Cover Letter</span>
            </button>
          </div>

          {coverLetters.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white p-8 sm:p-10 text-center">
              <h3 className="text-base font-bold text-slate-950">No cover letters in your workspace</h3>
              <p className="mt-1 text-sm text-slate-500">
                Create a tailored cover letter that matches your resume design and typography.
              </p>
              <div className="mt-4 flex justify-center">
                <button
                  type="button"
                  onClick={onCreateCoverLetter}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-950 px-4 py-2 text-xs font-bold text-white hover:bg-rose-600"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Cover Letter</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {coverLetters.map((cl) => (
                <div
                  key={cl.id}
                  className="flex min-w-0 items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <button
                    type="button"
                    onClick={() => onOpenCoverLetter(cl.id)}
                    className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left"
                  >
                    <FileText className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold text-slate-950 hover:text-rose-600">
                        {cl.title || 'Untitled Cover Letter'}
                      </div>
                      <div className="mt-0.5 truncate text-xs text-slate-500">
                        {cl.companyName || 'Draft'} ({cl.syncWithResume ? 'Synced with resume' : 'Custom'})
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDocToDelete({
                        type: 'coverLetter',
                        id: cl.id,
                        title: cl.title || 'Untitled Cover Letter',
                      })
                    }
                    title="Remove cover letter"
                    aria-label={`Remove cover letter ${cl.title || ''}`}
                    className="shrink-0 cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Delete Document Confirmation Modal */}
      {docToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-950">
                  Remove {docToDelete.type === 'resume' ? 'Resume' : 'Cover Letter'}
                </h3>
                <p className="text-xs text-slate-500">This action will remove the document.</p>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              Are you sure you want to remove <span className="font-semibold text-slate-900">&ldquo;{docToDelete.title}&rdquo;</span> from your workspace?
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDocToDelete(null)}
                className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteDoc}
                className="cursor-pointer rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                Remove Document
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear All Data Confirmation Modal */}
      {showClearAllModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-950">Clear All Workspace Data</h3>
                <p className="text-xs text-slate-500">Reset local browser documents</p>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              This will remove all saved resumes and cover letters from your browser storage and reset your workspace to a clean state.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowClearAllModal(false)}
                className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmClearAllData}
                className="cursor-pointer rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                Yes, Clear All Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
