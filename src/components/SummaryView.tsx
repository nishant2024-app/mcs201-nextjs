import React, { useState } from "react";
import { FormattedText } from "@/components/FormattedText";
import {
  formatDuration,
  OPTION_LABELS,
  type UnitStatsMap,
  type WrongAnswer,
} from "@/lib/quiz";

interface SummaryViewProps {
  score: number;
  answered: number;
  total: number;
  elapsed: number;
  byUnit: UnitStatsMap;
  wrong: WrongAnswer[];
  onPlayAgain: () => void;
  onHome: () => void;
}

export function SummaryView({
  score,
  answered,
  total,
  elapsed,
  byUnit,
  wrong,
  onPlayAgain,
  onHome,
}: SummaryViewProps) {
  const [showReview, setShowReview] = useState(wrong.length > 0);
  const wrongCount = answered - score;
  const completionPct = total ? Math.round((answered / total) * 100) : 0;
  const finalPct = total ? Math.round((score / total) * 100) : 0;

  return (
    <div className="mx-auto max-w-3xl pb-14">
      {/* Header with Score Ring */}
      <div className="rounded-b-3xl bg-indigo-600 px-6 pt-5 pb-16 text-center text-white shadow-md dark:bg-indigo-700">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onHome}
            className="cursor-pointer rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/25"
          >
            &larr; Home
          </button>
          <span className="rounded-xl bg-white/15 px-3 py-1 font-mono text-xs font-semibold">
            {formatDuration(elapsed)}
          </span>
        </div>

        <div className="mx-auto mt-4 grid h-32 w-32 place-items-center rounded-full bg-white/15 p-2.5">
          <div className="grid h-full w-full place-items-center rounded-full bg-white text-indigo-700 shadow-inner">
            <div>
              <div className="text-[11px] font-semibold text-slate-500">Your Score</div>
              <div className="text-3xl font-extrabold leading-tight">{score}pt</div>
              <div className="text-xs font-bold text-indigo-500">{finalPct}%</div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative -mt-10 px-4 sm:px-6">
        {/* 2x2 Summary Card */}
        <div className="grid grid-cols-2 gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-lg sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="text-xs font-semibold text-indigo-600">Completion</div>
            <div className="text-xl font-extrabold">{completionPct}%</div>
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Total Qs</div>
            <div className="text-xl font-extrabold">{total}</div>
          </div>
          <div>
            <div className="text-xs font-semibold text-emerald-600">Correct</div>
            <div className="text-xl font-extrabold text-emerald-600">{score}</div>
          </div>
          <div>
            <div className="text-xs font-semibold text-rose-600">Wrong</div>
            <div className="text-xl font-extrabold text-rose-600">{wrongCount}</div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onPlayAgain}
            className="cursor-pointer rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700"
          >
            New Random Test
          </button>
          <button
            type="button"
            onClick={() => setShowReview((r) => !r)}
            className="cursor-pointer rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
          >
            {showReview ? "Hide" : "Show"} Wrong ({wrong.length})
          </button>
          <button
            type="button"
            onClick={onHome}
            className="cursor-pointer rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
          >
            Change Mode
          </button>
        </div>

        {/* Unit Breakdown */}
        {Object.keys(byUnit).length > 0 && (
          <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {Object.keys(byUnit)
              .sort((a, b) => Number(a) - Number(b))
              .map((u) => {
                const d = byUnit[Number(u)];
                const pct = d.total ? Math.round((d.right / d.total) * 100) : 0;
                return (
                  <div
                    key={u}
                    className="rounded-2xl border border-slate-200 bg-white p-3 text-xs shadow-xs dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span className="text-indigo-600 dark:text-indigo-400">Unit {u}</span>
                      <span className="text-slate-500">{pct}%</span>
                    </div>
                    <div className="mt-1 text-slate-600 dark:text-slate-300">
                      {d.right} / {d.total} correct
                    </div>
                  </div>
                );
              })}
          </div>
        )}

        {/* Missed Questions Review */}
        {showReview && (
          <div className="mt-6 space-y-3">
            {wrong.length === 0 ? (
              <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-center text-sm font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                Zero mistakes in this session!
              </div>
            ) : (
              wrong.map(({ question, chosenIdx }, i) => (
                  <div
                    key={i}
                    className="overflow-hidden rounded-2xl border border-rose-200 bg-white p-3.5 text-sm shadow-xs sm:p-4 dark:border-rose-900 dark:bg-slate-900"
                  >
                    <div className="mb-1.5 min-w-0 break-words font-semibold">
                      <span className="mr-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                        [Unit {question.unit}]
                      </span>
                      <FormattedText text={question.q} />
                    </div>
                    <div className="min-w-0 break-words text-xs text-slate-600 dark:text-slate-300">
                      Your choice: <strong>{OPTION_LABELS[chosenIdx]}</strong> (
                      <FormattedText text={question.options[chosenIdx]} />) &bull; Correct:{" "}
                      <strong className="text-emerald-600 dark:text-emerald-400">
                        {OPTION_LABELS[question.ans]}
                      </strong>{" "}
                      (<FormattedText text={question.options[question.ans]} />)
                    </div>
                    <p className="mt-1.5 min-w-0 break-words text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      <FormattedText text={question.exp} />
                    </p>
                  </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
