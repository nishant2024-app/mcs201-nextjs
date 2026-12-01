import React from "react";

interface FormattedTextProps {
  text: string;
  className?: string;
}

/**
 * Renders prose with inline `code` spans and multi-line ```fenced``` blocks
 * without external markdown dependencies.
 */
export function FormattedText({ text, className = "" }: FormattedTextProps) {
  const blocks = text.split(/(```[\s\S]*?```)/g);

  return (
    <span className={className}>
      {blocks.map((block, bIdx) => {
        if (block.startsWith("```") && block.endsWith("```") && block.length >= 6) {
          const inner = block.slice(3, -3).replace(/^[a-zA-Z]+\n/, "");
          return (
            <pre
              key={bIdx}
              className="my-3 overflow-x-auto rounded-xl border border-slate-200 bg-slate-900 p-3.5 text-left font-mono text-xs leading-relaxed text-slate-100 sm:text-sm dark:border-slate-700"
            >
              <code>{inner.trim()}</code>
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
                    className="rounded-md border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[0.86em] font-medium text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300"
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
