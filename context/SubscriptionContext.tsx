import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { createUserProfile, onUserProfile } from '../services/firestoreService';
import { DEFAULT_SUBSCRIPTION, SubscriptionInfo, UserProfile } from '../types';
import { useAuth } from './AuthContext';

// ────────────────────────────────────────────────────────────
// Context shape
// ────────────────────────────────────────────────────────────

/**
 * Values exposed by SubscriptionContext to the entire app.
 * Components can call `useSubscription()` to read these.
 */
interface SubscriptionContextType {
    /** The full user profile from Firestore, null while loading or signed out */
    userProfile: UserProfile | null;
    /** True while the initial profile fetch is in progress */
    loading: boolean;
    /** Shortcut — true when the user has an active Pro subscription */
    isPro: boolean;
    /** Current subscription details (defaults to basic/none when unavailable) */
    subscription: SubscriptionInfo;
}

const SubscriptionContext = createContext<SubscriptionContextType>({
    userProfile: null,
    loading: true,
    isPro: false,
    subscription: DEFAULT_SUBSCRIPTION,
});

/**
 * Hook to access subscription state from any component.
 *
 * @example
 * ```tsx
 * const { isPro, subscription } = useSubscription();
 * if (!isPro) return <UpgradePrompt />;
 * ```
 */
export const useSubscription = () => useContext(SubscriptionContext);

// ────────────────────────────────────────────────────────────
// Provider
// ────────────────────────────────────────────────────────────

/**
 * Wraps children with subscription state derived from the Firestore
 * `users/{uid}` document. Must be nested inside `AuthProvider`.
 *
 * Behavior:
 * - While signed out, `isPro` is false and `loading` is false.
 * - On sign-in, starts a realtime listener on the user's profile doc.
 * - If the profile doc doesn't exist yet (first sign-in), creates it
 *   with default Basic subscription via `createUserProfile`.
 * - Tears down the listener on sign-out.
 */
export const SubscriptionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { currentUser } = useAuth();
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Not signed in — reset state
        if (!currentUser) {
            setUserProfile(null);
            setLoading(false);
            return;
        }

        setLoading(true);
        let isFirstSnapshot = true;

        const unsubscribe = onUserProfile(currentUser.uid, async (profile) => {
            if (profile) {
                // Profile exists — use it
                setUserProfile(profile);
                setLoading(false);
                isFirstSnapshot = false;
            } else if (isFirstSnapshot) {
                // Profile doesn't exist yet — create it (first sign-in)
                isFirstSnapshot = false;
                await createUserProfile(
                    currentUser.uid,
                    currentUser.email ?? '',
                    currentUser.displayName ?? '',
                );
                // The onSnapshot listener will fire again with the new doc,
                // so we don't need to manually setUserProfile here.
            } else {
                // Profile was deleted (shouldn't happen in normal use)
                setUserProfile(null);
                setLoading(false);
            }
        });

        return () => unsubscribe();
    }, [currentUser]);

    // Derive convenience values from the profile
    const subscription = userProfile?.subscription ?? DEFAULT_SUBSCRIPTION;
    const isPro = subscription.plan === 'pro' && subscription.status === 'active';

    const value = useMemo<SubscriptionContextType>(() => ({
        userProfile,
        loading,
        isPro,
        subscription,
    }), [userProfile, loading, isPro, subscription]);

    return (
        <SubscriptionContext.Provider value={value}>
            {children}
        </SubscriptionContext.Provider>
    );
};
