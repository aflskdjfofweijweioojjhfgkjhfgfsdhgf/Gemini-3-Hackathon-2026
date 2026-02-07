import { CheckCircle, ChevronRight, Loader2, ScrollText, Shield } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { APP_NAME } from '../constants';
import { useAuth } from '../context/AuthContext';
import { saveLegalConsent } from '../services/firestoreService';
import { DocumentType, LegalConsent } from '../types';

// ── Document Definitions ─────────────────────────────────────

interface LegalDocument {
    type: DocumentType;
    title: string;
    subtitle: string;
    termlyUuid: string;
    url: string;
    version: string;
    icon: React.ReactNode;
}

const LEGAL_DOCUMENTS: LegalDocument[] = [
    {
        type: 'privacy_policy',
        title: 'Privacy Policy',
        subtitle: 'How we collect, use, and protect your data',
        termlyUuid: '0ca7a042-090c-4913-9546-6a752c13e88a',
        url: 'https://app.termly.io/policy-viewer/policy.html?policyUUID=0ca7a042-090c-4913-9546-6a752c13e88a',
        version: '2026.02.07',
        icon: <Shield className="w-6 h-6" />,
    },
    {
        type: 'terms_and_conditions',
        title: 'Terms & Conditions',
        subtitle: 'Rules and guidelines for using our services',
        termlyUuid: 'a580cc35-fc1b-430e-9148-99bb947351a3',
        url: 'https://app.termly.io/policy-viewer/policy.html?policyUUID=a580cc35-fc1b-430e-9148-99bb947351a3',
        version: '2026.02.07',
        icon: <ScrollText className="w-6 h-6" />,
    },
];

// ── IP Address Helper ────────────────────────────────────────

async function getClientIp(): Promise<string> {
    try {
        const res = await fetch('https://api.ipify.org?format=json');
        const data = await res.json();
        return data.ip ?? 'unknown';
    } catch {
        return 'unknown';
    }
}

// ── Component ────────────────────────────────────────────────

/**
 * Full-screen two-step legal consent flow.
 *
 * Each step embeds the Termly document in a scrollable container,
 * tracks scroll-to-bottom, and requires an explicit checkbox
 * acknowledgement before the user can proceed. Consent records
 * are written to Firestore with full metadata for legal proof.
 */
