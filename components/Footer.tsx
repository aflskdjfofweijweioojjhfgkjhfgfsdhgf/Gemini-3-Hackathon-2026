import React from 'react';
import { Link } from 'react-router-dom';
import { APP_NAME, COMPANY_NAME } from '../constants';

/**
 * Global footer used across all pages (public and authenticated).
 *
 * Displays company information, location, and essential legal/navigation links.
 * On mobile (< sm) links are arranged in a 2-column grid to prevent overflow.
 * On larger screens, links flow inline with flex-wrap.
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
    <footer className="border-t border-gray-100 dark:border-gray-800 mt-auto">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">

        {/* Top row: company + links */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 mb-8">

          {/* Company block */}
          <div>
            <p className="text-sm font-semibold text-gray-900 dark:text-white tracking-tight">
              {APP_NAME}
            </p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
              by {COMPANY_NAME}
            </p>
          </div>

          {/* Navigation links — grid on mobile, flex-wrap on sm+ */}
          <nav className="w-full sm:w-auto">
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 sm:flex sm:flex-wrap sm:items-center sm:gap-x-6 sm:gap-y-2 text-xs text-gray-400 dark:text-gray-500">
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
                className="hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer"
              >
                Consent Preferences
              </button>
            </div>
          </nav>
        </div>

        {/* Bottom row: copyright + location */}
        <div className="border-t border-gray-100 dark:border-gray-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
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
