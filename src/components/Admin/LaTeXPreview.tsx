import { useEffect, useRef } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface LaTeXPreviewProps {
  content: string;
  displayMode?: boolean;
  className?: string;
}

export default function LaTeXPreview({ content, displayMode = false, className = '' }: LaTeXPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || !content) return;

    try {
      const processedContent = processLaTeX(content);

      if (processedContent.hasLaTeX) {
        containerRef.current.innerHTML = processedContent.html;
      } else {
        containerRef.current.textContent = content;
      }
    } catch (error) {
      console.error('LaTeX rendering error:', error);
      containerRef.current.textContent = content;
    }
  }, [content, displayMode]);

  return (
    <div
      ref={containerRef}
      className={`latex-preview ${className}`}
      style={{ fontSize: '1rem', lineHeight: '1.6' }}
    />
  );
}

function processLaTeX(text: string): { html: string; hasLaTeX: boolean } {
  let hasLaTeX = false;

  const inlineLatexPattern = /\$(.+?)\$/g;
  const displayLatexPattern = /\$\$(.+?)\$\$/g;

  let processed = text.replace(displayLatexPattern, (match, latex) => {
    hasLaTeX = true;
    try {
      return katex.renderToString(latex.trim(), {
        displayMode: true,
        throwOnError: false,
        strict: false,
      });
    } catch (error) {
      console.error('Display LaTeX error:', error);
      return match;
    }
  });

  processed = processed.replace(inlineLatexPattern, (match, latex) => {
    hasLaTeX = true;
    try {
      return katex.renderToString(latex.trim(), {
        displayMode: false,
        throwOnError: false,
        strict: false,
      });
    } catch (error) {
      console.error('Inline LaTeX error:', error);
      return match;
    }
  });

  return { html: processed, hasLaTeX };
}

export function renderLaTeXSafe(text: string): string {
  try {
    const { html } = processLaTeX(text);
    return html;
  } catch (error) {
    console.error('LaTeX rendering failed:', error);
    return text;
  }
}
