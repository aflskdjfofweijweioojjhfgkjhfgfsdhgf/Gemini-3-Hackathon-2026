import React from 'react';

/**
 * Wraps page content with a subtle fade-up entrance animation.
 *
 * Uses pure CSS keyframes — no animation library required.
 * The animation runs once on mount: opacity 0→1, translateY 12px→0
 * over 300ms with ease-out timing.
 */
const PageTransition: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    return (
        <>
            <style>{`
                @keyframes fadeUp {
                    from {
                        opacity: 0;
                        transform: translateY(12px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
                .animate-fade-up {
                    animation: fadeUp 300ms ease-out both;
                }
            `}</style>
            <div className="animate-fade-up">
                {children}
            </div>
        </>
    );
};

export default PageTransition;
