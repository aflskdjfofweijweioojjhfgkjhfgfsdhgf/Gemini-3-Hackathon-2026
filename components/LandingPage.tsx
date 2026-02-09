import { ArrowRight, BarChart3, FileText, Lock, Sparkles } from 'lucide-react';
import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Footer from './Footer';
import PageTransition from './PageTransition';
import PublicHeader from './layouts/PublicHeader';

/**
 * Public landing page with minimal, editorial aesthetic.
 * Clean typography, generous whitespace, purposeful copy.
 * Matches the "Sam Altman-esque" design language used across authenticated pages.
 */
const LandingPage: React.FC = () => {
  const { currentUser } = useAuth();

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900">
      <PublicHeader />
      <PageTransition>

        {/* ── Hero ─────────────────────────────────────────────── */}
        <section className="relative pt-32 pb-20 px-4 overflow-hidden">
          {/* SVG halftone filter definition */}
          <svg className="absolute w-0 h-0" aria-hidden="true">
            <defs>
              <filter id="halftone" x="0%" y="0%" width="100%" height="100%">
                {/* Convert to grayscale */}
                <feColorMatrix type="saturate" values="0" />
                {/* Crank contrast for graphic look */}
                <feComponentTransfer>
                  <feFuncR type="discrete" tableValues="0 0 0.15 0.3 0.5 0.7 0.85 1" />
                  <feFuncG type="discrete" tableValues="0 0 0.15 0.3 0.5 0.7 0.85 1" />
                  <feFuncB type="discrete" tableValues="0 0 0.15 0.3 0.5 0.7 0.85 1" />
                </feComponentTransfer>
              </filter>
            </defs>
          </svg>

          <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
            {/* Image — right-aligned, halftone filtered, with indigo duotone tint */}
            <div className="absolute inset-y-0 -right-16 w-[70%]">
              <img
                src="/images/generative-flower.png"
                alt=""
                className="w-full h-full object-cover"
                style={{ filter: 'url(#halftone) contrast(1.2)' }}
              />
              {/* Indigo duotone overlay */}
              <div className="absolute inset-0 bg-indigo-500/20 dark:bg-indigo-400/15 mix-blend-multiply dark:mix-blend-screen" />
            </div>
            {/* Hard left fade — keeps text area completely clean */}
            <div className="absolute inset-0 bg-gradient-to-r from-white via-white/95 via-40% to-transparent dark:from-gray-900 dark:via-gray-900/95" />
            {/* Bottom fade */}
            <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-transparent dark:from-gray-900 dark:via-transparent" />
            {/* Top fade */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-transparent dark:from-gray-900/60 dark:via-transparent" />
          </div>

          <div className="relative max-w-4xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-500 dark:text-indigo-400 mb-6">
              Resume Intelligence
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 dark:text-white leading-[1.1] tracking-tight mb-6">
              Your resume,<br />
              <span className="text-gray-300 dark:text-gray-600">seen through their eyes.</span>
            </h1>
            <p className="text-lg text-gray-500 dark:text-gray-400 max-w-xl leading-relaxed mb-10">
              Upload once. Get AI-generated feedback from multiple professional perspectives — designed to help you understand how your resume may be perceived before you apply.
            </p>
            <div className="flex items-center gap-4">
              <Link
                to={currentUser ? '/home' : '/auth'}
                className="inline-flex items-center gap-2 rounded-xl bg-gray-900 dark:bg-white px-6 py-3 text-sm font-semibold text-white dark:text-gray-900 hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors"
              >
                {currentUser ? 'Go to Dashboard' : 'Get Started'}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/pricing"
                className="text-sm font-semibold text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
              >
                View Pricing →
              </Link>
            </div>
          </div>
        </section>

        {/* ── Divider ──────────────────────────────────────────── */}
        <div className="max-w-4xl mx-auto px-4">
          <div className="border-t border-gray-100 dark:border-gray-800" />
        </div>

        {/* ── How it works ─────────────────────────────────────── */}
        <section className="py-20 px-4">
          <div className="max-w-4xl mx-auto">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 dark:text-gray-500 mb-10">
              How it works
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-10">
              {/* Step 1 */}
              <div>
                <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 mb-4">
                  <FileText className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                </div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
                  Upload your resume
                </h3>
                <p className="text-xs text-gray-400 dark:text-gray-500 leading-relaxed">
                  PDF or paste. Your resume is converted to clean Markdown — editable, portable, yours.
                </p>
              </div>

              {/* Step 2 */}
              <div>
                <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 mb-4">
                  <Sparkles className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                </div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
                  Run an analysis
                </h3>
                <p className="text-xs text-gray-400 dark:text-gray-500 leading-relaxed">
                  Choose a perspective and receive AI-generated feedback with suggestions to consider for improving your resume.
                </p>
              </div>

              {/* Step 3 */}
              <div>
                <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 mb-4">
                  <BarChart3 className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                </div>
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
                  Track your score
                </h3>
                <p className="text-xs text-gray-400 dark:text-gray-500 leading-relaxed">
                  Each analysis creates a new data point. Track your progress and refine your resume with each iteration.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── Divider ──────────────────────────────────────────── */}
        <div className="max-w-4xl mx-auto px-4">
          <div className="border-t border-gray-100 dark:border-gray-800" />
        </div>

        {/* ── Principles strip ─────────────────────────────────── */}
        <section className="py-20 px-4">
          <div className="max-w-4xl mx-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-10">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Lock className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500" />
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 dark:text-gray-500">
                    Privacy First
                  </p>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                  We're committed to keeping your career data private. Our revenue comes from subscriptions — we don't sell your information to recruiters or data brokers.
                </p>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500" />
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 dark:text-gray-500">
                    Built on Gemini
                  </p>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                  Powered by Google's latest AI technology. Our platform generates analysis and feedback for informational purposes — helping you consider your resume from angles you may not have explored.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── CTA ──────────────────────────────────────────────── */}
        <section className="pb-20 px-4">
          <div className="max-w-4xl mx-auto">
            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-100 dark:border-gray-700/60 p-8 sm:p-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                  Ready to see your resume differently?
                </h2>
                <p className="text-sm text-gray-400 dark:text-gray-500">
                  Free to start. No credit card required.
                </p>
              </div>
              <Link
                to={currentUser ? '/home' : '/auth'}
                className="inline-flex items-center gap-2 rounded-xl bg-gray-900 dark:bg-white px-6 py-3 text-sm font-semibold text-white dark:text-gray-900 hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors shrink-0"
              >
                {currentUser ? 'Dashboard' : 'Get Started Free'}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

      </PageTransition>
      <Footer />
    </div>
  );
};

export default LandingPage;