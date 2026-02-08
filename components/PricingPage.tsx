import { ArrowRight, Check } from 'lucide-react';
import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Footer from './Footer';
import PageTransition from './PageTransition';
import PublicHeader from './layouts/PublicHeader';

/**
 * Pricing page with minimal, editorial aesthetic.
 * Two-tier layout (Basic / Pro) using clean typography and subtle structure.
 * Matches the design language established on the redesigned LandingPage.
 */
const PricingPage: React.FC = () => {
  const { currentUser } = useAuth();

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900">
      <PublicHeader />
      <PageTransition>

        {/* ── Header ───────────────────────────────────────────── */}
        <section className="pt-32 pb-16 px-4">
          <div className="max-w-4xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-500 dark:text-indigo-400 mb-6">
              Pricing
            </p>
            <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 dark:text-white leading-[1.1] tracking-tight mb-4">
              Simple, honest pricing.
            </h1>
            <p className="text-lg text-gray-500 dark:text-gray-400 max-w-lg leading-relaxed">
              Start free. Upgrade when you need cloud sync and AI insights. Cancel anytime.
            </p>
          </div>
        </section>

        {/* ── Divider ──────────────────────────────────────────── */}
        <div className="max-w-4xl mx-auto px-4">
          <div className="border-t border-gray-100 dark:border-gray-800" />
        </div>

        {/* ── Plans ────────────────────────────────────────────── */}
        <section className="py-16 px-4">
          <div className="max-w-4xl mx-auto">
            <div className="grid md:grid-cols-2 gap-6">

              {/* ── Basic ──────────────────────────── */}
              <div className="rounded-2xl border border-gray-100 dark:border-gray-800 p-8 flex flex-col">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 dark:text-gray-500 mb-4">
                  Basic
                </p>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-4xl font-bold text-gray-900 dark:text-white">$0</span>
                  <span className="text-sm text-gray-400 dark:text-gray-500">/ limited time</span>
                </div>
                <p className="text-sm text-gray-400 dark:text-gray-500 mb-8">
                  For the quick job application.
                </p>

                <ul className="space-y-3 mb-10 flex-1">
                  <PlanFeature>Parse 1 resume at a time</PlanFeature>
                  <PlanFeature>Markdown editor</PlanFeature>
                  <PlanFeature>Download .md files</PlanFeature>
                  <PlanFeature disabled>Cloud sync</PlanFeature>
                  <PlanFeature disabled>AI insights</PlanFeature>
                </ul>

                <Link
                  to={currentUser ? '/home' : '/auth'}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 dark:border-gray-700 px-6 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  {currentUser ? 'Go to Dashboard' : 'Get Started Free'}
                </Link>
              </div>

              {/* ── Pro ────────────────────────────── */}
              <div className="rounded-2xl bg-gray-900 dark:bg-gray-800 border border-gray-800 dark:border-gray-700 p-8 flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">
                    Pro
                  </p>
                  <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-indigo-400 bg-indigo-400/10 px-2 py-0.5 rounded-full">
                    Popular
                  </span>
                </div>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-4xl font-bold text-white">$9.99</span>
                  <span className="text-sm text-gray-500">/ month</span>
                </div>
                <p className="text-sm text-gray-500 mb-8">
                  For the career builder.
                </p>

                <ul className="space-y-3 mb-10 flex-1">
                  <PlanFeature dark>Everything in Basic</PlanFeature>
                  <PlanFeature dark>Secure cloud storage</PlanFeature>
                  <PlanFeature dark>Resume insights &amp; AI analysis</PlanFeature>
                  <PlanFeature dark>Multiple perspective feedback</PlanFeature>
                  <PlanFeature dark>Score tracking over time</PlanFeature>
                </ul>

                {currentUser ? (
                  <Link
                    to="/subscribe"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-gray-900 hover:bg-gray-100 transition-colors"
                  >
                    Subscribe to Pro
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <Link
                    to="/auth"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-gray-900 hover:bg-gray-100 transition-colors"
                  >
                    Sign In to Subscribe
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
                <p className="text-center text-[10px] text-gray-600 mt-3">
                  Cancel anytime · Secure payment via Stripe
                </p>
              </div>

            </div>

            <p className="text-center text-[10px] text-gray-400 dark:text-gray-500 mt-6">
              All pricing is subject to change. Subscriptions managed by Stripe.
            </p>
          </div>
        </section>

        {/* ── Divider ──────────────────────────────────────────── */}
        <div className="max-w-4xl mx-auto px-4">
          <div className="border-t border-gray-100 dark:border-gray-800" />
        </div>

        {/* ── Philosophy ───────────────────────────────────────── */}
        <section className="py-16 px-4">
          <div className="max-w-4xl mx-auto">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 dark:text-gray-500 mb-4">
              Our model
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed max-w-lg">
              Some free products monetize user data. We take a different approach — a fair subscription
              managed securely through Stripe — so we can protect your data, keep the lights on,
              and never sell your career history to recruiters or data brokers. Pricing may evolve
              as we grow, but our commitment to privacy won't.
            </p>
          </div>
        </section>

      </PageTransition>
      <Footer />
    </div>
  );
};

/* ── Helpers ────────────────────────────────────────────────────── */

/**
 * Individual plan feature line item.
 * Supports `disabled` (greyed-out, struck-through) and `dark` (for the Pro card) variants.
 */
const PlanFeature: React.FC<{
  children: React.ReactNode;
  disabled?: boolean;
  dark?: boolean;
}> = ({ children, disabled, dark }) => {
  if (disabled) {
    return (
      <li className="flex items-center gap-2.5 text-sm text-gray-300 dark:text-gray-600 line-through">
        <div className="w-4 h-4 rounded-full border border-gray-200 dark:border-gray-700 shrink-0" />
        {children}
      </li>
    );
  }

  return (
    <li className={`flex items-center gap-2.5 text-sm ${dark ? 'text-gray-300' : 'text-gray-600 dark:text-gray-300'}`}>
      <Check className={`w-4 h-4 shrink-0 ${dark ? 'text-indigo-400' : 'text-gray-900 dark:text-white'}`} />
      {children}
    </li>
  );
};

export default PricingPage;
