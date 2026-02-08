import { deleteUser, updateProfile } from 'firebase/auth';
import { collection, doc, getDocs, writeBatch } from 'firebase/firestore';
import {
    AlertTriangle,
    Check,
    CreditCard,
    Moon,
    Sun,
    Trash2,
    User,
    UserX,
} from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { STRIPE_CUSTOMER_PORTAL_URL } from '../constants';
import { useAuth } from '../context/AuthContext';
import { useSubscription } from '../context/SubscriptionContext';
import { useTheme } from '../context/ThemeContext';
import { db } from '../services/firebase';
import { deleteNode, getNodesByUid } from '../services/firestoreService';
import ConfirmDialog from './ConfirmDialog';

/**
 * Settings page with card-based sections and frosted sub-header.
 * Uses negative margins to break out of SidebarLayout's padding for edge-to-edge header.
 */
const SettingsPage: React.FC = () => {
    const { currentUser } = useAuth();
    const { isPro, subscription } = useSubscription();
    const { theme, toggleTheme } = useTheme();
    const navigate = useNavigate();

    const [displayName, setDisplayName] = useState(currentUser?.displayName || '');
    const [isSaving, setIsSaving] = useState(false);
    const [saveMessage, setSaveMessage] = useState('');

    const [showDeleteDataDialog, setShowDeleteDataDialog] = useState(false);
    const [showDeleteAccountDialog, setShowDeleteAccountDialog] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const handleSaveProfile = async () => {
        if (!currentUser) return;
        setIsSaving(true);
        setSaveMessage('');
        try {
            await updateProfile(currentUser, { displayName });
            setSaveMessage('success');
            setTimeout(() => setSaveMessage(''), 3000);
        } catch (error) {
            console.error('Failed to update profile:', error);
            setSaveMessage('error');
        } finally {
            setIsSaving(false);
        }
    };

    /**
     * Deletes all resume data for the current user.
     *
     * Targets the correct Firestore structure:
     * - `resumeNodes/{nodeId}` + subcollections (versions, feedback, insights)
     * - `resumeIndex/{nodeId}`
     * - Legacy `resumes/{docId}` (from pre-migration data, if any)
     */
    const handleDeleteAllData = async () => {
        if (!currentUser) return;
        setIsDeleting(true);
        try {
            const uid = currentUser.uid;

            // Delete all resume nodes (handles subcollections + index entries)
            const nodes = await getNodesByUid(uid);
            await Promise.all(nodes.map(n => deleteNode(uid, n.id)));

            // Clean up any orphaned index entries
            const indexSnap = await getDocs(collection(db, 'users', uid, 'resumeIndex'));
            if (!indexSnap.empty) {
                const batch = writeBatch(db);
                indexSnap.docs.forEach(d => batch.delete(d.ref));
                await batch.commit();
            }

            // Clean up legacy 'resumes' collection (pre-migration)
            const legacySnap = await getDocs(collection(db, 'users', uid, 'resumes'));
            if (!legacySnap.empty) {
                const batch = writeBatch(db);
                legacySnap.docs.forEach(d => batch.delete(d.ref));
                await batch.commit();
            }

            setShowDeleteDataDialog(false);
            setSaveMessage('success');
            setTimeout(() => setSaveMessage(''), 3000);
        } catch (error) {
            console.error('Failed to delete data:', error);
            setSaveMessage('error');
        } finally {
            setIsDeleting(false);
        }
    };

    /**
     * Permanently deletes the current user's account and all associated data.
     *
     * Deletion order:
     * 1. All resume nodes + subcollections + index entries
     * 2. Legal consent records
     * 3. Legacy resume data (pre-migration)
     * 4. User profile document
     * 5. Firebase Auth user
     */
    const handleDeleteAccount = async () => {
        if (!currentUser) return;
        setIsDeleting(true);
        try {
            const uid = currentUser.uid;

            // 1. Delete all resume nodes (handles subcollections + index entries)
            const nodes = await getNodesByUid(uid);
            await Promise.all(nodes.map(n => deleteNode(uid, n.id)));

            // 2. Delete legal consents, orphaned index entries, and legacy data
            const batch = writeBatch(db);

            const consentsSnap = await getDocs(collection(db, 'users', uid, 'legalConsents'));
            consentsSnap.docs.forEach(d => batch.delete(d.ref));

            const indexSnap = await getDocs(collection(db, 'users', uid, 'resumeIndex'));
            indexSnap.docs.forEach(d => batch.delete(d.ref));

            const legacySnap = await getDocs(collection(db, 'users', uid, 'resumes'));
            legacySnap.docs.forEach(d => batch.delete(d.ref));

            // 3. Delete user profile document
            batch.delete(doc(db, 'users', uid));
            await batch.commit();

            // 4. Delete Firebase Auth user (must be last)
            await deleteUser(currentUser);
            navigate('/');
        } catch (error: any) {
            console.error('Failed to delete account:', error);
            if (error.code === 'auth/requires-recent-login') {
                setSaveMessage('reauth');
            } else {
                setSaveMessage('error');
            }
            setShowDeleteAccountDialog(false);
        } finally {
            setIsDeleting(false);
        }
    };

    const getUserInitials = () => {
        if (displayName) {
            return displayName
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

    return (
        <div className="min-h-full -m-4 md:-m-6">
            {/* Sub-header bar — negative margin bleeds into SidebarLayout padding */}
            <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg border-b border-gray-200/60 dark:border-gray-700/60">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-12">
                        <h1 className="text-sm font-semibold text-gray-900 dark:text-white">
                            Settings
                        </h1>
                        <span className="text-xs text-gray-500 dark:text-gray-400 font-semibold uppercase tracking-widest">
                            Account &amp; Preferences
                        </span>
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">

                {/* ── Profile ──────────────────────────────────────── */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200/60 dark:border-gray-700/60 shadow-sm overflow-hidden">
                    <div className="px-6 py-3.5 border-b border-gray-100 dark:border-gray-700/60">
                        <div className="flex items-center gap-2.5">
                            <User className="h-4 w-4 text-gray-400" />
                            <h2 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Profile</h2>
                        </div>
                    </div>
                    <div className="p-6 space-y-5">
                        {/* Avatar & Identity */}
                        <div className="flex items-center gap-4">
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-900 dark:bg-white text-white dark:text-gray-900 text-sm font-bold shadow-sm">
                                {getUserInitials()}
                            </div>
                            <div className="min-w-0">
                                <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                                    {displayName || 'No name set'}
                                </p>
                                <p className="text-xs text-gray-400 dark:text-gray-500 truncate">
                                    {currentUser?.email}
                                </p>
                            </div>
                        </div>

                        {/* Display Name */}
                        <div>
                            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">
                                Display Name
                            </label>
                            <input
                                type="text"
                                value={displayName}
                                onChange={(e) => setDisplayName(e.target.value)}
                                className="block w-full rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50 px-4 py-2.5 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:border-gray-900 focus:ring-1 focus:ring-gray-900 dark:focus:border-white dark:focus:ring-white transition-colors"
                                placeholder="Enter your name"
                            />
                        </div>

                        {/* Save */}
                        <div className="flex items-center gap-3">
                            <button
                                onClick={handleSaveProfile}
                                disabled={isSaving}
                                className="inline-flex items-center gap-2 rounded-xl bg-gray-900 dark:bg-white px-5 py-2 text-sm font-semibold text-white dark:text-gray-900 shadow-sm hover:bg-gray-800 dark:hover:bg-gray-100 disabled:opacity-50 transition-colors"
                            >
                                {isSaving ? 'Saving…' : 'Save Changes'}
                            </button>
                            {saveMessage === 'success' && (
                                <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                                    <Check className="h-3.5 w-3.5" />
                                    Saved
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* ── Subscription ─────────────────────────────────── */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200/60 dark:border-gray-700/60 shadow-sm overflow-hidden">
                    <div className="px-6 py-3.5 border-b border-gray-100 dark:border-gray-700/60">
                        <div className="flex items-center gap-2.5">
                            <CreditCard className="h-4 w-4 text-gray-400" />
                            <h2 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Subscription</h2>
                        </div>
                    </div>
                    <div className="p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-900 dark:text-white">
                                    Current Plan
                                </p>
                                <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                                    {isPro && subscription.current_period_end
                                        ? `Renews ${new Date(subscription.current_period_end).toLocaleDateString()}`
                                        : 'Manage your subscription and billing'}
                                </p>
                            </div>
                            <span className={`text-xs font-bold uppercase tracking-wide px-2.5 py-1 rounded-full ${isPro
                                ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30'
                                : 'text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700/50'
                                }`}>
                                {isPro ? 'Pro' : 'Basic'}
                            </span>
                        </div>
                        <div className="flex gap-3">
                            {!isPro && (
                                <Link
                                    to="/subscribe"
                                    className="inline-flex items-center gap-2 rounded-xl bg-gray-900 dark:bg-white px-5 py-2 text-sm font-semibold text-white dark:text-gray-900 shadow-sm hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors"
                                >
                                    Upgrade to Pro · $9.99/mo
                                </Link>
                            )}
                            <button
                                onClick={() => window.open(STRIPE_CUSTOMER_PORTAL_URL, '_blank')}
                                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-gray-600 px-5 py-2 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                            >
                                Manage Billing
                            </button>
                        </div>
                    </div>
                </div>

                {/* ── Appearance ────────────────────────────────────── */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200/60 dark:border-gray-700/60 shadow-sm overflow-hidden">
                    <div className="px-6 py-3.5 border-b border-gray-100 dark:border-gray-700/60">
                        <div className="flex items-center gap-2.5">
                            {theme === 'dark' ? <Moon className="h-4 w-4 text-gray-400" /> : <Sun className="h-4 w-4 text-gray-400" />}
                            <h2 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Appearance</h2>
                        </div>
                    </div>
                    <div className="px-6 py-5">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-900 dark:text-white">
                                    Dark Mode
                                </p>
                                <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                                    {theme === 'dark' ? 'Currently using dark theme' : 'Currently using light theme'}
                                </p>
                            </div>
                            <button
                                onClick={toggleTheme}
                                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-2 dark:focus:ring-white dark:focus:ring-offset-gray-800 ${theme === 'dark' ? 'bg-gray-900 dark:bg-white' : 'bg-gray-200 dark:bg-gray-600'}`}
                            >
                                <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${theme === 'dark' ? 'translate-x-5' : 'translate-x-0'}`} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* ── Danger Zone ───────────────────────────────────── */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl border border-red-200/40 dark:border-red-800/30 shadow-sm overflow-hidden">
                    <div className="px-6 py-3.5 border-b border-red-100/60 dark:border-red-800/20 bg-red-50/50 dark:bg-red-900/10">
                        <div className="flex items-center gap-2.5">
                            <AlertTriangle className="h-4 w-4 text-red-500" />
                            <h2 className="text-xs font-bold text-red-600 dark:text-red-400 uppercase tracking-wide">Danger Zone</h2>
                        </div>
                    </div>
                    <div className="p-6 space-y-3">
                        {/* Delete All Data */}
                        <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-gray-50 dark:bg-gray-700/30 border border-gray-100 dark:border-gray-700/40">
                            <div className="flex items-center gap-3 min-w-0">
                                <Trash2 className="h-4 w-4 text-gray-400 shrink-0" />
                                <div className="min-w-0">
                                    <p className="text-sm font-medium text-gray-900 dark:text-white">Delete All Resumes</p>
                                    <p className="text-xs text-gray-400 dark:text-gray-500">Remove all your resume data</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowDeleteDataDialog(true)}
                                className="shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-red-600 dark:text-red-400 ring-1 ring-inset ring-red-200 dark:ring-red-800/50 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                            >
                                Delete Data
                            </button>
                        </div>

                        {/* Delete Account */}
                        <div className="flex items-center justify-between gap-4 p-4 rounded-xl bg-gray-50 dark:bg-gray-700/30 border border-gray-100 dark:border-gray-700/40">
                            <div className="flex items-center gap-3 min-w-0">
                                <UserX className="h-4 w-4 text-gray-400 shrink-0" />
                                <div className="min-w-0">
                                    <p className="text-sm font-medium text-gray-900 dark:text-white">Delete Account</p>
                                    <p className="text-xs text-gray-400 dark:text-gray-500">Permanently remove your account</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowDeleteAccountDialog(true)}
                                className="shrink-0 rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-red-500 transition-colors"
                            >
                                Delete Account
                            </button>
                        </div>

                        {/* Error Messages */}
                        {saveMessage === 'reauth' && (
                            <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 rounded-lg p-3 border border-red-100 dark:border-red-800/30">
                                Please sign out and sign in again before deleting your account.
                            </p>
                        )}
                        {saveMessage === 'error' && (
                            <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 rounded-lg p-3 border border-red-100 dark:border-red-800/30">
                                An error occurred. Please try again.
                            </p>
                        )}
                    </div>
                </div>
            </div>

            <ConfirmDialog
                isOpen={showDeleteDataDialog}
                title="Delete All Data"
                message="This will permanently delete all your resumes. This cannot be undone."
                confirmLabel={isDeleting ? 'Deleting…' : 'Delete All'}
                onConfirm={handleDeleteAllData}
                onCancel={() => setShowDeleteDataDialog(false)}
            />

            <ConfirmDialog
                isOpen={showDeleteAccountDialog}
                title="Delete Account"
                message="This will permanently delete your account and all data. You will be signed out immediately."
                confirmLabel={isDeleting ? 'Deleting…' : 'Delete Account'}
                onConfirm={handleDeleteAccount}
                onCancel={() => setShowDeleteAccountDialog(false)}
            />
        </div>
    );
};

export default SettingsPage;
