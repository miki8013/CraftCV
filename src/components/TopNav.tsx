import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import craftcvIcon from '../assets/images/craftcv_app_icon_1797575481611.jpg';
import type { AppView } from '../types/craftcv';

interface TopNavProps {
  currentView: AppView;
  onNavigate: (view: AppView, anchor?: string) => void;
}

export const TopNav: React.FC<TopNavProps> = ({ currentView, onNavigate }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [iconFailed, setIconFailed] = useState(false);
  const isLanding = currentView === 'landing';

  const links: { label: string; view: AppView; anchor?: string }[] = isLanding
    ? [
        { label: 'Templates', view: 'templates' },
        { label: 'Cover Letter', view: 'cover-letter' },
        { label: 'FAQ', view: 'landing', anchor: 'faq' },
      ]
    : [
        { label: 'Documents', view: 'dashboard' },
        { label: 'Resume Builder', view: 'resume-builder' },
        { label: 'Cover Letter', view: 'cover-letter' },
        { label: 'Templates', view: 'templates' },
      ];

  const handleLinkClick = (view: AppView, anchor?: string) => {
    setMobileMenuOpen(false);
    onNavigate(view, anchor);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6 py-3.5">
        {/* Wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('landing')}
          className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-slate-950 whitespace-nowrap shrink-0 cursor-pointer rounded"
        >
          {iconFailed ? (
            <span
              aria-hidden="true"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-rose-600 to-slate-900 text-white text-xs font-black"
            >
              CV
            </span>
          ) : (
            <img
              src={craftcvIcon}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setIconFailed(true)}
              className="h-8 w-8 rounded-lg object-cover shadow-xs"
            />
          )}
          <span>CraftCV</span>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          {links.map((link) => {
            const active = currentView === link.view && !link.anchor;
            return (
              <button
                key={link.label}
                type="button"
                onClick={() => handleLinkClick(link.view, link.anchor)}
                className={`whitespace-nowrap shrink-0 cursor-pointer py-1 transition-colors hover:text-slate-950 ${
                  active ? 'text-slate-950 underline decoration-rose-600 decoration-2 underline-offset-8' : ''
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Right CTA & Mobile Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLinkClick(isLanding ? 'resume-builder' : 'dashboard')}
            className="whitespace-nowrap shrink-0 cursor-pointer rounded-lg bg-slate-950 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-rose-600"
          >
            {isLanding ? 'Start Building' : 'My Workspace'}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle mobile menu"
            className="md:hidden flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-200 bg-white px-6 py-4 space-y-3 shadow-lg">
          {links.map((link) => {
            const active = currentView === link.view && !link.anchor;
            return (
              <button
                key={link.label}
                type="button"
                onClick={() => handleLinkClick(link.view, link.anchor)}
                className={`block w-full text-left py-2 text-sm font-semibold transition-colors ${
                  active ? 'text-rose-600' : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
};
