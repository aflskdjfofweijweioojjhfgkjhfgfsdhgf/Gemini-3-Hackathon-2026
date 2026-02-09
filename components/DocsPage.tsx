import {
    BookOpen,
    ChevronRight,
    FileText,
    GitBranch,
    GitMerge,
    Lightbulb,
    Sparkles,
    Zap,
} from 'lucide-react';
import React, { useState } from 'react';
import Markdown from 'react-markdown';

import flowsMd from '../docs/flows.md?raw';
import gettingStartedMd from '../docs/getting-started.md?raw';
import insightsMd from '../docs/insights.md?raw';
import proMd from '../docs/pro.md?raw';
import resumesMd from '../docs/resumes.md?raw';
import versionHistoryMd from '../docs/version-history.md?raw';

/**
 * Represents a single entry in the docs sidebar navigation.
 */
interface DocEntry {
    /** URL-safe slug used for internal routing */
    slug: string;
    /** Human-readable title shown in the sidebar */
    title: string;
    /** Icon component rendered next to the title */
    icon: React.ComponentType<{ className?: string }>;
    /** Raw markdown content for this doc page */
    content: string;
}

/** Ordered list of all doc pages. */
const docs: DocEntry[] = [
    { slug: 'getting-started', title: 'Getting Started', icon: Zap, content: gettingStartedMd },
    { slug: 'resumes', title: 'Resumes', icon: FileText, content: resumesMd },
    { slug: 'flows', title: 'Flows', icon: GitMerge, content: flowsMd },
    { slug: 'insights', title: 'Insights', icon: Lightbulb, content: insightsMd },
    { slug: 'version-history', title: 'Version History', icon: GitBranch, content: versionHistoryMd },
    { slug: 'pro', title: 'Pro Subscription', icon: Sparkles, content: proMd },
];

/**
 * Authenticated documentation page that renders hardcoded `.md` files.
 *
 * Features a sidebar navigation for switching between doc topics and a
 * main content area that renders the selected Markdown document using
 * `react-markdown`. All doc content is bundled at build time via Vite's
 * `?raw` import, keeping the markdown files separately maintainable.
 */
const DocsPage: React.FC = () => {
    const [activeSlug, setActiveSlug] = useState(docs[0].slug);
    const activeDoc = docs.find(d => d.slug === activeSlug) ?? docs[0];

    return (
        <div className="-m-4 md:-m-6">
            {/* ── Header bar ──────────────────────────────────────── */}
            <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border-b border-gray-200/60 dark:border-gray-700/60">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center h-12">
                        <div className="flex items-center gap-3 min-w-0">
                            <BookOpen className="h-4 w-4 text-indigo-500 shrink-0" />
                            <h1 className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                                Documentation
                            </h1>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── Body ────────────────────────────────────────────── */}
            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                <div className="flex flex-col md:flex-row gap-6">
                    {/* ── Sidebar nav ─────────────────────────────── */}
                    <nav className="w-full md:w-56 shrink-0">
                        <ul className="flex md:flex-col gap-1 overflow-x-auto md:overflow-visible pb-2 md:pb-0">
                            {docs.map(doc => {
                                const Icon = doc.icon;
                                const isActive = doc.slug === activeSlug;
                                return (
                                    <li key={doc.slug}>
                                        <button
                                            onClick={() => setActiveSlug(doc.slug)}
                                            className={`flex items-center gap-2.5 w-full rounded-xl px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${isActive
                                                ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                                                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
                                                }`}
                                        >
                                            <Icon className="h-4 w-4 shrink-0" />
                                            {doc.title}
                                            {isActive && (
                                                <ChevronRight className="h-3.5 w-3.5 ml-auto shrink-0 hidden md:block" />
                                            )}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </nav>

                    {/* ── Content ──────────────────────────────────── */}
                    <article className="flex-1 min-w-0">
                        <div className="prose prose-sm dark:prose-invert max-w-none prose-headings:font-semibold prose-h1:text-2xl prose-h1:border-b prose-h1:border-gray-200 prose-h1:dark:border-gray-700 prose-h1:pb-3 prose-h2:text-lg prose-h3:text-base prose-a:text-indigo-600 dark:prose-a:text-indigo-400 prose-a:no-underline hover:prose-a:underline prose-code:text-indigo-600 dark:prose-code:text-indigo-400 prose-code:bg-indigo-50 dark:prose-code:bg-indigo-950/30 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded-md prose-code:font-normal prose-table:text-sm prose-th:text-left prose-td:text-center prose-th:px-4 prose-td:px-4">
                            <Markdown>{activeDoc.content}</Markdown>
                        </div>
                    </article>
                </div>
            </div>
        </div>
    );
};

export default DocsPage;
