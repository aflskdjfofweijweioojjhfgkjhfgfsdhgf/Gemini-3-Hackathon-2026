import React from 'react';
import { Link } from 'react-router-dom';
import { APP_NAME, COMPANY_NAME } from '../constants';

/**
 * Global footer anchored to the bottom of the page content.
 *
 * Sits in normal document flow after all page content. The parent
 * layout uses `min-h-screen` + `flex flex-col` and this footer uses
 * `mt-auto` to push itself to the viewport bottom when content is
 * short. When content is long, it simply appears after scrolling
 * past everything — never overlaps.
 *
 * Compact on mobile, slightly more spacious on larger screens.
 */
const Footer: React.FC = () => {
  const year = new Date().getFullYear();

  const links = [
    { to: '/', label: 'Home' },
    { to: '/about', label: 'About' },
    { to: '/pricing', label: 'Pricing' },
    { to: '/privacy', label: 'Privacy' },
    { to: '/terms', label: 'Terms' },
    { to: '/cookies', label: 'Cookies' },
  ];

  return (
    <footer className="border-t border-gray-100 dark:border-gray-800 mt-auto bg-white dark:bg-gray-900">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">

        {/* Company + links */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-6 mb-4 sm:mb-8">
          <div className="shrink-0">
            <p className="text-sm font-semibold text-gray-900 dark:text-white tracking-tight">
              {APP_NAME}
            </p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
              by {COMPANY_NAME}
            </p>
          </div>

          <nav className="w-full sm:w-auto">
            <div className="grid grid-cols-3 gap-x-4 gap-y-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-x-6 sm:gap-y-2 text-xs text-gray-400 dark:text-gray-500">
              {links.map(link => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="hover:text-gray-900 dark:hover:text-white transition-colors"
                >
                  {link.label}
                </Link>
              ))}
              <button
                type="button"
                onClick={() => (window as any).displayPreferenceModal?.()}
                className="text-left col-span-2 sm:col-span-1 hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer"
              >
                Consent Preferences
              </button>
            </div>
          </nav>
        </div>

        {/* Copyright */}
        <div className="border-t border-gray-100 dark:border-gray-800 pt-4 sm:pt-6 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-[11px] text-gray-300 dark:text-gray-600">
            © {year} {COMPANY_NAME}. All rights reserved.
          </p>
          <p className="text-[11px] text-gray-300 dark:text-gray-600">
            Spruce Grove, AB
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
