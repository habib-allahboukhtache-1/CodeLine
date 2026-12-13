import React from 'react';

interface FormattedTextProps {
  text?: string | null;
  className?: string;
}

/**
 * Renders inline `backtick` code spans and mathematical exponents (e.g. 10^200000,
 * 10^{200000}, 2^31, n^2, or literal <sup>...</sup>) cleanly without flattening.
 */
export function FormattedText({ text, className = '' }: FormattedTextProps) {
  if (!text) return null;

  const renderExponents = (segment: string, keyPrefix: string) => {
    const expRegex = /(<sup>.*?<\/sup>|[A-Za-z0-9)\]]+\^(?:\{[^}]+\}|-?[A-Za-z0-9]+))/g;
    const pieces = segment.split(expRegex);

    return pieces.map((piece, idx) => {
      if (!piece) return null;
      if (piece.startsWith('<sup>') && piece.endsWith('</sup>')) {
        return <sup key={`${keyPrefix}-s-${idx}`}>{piece.slice(5, -6)}</sup>;
      }
      const caretIdx = piece.indexOf('^');
      if (caretIdx > 0) {
        const base = piece.slice(0, caretIdx);
        let exp = piece.slice(caretIdx + 1);
        if (exp.startsWith('{') && exp.endsWith('}')) {
          exp = exp.slice(1, -1);
        }
        return (
          <React.Fragment key={`${keyPrefix}-e-${idx}`}>
            {base}
            <sup className="text-[0.75em] leading-none">{exp}</sup>
          </React.Fragment>
        );
      }
      return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{piece}</React.Fragment>;
    });
  };

  const parts = text.split(/(`[^`]+`)/g);

  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
          return (
            <code
              key={idx}
              className="px-1.5 py-0.5 mx-0.5 rounded-md bg-white/80 border border-[#1e235a]/15 font-mono text-[0.85em] text-[#12142b]"
            >
              {renderExponents(part.slice(1, -1), `c-${idx}`)}
            </code>
          );
        }
        return <React.Fragment key={idx}>{renderExponents(part, `p-${idx}`)}</React.Fragment>;
      })}
    </span>
  );
}
