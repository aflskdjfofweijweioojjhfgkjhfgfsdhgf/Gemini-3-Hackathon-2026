import React, { useCallback, useEffect, useRef, useState } from 'react';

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
 * Uses a ref-backed draft so `commit()` always reads the latest typed
 * value, avoiding stale-closure issues where old and new text could merge.
 *
 * When empty, shows italic placeholder text that invites the user to fill
 * in. Pressing Enter (single-line) or blurring commits; Escape cancels.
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

    // Keep a ref in sync with the latest draft so commit() is never stale
    const draftRef = useRef(draft);
    draftRef.current = draft;

    // Keep a ref for the latest persisted value for the same reason
    const valueRef = useRef(value);
    valueRef.current = value;

    // Sync external value changes while not editing
    useEffect(() => {
        if (!editing) setDraft(value);
    }, [value, editing]);

    const startEdit = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        setEditing(true);
        // Use requestAnimationFrame to ensure the input is mounted before focusing
        requestAnimationFrame(() => {
            const el = inputRef.current;
            if (el) {
                el.focus();
                // Select all text so the user can immediately replace it
                el.setSelectionRange(0, el.value.length);
            }
        });
    }, []);

    /**
     * Commits the current draft. Reads from refs so it never captures a
     * stale draft or value from a previous render cycle.
     */
    const commit = useCallback(() => {
        setEditing(false);
        const trimmed = draftRef.current.trim();
        if (trimmed !== valueRef.current) {
            onSave(trimmed);
        }
    }, [onSave]);

    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !multiline) {
            e.preventDefault();
            commit();
        }
        if (e.key === 'Escape') {
            setDraft(valueRef.current);
            setEditing(false);
        }
    }, [commit, multiline]);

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
