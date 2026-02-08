import { FileText, Home, LogOut, Menu, Settings, Sparkles, X } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSubscription } from '../../context/SubscriptionContext';
import { auth } from '../../services/firebase';
import Footer from '../Footer';
import Logo from './Logo';

/**
 * Navigation item configuration for the top bar.
 */
interface NavItem {
    name: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
}

const navigation: NavItem[] = [
    { name: 'Home', href: '/home', icon: Home },
    { name: 'Resumes', href: '/resumes', icon: FileText },
    { name: 'Settings', href: '/settings', icon: Settings },
];

interface SidebarLayoutProps {
    children: React.ReactNode;
}

/**
 * Top-bar layout wrapper with horizontal navigation.
 *
 * - **Desktop**: full top bar with logo, nav links (active underline), and user actions
 * - **Mobile**: hamburger menu that toggles a slide-down panel
 *
 * Children render in a scrollable main content area beneath the bar.
 */
const SidebarLayout: React.FC<SidebarLayoutProps> = ({ children }) => {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const { currentUser } = useAuth();
    const { isPro } = useSubscription();
    const location = useLocation();
    const navigate = useNavigate();

    const isActive = (href: string) =>
        location.pathname === href || location.pathname.startsWith(href + '/');

    const getUserInitials = () => {
        if (currentUser?.displayName) {
            return currentUser.displayName
                .split(' ')
                .map((n) => n[0])
                .join('')
                .toUpperCase()
                .slice(0, 2);
        }
        if (currentUser?.email) {
            return currentUser.email[0].toUpperCase();
        }
        return 'U';
    };

    const handleSignOut = async () => {
        try {
            await auth.signOut();
            navigate('/');
        } catch (error) {
            console.error('Sign out failed', error);
        }
    };

    return (
        <div className="flex h-screen flex-col overflow-hidden bg-gray-50 dark:bg-gray-900">
            {/* ─── Top Bar ──────────────────────────────────────── */}
            <header className="shrink-0 border-b border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    {/* Left: Logo */}
                    <div className="flex items-center gap-8">
                        <Logo size="sm" linkTo="/home" />

                        {/* Desktop nav links */}
                        <nav className="hidden md:flex items-center gap-1">
                            {navigation.map((item) => {
                                const active = isActive(item.href);
                                return (
                                    <Link
                                        key={item.name}
                                        to={item.href}
                                        className={`relative px-3 py-2 text-sm font-medium transition-colors ${active
                                            ? 'text-gray-900 dark:text-white'
                                            : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                                            }`}
                                    >
                                        {item.name}
                                        {/* Active underline indicator */}
                                        {active && (
                                            <span className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-gray-900 dark:bg-white rounded-full" />
                                        )}
                                    </Link>
                                );
                            })}
                        </nav>
                    </div>

                    {/* Right: User actions (desktop) */}
                    <div className="hidden md:flex items-center gap-3">
                        {currentUser && (
                            <>
                                {isPro ? (
                                    <span className="inline-flex items-center rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-white shadow-sm">
                                        PRO
                                    </span>
                                ) : (
                                    <Link
                                        to="/subscribe"
                                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-violet-500 hover:text-violet-700 hover:bg-violet-50 dark:hover:bg-violet-900/20 transition-colors"
                                        title="Upgrade to Pro"
                                    >
                                        <Sparkles className="h-3.5 w-3.5" />
                                        Upgrade
                                    </Link>
                                )}
                                <div
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-sm font-medium text-gray-600 dark:bg-gray-700 dark:text-gray-300"
                                    title={currentUser.email || 'User'}
                                >
                                    {getUserInitials()}
                                </div>
                                <button
                                    onClick={handleSignOut}
                                    className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-red-500 dark:hover:bg-gray-700 transition-colors"
                                    title="Sign Out"
                                >
                                    <LogOut className="h-4 w-4" />
                                </button>
                            </>
                        )}
                    </div>

                    {/* Hamburger (mobile) */}
                    <button
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        className="md:hidden rounded-md p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white"
                    >
                        {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                    </button>
                </div>

                {/* Mobile dropdown menu */}
                {mobileMenuOpen && (
                    <div className="md:hidden border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 pb-3">
                        <nav className="space-y-1 px-4 pt-2">
                            {navigation.map((item) => {
                                const active = isActive(item.href);
                                return (
                                    <Link
                                        key={item.name}
                                        to={item.href}
                                        onClick={() => setMobileMenuOpen(false)}
                                        className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${active
                                            ? 'bg-gray-100 text-gray-900 dark:bg-gray-700 dark:text-white'
                                            : 'text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-700'
                                            }`}
                                    >
                                        <item.icon className={`h-5 w-5 ${active ? 'text-gray-900 dark:text-white' : 'text-gray-400'}`} />
                                        {item.name}
                                    </Link>
                                );
                            })}
                        </nav>
                        {currentUser && (
                            <div className="mt-3 border-t border-gray-200 dark:border-gray-700 px-4 pt-3">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-200 text-sm font-medium text-gray-600 dark:bg-gray-600 dark:text-gray-300">
                                        {getUserInitials()}
                                    </div>
                                    {isPro ? (
                                        <span className="inline-flex items-center rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-2 py-0.5 text-[11px] font-bold tracking-wide text-white shadow-sm">
                                            PRO
                                        </span>
                                    ) : (
                                        <Link
                                            to="/subscribe"
                                            onClick={() => setMobileMenuOpen(false)}
                                            className="rounded-md p-1 text-violet-400 hover:text-violet-600 transition-colors"
                                            title="Upgrade to Pro"
                                        >
                                            <Sparkles className="h-4 w-4" />
                                        </Link>
                                    )}
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
                                            {currentUser.displayName || 'User'}
                                        </p>
                                        <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                                            {currentUser.email}
                                        </p>
                                    </div>
                                    <button
                                        onClick={handleSignOut}
                                        className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-red-500 dark:hover:bg-gray-700"
                                        title="Sign Out"
                                    >
                                        <LogOut className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </header>

            {/* ─── Main Content ─────────────────────────────────── */}
            <main className="flex-1 overflow-y-auto p-4 md:p-6 flex flex-col">
                {children}

                {/* ─── Footer ─────────────────────────────────────────── */}
                <div className="mt-auto -mx-4 -mb-4 md:-mx-6 md:-mb-6">
                    <Footer />
                </div>
            </main>
        </div>
    );
};

export default SidebarLayout;
