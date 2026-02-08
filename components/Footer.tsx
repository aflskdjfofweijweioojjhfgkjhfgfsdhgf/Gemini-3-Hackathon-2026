import React from 'react';
import { Link } from 'react-router-dom';
import { APP_NAME, COMPANY_NAME } from '../constants';
import { version } from '../package.json';

/**
 * Global site footer with multi-column link grid and editorial aesthetic.
 *
 * Follows the Tailwind CSS multi-column footer pattern: brand column on the
 * left, grouped link columns on the right, and a bottom bar with copyright.
 *
 * Uses `mt-auto` so it pushes to the viewport bottom in flex-col layouts
 * when content is short. Full-width background is achieved via the
 * `<footer>` element's own bg color — no negative margin hacks needed.
 *
 * Responsive: stacks vertically on mobile, grid on `sm:` and up.
 * Dark mode supported throughout.
 */
const Footer: React.FC = () => {
  const year = new Date().getFullYear();

  const linkGroups = [
    {
      title: 'Product',
      links: [
        { to: '/', label: 'Home' },
        { to: '/pricing', label: 'Pricing' },
        { to: '/about', label: 'About' },
      ],
    },
    {
      title: 'Legal',
      links: [
        { to: '/privacy', label: 'Privacy Policy' },
        { to: '/terms', label: 'Terms of Service' },
        { to: '/cookies', label: 'Cookie Policy' },
      ],
    },
  ];

  return (
    <footer className="mt-auto border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 sm:py-12">

        {/* ── Top: Brand + Link Columns ─────────────────────── */}
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">

          {/* Brand */}
          <div className="col-span-2 sm:col-span-1">
            <p className="text-sm font-semibold text-gray-900 dark:text-white tracking-tight">
              {APP_NAME}
            </p>
            <p className="mt-1 text-xs text-gray-400 dark:text-gray-500 leading-relaxed max-w-xs">
              AI-powered resume intelligence, built on Google Gemini.
            </p>
          </div>

          {/* Link Columns */}
          {linkGroups.map((group) => (
            <div key={group.title}>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 dark:text-gray-500 mb-3">
                {group.title}
              </p>
              <ul className="space-y-2">
                {group.links.map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      className="text-xs text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
                {/* Consent Preferences goes in the Legal column */}
                {group.title === 'Legal' && (
                  <li>
                    <button
                      type="button"
                      onClick={() => (window as any).displayPreferenceModal?.()}
                      className="text-xs text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer"
                    >
                      Consent Preferences
                    </button>
                  </li>
                )}
              </ul>
            </div>
          ))}
        </div>

        {/* ── Bottom Bar ────────────────────────────────────── */}
        <div className="mt-10 border-t border-gray-100 dark:border-gray-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-[11px] text-gray-300 dark:text-gray-600">
            © {year} {COMPANY_NAME}. All rights reserved.
          </p>
          <p className="text-[11px] text-gray-300 dark:text-gray-600">
            Spruce Grove, AB
          </p>
          <p className="text-[11px] text-gray-300 dark:text-gray-600">
            v{version}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
