import React from 'react';
import Footer from './Footer';
import PageTransition from './PageTransition';
import PublicHeader from './layouts/PublicHeader';

/**
 * Terms and Conditions page that embeds the Termly-hosted policy
 * via a direct iframe to the Termly policy viewer. Uses the iframe
 * approach instead of the embed script to avoid conflicts with
 * Termly's own auto-blocker consent banner.
 */
const TermsPage: React.FC = () => {
    const TERMLY_POLICY_URL = 'https://app.termly.io/policy-viewer/policy.html?policyUUID=a580cc35-fc1b-430e-9148-99bb947351a3';

    return (
        <div className="min-h-screen bg-white dark:bg-gray-900 flex flex-col">
            <PublicHeader />
            <PageTransition>

                <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-12">
                    <iframe
                        src={TERMLY_POLICY_URL}
                        title="Terms and Conditions"
                        className="w-full border-0"
                        style={{ minHeight: '80vh' }}
                    />
                </main>

            </PageTransition>
            <Footer />
        </div>
    );
};

export default TermsPage;
