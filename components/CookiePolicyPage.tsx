import React from 'react';
import Footer from './Footer';
import PageTransition from './PageTransition';
import PublicHeader from './layouts/PublicHeader';

/**
 * Cookie Policy page that embeds the Termly-hosted cookie policy
 * via a direct iframe to the Termly policy viewer. Uses the iframe
 * approach instead of the embed script to avoid conflicts with
 * Termly's own auto-blocker consent banner.
 */
const CookiePolicyPage: React.FC = () => {
    const TERMLY_POLICY_URL = 'https://app.termly.io/policy-viewer/policy.html?policyUUID=67c06a7c-1d4d-42b9-8579-052fcfca0550';

    return (
        <div className="min-h-screen bg-white dark:bg-gray-900 flex flex-col">
            <PublicHeader />
            <PageTransition>

                <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-12">
                    <iframe
                        src={TERMLY_POLICY_URL}
                        title="Cookie Policy"
                        className="w-full border-0"
                        style={{ minHeight: '80vh' }}
                    />
                </main>

            </PageTransition>
            <Footer />
        </div>
    );
};

export default CookiePolicyPage;