const ConsentFlowPage: React.FC = () => {
    const { currentUser } = useAuth();
    const navigate = useNavigate();

    const [currentStep, setCurrentStep] = useState(0);
    const [scrolledToBottom, setScrolledToBottom] = useState(false);
    const [checked, setChecked] = useState(false);
    const [saving, setSaving] = useState(false);
    const [completed, setCompleted] = useState<Set<DocumentType>>(new Set());

    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const currentDoc = LEGAL_DOCUMENTS[currentStep];
    const isLastStep = currentStep === LEGAL_DOCUMENTS.length - 1;
    const totalSteps = LEGAL_DOCUMENTS.length;

    // ── Inject Termly embed script ───────────────────────────

    useEffect(() => {
        const script = document.createElement('script');
        script.src = 'https://app.termly.io/embed-policy.min.js';
        script.async = true;
        document.body.appendChild(script);
        return () => {
            document.body.removeChild(script);
        };
    }, [currentStep]);

    // ── Reset state on step change ───────────────────────────

    useEffect(() => {
        setScrolledToBottom(false);
        setChecked(false);
    }, [currentStep]);

    // ── Scroll tracking ──────────────────────────────────────

    const handleScroll = useCallback(() => {
        const el = scrollContainerRef.current;
        if (!el) return;
        const threshold = 50;
        const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < threshold;
        if (atBottom) setScrolledToBottom(true);
    }, []);

    // ── Accept & save ────────────────────────────────────────

    const handleAccept = async () => {
        if (!currentUser || !checked) return;
        setSaving(true);

        const ip = await getClientIp();
        const consent: LegalConsent = {
            id: currentDoc.type,
            uid: currentUser.uid,
            documentType: currentDoc.type,
            documentVersion: currentDoc.version,
            documentUrl: currentDoc.url,
            acceptedAt: new Date().toISOString(),
            ipAddress: ip,
            userAgent: navigator.userAgent,
            scrollCompleted: scrolledToBottom,
        };

        const success = await saveLegalConsent(consent);
        setSaving(false);

        if (success) {
            setCompleted(prev => new Set(prev).add(currentDoc.type));
            if (isLastStep) {
                // Small delay for the success animation
                setTimeout(() => navigate('/home', { replace: true }), 600);
            } else {
                setCurrentStep(prev => prev + 1);
            }
        }
    };

    // ── Render ────────────────────────────────────────────────

    const stepComplete = completed.has(currentDoc.type);

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col">

            {/* ── Top bar ────────────────────────────────── */}
            <header className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-6 py-4">
                <div className="max-w-3xl mx-auto flex items-center justify-between">
                    <div>
                        <h1 className="text-lg font-bold text-gray-900 dark:text-white tracking-tight">
                            {APP_NAME}
                        </h1>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                            Welcome — let's get you set up
                        </p>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                        <span className="font-mono text-xs bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded-md">
                            Step {currentStep + 1} of {totalSteps}
                        </span>
                    </div>
                </div>
            </header>

            {/* ── Progress bar ────────────────────────────── */}
            <div className="h-1 bg-gray-200 dark:bg-gray-800">
                <div
                    className="h-full bg-gray-900 dark:bg-white transition-all duration-500 ease-out"
                    style={{ width: `${((currentStep + (stepComplete ? 1 : 0)) / totalSteps) * 100}%` }}
                />
            </div>

            {/* ── Main content ────────────────────────────── */}
            <main className="flex-1 flex flex-col max-w-3xl mx-auto w-full px-4 sm:px-6 py-8">

                {/* Document header */}
                <div className="flex items-center gap-3 mb-6">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900">
                        {currentDoc.icon}
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                            {currentDoc.title}
                        </h2>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            {currentDoc.subtitle}
                        </p>
                    </div>
                </div>

                {/* Scrollable document container */}
                <div
                    ref={scrollContainerRef}
                    onScroll={handleScroll}
                    className="flex-1 min-h-[400px] max-h-[55vh] overflow-y-auto rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 shadow-sm"
                >
                    <div
                        data-termly-embed
                        data-id={currentDoc.termlyUuid}
                        data-type="iframe"
                    />
                </div>

                {/* Scroll hint */}
                {!scrolledToBottom && (
                    <p className="text-xs text-center text-gray-400 dark:text-gray-500 mt-3 animate-pulse">
                        ↓ Please scroll to the bottom to continue
                    </p>
                )}

                {/* ── Acceptance controls ─────────────────── */}
                <div className="mt-6 space-y-4">
                    {/* Checkbox */}
                    <label
                        className={`flex items-start gap-3 p-4 rounded-xl border transition-all cursor-pointer select-none ${scrolledToBottom
                                ? 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 hover:border-gray-400 dark:hover:border-gray-500'
                                : 'border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-gray-900/50 opacity-50 cursor-not-allowed'
                            }`}
                    >
                        <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => scrolledToBottom && setChecked(e.target.checked)}
                            disabled={!scrolledToBottom}
                            className="mt-0.5 h-5 w-5 rounded border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:ring-gray-900 dark:focus:ring-white disabled:opacity-50"
                        />
                        <span className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                            I have read and agree to the <strong>{currentDoc.title}</strong>.
                            I understand that this constitutes a legally binding agreement.
                        </span>
                    </label>

                    {/* Continue button */}
                    <button
                        onClick={handleAccept}
                        disabled={!checked || saving || stepComplete}
                        className={`w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl text-sm font-semibold transition-all ${checked && !saving && !stepComplete
                                ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 hover:bg-gray-800 dark:hover:bg-gray-100 shadow-lg shadow-gray-900/20 dark:shadow-white/10'
                                : 'bg-gray-200 dark:bg-gray-800 text-gray-400 dark:text-gray-600 cursor-not-allowed'
                            }`}
                    >
                        {saving ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Saving...
                            </>
                        ) : stepComplete ? (
                            <>
                                <CheckCircle className="w-4 h-4" />
                                Accepted
                            </>
                        ) : isLastStep ? (
                            <>
                                Accept & Get Started
                                <ChevronRight className="w-4 h-4" />
                            </>
                        ) : (
                            <>
                                Accept & Continue
                                <ChevronRight className="w-4 h-4" />
                            </>
                        )}
                    </button>
                </div>
            </main>

            {/* ── Footer ──────────────────────────────────── */}
            <footer className="border-t border-gray-200 dark:border-gray-800 py-4 px-6">
                <p className="text-xs text-center text-gray-400 dark:text-gray-500">
                    You must accept all policies to use {APP_NAME}.
                    If you have questions, contact us before proceeding.
                </p>
            </footer>
        </div>
    );
};

export default ConsentFlowPage;
