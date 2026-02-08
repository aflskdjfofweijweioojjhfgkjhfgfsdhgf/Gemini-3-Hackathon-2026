import { ArrowRight, FileText, Shield, Sparkles } from 'lucide-react';
import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Home page for the experimental sidebar layout.
 * Provides quick actions and overview of features.
 */
const ExpHomePage: React.FC = () => {
    const features = [
        {
            icon: FileText,
            title: 'Resume Management',
            description: 'Add, organize, and manage your resumes in one place.',
            link: '/exp/dashboard',
            linkText: 'View Resumes',
        },
        {
            icon: Sparkles,
            title: 'AI Analysis',
            description: 'Get AI-powered feedback on your resume from multiple perspectives.',
            link: '/exp/dashboard',
            linkText: 'Start Analysis',
        },
        {
            icon: Shield,
            title: 'Settings',
            description: 'Customize your account preferences and API configurations.',
            link: '/exp/settings',
            linkText: 'Open Settings',
        },
    ];

    return (
        <div className="mx-auto max-w-4xl">
            {/* Welcome Header */}
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                    Welcome back
                </h1>
                <p className="mt-1 text-gray-500 dark:text-gray-400">
                    Here's what you can do today.
                </p>
            </div>

            {/* Feature Cards */}
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {features.map((feature) => (
                    <div
                        key={feature.title}
                        className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md dark:border-gray-700 dark:bg-gray-800"
                    >
                        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-900/50">
                            <feature.icon className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                        </div>
                        <h3 className="mb-2 font-semibold text-gray-900 dark:text-white">
                            {feature.title}
                        </h3>
                        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
                            {feature.description}
                        </p>
                        <Link
                            to={feature.link}
                            className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
                        >
                            {feature.linkText}
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>
                ))}
            </div>

            {/* Quick Stats Placeholder */}
            <div className="mt-8 rounded-lg border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
                <h2 className="mb-4 font-semibold text-gray-900 dark:text-white">
                    Quick Overview
                </h2>
                <div className="grid gap-4 sm:grid-cols-3">
                    <div className="text-center">
                        <div className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">—</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">Total Resumes</div>
                    </div>
                    <div className="text-center">
                        <div className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">—</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">Analyses Run</div>
                    </div>
                    <div className="text-center">
                        <div className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">—</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">Avg. Score</div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ExpHomePage;
