import { ArrowRight, Check, Shield, Sparkles, Zap } from 'lucide-react';
import React from 'react';
import { Navigate } from 'react-router-dom';
import { STRIPE_PRO_PAYMENT_LINK } from '../constants';
import { useAuth } from '../context/AuthContext';
import { useSubscription } from '../context/SubscriptionContext';
import Logo from './layouts/Logo';

/**
 * Subscription walkthrough page.
 * Branded fullscreen experience with the auth.careers logo, tagline,
 * plan details, and a call-to-action that opens Stripe Checkout.
 * Only accessible to authenticated users.
 */
const SubscribePage: React.FC = () => {
    const { currentUser } = useAuth();
    const { isPro } = useSubscription();

    // Already Pro — redirect to home to prevent double-purchase
    if (isPro) {
        return <Navigate to="/home" replace />;
    }

    /** Build the Stripe Payment Link with the user's Firebase UID attached. */
    const getCheckoutUrl = () => {
        if (!currentUser) return '#';
        const url = new URL(STRIPE_PRO_PAYMENT_LINK);
        url.searchParams.set('client_reference_id', currentUser.uid);
        if (currentUser.email) {
            url.searchParams.set('prefilled_email', currentUser.email);
        }
        return url.toString();
    };

    return (
        <div className="flex flex-1 flex-col items-center justify-center px-4 sm:px-6 py-12">

            {/* Logo block */}
            <div className="text-center mb-12">
                <Logo size="lg" />
            </div>

            {/* Plan card */}
            <div className="w-full max-w-md">
                <div className="rounded-2xl border border-gray-100 dark:border-gray-800 p-8">

                    {/* Plan header */}
                    <div className="text-center mb-8">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 dark:text-gray-500 mb-3">
                            <Sparkles className="w-3 h-3" />
                            Pro Plan
                        </span>
                        <div className="flex items-baseline justify-center gap-1 mb-2">
                            <span className="text-5xl font-bold text-gray-900 dark:text-white">$9.99</span>
                            <span className="text-sm text-gray-400 dark:text-gray-500">/ month</span>
                        </div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed max-w-xs mx-auto">
                            Unlock the full power of AI-driven resume intelligence.
                            Get AI-generated feedback from multiple professional perspectives,
                            track improvements over time, and sync your resumes securely to the cloud.
                        </p>
                    </div>

                    {/* Divider */}
                    <div className="border-t border-gray-100 dark:border-gray-800 mb-6" />

                    {/* Features */}
                    <ul className="space-y-3 mb-8">
                        <Feature icon={<Check className="w-4 h-4" />}>
                            Unlimited AI resume analysis
                        </Feature>
                        <Feature icon={<Check className="w-4 h-4" />}>
                            Multiple perspective feedback
                        </Feature>
                        <Feature icon={<Check className="w-4 h-4" />}>
                            Score tracking over time
                        </Feature>
                        <Feature icon={<Shield className="w-4 h-4" />}>
                            Secure cloud sync &amp; storage
                        </Feature>
                        <Feature icon={<Zap className="w-4 h-4" />}>
                            Priority access to new features
                        </Feature>
                    </ul>

                    {/* CTA */}
                    <a
                        href={getCheckoutUrl()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gray-900 dark:bg-white px-6 py-3.5 text-sm font-semibold text-white dark:text-gray-900 hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors shadow-sm"
                    >
                        Continue to Checkout
                        <ArrowRight className="w-4 h-4" />
                    </a>

                    <p className="text-center text-[10px] text-gray-400 dark:text-gray-500 mt-4 leading-relaxed">
                        You'll be redirected to Stripe for secure payment.
                        <br />
                        Cancel anytime from your account settings.
                    </p>
                </div>

                {/* Trust badges */}
                <div className="flex items-center justify-center gap-6 mt-6">
                    <span className="text-[10px] text-gray-400 dark:text-gray-500 uppercase tracking-wide">
                        Powered by Stripe
                    </span>
                    <span className="text-[10px] text-gray-400 dark:text-gray-500 uppercase tracking-wide">
                        SSL Encrypted
                    </span>
                    <span className="text-[10px] text-gray-400 dark:text-gray-500 uppercase tracking-wide">
                        Cancel Anytime
                    </span>
                </div>
            </div>
        </div>
    );
};

/* ── Helpers ──────────────────────────────────────────────────── */

/** Single feature list item with a leading icon. */
const Feature: React.FC<{ icon: React.ReactNode; children: React.ReactNode }> = ({ icon, children }) => (
    <li className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-300">
        <span className="text-gray-900 dark:text-white shrink-0">{icon}</span>
        {children}
    </li>
);

export default SubscribePage;
