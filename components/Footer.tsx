import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { APP_NAME, COMPANY_NAME } from '../constants';

/**
 * Global footer used across all pages (public and authenticated).
 *
 * Hidden by default — fades in when a sentinel element at the bottom
 * of the page enters the viewport (via IntersectionObserver). This
 * keeps the footer out of the way on mobile while remaining
 * accessible when the user scrolls to the end of content.
 *
 * Links are arranged in a 3-column grid on mobile to fit all items
 * evenly. On larger screens they flow inline.
 */
const Footer: React.FC = () => {
  const year = new Date().getFullYear();
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const links = [
    { to: '/', label: 'Home' },
    { to: '/about', label: 'About' },
    { to: '/pricing', label: 'Pricing' },
    { to: '/privacy', label: 'Privacy' },
    { to: '/terms', label: 'Terms' },
    { to: '/cookies', label: 'Cookies' },
  ];

  return (
    <>
      {/* Sentinel — when this scrolls into view, the footer fades in */}
      <div ref={sentinelRef} className="h-px w-full" aria-hidden="true" />

      <footer
        className={`border-t border-gray-100 dark:border-gray-800 mt-auto transition-all duration-500 ${visible
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-4 pointer-events-none'
          }`}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10">

          {/* Top row: company + links */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 mb-6">

            {/* Company block */}
            <div className="shrink-0">
              <p className="text-sm font-semibold text-gray-900 dark:text-white tracking-tight">
                {APP_NAME}
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                by {COMPANY_NAME}
              </p>
            </div>

            {/* Navigation links — 3-col grid on mobile, inline on sm+ */}
            <nav className="w-full sm:w-auto">
              <div className="grid grid-cols-3 gap-x-4 gap-y-2 sm:flex sm:flex-wrap sm:items-center sm:gap-x-6 sm:gap-y-2 text-xs text-gray-400 dark:text-gray-500">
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

          {/* Bottom row: copyright + location */}
          <div className="border-t border-gray-100 dark:border-gray-800 pt-5 flex flex-col sm:flex-row items-center justify-between gap-2">
            <p className="text-[11px] text-gray-300 dark:text-gray-600">
              © {year} {COMPANY_NAME}. All rights reserved.
            </p>
            <p className="text-[11px] text-gray-300 dark:text-gray-600">
              Spruce Grove, AB
            </p>
          </div>
        </div>
      </footer>
    </>
  );
};

export default Footer;
