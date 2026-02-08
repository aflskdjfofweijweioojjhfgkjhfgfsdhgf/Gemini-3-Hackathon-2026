import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { APP_NAME, COMPANY_NAME } from '../constants';

/**
 * Global footer with auto-reveal behaviour.
 *
 * On mobile (< sm), the footer is fixed to the bottom of the viewport
 * and slides up into view only when the user has scrolled to the very
 * bottom of the page. Scrolling away from the bottom slides it back
 * down — like a reverse auto-hiding header.
 *
 * On larger screens (≥ sm), the footer renders inline in the normal
 * document flow (static position, always visible at the page bottom).
 */
const Footer: React.FC = () => {
  const year = new Date().getFullYear();
  const [atBottom, setAtBottom] = useState(false);

  const checkBottom = useCallback(() => {
    const scrollY = window.scrollY || window.pageYOffset;
    const windowH = window.innerHeight;
    const docH = document.documentElement.scrollHeight;
    // Trigger when within 40px of the bottom
    setAtBottom(scrollY + windowH >= docH - 40);
  }, []);

  useEffect(() => {
    // Only attach scroll listener on mobile-width viewports
    const mql = window.matchMedia('(max-width: 639px)');

    const handleChange = () => {
      if (mql.matches) {
        window.addEventListener('scroll', checkBottom, { passive: true });
        window.addEventListener('resize', checkBottom, { passive: true });
        checkBottom();
      } else {
        window.removeEventListener('scroll', checkBottom);
        window.removeEventListener('resize', checkBottom);
        setAtBottom(true); // always visible on desktop
      }
    };

    handleChange();
    mql.addEventListener('change', handleChange);

    return () => {
      mql.removeEventListener('change', handleChange);
      window.removeEventListener('scroll', checkBottom);
      window.removeEventListener('resize', checkBottom);
    };
  }, [checkBottom]);

  const links = [
    { to: '/', label: 'Home' },
    { to: '/about', label: 'About' },
    { to: '/pricing', label: 'Pricing' },
    { to: '/privacy', label: 'Privacy' },
    { to: '/terms', label: 'Terms' },
    { to: '/cookies', label: 'Cookies' },
  ];

  return (
    <footer
      className={[
        // Shared styles
        'border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900',
        'transition-transform duration-300 ease-in-out',
        // Mobile: fixed bottom, slide up/down
        'fixed bottom-0 left-0 right-0 z-30',
        atBottom ? 'translate-y-0' : 'translate-y-full',
        // Desktop: back in normal flow, always visible
        'sm:static sm:translate-y-0 sm:z-auto',
      ].join(' ')}
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">

        {/* Top row: company + links */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-6 mb-4 sm:mb-8">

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

        {/* Bottom row: copyright + location */}
        <div className="border-t border-gray-100 dark:border-gray-800 pt-4 sm:pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-3">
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
