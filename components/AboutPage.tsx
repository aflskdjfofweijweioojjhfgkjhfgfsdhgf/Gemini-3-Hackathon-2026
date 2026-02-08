import { ArrowRight, ChevronDown } from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { APP_NAME } from '../constants';
import { useAuth } from '../context/AuthContext';
import Footer from './Footer';
import PageTransition from './PageTransition';
import PublicHeader from './layouts/PublicHeader';

/* ── FAQ Data ──────────────────────────────────────────────────── */

interface FaqItem {
    question: string;
    answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
    {
        question: 'What is auth.careers?',
        answer:
            'auth.careers is an AI-powered resume intelligence platform. Upload your resume and receive AI-generated feedback from multiple professional perspectives — all powered by Google AI. The platform is designed to help you consider how your application may read to different audiences before you submit it. All outputs are generated for informational and assistance purposes only.',
    },
    {
        question: 'Why was this built?',
        answer:
            'auth.careers was created for the Gemini 3 Hackathon — a global competition hosted by Google DeepMind with a $100,000 prize pool. We wanted to build something that genuinely helps people. Job hunting can be challenging, and many applicants report receiving little feedback on their resumes. We wanted to help address that gap. But the hackathon is just the beginning — we\'re building auth.careers to be a lasting tool that helps job seekers refine how they present themselves.',
    },
    {
        question: 'How does the AI analysis work?',
        answer:
            'When you run an analysis, your resume is processed using Google AI to generate feedback from multiple professional perspectives. Each perspective considers different aspects of your resume. You receive a score and suggestions to consider — all generated for informational purposes and not a guarantee of any particular outcome. We recommend reviewing all suggestions carefully and using your own judgment before making changes.',
    },
    {
        question: 'Is my data safe?',
        answer:
            'Yes. Your resume data is stored in your own authenticated Firebase account with Firestore security rules enforcing per-user isolation. We don\'t sell your career information to recruiters, data brokers, or anyone else. Our business model is subscription-based — we make money from Pro plans managed through Stripe, not from your data. You can delete your account and all associated data at any time.',
    },
    {
        question: 'What technologies power this?',
        answer:
            'The platform is built with React and TypeScript, backed by Google Firebase for authentication, data storage, and AI capabilities. Payments are managed securely through Stripe.',
    },
    {
        question: 'Is it free?',
        answer:
            'The Basic tier is free for a limited time — you can upload and edit one resume with our Markdown editor. The Pro tier adds cloud sync, unlimited resumes, AI insights from multiple perspectives, and score tracking over time. All pricing is subject to change as we continue to develop the platform. No credit card required to start.',
    },
    {
        question: 'What makes this different from other resume tools?',
        answer:
            'Many resume tools focus on a single score or keyword matching. auth.careers is designed to offer multiple perspectives — because different readers may focus on different things. By considering how your resume could be perceived from various angles, you can make more informed decisions about what to change. All feedback is AI-generated and provided for informational purposes only.',
    },
    {
        question: 'What\'s next for auth.careers?',
        answer:
            'This is just the beginning. We\'re building auth.careers to grow well beyond the hackathon. Our roadmap includes additional features designed to help with various aspects of the job search process. We\'re committed to making auth.careers as useful as possible — and we\'re just getting started.',
    },
];

/* ── Accordion Component ───────────────────────────────────────── */

/**
 * Individual FAQ accordion item with smooth expand/collapse animation.
 * Uses controlled state to toggle the answer visibility.
 */
