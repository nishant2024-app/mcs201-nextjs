import React from "react";

interface FormattedTextProps {
  text: string;
  className?: string;
}

/**
 * Renders prose with inline `code` spans and multi-line ```fenced``` blocks
 * with Android-safe wrapping and horizontal code scrolling.
 */
export function FormattedText({ text, className = "" }: FormattedTextProps) {
  const blocks = text.split(/(```[\s\S]*?```)/g);

  return (
    <span className={`min-w-0 break-words ${className}`}>
      {blocks.map((block, bIdx) => {
        if (block.startsWith("```") && block.endsWith("```") && block.length >= 6) {
          const inner = block.slice(3, -3).replace(/^[a-zA-Z]+\n/, "");
          return (
            <pre
              key={bIdx}
              className="my-2.5 max-w-full overflow-x-auto rounded-xl border border-slate-200 bg-slate-900 p-3 text-left font-mono text-xs leading-relaxed text-slate-100 sm:text-sm dark:border-slate-700"
            >
              <code className="whitespace-pre">{inner.trim()}</code>
            </pre>
          );
        }

        const inlineParts = block.split(/(`[^`]+`)/g);
        return (
          <React.Fragment key={bIdx}>
            {inlineParts.map((part, iIdx) => {
              if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
                return (
                  <code
                    key={iIdx}
                    className="break-words rounded-md border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[0.85em] font-medium text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300"
                  >
                    {part.slice(1, -1)}
                  </code>
                );
              }
              return <React.Fragment key={iIdx}>{part}</React.Fragment>;
            })}
          </React.Fragment>
        );
      })}
    </span>
  );
}
