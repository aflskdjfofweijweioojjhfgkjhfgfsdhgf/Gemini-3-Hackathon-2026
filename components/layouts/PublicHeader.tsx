import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Logo from './Logo';

/**
 * Header component for public pages (Landing, Pricing, Auth).
 * Fixed position with logo and navigation links.
 */
const PublicHeader: React.FC = () => {
    const { currentUser } = useAuth();

    return (
        <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-800">
            <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
                <Logo size="sm" linkTo="/" />
                <nav className="flex items-center gap-6">
                    <Link to="/" className="text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200">
                        Home
                    </Link>
                    <Link to="/about" className="text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200">
                        About
                    </Link>
                    <Link to="/pricing" className="text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200">
                        Pricing
                    </Link>
                    {currentUser ? (
                        <Link
                            to="/home"
                            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500"
                        >
                            Dashboard
                        </Link>
                    ) : (
                        <Link
                            to="/auth"
                            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500"
                        >
                            Sign In
                        </Link>
                    )}
                </nav>
            </div>
        </header>
    );
};

export default PublicHeader;
