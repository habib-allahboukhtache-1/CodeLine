import React from 'react';

interface FormattedTextProps {
  text?: string | null;
  className?: string;
}

/**
 * Renders inline `backtick` code spans as crisp monospace chips so raw backticks
 * never leak into problem statements or format notes.
 */
export function FormattedText({ text, className = '' }: FormattedTextProps) {
  if (!text) return null;

  const parts = text.split(/(`[^`]+`)/g);

  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
          return (
            <code
              key={idx}
              className="px-1.5 py-0.5 mx-0.5 bg-paper border border-ink-black/25 font-mono text-[0.85em] text-ink-black"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </span>
  );
}
