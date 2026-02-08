import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup
} from 'firebase/auth';
import { AlertCircle, ArrowRight, CheckCircle, Loader2 } from 'lucide-react';
import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { auth, googleProvider } from '../services/firebase';
import Footer from './Footer';
import PageTransition from './PageTransition';
import PublicHeader from './layouts/PublicHeader';

/**
 * Authentication page with login, register, and forgot-password views.
 *
 * Layout matches the editorial aesthetic of LandingPage, PricingPage, and
 * AboutPage: fixed PublicHeader → PageTransition section → Footer at the
 * bottom of the document flow.
 *
 * Inputs use `text-base` (16px) to prevent iOS Safari auto-zoom on focus.
 */
const AuthPage: React.FC = () => {
  const [view, setView] = useState<'login' | 'register' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/home';

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      navigate(from, { replace: true });
    } catch (err: any) {
      console.error(err);
      setError("Failed to sign in with Google.");
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      if (view === 'login') {
        await signInWithEmailAndPassword(auth, email, password);
        navigate(from, { replace: true });
      } else if (view === 'register') {
        await createUserWithEmailAndPassword(auth, email, password);
        navigate(from, { replace: true });
      } else if (view === 'forgot') {
        await sendPasswordResetEmail(auth, email);
        setSuccessMsg("Check your email for password reset instructions.");
        setLoading(false);
      }
    } catch (err: any) {
      console.error(err);
      let msg = "An unexpected error occurred.";
      if (err.code === 'auth/invalid-credential') msg = "Invalid email or password.";
      if (err.code === 'auth/user-not-found') msg = "No account found with this email.";
      if (err.code === 'auth/wrong-password') msg = "Incorrect password.";
      if (err.code === 'auth/email-already-in-use') msg = "That email is already in use.";
      if (err.code === 'auth/weak-password') msg = "Password should be at least 6 characters.";
      if (err.code === 'auth/popup-closed-by-user') msg = "Sign in cancelled.";
      setError(msg);
      setLoading(false);
    }
  };

  const headings: Record<string, { title: string; subtitle: string }> = {
    login: { title: 'Welcome back.', subtitle: 'Sign in to access your workspace.' },
    register: { title: 'Create an account.', subtitle: 'Start building smarter career documents.' },
    forgot: { title: 'Reset password.', subtitle: 'We\'ll send a reset link to your email.' },
  };

  const { title, subtitle } = headings[view];

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 flex flex-col">
      <PublicHeader />
      <PageTransition>

        {/* ── Auth Content ──────────────────────────────────── */}
        <section className="flex-1 flex items-center justify-center pt-32 pb-20 px-4">
          <div className="w-full max-w-sm">

            {/* ── Header ──────────────────────────────────── */}
            <div className="mb-8">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-500 dark:text-indigo-400 mb-4">
                {view === 'login' ? 'Sign In' : view === 'register' ? 'Register' : 'Recovery'}
              </p>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight mb-2">
                {title}
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {subtitle}
              </p>
            </div>

            {/* ── Alerts ──────────────────────────────────── */}
            {error && (
              <div className="flex items-start gap-2.5 p-3 mb-6 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800/40">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
              </div>
            )}

            {successMsg && (
              <div className="flex items-start gap-2.5 p-3 mb-6 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-800/40">
                <CheckCircle className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                <p className="text-sm text-green-600 dark:text-green-400">{successMsg}</p>
              </div>
            )}

            {/* ── Form ────────────────────────────────────── */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2.5 text-base rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-300 dark:placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-900 dark:focus:ring-white focus:border-transparent transition-colors"
                  placeholder="name@example.com"
                />
              </div>

              {view !== 'forgot' && (
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label htmlFor="password" className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                      Password
                    </label>
                    {view === 'login' && (
                      <button
                        type="button"
                        onClick={() => { setView('forgot'); setError(null); }}
                        className="text-xs text-gray-400 dark:text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors"
                      >
                        Forgot?
                      </button>
                    )}
                  </div>
                  <input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2.5 text-base rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-300 dark:placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-900 dark:focus:ring-white focus:border-transparent transition-colors"
                    placeholder="••••••••"
                    minLength={6}
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center items-center gap-2 py-2.5 px-4 rounded-xl bg-gray-900 dark:bg-white text-sm font-semibold text-white dark:text-gray-900 hover:bg-gray-800 dark:hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    {view === 'login' ? 'Sign In' : view === 'register' ? 'Create Account' : 'Send Reset Link'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </form>

            {/* ── OAuth Divider + Google ──────────────────── */}
            {view !== 'forgot' && (
              <>
                <div className="relative my-6">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-100 dark:border-gray-800"></div>
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="px-3 bg-white dark:bg-gray-900 text-gray-400 dark:text-gray-500">or</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2.5 rounded-xl border border-gray-200 dark:border-gray-700 px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.26-.19-.58z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                  </svg>
                  Continue with Google
                </button>
              </>
            )}

            {/* ── View Switcher ──────────────────────────── */}
            <div className="mt-8 text-center">
              {view === 'login' && (
                <p className="text-sm text-gray-400 dark:text-gray-500">
                  No account?{' '}
                  <button onClick={() => { setView('register'); setError(null); }} className="font-medium text-gray-900 dark:text-white hover:underline">
                    Sign up
                  </button>
                </p>
              )}
              {view === 'register' && (
                <p className="text-sm text-gray-400 dark:text-gray-500">
                  Already have an account?{' '}
                  <button onClick={() => { setView('login'); setError(null); }} className="font-medium text-gray-900 dark:text-white hover:underline">
                    Sign in
                  </button>
                </p>
              )}
              {view === 'forgot' && (
                <p className="text-sm text-gray-400 dark:text-gray-500">
                  Remember your password?{' '}
                  <button onClick={() => { setView('login'); setError(null); setSuccessMsg(null); }} className="font-medium text-gray-900 dark:text-white hover:underline">
                    Sign in
                  </button>
                </p>
              )}
            </div>
          </div>
        </section>

      </PageTransition>
      <Footer />
    </div>
  );
};

export default AuthPage;