const FaqAccordion: React.FC<{ item: FaqItem }> = ({ item }) => {
    const [open, setOpen] = useState(false);

    return (
        <div className="border-b border-gray-100 dark:border-gray-800">
            <button
                onClick={() => setOpen(!open)}
                className="w-full flex items-start justify-between gap-4 py-5 text-left group"
            >
                <span className="text-sm font-semibold text-gray-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    {item.question}
                </span>
                <ChevronDown
                    className={`w-4 h-4 text-gray-400 shrink-0 mt-0.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
                />
            </button>
            <div
                className={`grid transition-all duration-200 ease-in-out ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
            >
                <div className="overflow-hidden">
                    <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed pb-5">
                        {item.answer}
                    </p>
                </div>
            </div>
        </div>
    );
};

/* ── About Page ────────────────────────────────────────────────── */

/**
 * About page with editorial aesthetic matching LandingPage and PricingPage.
 * Sections: Origin story, Gemini 3 Hackathon context, tech overview, FAQ accordion.
 */
const AboutPage: React.FC = () => {
    const { currentUser } = useAuth();

    return (
        <div className="min-h-screen bg-white dark:bg-gray-900">
            <PublicHeader />
            <PageTransition>

                {/* ── Header ───────────────────────────────────────────── */}
                <section className="pt-32 pb-16 px-4">
                    <div className="max-w-4xl mx-auto">
                        <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-500 dark:text-indigo-400 mb-6">
                            About
                        </p>
                        <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 dark:text-white leading-[1.1] tracking-tight mb-4">
                            Built for the Gemini era.
                        </h1>
                        <p className="text-lg text-gray-500 dark:text-gray-400 max-w-xl leading-relaxed">
                            {APP_NAME} is a resume intelligence platform powered by Google AI,
                            designed to help you consider how your resume may be perceived — before you apply.
                        </p>
                    </div>
                </section>

                {/* ── Divider ──────────────────────────────────────────── */}
                <div className="max-w-4xl mx-auto px-4">
                    <div className="border-t border-gray-100 dark:border-gray-800" />
                </div>

                {/* ── Origin ───────────────────────────────────────────── */}
                <section className="py-16 px-4">
                    <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-10">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 dark:text-gray-500 mb-4">
                                The problem
                            </p>
                            <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                                Many job seekers report receiving little or no feedback after submitting
                                a resume. Between automated screening tools and high applicant volumes,
                                it can be difficult to know how your application was perceived — or what
                                you might change for next time.
                            </p>
                        </div>
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 dark:text-gray-500 mb-4">
                                Our approach
                            </p>
                            <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                                We built a platform that uses Google AI to analyze your resume from
                                multiple professional perspectives. Upload once, receive AI-generated
                                feedback designed to help you identify potential areas for improvement.
                                Refine and iterate at your own pace. And this is just the beginning.
                            </p>
                        </div>
                    </div>
                </section>

                {/* ── Divider ──────────────────────────────────────────── */}
                <div className="max-w-4xl mx-auto px-4">
                    <div className="border-t border-gray-100 dark:border-gray-800" />
                </div>

                {/* ── Hackathon Context ────────────────────────────────── */}
                <section className="py-16 px-4">
                    <div className="max-w-4xl mx-auto">
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 dark:text-gray-500 mb-4">
                            Gemini 3 Hackathon
                        </p>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 tracking-tight">
                            Built for Google DeepMind's global hackathon.
                        </h2>
                        <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed max-w-lg mb-8">
                            {APP_NAME} was created as a submission to the Gemini 3 Hackathon — a
                            competition hosted by Google DeepMind with a $100,000 prize pool and
                            over 33,000 participants worldwide. The challenge: build a new application
                            that demonstrates the capabilities of the Gemini 3 model family.
                        </p>

                        <div className="bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-100 dark:border-gray-700/60 p-6 sm:p-8">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
                                <div>
                                    <p className="text-2xl font-bold text-gray-900 dark:text-white">$100K</p>
                                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Prize Pool</p>
                                </div>
                                <div>
                                    <p className="text-2xl font-bold text-gray-900 dark:text-white">33K+</p>
                                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Participants</p>
                                </div>
                                <div>
                                    <p className="text-2xl font-bold text-gray-900 dark:text-white">Gemini 3</p>
                                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Model Family</p>
                                </div>
                                <div>
                                    <p className="text-2xl font-bold text-gray-900 dark:text-white">Global</p>
                                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Competition</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ── Divider ──────────────────────────────────────────── */}
                <div className="max-w-4xl mx-auto px-4">
                    <div className="border-t border-gray-100 dark:border-gray-800" />
                </div>

                {/* ── Tech Stack ───────────────────────────────────────── */}
                <section className="py-16 px-4">
                    <div className="max-w-4xl mx-auto">
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 dark:text-gray-500 mb-8">
                            Built with
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
                            {[
                                { name: 'Google AI', desc: 'AI-powered analysis' },
                                { name: 'Gemini Models', desc: 'Latest model family' },
                                { name: 'Firebase', desc: 'Auth, Firestore, Storage' },
                                { name: 'React + Vite', desc: 'TypeScript frontend' },
                                { name: 'Stripe', desc: 'Subscription billing' },
                                { name: 'Tailwind CSS', desc: 'Utility-first styling' },
                            ].map((tech) => (
                                <div key={tech.name}>
                                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{tech.name}</p>
                                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{tech.desc}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* ── Divider ──────────────────────────────────────────── */}
                <div className="max-w-4xl mx-auto px-4">
                    <div className="border-t border-gray-100 dark:border-gray-800" />
                </div>

                {/* ── FAQ ──────────────────────────────────────────────── */}
                <section className="py-16 px-4">
                    <div className="max-w-4xl mx-auto">
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 dark:text-gray-500 mb-2">
                            FAQ
                        </p>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-8 tracking-tight">
                            Questions & answers
                        </h2>
                        <div>
                            {FAQ_ITEMS.map((item) => (
                                <FaqAccordion key={item.question} item={item} />
                            ))}
                        </div>
                    </div>
                </section>

                {/* ── CTA ──────────────────────────────────────────────── */}
                <section className="pb-20 px-4">
                    <div className="max-w-4xl mx-auto">
                        <div className="bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-100 dark:border-gray-700/60 p-8 sm:p-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                            <div>
                                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                                    See your resume through new eyes.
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
        </div >
    );
};

export default AboutPage;
