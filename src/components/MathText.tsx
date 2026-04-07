import { useEffect, useRef } from 'react';

interface MathTextProps {
  text: string;
  className?: string;
}

function processText(text: string): string {
  if (!text) return '';
  if (text.includes('$')) return text;

  let result = text;

  // FIX: single $ wrapping (was double $$)
  result = result.replace(/([a-zA-Z0-9]+)\^(\{[^}]+\}|[a-zA-Z0-9]+)/g, '$$$1^{$2}$');
  result = result.replace(/([a-zA-Z0-9]+)_(\{[^}]+\}|[a-zA-Z0-9]+)/g, '$$$1_{$2}$');
  result = result.replace(/f''\(([^)]+)\)/g, "$$f''($1)$");
  result = result.replace(/f'\(([^)]+)\)/g, "$$f'($1)$");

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
            html += part
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;');
          }
        }

        if (ref.current) ref.current.innerHTML = html;
      } catch {
        if (ref.current) ref.current.textContent = text;
      }
    };

    renderKatex();
  }, [text]);

  return <span ref={ref} className={className} />;
}