import { useEffect, useRef } from 'react';

interface MathTextProps {
  text: string;
  className?: string;
}

function processText(text: string): string {
  if (!text) return '';

  let result = text;

  // ─── 1. Jika sudah ada $...$ , trust the author ───
  if (result.includes('$')) return result;

  // ─── 2. Unicode superscript → LaTeX ───
  const supMap: Record<string, string> = {
    '⁰':'0','¹':'1','²':'2','³':'3','⁴':'4',
    '⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9',
    'ⁿ':'n','ⁱ':'i',
  };
  result = result.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿⁱ]+/g, (match) => {
    const converted = match.split('').map(c => supMap[c] || c).join('');
    return `^{${converted}}`;
  });

  // ─── 3. Unicode subscript → LaTeX ───
  const subMap: Record<string, string> = {
    '₀':'0','₁':'1','₂':'2','₃':'3','₄':'4',
    '₅':'5','₆':'6','₇':'7','₈':'8','₉':'9',
    'ₐ':'a','ₑ':'e','ₒ':'o','ₙ':'n','ₓ':'x',
  };
  result = result.replace(/[₀₁₂₃₄₅₆₇₈₉ₐₑₒₙₓ]+/g, (match) => {
    const converted = match.split('').map(c => subMap[c] || c).join('');
    return `_{${converted}}`;
  });

  // ─── 4. Wrap variable+sup/sub sebagai math ───
  // Contoh: a^{1}, S_{7}, x^{2}
  result = result.replace(
    /([a-zA-ZΑ-ωα-ω]+)\^(\{[^}]+\}|[0-9a-zA-Z]+)/g,
    '$$$1^$2$'
  );
  result = result.replace(
    /([a-zA-ZΑ-ωα-ω]+)_(\{[^}]+\}|[0-9a-zA-Z]+)/g,
    '$$$1_$2$'
  );

  // ─── 5. Square root ───
  // √(expr) atau √expr
  result = result.replace(/√\(([^)]+)\)/g, '$\\sqrt{$1}$');
  result = result.replace(/√([0-9a-zA-Z]+)/g, '$\\sqrt{$1}$');

  // ─── 6. Fractions ───
  // n/2, a/b dalam konteks math (huruf atau angka / angka)
  result = result.replace(
    /\b([a-zA-Z0-9]+)\/([a-zA-Z0-9]+)\b/g,
    '$\\frac{$1}{$2}$'
  );

  // ─── 7. Sigma / Sum ───
  result = result.replace(/Σ/g, '$\\sum$');
  result = result.replace(/∑/g, '$\\sum$');

  // ─── 8. Greek letters ───
  const greekMap: Record<string, string> = {
    'α':'\\alpha', 'β':'\\beta', 'γ':'\\gamma', 'δ':'\\delta',
    'ε':'\\epsilon', 'θ':'\\theta', 'λ':'\\lambda', 'μ':'\\mu',
    'π':'\\pi', 'σ':'\\sigma', 'τ':'\\tau', 'φ':'\\phi',
    'ω':'\\omega', 'Δ':'\\Delta', 'Σ':'\\Sigma', 'Ω':'\\Omega',
  };
  result = result.replace(
    /[αβγδεθλμπστφωΔΩ]/g,
    (match) => greekMap[match] ? `$${greekMap[match]}$` : match
  );

  // ─── 9. Operators ───
  result = result.replace(/×/g, '$\\times$');
  result = result.replace(/÷/g, '$\\div$');
  result = result.replace(/≤/g, '$\\leq$');
  result = result.replace(/≥/g, '$\\geq$');
  result = result.replace(/≠/g, '$\\neq$');
  result = result.replace(/±/g, '$\\pm$');
  result = result.replace(/∞/g, '$\\infty$');
  result = result.replace(/∈/g, '$\\in$');
  result = result.replace(/∉/g, '$\\notin$');
  result = result.replace(/⊂/g, '$\\subset$');
  result = result.replace(/∪/g, '$\\cup$');
  result = result.replace(/∩/g, '$\\cap$');
  result = result.replace(/∅/g, '$\\emptyset$');

  // ─── 10. x̄ (x-bar / mean) ───
  result = result.replace(/x̄/g, '$\\bar{x}$');
  result = result.replace(/ȳ/g, '$\\bar{y}$');

  // ─── 11. f'(x), f''(x) ───
  result = result.replace(/f''\(([^)]+)\)/g, "$$f''($1)$");
  result = result.replace(/f'\(([^)]+)\)/g, "$$f'($1)$");

  // ─── 12. Merge $...$$...$ yang bersebelahan ───
  result = result.replace(/\$\s*\$\$/g, '$');
  result = result.replace(/\$\$\s*\$/g, '$');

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
          if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
            const math = part.slice(1, -1).trim();
            try {
              html += katex.default.renderToString(math, {
                throwOnError: false,
                displayMode: false,
                strict: false,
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