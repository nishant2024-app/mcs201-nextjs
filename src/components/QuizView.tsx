import React from "react";
import { FormattedText } from "@/components/FormattedText";
import { formatDuration, OPTION_LABELS } from "@/lib/quiz";
import type { Question } from "@/types/quiz";

interface QuizViewProps {
  modeLabel: string;
  current: Question | undefined;
  idx: number;
  total: number;
  score: number;
  answered: number;
  streak: number;
  elapsed: number;
  chosenIdx: number | null;
  eliminated: number[];
  lifelinesLeft: number;
  hintOpen: boolean;
  history: ("ok" | "bad")[];
  loading: boolean;
  dark: boolean;
  onToggleDark: () => void;
  onHome: () => void;
  onSelect: (optIdx: number) => void;
  onUseFiftyFifty: () => void;
  onToggleHint: () => void;
  onNext: () => void;
  onFinish: () => void;
}

export function QuizView({
  modeLabel,
  current,
  idx,
  total,
  score,
  answered,
  streak,
  elapsed,
  chosenIdx,
  eliminated,
  lifelinesLeft,
  hintOpen,
  history,
  loading,
  dark,
  onToggleDark,
  onHome,
  onSelect,
  onUseFiftyFifty,
  onToggleHint,
  onNext,
  onFinish,
}: QuizViewProps) {
  const locked = chosenIdx !== null;
  const wrongCount = answered - score;
  const completionPct = total ? Math.round((answered / total) * 100) : 0;

  const ringR = 24;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC - (completionPct / 100) * ringC;

  const streakMilestone =
    streak >= 10
      ? `${streak}x Unstoppable`
      : streak >= 5
        ? `${streak}x On Fire`
        : streak >= 3
          ? `${streak}x Combo`
          : null;

  return (
    <div className="mx-auto max-w-3xl pb-12">
      {/* Header with extra bottom padding so overlapping ring never collides on Android */}
      <div className="rounded-b-3xl bg-indigo-600 px-3.5 pt-3.5 pb-16 text-white shadow-md sm:px-7 sm:pt-4 sm:pb-20 dark:bg-indigo-700">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onHome}
            className="touch-manipulation cursor-pointer rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold transition hover:bg-white/25"
          >
            &larr; Exit
          </button>

          <span className="max-w-[140px] truncate text-center text-xs font-semibold text-indigo-100 sm:max-w-xs sm:text-sm">
            {modeLabel}
          </span>

          <div className="flex items-center gap-1.5">
            <span className="rounded-xl bg-white/15 px-2.5 py-1 font-mono text-xs font-semibold">
              {formatDuration(elapsed)}
            </span>
            {streakMilestone && (
              <span className="hidden rounded-xl bg-amber-400 px-2.5 py-1 text-xs font-extrabold text-slate-950 sm:inline-block">
                {streakMilestone}
              </span>
            )}
            <button
              type="button"
              onClick={onToggleDark}
              className="touch-manipulation cursor-pointer rounded-xl bg-white/15 px-2.5 py-1 text-xs font-semibold transition hover:bg-white/25"
            >
              {dark ? "Light" : "Dark"}
            </button>
          </div>
        </div>

        {streakMilestone && (
          <div className="mt-2 flex justify-center sm:hidden">
            <span className="rounded-full bg-amber-400 px-3 py-0.5 text-[11px] font-extrabold text-slate-950">
              {streakMilestone}
            </span>
          </div>
        )}
      </div>

      {/* Overlapping Elevated Card */}
      <div className="relative -mt-10 px-3 sm:-mt-12 sm:px-6">
        {loading || !current ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 shadow-lg dark:border-slate-800 dark:bg-slate-900">
            Preparing randomized questions...
          </div>
        ) : (
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-lg sm:p-7 dark:border-slate-800 dark:bg-slate-900">
            {/* Score Ring + Correct/Wrong Counters (clean spacing on 320px+ Android) */}
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300">
                <span>{String(score).padStart(2, "0")}</span>
                <span className="text-[11px] font-medium">Correct</span>
              </div>

              <div className="relative grid h-14 w-14 shrink-0 place-items-center rounded-full border border-slate-100 bg-white shadow-sm sm:h-16 sm:w-16 dark:border-slate-800 dark:bg-slate-900">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 64 64">
                  <circle
                    cx="32"
                    cy="32"
                    r={ringR}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4.5"
                    className="text-slate-200 dark:text-slate-800"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r={ringR}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4.5"
                    strokeDasharray={ringC}
                    strokeDashoffset={ringOffset}
                    strokeLinecap="round"
                    className="text-indigo-600 transition-all duration-300 dark:text-indigo-400"
                  />
                </svg>
                <span className="absolute text-[11px] font-extrabold text-indigo-700 sm:text-xs dark:text-indigo-300">
                  {score}/{total}
                </span>
              </div>

              <div className="flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 dark:border-rose-900 dark:bg-rose-950/70 dark:text-rose-300">
                <span className="text-[11px] font-medium">Wrong</span>
                <span>{String(wrongCount).padStart(2, "0")}</span>
              </div>
            </div>

            {/* Momentum Dot Strip (for tests <= 50) */}
            {total <= 50 && (
              <div className="mb-3 flex flex-wrap justify-center gap-1">
                {Array.from({ length: total }).map((_, dotIdx) => {
                  const status = history[dotIdx];
                  let cls = "bg-slate-200 dark:bg-slate-800";
                  if (status === "ok") cls = "bg-emerald-500";
                  else if (status === "bad") cls = "bg-rose-500";
                  else if (dotIdx === idx) cls = "bg-indigo-600 ring-2 ring-indigo-300";
                  return <span key={dotIdx} className={`h-1.5 w-2 rounded-full ${cls}`} />;
                })}
              </div>
            )}

            {/* Progress Meta */}
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-1.5 border-b border-slate-100 pb-2.5 text-xs dark:border-slate-800">
              <span className="font-bold text-indigo-600 dark:text-indigo-400">
                Question {idx + 1} of {total}
              </span>
              <span className="truncate font-medium text-slate-500 dark:text-slate-400">
                Unit {current.unit} &bull; {current.topic}
              </span>
            </div>

            {/* Question Text */}
            <h2 className="mb-4 min-w-0 break-words text-[15px] font-semibold leading-relaxed text-slate-900 sm:text-lg dark:text-slate-100">
              <FormattedText text={current.q} />
            </h2>

            {/* Optional Concept Hint */}
            {hintOpen && !locked && (
              <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                <strong>Concept Nudge:</strong> Focus on <em>Unit {current.unit}</em> ({current.topic}).
              </div>
            )}

            {/* Option Rows — 48px+ Android tap targets, safe wrapping */}
            <div className="grid gap-2.5" role="radiogroup" aria-label="Answer Options">
              {current.options.map((opt, i) => {
                const isEliminated = eliminated.includes(i);
                const isCorrectOpt = i === current.ans;
                const isChosen = i === chosenIdx;

                let rowStyle =
                  "border-slate-200 bg-white hover:border-indigo-500 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-indigo-500 dark:hover:bg-slate-800";
                let circleStyle = "border-slate-300 dark:border-slate-600";

                if (isEliminated && !locked) {
                  rowStyle =
                    "border-slate-200 bg-slate-50 opacity-35 line-through dark:border-slate-800 dark:bg-slate-900";
                } else if (locked) {
                  if (isCorrectOpt) {
                    rowStyle =
                      "border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-100";
                    circleStyle = "border-emerald-600 bg-emerald-600 text-white";
                  } else if (isChosen) {
                    rowStyle =
                      "border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-500 dark:bg-rose-950/50 dark:text-rose-100";
                    circleStyle = "border-rose-600 bg-rose-600 text-white";
                  } else {
                    rowStyle =
                      "border-slate-200 bg-white opacity-55 dark:border-slate-800 dark:bg-slate-900";
                  }
                }

                return (
                  <button
                    key={i}
                    type="button"
                    disabled={locked || isEliminated}
                    onClick={() => onSelect(i)}
                    className={`touch-manipulation flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left text-sm transition sm:px-4 sm:py-3 sm:text-base disabled:cursor-default ${rowStyle}`}
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-2.5">
                      <span className="mt-0.5 shrink-0 font-mono text-xs font-bold text-slate-400">
                        {OPTION_LABELS[i]}
                      </span>
                      <span className="min-w-0 flex-1 break-words font-medium">
                        <FormattedText text={opt} />
                      </span>
                    </div>
                    <span
                      className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[11px] font-bold ${circleStyle}`}
                    >
                      {locked && isCorrectOpt ? "✓" : locked && isChosen ? "✕" : ""}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Instant Answer Explanation */}
            {locked && (
              <div
                className={`mt-4 rounded-2xl border p-3.5 text-xs sm:p-4 sm:text-sm ${
                  chosenIdx === current.ans
                    ? "border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100"
                    : "border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-100"
                }`}
              >
                <div className="mb-1 break-words font-bold">
                  {chosenIdx === current.ans
                    ? `Correct (+1 mark) — Option ${OPTION_LABELS[current.ans]}`
                    : `Correct Answer: ${OPTION_LABELS[current.ans]} — ${current.options[current.ans]}`}
                </div>
                <p className="break-words leading-relaxed opacity-90">
                  <FormattedText text={current.exp} />
                </p>
              </div>
            )}

            {/* Footer Controls */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={onFinish}
                  className="touch-manipulation cursor-pointer rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  Finish
                </button>
                {!locked && (
                  <>
                    <button
                      type="button"
                      disabled={lifelinesLeft <= 0 || eliminated.length > 0}
                      onClick={onUseFiftyFifty}
                      className="touch-manipulation cursor-pointer rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300"
                    >
                      50:50 ({lifelinesLeft})
                    </button>
                    <button
                      type="button"
                      onClick={onToggleHint}
                      className="touch-manipulation cursor-pointer rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                    >
                      {hintOpen ? "Hide Hint" : "Hint"}
                    </button>
                  </>
                )}
              </div>

              <button
                type="button"
                disabled={!locked}
                onClick={onNext}
                className="touch-manipulation ml-auto cursor-pointer rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-35 dark:bg-indigo-600 dark:hover:bg-indigo-500"
              >
                {idx + 1 >= total ? "View Results →" : "Next →"}
              </button>
            </div>
          </div>
        )}

        <p className="mt-4 hidden text-center text-xs text-slate-400 sm:block">
          Keys: <code>1–4</code> or <code>A–D</code> to answer &bull; <code>H</code> for Hint &bull;{" "}
          <code>Enter</code> for Next
        </p>
      </div>
    </div>
  );
}
