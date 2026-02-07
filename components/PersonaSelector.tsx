import React from 'react';
import { PERSONA_CONFIGS, PersonaConfig } from '../ai_personas';
import { Persona } from '../types';

interface PersonaSelectorProps {
    /** Currently selected persona. */
    selected: Persona;
    /** Callback when a persona is selected. */
    onChange: (persona: Persona) => void;
    /** Disables all persona buttons while analysis is running. */
    disabled?: boolean;
}

/**
 * Contact-card style persona selector.
 *
 * Each persona is displayed as a vertically stacked card with an avatar,
 * bold name, role subtitle, and a short description of how they evaluate
 * resumes. The selected card gets a neutral highlight ring.
 *
 * Persona display configs are loaded from `ai_personas/` — no hardcoded
 * persona data lives in this component.
 */
const PersonaSelector: React.FC<PersonaSelectorProps> = ({ selected, onChange, disabled }) => {
    return (
        <div className="flex flex-col gap-2">
            {PERSONA_CONFIGS.map((persona: PersonaConfig) => {
                const isSelected = selected === persona.id;
                const Icon = persona.icon;

                return (
                    <button
                        key={persona.id}
                        onClick={() => onChange(persona.id)}
                        disabled={disabled}
                        className={`flex items-start gap-3.5 p-3.5 rounded-xl border text-left transition-all ${isSelected
                            ? 'ring-2 ring-gray-900 dark:ring-white bg-gray-50 dark:bg-gray-700/50 border-gray-300 dark:border-gray-500'
                            : 'ring-1 ring-transparent border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800 hover:shadow-sm'
                            } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                    >
                        {/* Avatar */}
                        <div
                            className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-900 dark:bg-white text-white dark:text-gray-900 shrink-0"
                        >
                            <Icon className="w-5 h-5" />
                        </div>

                        {/* Text */}
                        <div className="min-w-0 flex-1">
                            <p className={`text-sm font-semibold leading-tight ${isSelected
                                ? 'text-gray-900 dark:text-white'
                                : 'text-gray-900 dark:text-white'
                                }`}>
                                {persona.name}
                            </p>
                            <p className={`text-xs mt-0.5 ${isSelected
                                ? 'text-gray-700 dark:text-gray-300'
                                : 'text-gray-500 dark:text-gray-400'
                                }`}>
                                {persona.role}
                            </p>
                            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 leading-relaxed">
                                {persona.description}
                            </p>
                        </div>

                        {/* Selection indicator */}
                        <div className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${isSelected
                            ? 'border-gray-900 bg-gray-900 dark:border-white dark:bg-white'
                            : 'border-gray-300 dark:border-gray-600'
                            }`}>
                            {isSelected && (
                                <div className="h-2 w-2 rounded-full bg-white" />
                            )}
                        </div>
                    </button>
                );
            })}
        </div>
    );
};

export default PersonaSelector;
