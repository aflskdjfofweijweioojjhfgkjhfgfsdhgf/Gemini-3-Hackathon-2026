import React from 'react';
import { Link } from 'react-router-dom';
import { APP_NAME, COMPANY_NAME } from '../constants';

/**
 * Global footer used across all pages (public and authenticated).
 * Displays company information, location, and essential legal/navigation links.
 * Minimal, editorial aesthetic matching the "Sam Altman" design language.
 */
const Footer: React.FC = () => {
  const year = new Date().getFullYear();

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

          {/* Navigation links */}
          <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-gray-400 dark:text-gray-500">
            <Link to="/" className="hover:text-gray-900 dark:hover:text-white transition-colors">Home</Link>
            <Link to="/about" className="hover:text-gray-900 dark:hover:text-white transition-colors">About</Link>
            <Link to="/pricing" className="hover:text-gray-900 dark:hover:text-white transition-colors">Pricing</Link>
            <Link to="/privacy" className="hover:text-gray-900 dark:hover:text-white transition-colors">Privacy</Link>
            <Link to="/terms" className="hover:text-gray-900 dark:hover:text-white transition-colors">Terms</Link>
            <Link to="/cookies" className="hover:text-gray-900 dark:hover:text-white transition-colors">Cookies</Link>
            <a href="#" className="termly-display-preferences hover:text-gray-900 dark:hover:text-white transition-colors">Consent Preferences</a>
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
