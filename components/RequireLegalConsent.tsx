import { Loader2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { hasAcceptedAll } from '../services/firestoreService';

/**
 * Route guard that ensures the current user has accepted all
 * required legal documents (Privacy Policy, Terms & Conditions)
 * before accessing protected content.
 *
 * If consent records are missing, the user is redirected to the
 * `/consent` flow. Only renders children after confirming that
 * all required documents have been acknowledged.
 */
const RequireLegalConsent: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { currentUser } = useAuth();
    const [consentStatus, setConsentStatus] = useState<'loading' | 'accepted' | 'required'>('loading');

    useEffect(() => {
        if (!currentUser) return;

        let cancelled = false;

        hasAcceptedAll(currentUser.uid).then(accepted => {
            if (!cancelled) {
                setConsentStatus(accepted ? 'accepted' : 'required');
            }
        });

        return () => { cancelled = true; };
    }, [currentUser]);

    if (consentStatus === 'loading') {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-950">
                <Loader2 className="w-6 h-6 animate-spin text-gray-300 dark:text-gray-600" />
            </div>
        );
    }

    if (consentStatus === 'required') {
        return <Navigate to="/consent" replace />;
    }

    return <>{children}</>;
};

export default RequireLegalConsent;
