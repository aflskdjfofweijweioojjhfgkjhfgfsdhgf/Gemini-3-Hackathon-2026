import { Menu, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Logo from './Logo';

/**
 * Header component for public pages (Landing, Pricing, Auth).
 *
 * Desktop (≥ 768px): Fixed header with inline navigation links.
 * Mobile (< 768px): Logo + hamburger icon that opens a full-screen
 * slide-down drawer with navigation links. The drawer closes on
 * route change or when the close button is tapped.
 */
const PublicHeader: React.FC = () => {
    const { currentUser } = useAuth();
    const location = useLocation();
    const [mobileOpen, setMobileOpen] = useState(false);

    // Close drawer on route change
    useEffect(() => {
        setMobileOpen(false);
    }, [location.pathname]);

    // Prevent body scroll when drawer is open
    useEffect(() => {
        document.body.style.overflow = mobileOpen ? 'hidden' : '';
        return () => { document.body.style.overflow = ''; };
    }, [mobileOpen]);

    const navLinks = [
        { to: '/', label: 'Home' },
        { to: '/about', label: 'About' },
        { to: '/pricing', label: 'Pricing' },
    ];

    const ctaLink = currentUser
        ? { to: '/home', label: 'Dashboard' }
        : { to: '/auth', label: 'Sign In' };

    return (
        <>
            <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-800">
                <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
                    <Logo size="sm" linkTo="/" />

                    {/* ── Desktop nav (≥ md) ──────────────── */}
                    <nav className="hidden md:flex items-center gap-6">
                        {navLinks.map(link => (
                            <Link
                                key={link.to}
                                to={link.to}
                                className="text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                            >
                                {link.label}
                            </Link>
                        ))}
                        <Link
                            to={ctaLink.to}
                            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500"
                        >
                            {ctaLink.label}
                        </Link>
                    </nav>

                    {/* ── Mobile hamburger (< md) ─────────── */}
                    <button
                        onClick={() => setMobileOpen(prev => !prev)}
                        className="md:hidden flex items-center justify-center w-10 h-10 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                        aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
                    >
                        {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                    </button>
                </div>
            </header>

            {/* ── Mobile drawer overlay (< md) ────────────── */}
            {mobileOpen && (
                <div className="md:hidden fixed inset-0 z-40">
                    {/* Backdrop */}
                    <div
                        className="absolute inset-0 bg-black/20 dark:bg-black/40 backdrop-blur-sm"
                        onClick={() => setMobileOpen(false)}
                    />

                    {/* Drawer panel */}
                    <nav className="absolute top-16 left-0 right-0 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 shadow-lg animate-in slide-in-from-top-2 duration-200">
                        <div className="max-w-4xl mx-auto px-4 py-4 flex flex-col gap-1">
                            {navLinks.map(link => (
                                <Link
                                    key={link.to}
                                    to={link.to}
                                    className="flex items-center px-3 py-3 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                                >
                                    {link.label}
                                </Link>
                            ))}
                            <div className="border-t border-gray-100 dark:border-gray-800 my-2" />
                            <Link
                                to={ctaLink.to}
                                className="flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 transition-colors"
                            >
                                {ctaLink.label}
                            </Link>
                        </div>
                    </nav>
                </div>
            )}
        </>
    );
};

export default PublicHeader;
