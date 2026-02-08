import { signOut } from 'firebase/auth';
import { AlertTriangle, Calendar, CheckCircle, ChevronRight, Loader2, ScrollText, Shield } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { APP_NAME } from '../constants';
import { useAuth } from '../context/AuthContext';
import { auth } from '../services/firebase';
import { deleteUnderageAccount, isAgeVerified, saveLegalConsent, setAgeVerified } from '../services/firestoreService';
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

// ── Age Calculation ──────────────────────────────────────────

/**
 * Calculates the user's age in years from a date-of-birth string.
 * Uses calendar date comparison, not raw milliseconds, to avoid
 * leap-year rounding errors.
 *
 * @param dob - Date of birth in YYYY-MM-DD format
 * @returns Age in whole years
 */
function calculateAge(dob: string): number {
    const birth = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--;
    }
    return age;
}

// ── Component ────────────────────────────────────────────────

/**
 * Full-screen multi-step onboarding flow.
 *
 * Step 0: Age gate — DOB picker. If under 18, account is deleted
 *         via Cloud Function and user is signed out. DOB is held
 *         in component state only and never persisted.
 *
 * Steps 1–2: Legal document consent (Privacy Policy, Terms).
 *         Each step embeds the Termly document in an iframe and
 *         requires an explicit checkbox acknowledgement. Consent
 *         records are written to Firestore with full metadata.
 */
