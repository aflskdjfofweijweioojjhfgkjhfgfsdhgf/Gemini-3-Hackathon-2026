import { LayoutDashboard, LogOut, Settings, ShieldCheck, User as UserIcon } from 'lucide-react';
import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { APP_NAME } from '../constants';
import { useAuth } from '../context/AuthContext';
import { auth } from '../services/firebase';

/**
 * Application header with navigation.
 * Uses default Tailwind styling.
 */
const Header: React.FC = () => {
  const { currentUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isDashboard = location.pathname.startsWith('/dashboard') || location.pathname.startsWith('/editor') || location.pathname.startsWith('/import');

  const handleSignOut = async () => {
    try {
      await auth.signOut();
      navigate('/');
    } catch (error) {
      console.error("Sign out failed", error);
    }
  };

  return (
    <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-gray-900 dark:text-white font-semibold text-lg">
          <ShieldCheck className="h-6 w-6 text-indigo-600" />
          <span>{APP_NAME}</span>
        </Link>

        <nav className="flex items-center gap-6">
          <Link to="/pricing" className="text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200">
            Pricing
          </Link>

          {currentUser ? (
            <div className="flex items-center gap-4">
              <Link
                to="/dashboard"
                className={`text-sm font-medium flex items-center gap-2 ${isDashboard
                    ? 'text-gray-900 dark:text-white'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                  }`}
              >
                <LayoutDashboard className="h-4 w-4" />
                <span className="hidden sm:inline">Dashboard</span>
              </Link>
              <div className="h-4 w-px bg-gray-200 dark:bg-gray-700" />
              <div className="flex items-center gap-3">
                <Link
                  to="/settings"
                  className="text-gray-400 hover:text-gray-500 dark:hover:text-gray-300"
                  title="Settings"
                >
                  <Settings className="h-5 w-5" />
                </Link>
                <div
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300"
                  title={currentUser.email || 'User'}
                >
                  <UserIcon className="h-4 w-4" />
                </div>
                <button
                  onClick={handleSignOut}
                  className="text-gray-400 hover:text-red-500"
                  title="Sign Out"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </div>
            </div>
          ) : (
            !location.pathname.startsWith('/auth') && (
              <Link
                to="/auth"
                className="rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500"
              >
                Sign In
              </Link>
            )
          )}
        </nav>
      </div>
    </header>
  );
};

export default Header;