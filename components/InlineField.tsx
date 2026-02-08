import React, { useCallback, useEffect, useRef, useState } from 'react';

/** Debounce delay for auto-saving inline card fields (ms). */
const SAVE_DELAY = 800;

interface InlineFieldProps {
    /** Current persisted value */
    value: string;
    /** Placeholder shown when the field is empty */
    placeholder: string;
    /** Called with the trimmed new value when the user commits an edit */
    onSave: (value: string) => void;
    /** Extra Tailwind classes applied to both read and edit modes */
    className?: string;
    /** If true, renders a textarea instead of an input */
    multiline?: boolean;
}

/**
 * A click-to-edit inline text field with auto-save on blur.
 *
 * When empty, shows italic placeholder text that invites the user to fill in.
 * Pressing Enter (single-line) or blurring commits; Escape cancels.
 */
const InlineField: React.FC<InlineFieldProps> = ({
    value,
    placeholder,
    onSave,
    className = '',
    multiline = false,
}) => {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(value);
    const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Sync external value changes while not editing
    useEffect(() => {
        if (!editing) setDraft(value);
    }, [value, editing]);

    useEffect(() => () => {
        if (timerRef.current) clearTimeout(timerRef.current);
    }, []);

    const startEdit = (e: React.MouseEvent) => {
        e.stopPropagation();
        setEditing(true);
        setTimeout(() => inputRef.current?.focus(), 0);
    };

    const commit = useCallback(() => {
        setEditing(false);
        const trimmed = draft.trim();
        if (trimmed !== value) {
            onSave(trimmed);
        }
    }, [draft, value, onSave]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !multiline) {
            e.preventDefault();
            commit();
        }
        if (e.key === 'Escape') {
            setDraft(value);
            setEditing(false);
        }
    };

    if (!editing) {
        const isEmpty = !value;
        return (
            <button
                onClick={startEdit}
                className={`text-left truncate transition-colors ${isEmpty
                        ? 'text-gray-400 dark:text-gray-500 italic hover:text-gray-600 dark:hover:text-gray-400'
                        : className || 'text-gray-900 dark:text-white'
                    }`}
            >
                {isEmpty ? placeholder : value}
            </button>
        );
    }

    const sharedProps = {
        ref: inputRef as any,
        value: draft,
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
            setDraft(e.target.value),
        onBlur: commit,
        onKeyDown: handleKeyDown,
        onClick: (e: React.MouseEvent) => e.stopPropagation(),
        className: `w-full bg-transparent border-b border-indigo-400 focus:outline-none text-gray-900 dark:text-white ${className}`,
        placeholder,
    };

    return multiline ? (
        <textarea {...sharedProps} rows={2} />
    ) : (
        <input type="text" {...sharedProps} />
    );
};

export default InlineField;
