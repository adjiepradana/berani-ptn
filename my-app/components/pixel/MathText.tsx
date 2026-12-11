"use client";

import katex from "katex";
import { useMemo } from "react";

interface MathTextProps {
  text: string;
  className?: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Renders Indonesian reading passages & questions in Plus Jakarta Sans,
 * while converting $$...$$ (display) and $...$ (inline) expressions via KaTeX.
 */
export function MathText({ text, className = "" }: MathTextProps) {
  const html = useMemo(() => {
    if (!text) return "";

    // Split by $$...$$ first, then $...$
    const pattern = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g;
    const parts = text.split(pattern);

    return parts
      .map((part) => {
        if (part.startsWith("$$") && part.endsWith("$$") && part.length > 4) {
          const tex = part.slice(2, -2).trim();
          try {
            return katex.renderToString(tex, {
              displayMode: true,
              throwOnError: false,
            });
          } catch {
            return escapeHtml(part);
          }
        }

        if (part.startsWith("$") && part.endsWith("$") && part.length > 2) {
          const tex = part.slice(1, -1).trim();
          try {
            return katex.renderToString(tex, {
              displayMode: false,
              throwOnError: false,
            });
          } catch {
            return escapeHtml(part);
          }
        }

        return escapeHtml(part).replaceAll("\n", "<br />");
      })
      .join("");
  }, [text]);

  return (
    <span
      className={`font-body leading-relaxed ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
