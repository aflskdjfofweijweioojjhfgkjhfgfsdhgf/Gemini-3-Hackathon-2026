import { Crosshair, Gauge, SlidersHorizontal } from 'lucide-react';
import React from 'react';
import { FocusArea, PromptKnobs, Severity, Verbosity } from '../types';

interface PromptKnobsProps {
    /** Current knob values. */
    knobs: PromptKnobs;
    /** Callback when any knob value changes. */
    onChange: (knobs: PromptKnobs) => void;
    /** Disables all controls while analysis is running. */
    disabled?: boolean;
}

/** Severity options with descriptive subtitles. */
const severityOptions: { value: Severity; label: string; hint: string }[] = [
    { value: 'gentle', label: 'Gentle', hint: 'Encouraging tone' },
    { value: 'balanced', label: 'Balanced', hint: 'Fair & constructive' },
    { value: 'critical', label: 'Critical', hint: 'No sugar-coating' },
];

/** Focus area options. */
const focusOptions: { value: FocusArea; label: string }[] = [
    { value: 'impact', label: 'Impact' },
    { value: 'clarity', label: 'Clarity' },
    { value: 'keywords', label: 'Keywords' },
    { value: 'progression', label: 'Progression' },
];

/** Verbosity options with descriptive subtitles. */
const verbosityOptions: { value: Verbosity; label: string; hint: string }[] = [
    { value: 'concise', label: 'Concise', hint: 'Key points only' },
    { value: 'detailed', label: 'Detailed', hint: 'In-depth analysis' },
];

/**
 * Card-style controls for tuning Gemini's analysis parameters.
 *
 * Each knob group is presented as a mini-card with an icon, title,
 * description, and toggle buttons — matching the PersonaSelector
 * contact-card pattern.
 */
const PromptKnobsControl: React.FC<PromptKnobsProps> = ({ knobs, onChange, disabled }) => {
    const toggleFocus = (area: FocusArea) => {
        const newAreas = knobs.focusAreas.includes(area)
            ? knobs.focusAreas.filter(a => a !== area)
            : [...knobs.focusAreas, area];
        onChange({ ...knobs, focusAreas: newAreas });
    };

    const disabledClass = disabled ? 'opacity-50 cursor-not-allowed' : '';

    return (
        <div className="flex flex-col gap-2">
            {/* ── Feedback Style ────────────────────────────────── */}
            <div className="flex items-start gap-3.5 p-3.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-900 dark:bg-white text-white dark:text-gray-900 shrink-0">
                    <Gauge className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white leading-tight">
                        Feedback Style
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 mb-2.5">
                        How tough should the reviewer be?
                    </p>
                    <div className="flex gap-1.5">
                        {severityOptions.map(opt => {
                            const active = knobs.severity === opt.value;
                            return (
                                <button
                                    key={opt.value}
                                    onClick={() => onChange({ ...knobs, severity: opt.value })}
                                    disabled={disabled}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${active
                                        ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-sm'
                                        : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                                        } ${disabledClass}`}
                                    title={opt.hint}
                                >
                                    {opt.label}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* ── Focus Areas ───────────────────────────────────── */}
            <div className="flex items-start gap-3.5 p-3.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-900 dark:bg-white text-white dark:text-gray-900 shrink-0">
                    <Crosshair className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white leading-tight">
                        Focus Areas
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 mb-2.5">
                        Select which aspects to prioritize
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                        {focusOptions.map(opt => (
                            <button
                                key={opt.value}
                                onClick={() => toggleFocus(opt.value)}
                                disabled={disabled}
                                className={`py-1.5 px-3 text-xs font-medium rounded-full transition-all ${knobs.focusAreas.includes(opt.value)
                                    ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 border border-gray-900 dark:border-white'
                                    : 'bg-gray-50 dark:bg-gray-700/50 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                                    } ${disabledClass}`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* ── Detail Level ──────────────────────────────────── */}
            <div className="flex items-start gap-3.5 p-3.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-900 dark:bg-white text-white dark:text-gray-900 shrink-0">
                    <SlidersHorizontal className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white leading-tight">
                        Detail Level
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 mb-2.5">
                        How much detail in the feedback?
                    </p>
                    <div className="flex gap-1.5">
                        {verbosityOptions.map(opt => (
                            <button
                                key={opt.value}
                                onClick={() => onChange({ ...knobs, verbosity: opt.value })}
                                disabled={disabled}
                                className={`flex-1 py-2 px-3 text-xs font-medium rounded-lg transition-all ${knobs.verbosity === opt.value
                                    ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 shadow-sm'
                                    : 'bg-gray-50 dark:bg-gray-700/50 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                                    } ${disabledClass}`}
                                title={opt.hint}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PromptKnobsControl;
