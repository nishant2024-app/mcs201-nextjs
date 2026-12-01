import React from "react";
import type { QuizMode, UnitMeta } from "@/types/quiz";

const UNIT_TITLES: Record<number, string> = {
  1: "Programming Fundamentals",
  2: "Data Types & Operators",
  3: "Decision & Loops",
  4: "Arrays & Strings",
  5: "Functions & Recursion",
  6: "Structures & Unions",
  7: "Pointers",
  8: "C File Handling",
  9: "Intro to Python",
  10: "Python Data Structures",
  11: "Functions & Files (Py)",
  12: "Modules & Packages",
  13: "Python Classes (OOP)",
  14: "Exception Handling",
  15: "Coroutines & Generators",
  16: "Data Access & SQL",
};

const PRESET_COUNTS = [10, 20, 30, 50, 100] as const;

interface HomeViewProps {
  totalInBank: number;
  seenCount: number;
  questionCount: number;
  unitsMeta: UnitMeta[];
  dark: boolean;
  canInstall: boolean;
  onChangeCount: (count: number) => void;
  onResetSeen: () => void;
  onInstall: () => void;
  onToggleDark: () => void;
  onStart: (mode: QuizMode, unit: string, countOverride?: number) => void;
}

export function HomeView({
  totalInBank,
  seenCount,
  questionCount,
  unitsMeta,
  dark,
  canInstall,
  onChangeCount,
  onResetSeen,
  onInstall,
  onToggleDark,
  onStart,
}: HomeViewProps) {
  const unseenCount = Math.max(0, totalInBank - seenCount);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
      {/* Top Utility Bar */}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-600 text-xs font-extrabold tracking-tight text-white shadow-sm">
            201
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight">MCS-201 Trainer</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {unseenCount.toLocaleString()} / {totalInBank.toLocaleString()} unseen &bull; No-repeat
              PWA
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {seenCount > 0 && (
            <button
              type="button"
              onClick={onResetSeen}
              className="cursor-pointer rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
            >
              Reset Seen ({seenCount})
            </button>
          )}
          {canInstall && (
            <button
              type="button"
              onClick={onInstall}
              className="cursor-pointer rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
            >
              Install App
            </button>
          )}
          <button
            type="button"
            onClick={onToggleDark}
            className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {dark ? "Light Theme" : "Dark Theme"}
          </button>
        </div>
      </header>

      {/* Primary Hero Card */}
      <section className="overflow-hidden rounded-3xl border border-indigo-500/20 bg-indigo-600 p-6 text-white shadow-lg sm:p-9 dark:bg-indigo-700">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="max-w-xl">
            <p className="text-xs font-semibold tracking-wider text-indigo-200 uppercase">
              IGNOU MCA / PGDCA &bull; C &amp; Python
            </p>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Custom Exam Practice
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-indigo-100">
              Choose how many questions you want to take. Seen questions are saved in{" "}
              <strong>localStorage</strong> so they never repeat until you reset.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onStart("test50", "all")}
            className="shrink-0 cursor-pointer rounded-2xl bg-white px-6 py-3.5 text-sm font-bold text-indigo-700 shadow-md transition hover:bg-indigo-50 active:scale-[0.99]"
          >
            Start {questionCount}-Q Test &rarr;
          </button>
        </div>

        {/* Question Count Picker */}
        <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-white/15 pt-5">
          <span className="mr-1 text-xs font-semibold text-indigo-100">
            Questions per test:
          </span>
          {PRESET_COUNTS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => onChangeCount(preset)}
              className={`cursor-pointer rounded-xl px-3 py-1 text-xs font-bold transition ${
                questionCount === preset
                  ? "bg-white text-indigo-700 shadow-xs"
                  : "bg-white/15 text-white hover:bg-white/25"
              }`}
            >
              {preset}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onChangeCount(totalInBank)}
            className={`cursor-pointer rounded-xl px-3 py-1 text-xs font-bold transition ${
              questionCount === totalInBank
                ? "bg-white text-indigo-700 shadow-xs"
                : "bg-white/15 text-white hover:bg-white/25"
            }`}
          >
            All ({totalInBank})
          </button>

          <label className="ml-auto flex items-center gap-1.5 text-xs text-indigo-100">
            <span>Custom:</span>
            <input
              type="number"
              min={1}
              max={totalInBank}
              value={questionCount}
              onChange={(e) => {
                const v = Math.max(1, Math.min(totalInBank, Number(e.target.value) || 1));
                onChangeCount(v);
              }}
              className="w-16 rounded-lg border border-white/25 bg-white/15 px-2 py-1 text-center font-mono text-xs font-bold text-white outline-none focus:bg-white/25"
            />
          </label>
        </div>
      </section>

      {/* Focused Study Modes */}
      <section className="mt-6 grid gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => onStart("c50", "all")}
          className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-indigo-400 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500"
        >
          <div className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
            Blocks 1 &amp; 2
          </div>
          <div className="mt-1 font-bold">C Programming ({questionCount} Qs)</div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Pointers, structs, strings, loops, files
          </p>
        </button>

        <button
          type="button"
          onClick={() => onStart("py50", "all")}
          className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-indigo-400 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500"
        >
          <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
            Blocks 3 &amp; 4
          </div>
          <div className="mt-1 font-bold">Python ({questionCount} Qs)</div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            OOP, coroutines, generators, MySQL, pandas
          </p>
        </button>

        <button
          type="button"
          onClick={() => onStart("marathon", "all", totalInBank)}
          className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-indigo-400 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500"
        >
          <div className="text-xs font-bold text-amber-600 dark:text-amber-400">
            3–5 Hour Sweep
          </div>
          <div className="mt-1 font-bold">All Unseen ({unseenCount || totalInBank})</div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Every remaining unseen question in one session
          </p>
        </button>
      </section>

      {/* Unit-Wise Grid */}
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">
            Practice by Unit
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Draws up to {questionCount} unseen Qs per unit
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {unitsMeta.map((m) => (
            <button
              key={m.unit}
              type="button"
              onClick={() => onStart("marathon", String(m.unit), questionCount)}
              className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left transition hover:border-indigo-500 hover:bg-indigo-50/50 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:border-indigo-500 dark:hover:bg-indigo-950/30"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  Unit {m.unit}
                </span>
                <span className="text-[11px] text-slate-400">{m.count}</span>
              </div>
              <div className="mt-0.5 truncate text-xs font-medium text-slate-700 dark:text-slate-200">
                {UNIT_TITLES[m.unit] || `Unit ${m.unit}`}
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