const ConsentFlowPage: React.FC = () => {
    const { currentUser } = useAuth();
    const navigate = useNavigate();

    // Step 0 = age gate, steps 1+ = legal documents
    const [currentStep, setCurrentStep] = useState(0);
    const [scrolledToBottom, setScrolledToBottom] = useState(false);
    const [checked, setChecked] = useState(false);
    const [saving, setSaving] = useState(false);
    const [completed, setCompleted] = useState<Set<DocumentType>>(new Set());

    // Age gate state
    const [dob, setDob] = useState('');
    const [ageBlocked, setAgeBlocked] = useState(false);
    const [deletingAccount, setDeletingAccount] = useState(false);
    const [ageCheckLoading, setAgeCheckLoading] = useState(true);

    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const totalSteps = LEGAL_DOCUMENTS.length + 1; // +1 for age gate

    // Current legal doc (only valid when currentStep >= 1)
    const docIndex = currentStep - 1;
    const currentDoc = LEGAL_DOCUMENTS[docIndex] ?? LEGAL_DOCUMENTS[0];
    const isLastStep = currentStep === totalSteps - 1;

    // ── Check if age already verified (skip step 0) ──────────

    useEffect(() => {
        if (!currentUser) return;
        let cancelled = false;
        isAgeVerified(currentUser.uid).then(verified => {
            if (!cancelled && verified) {
                setCurrentStep(1); // Skip age gate
            }
            setAgeCheckLoading(false);
        });
        return () => { cancelled = true; };
    }, [currentUser]);

    // ── Reset state on step change ───────────────────────────

    useEffect(() => {
        if (currentStep === 0) return; // Age gate doesn't need this
        setScrolledToBottom(false);
        setChecked(false);

        // Cross-origin iframes don't propagate scroll events to the parent,
        // so we enable the controls after a short reading delay instead.
        const timer = setTimeout(() => setScrolledToBottom(true), 3000);
        return () => clearTimeout(timer);
    }, [currentStep]);

    // ── Age gate handler ─────────────────────────────────────

    const handleAgeCheck = async () => {
        if (!dob || !currentUser) return;
        const age = calculateAge(dob);

        if (age >= 18) {
            // Passed — persist and move to Privacy Policy
            await setAgeVerified(currentUser.uid);
            setCurrentStep(1);
            return;
        }

        // Under 18 — delete account and sign out
        setAgeBlocked(true);
        setDeletingAccount(true);

        await deleteUnderageAccount();
        setDeletingAccount(false);

        // Sign out after a moment so user can read the message
        setTimeout(async () => {
            await signOut(auth);
            navigate('/', { replace: true });
        }, 4000);
    };

    // ── Accept & save (legal docs) ───────────────────────────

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
            checkboxAcknowledged: true,
        };

        const success = await saveLegalConsent(consent);
        setSaving(false);

        if (success) {
            setCompleted(prev => new Set(prev).add(currentDoc.type));
            if (isLastStep) {
                setTimeout(() => navigate('/home', { replace: true }), 600);
            } else {
                setCurrentStep(prev => prev + 1);
            }
        }
    };

    // ── Render ────────────────────────────────────────────────

    const stepComplete = currentStep > 0 && completed.has(currentDoc.type);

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

                {ageCheckLoading ? (
                    <div className="flex-1 flex items-center justify-center">
                        <Loader2 className="w-6 h-6 animate-spin text-gray-300 dark:text-gray-600" />
                    </div>
                ) : currentStep === 0 ? (
                    /* ════════════════════════════════════════
                       STEP 0: AGE GATE
                       ════════════════════════════════════════ */
                    <>
                        {/* Header */}
                        <div className="flex items-center gap-3 mb-6">
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900">
                                <Calendar className="w-6 h-6" />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                                    Age Verification
                                </h2>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    You must be at least 18 years old to use {APP_NAME}
                                </p>
                            </div>
                        </div>

                        {ageBlocked ? (
                            /* ── Blocked message ─────────────── */
                            <div className="flex-1 flex items-center justify-center">
                                <div className="text-center space-y-4 p-8 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30">
                                    <AlertTriangle className="w-12 h-12 text-red-500 mx-auto" />
                                    <h3 className="text-lg font-bold text-red-700 dark:text-red-400">
                                        Access Denied
                                    </h3>
                                    <p className="text-sm text-red-600 dark:text-red-400 max-w-sm">
                                        You must be 18 or older to use {APP_NAME}.
                                        Your account and all associated data are being removed.
                                    </p>
                                    {deletingAccount && (
                                        <div className="flex items-center justify-center gap-2 text-sm text-red-500">
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            Removing account data...
                                        </div>
                                    )}
                                    {!deletingAccount && (
                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                            Redirecting to home page...
                                        </p>
                                    )}
                                </div>
                            </div>
                        ) : (
                            /* ── DOB picker ──────────────────── */
                            <div className="flex-1 flex flex-col items-center justify-center">
                                <div className="w-full max-w-sm space-y-6">
                                    <div>
                                        <label
                                            htmlFor="dob"
                                            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
                                        >
                                            Date of Birth
                                        </label>
                                        <input
                                            id="dob"
                                            type="date"
                                            value={dob}
                                            onChange={(e) => setDob(e.target.value)}
                                            max={new Date().toISOString().split('T')[0]}
                                            className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-base focus:ring-2 focus:ring-gray-900 dark:focus:ring-white focus:border-transparent transition-all"
                                        />
                                    </div>

                                    <p className="text-xs text-gray-400 dark:text-gray-500 text-center">
                                        Your date of birth is used for age verification only
                                        and is not stored or transmitted.
                                    </p>

                                    <button
                                        onClick={handleAgeCheck}
                                        disabled={!dob}
                                        className={`w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl text-sm font-semibold transition-all ${dob
                                            ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 hover:bg-gray-800 dark:hover:bg-gray-100 shadow-lg shadow-gray-900/20 dark:shadow-white/10'
                                            : 'bg-gray-200 dark:bg-gray-800 text-gray-400 dark:text-gray-600 cursor-not-allowed'
                                            }`}
                                    >
                                        Continue
                                        <ChevronRight className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                ) : (
                    /* ════════════════════════════════════════
                       STEPS 1–2: LEGAL DOCUMENTS
                       ════════════════════════════════════════ */
                    <>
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
                            className="flex-1 min-h-[400px] max-h-[55vh] overflow-y-auto rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm"
                        >
                            <iframe
                                src={currentDoc.url}
                                title={currentDoc.title}
                                className="w-full border-0"
                                style={{ minHeight: '55vh' }}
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
                    </>
                )}
            </main>

            {/* ── Footer ──────────────────────────────────── */}
            <footer className="border-t border-gray-200 dark:border-gray-800 py-4 px-6">
                <p className="text-xs text-center text-gray-400 dark:text-gray-500">
                    {currentStep === 0
                        ? `${APP_NAME} is intended for users aged 18 and older.`
                        : `You must accept all policies to use ${APP_NAME}. If you have questions, contact us before proceeding.`
                    }
                </p>
            </footer>
        </div>
    );
};

export default ConsentFlowPage;
