import { useEffect, useRef } from 'react';

interface MathTextProps {
  text: string;
  className?: string;
}

// Auto-detect and render math expressions
function processText(text: string): string {
  if (!text) return '';

  // Already has $...$ markers — render as-is
  // Otherwise auto-wrap common math patterns

  // Wrap expressions that look like math:
  // - x^2, x^{10}, x^n
  // - f'(x), f''(x)
  // - subscripts: a_1, S_7, x_i
  // - fractions: a/b patterns in math context
  // - Greek letters: θ, α, β, etc. already unicode, no change needed

  let result = text;

  // If already has $, trust the author
  if (result.includes('$')) return result;

  // Auto-wrap segments with ^ or _ that look like math
  // Pattern: word/number followed by ^ or _ followed by word/number/braces
  result = result.replace(/([a-zA-Z0-9]+)\^(\{[^}]+\}|[a-zA-Z0-9]+)/g, '$$$1^{$2}$$');
  result = result.replace(/([a-zA-Z0-9]+)_(\{[^}]+\}|[a-zA-Z0-9]+)/g, '$$$1_{$2}$$');
  result = result.replace(/f''\(([^)]+)\)/g, "$$f''($1)$$");
  result = result.replace(/f'\(([^)]+)\)/g, "$$f'($1)$$");

  return result;
}

export function MathText({ text, className = '' }: MathTextProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!ref.current || !text) return;

    const renderKatex = async () => {
      try {
        const katex = await import('katex');
        await import('katex/dist/katex.min.css');

        const processed = processText(text);

        // Split by $...$ and render each math segment
        const parts = processed.split(/(\$[^$]+\$)/g);
        let html = '';

        for (const part of parts) {
          if (part.startsWith('$') && part.endsWith('$')) {
            const math = part.slice(1, -1);
            try {
              html += katex.default.renderToString(math, {
                throwOnError: false,
                displayMode: false,
              });
            } catch {
              html += part;
            }
          } else {
            // Escape HTML for plain text
            html += part
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;');
          }
        }

        if (ref.current) ref.current.innerHTML = html;
      } catch {
        // KaTeX not available — just show plain text
        if (ref.current) ref.current.textContent = text;
      }
    };

    renderKatex();
  }, [text]);

  return <span ref={ref} className={className}>{text}</span>;
}
