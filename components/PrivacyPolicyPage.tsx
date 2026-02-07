import React, { useEffect } from 'react';
import Footer from './Footer';
import PageTransition from './PageTransition';
import PublicHeader from './layouts/PublicHeader';

/**
 * Privacy Policy page that embeds the Termly-hosted privacy policy.
 * The policy content is loaded dynamically via Termly's embed script,
 * keeping legal text always up-to-date without code changes.
 */
const PrivacyPolicyPage: React.FC = () => {
    const TERMLY_POLICY_UUID = '0ca7a042-090c-4913-9546-6a752c13e88a';

    useEffect(() => {
        // Inject the Termly embed script on mount
        const script = document.createElement('script');
        script.src = 'https://app.termly.io/embed-policy.min.js';
        script.async = true;
        document.body.appendChild(script);

        return () => {
            // Clean up on unmount
            document.body.removeChild(script);
        };
    }, []);

    return (
        <div className="min-h-screen bg-white dark:bg-gray-900 flex flex-col">
            <PublicHeader />
            <PageTransition>

                <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-12">
                    <div
                        data-termly-embed
                        data-id={TERMLY_POLICY_UUID}
                        data-type="iframe"
                    />
                </main>

            </PageTransition>
            <Footer />
        </div >
    );
};

export default PrivacyPolicyPage;
