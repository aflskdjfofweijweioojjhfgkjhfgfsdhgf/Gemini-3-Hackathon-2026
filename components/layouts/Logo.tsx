import React from 'react';
import { Link } from 'react-router-dom';

interface LogoProps {
    /** Size variant for the logo */
    size?: 'sm' | 'md' | 'lg';
    /** Where the logo should link to — omit for non-clickable */
    linkTo?: string;
    /** Show tagline beneath the wordmark (defaults to true, only renders on md and lg sizes) */
    showTagline?: boolean;
}

/**
 * Minimal text-only wordmark in the style of modern editorial branding.
 * Bold black "auth.careers" with an uppercase spaced tagline beneath.
 * No icons, no gradients — pure typography.
 */
const Logo: React.FC<LogoProps> = ({ size = 'md', linkTo, showTagline = true }) => {
    const sizeClasses = {
        sm: 'text-lg',
        md: 'text-2xl',
        lg: 'text-4xl sm:text-5xl',
    };

    const taglineSizes = {
        sm: 'text-[7px] tracking-[0.18em]',
        md: 'text-[8px] tracking-[0.2em]',
        lg: 'text-[10px] tracking-[0.25em]',
    };

    const content = (
        <div className="flex flex-col">
            <span
                className={`font-black text-gray-900 dark:text-white tracking-tight leading-none ${sizeClasses[size]}`}
            >
                authenticate.careers
            </span>
            <span className="inline-flex items-center gap-1.5">
                <span className="rounded-full bg-indigo-100 dark:bg-indigo-900/50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-300 mt-0.5">
                    Beta
                </span>
            </span>
            {showTagline && size !== 'sm' && (
                <span
                    className={`font-medium uppercase text-gray-400 dark:text-gray-500 mt-1 ${taglineSizes[size]}`}
                >
                    Resume Insights by Intelligence
                </span>
            )}
        </div>
    );

    if (linkTo) {
        return (
            <Link to={linkTo} className="hover:opacity-80 transition-opacity">
                {content}
            </Link>
        );
    }

    return content;
};

export default Logo;
