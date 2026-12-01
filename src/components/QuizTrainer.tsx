"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { Question, QuizMode, UnitMeta } from "@/types/quiz";

const LABELS = ["A", "B", "C", "D"] as const;

interface QuizTrainerProps {
  totalInBank: number;
  unitsMeta: UnitMeta[];
  initialQuestions: Question[];
}

interface WrongItem {
  question: Question;
  chosenIdx: number;
}

type Screen = "home" | "quiz" | "summary";

function renderFormattedText(text: string): React.ReactNode {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      return (
        <code
          key={idx}
          className="rounded-md border border-violet-200 bg-violet-50 px-1.5 py-0.5 font-mono text-[0.88em] text-violet-900 dark:border-violet-800 dark:bg-violet-950/70 dark:text-violet-200"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function formatTime(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function QuizTrainer({
  totalInBank,
  unitsMeta,
  initialQuestions,
}: QuizTrainerProps) {
  // Pure in-memory state — zero persistence (no localStorage, sessionStorage, or cookies).
  const [screen, setScreen] = useState<Screen>("home");
  const [mode, setMode] = useState<QuizMode>("test50");
  const [unit, setUnit] = useState<string>("all");
  const [deck, setDeck] = useState<Question[]>(initialQuestions);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [streak, setStreak] = useState(0);
  const [chosenIdx, setChosenIdx] = useState<number | null>(null);
  const [wrong, setWrong] = useState<WrongItem[]>([]);
  const [byUnit, setByUnit] = useState<Record<number, { right: number; total: number }>>({});
  const [loading, setLoading] = useState(false);
  const [dark, setDark] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [showReview, setShowReview] = useState(false);

  useEffect(() => {
    if (screen !== "quiz") return;
    const id = setInterval(() => setElapsed((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [screen]);

  const startSession = useCallback(async (nextMode: QuizMode, nextUnit: string) => {
    setMode(nextMode);
    setUnit(nextUnit);
    setLoading(true);
    setScreen("quiz");
    try {
      const res = await fetch(`/api/questions?mode=${nextMode}&unit=${nextUnit}`, {
        cache: "no-store",
      });
      const data = (await res.json()) as { questions: Question[] };
      setDeck(data.questions);
      setIdx(0);
      setScore(0);
      setAnswered(0);
      setStreak(0);
      setChosenIdx(null);
      setWrong([]);
      setByUnit({});
      setElapsed(0);
      setShowReview(false);
    } finally {
      setLoading(false);
    }
  }, []);

  const current = deck[idx];
  const locked = chosenIdx !== null;

  const selectOption = useCallback(
    (optIdx: number) => {
      if (locked || !current || screen !== "quiz") return;
      setChosenIdx(optIdx);
      setAnswered((a) => a + 1);

      const isCorrect = optIdx === current.ans;
      setByUnit((prev) => {
        const cur = prev[current.unit] || { right: 0, total: 0 };
        return {
          ...prev,
          [current.unit]: {
            right: cur.right + (isCorrect ? 1 : 0),
            total: cur.total + 1,
          },
        };
      });

      if (isCorrect) {
        setScore((s) => s + 1);
        setStreak((st) => st + 1);
      } else {
        setStreak(0);
        setWrong((w) => [...w, { question: current, chosenIdx: optIdx }]);
      }
    },
    [locked, current, screen]
  );

  const goNext = useCallback(() => {
    if (!locked) return;
    if (idx + 1 >= deck.length) {
      setScreen("summary");
    } else {
      setIdx((i) => i + 1);
      setChosenIdx(null);
    }
  }, [locked, idx, deck.length]);

  const skipQuestion = useCallback(() => {
    if (locked || screen !== "quiz") return;
    if (idx + 1 >= deck.length) {
      setScreen("summary");
    } else {
      setIdx((i) => i + 1);
    }
  }, [locked, screen, idx, deck.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen !== "quiz" || loading || !current) return;
      const k = e.key.toLowerCase();
      const map: Record<string, number> = {
        "1": 0,
        "2": 1,
        "3": 2,
        "4": 3,
        a: 0,
        b: 1,
        c: 2,
        d: 3,
      };
      if (k in map && !locked) {
        selectOption(map[k]);
      } else if ((e.key === "Enter" || e.key === "ArrowRight") && locked) {
        goNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [screen, loading, current, locked, selectOption, goNext]);

  const total = deck.length || 1;
  const wrongCount = answered - score;
  const completionPct = Math.round((answered / total) * 100);
  const accuracyPct = answered ? Math.round((score / answered) * 100) : 0;
  const finalPct = Math.round((score / total) * 100);

  // SVG progress ring geometry
  const ringR = 26;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC - (completionPct / 100) * ringC;

  return (
    <div className={dark ? "dark" : ""}>
      <div className="min-h-screen bg-violet-50/70 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
        {/* HOME / LOBBY SCREEN */}
        {screen === "home" && (
          <div className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 p-7 text-white shadow-xl sm:p-10">
              <div className="pointer-events-none absolute -top-12 -right-12 h-52 w-52 rounded-full bg-white/10 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-fuchsia-400/20 blur-2xl" />

              <div className="relative flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold tracking-wide backdrop-blur">
                  IGNOU MCA / PGDCA &bull; MCS-201
                </span>
                <button
                  type="button"
                  onClick={() => setDark((d) => !d)}
                  className="cursor-pointer rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold backdrop-blur hover:bg-white/25"
                >
                  {dark ? "Light Mode" : "Dark Mode"}
                </button>
              </div>

              <h1 className="relative mt-5 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Master C &amp; Python in 3–5 Hours
              </h1>
              <p className="relative mt-2 max-w-2xl text-sm text-violet-100 sm:text-base">
                Practice with <strong>{totalInBank}</strong> unique, exam-focused MCQs across all
                16 units. Instant answer reveal + concise explanations. Zero progress stored.
              </p>

              <div className="relative mt-6 flex flex-wrap gap-2.5 text-xs font-semibold">
                <span className="rounded-full bg-amber-400/90 px-3 py-1 text-slate-950">
                  50-Mark Exam Tests
                </span>
                <span className="rounded-full bg-white/20 px-3 py-1">
                  {totalInBank} Unique Questions
                </span>
                <span className="rounded-full bg-white/20 px-3 py-1">
                  Instant Answer &amp; Explanation
                </span>
              </div>
            </div>

            {/* Mode Cards */}
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => startSession("test50", "all")}
                className="group cursor-pointer rounded-2xl border border-violet-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-violet-500 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-violet-100 px-3 py-0.5 text-xs font-bold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                    Recommended
                  </span>
                  <span className="text-sm font-bold text-violet-600 group-hover:translate-x-1 transition">
                    Start &rarr;
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-bold">50-Mark Random Test</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  50 shuffled questions across all 16 units (C + Python). Ideal for exam simulation.
                </p>
              </button>

              <button
                type="button"
                onClick={() => startSession("c50", "all")}
                className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-500 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-blue-100 px-3 py-0.5 text-xs font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                    Block 1 &amp; 2
                  </span>
                  <span className="text-sm font-bold text-blue-600 group-hover:translate-x-1 transition">
                    Start &rarr;
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-bold">C Programming (50 Marks)</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  50 random questions from Units 1–8: pointers, structs, strings, files, loops.
                </p>
              </button>

              <button
                type="button"
                onClick={() => startSession("py50", "all")}
                className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-500 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    Block 3 &amp; 4
                  </span>
                  <span className="text-sm font-bold text-emerald-600 group-hover:translate-x-1 transition">
                    Start &rarr;
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-bold">Python Programming (50 Marks)</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  50 random questions from Units 9–16: OOP, coroutines, generators, MySQL, pandas.
                </p>
              </button>

              <button
                type="button"
                onClick={() => startSession("marathon", "all")}
                className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-amber-500 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-amber-100 px-3 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    Deep Study
                  </span>
                  <span className="text-sm font-bold text-amber-600 group-hover:translate-x-1 transition">
                    Start &rarr;
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-bold">Full {totalInBank}-MCQ Marathon</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  All {totalInBank} questions shuffled for a complete 3–5 hour syllabus sweep.
                </p>
              </button>
            </div>

            {/* Unit-Wise Quick Practice */}
            <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-sm font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                Or Practice Any Specific Unit (100+ Qs Each)
              </h3>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {unitsMeta.map((m) => (
                  <button
                    key={m.unit}
                    type="button"
                    onClick={() => startSession("marathon", String(m.unit))}
                    className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs font-semibold transition hover:border-violet-500 hover:bg-violet-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-violet-500"
                  >
                    <div className="text-sm font-bold text-violet-700 dark:text-violet-300">
                      Unit {m.unit}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">{m.count} Questions</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* QUIZ SCREEN */}
        {screen === "quiz" && (
          <div className="mx-auto max-w-3xl pb-14">
            {/* Curved Gradient Hero Header */}
            <div className="relative overflow-hidden rounded-b-[2rem] bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 px-5 pt-5 pb-20 text-white shadow-lg sm:px-8">
              <div className="pointer-events-none absolute -top-10 -right-10 h-40 w-40 rounded-full bg-white/10 blur-xl" />
              <div className="relative flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setScreen("home")}
                  className="cursor-pointer rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold backdrop-blur hover:bg-white/25"
                >
                  &larr; Home
                </button>

                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
                    {formatTime(elapsed)}
                  </span>
                  <span className="rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-slate-950">
                    Streak {streak}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDark((d) => !d)}
                    className="cursor-pointer rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur hover:bg-white/25"
                  >
                    {dark ? "Light" : "Dark"}
                  </button>
                </div>
              </div>
            </div>

            {/* Overlapping Question Card */}
            <div className="relative -mt-14 px-4 sm:px-6">
              {loading || !current ? (
                <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-lg dark:border-slate-800 dark:bg-slate-900">
                  Shuffling fresh questions...
                </div>
              ) : (
                <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xl sm:p-7 dark:border-slate-800 dark:bg-slate-900">
                  {/* Overlapping Score Ring + Left/Right Counters */}
                  <div className="relative -mt-12 mb-3 flex items-end justify-between">
                    <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                      <span>{String(score).padStart(2, "0")}</span>
                      <span className="h-2 w-6 rounded-full bg-emerald-500" />
                    </div>

                    <div className="relative grid h-16 w-16 place-items-center rounded-full bg-white shadow-md dark:bg-slate-900">
                      <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64">
                        <circle
                          cx="32"
                          cy="32"
                          r={ringR}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="5"
                          className="text-slate-200 dark:text-slate-800"
                        />
                        <circle
                          cx="32"
                          cy="32"
                          r={ringR}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="5"
                          strokeDasharray={ringC}
                          strokeDashoffset={ringOffset}
                          strokeLinecap="round"
                          className="text-violet-600 transition-all duration-300 dark:text-violet-400"
                        />
                      </svg>
                      <span className="absolute text-sm font-extrabold text-violet-700 dark:text-violet-300">
                        {score}pt
                      </span>
                    </div>

                    <div className="flex items-center gap-2 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                      <span className="h-2 w-6 rounded-full bg-rose-500" />
                      <span>{String(wrongCount).padStart(2, "0")}</span>
                    </div>
                  </div>

                  <div className="mb-3 flex flex-wrap items-center justify-center gap-2 text-center">
                    <span className="text-xs font-bold tracking-wide text-violet-600 dark:text-violet-400">
                      Question {idx + 1} / {total}
                    </span>
                    <span className="text-slate-300 dark:text-slate-700">&bull;</span>
                    <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-bold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                      Unit {current.unit}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {current.topic}
                    </span>
                  </div>

                  <h2 className="mb-5 whitespace-pre-wrap text-center text-lg font-semibold leading-relaxed sm:text-xl">
                    {renderFormattedText(current.q)}
                  </h2>

                  {/* Tactile Option Rows */}
                  <div className="grid gap-3" role="radiogroup" aria-label="Answer Options">
                    {current.options.map((opt, i) => {
                      const isCorrectOpt = i === current.ans;
                      const isChosen = i === chosenIdx;
                      let rowCls =
                        "border-slate-200 bg-white hover:border-violet-500 hover:bg-violet-50/40 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-violet-500 dark:hover:bg-slate-800/70";
                      let badgeCls =
                        "border-slate-300 text-slate-400 dark:border-slate-600";

                      if (locked) {
                        if (isCorrectOpt) {
                          rowCls =
                            "border-emerald-500 bg-emerald-50/90 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-100";
                          badgeCls = "border-emerald-600 bg-emerald-600 text-white";
                        } else if (isChosen) {
                          rowCls =
                            "border-rose-500 bg-rose-50/90 text-rose-950 dark:border-rose-500 dark:bg-rose-950/50 dark:text-rose-100";
                          badgeCls = "border-rose-600 bg-rose-600 text-white";
                        } else {
                          rowCls =
                            "border-slate-200 bg-white opacity-55 dark:border-slate-800 dark:bg-slate-900";
                        }
                      }

                      return (
                        <button
                          key={i}
                          type="button"
                          disabled={locked}
                          onClick={() => selectOption(i)}
                          className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3.5 text-left text-base transition-all disabled:cursor-default ${rowCls}`}
                        >
                          <div className="flex items-start gap-3">
                            <span className="mt-0.5 text-xs font-extrabold text-slate-400">
                              {LABELS[i]}
                            </span>
                            <span className="font-medium">{renderFormattedText(opt)}</span>
                          </div>
                          <span
                            className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 text-xs font-bold ${badgeCls}`}
                          >
                            {locked && isCorrectOpt ? "✓" : locked && isChosen ? "✕" : ""}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Instant Explanation */}
                  {locked && (
                    <div
                      className={`mt-4 rounded-2xl border p-4 text-sm ${
                        chosenIdx === current.ans
                          ? "border-emerald-400 bg-emerald-50 text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-100"
                          : "border-rose-400 bg-rose-50 text-rose-950 dark:border-rose-700 dark:bg-rose-950/50 dark:text-rose-100"
                      }`}
                    >
                      <div className="mb-1 font-bold">
                        {chosenIdx === current.ans
                          ? `Correct! (+1 mark) — ${LABELS[current.ans]}`
                          : `Correct Answer: ${LABELS[current.ans]} (${current.options[current.ans]})`}
                      </div>
                      <p className="leading-relaxed opacity-95">
                        {renderFormattedText(current.exp)}
                      </p>
                    </div>
                  )}

                  {/* Bottom Actions */}
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setScreen("summary")}
                      className="cursor-pointer rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      Finish &amp; Score
                    </button>

                    <div className="flex items-center gap-2">
                      {!locked && (
                        <button
                          type="button"
                          onClick={skipQuestion}
                          className="cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                          Skip
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={!locked}
                        onClick={goNext}
                        className="cursor-pointer rounded-2xl bg-slate-900 px-6 py-2.5 text-sm font-bold text-white shadow transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-35 dark:bg-violet-600 dark:hover:bg-violet-500"
                      >
                        {idx + 1 >= total ? "See Results →" : "Next →"}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <p className="mt-4 text-center text-xs text-slate-400">
                Keys: <code>1–4</code> or <code>A–D</code> to answer &bull; <code>Enter</code> for
                Next &bull; Accuracy: {accuracyPct}%
              </p>
            </div>
          </div>
        )}

        {/* SUMMARY SCREEN */}
        {screen === "summary" && (
          <div className="mx-auto max-w-3xl pb-14">
            <div className="relative overflow-hidden rounded-b-[2rem] bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 px-6 pt-6 pb-20 text-center text-white shadow-lg">
              <div className="flex justify-between">
                <button
                  type="button"
                  onClick={() => setScreen("home")}
                  className="cursor-pointer rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold backdrop-blur hover:bg-white/25"
                >
                  &larr; Home
                </button>
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                  Time: {formatTime(elapsed)}
                </span>
              </div>

              <div className="mx-auto mt-4 grid h-36 w-36 place-items-center rounded-full bg-white/15 p-3 backdrop-blur">
                <div className="grid h-full w-full place-items-center rounded-full bg-white text-violet-700 shadow-inner">
                  <div>
                    <div className="text-xs font-semibold text-slate-500">Your Score</div>
                    <div className="text-3xl font-extrabold">{score}pt</div>
                    <div className="text-xs font-bold text-violet-500">
                      {score} / {total} ({finalPct}%)
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="relative -mt-12 px-4 sm:px-6">
              {/* 2x2 Stats Card */}
              <div className="grid grid-cols-2 gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-xl sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <div className="text-xs font-semibold text-violet-600">Completion</div>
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

              {/* Action Buttons */}
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => startSession(mode, unit)}
                  className="cursor-pointer rounded-2xl bg-violet-600 px-5 py-3 text-sm font-bold text-white shadow hover:bg-violet-700"
                >
                  Play Again (New Random Set)
                </button>
                <button
                  type="button"
                  onClick={() => setShowReview((r) => !r)}
                  className="cursor-pointer rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900"
                >
                  {showReview ? "Hide" : "Review"} Wrong ({wrong.length})
                </button>
                <button
                  type="button"
                  onClick={() => setScreen("home")}
                  className="cursor-pointer rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900"
                >
                  Change Mode / Unit
                </button>
              </div>

              {/* Unit Breakdown */}
              {Object.keys(byUnit).length > 0 && (
                <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {Object.keys(byUnit)
                    .sort((a, b) => Number(a) - Number(b))
                    .map((u) => {
                      const d = byUnit[Number(u)];
                      return (
                        <div
                          key={u}
                          className="rounded-2xl border border-slate-200 bg-white p-3 text-sm shadow-sm dark:border-slate-800 dark:bg-slate-900"
                        >
                          <div className="font-bold text-violet-700 dark:text-violet-300">
                            Unit {u}
                          </div>
                          <div className="text-slate-600 dark:text-slate-300">
                            {d.right} / {d.total} correct
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}

              {/* Wrong Answers Review */}
              {showReview && (
                <div className="mt-6 space-y-3">
                  {wrong.length === 0 ? (
                    <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-center text-sm font-semibold text-emerald-900">
                      Zero mistakes in this session!
                    </div>
                  ) : (
                    wrong.map(({ question, chosenIdx: cIdx }, i) => (
                      <div
                        key={i}
                        className="rounded-2xl border border-rose-200 bg-white p-4 text-sm shadow-sm dark:border-rose-900 dark:bg-slate-900"
                      >
                        <div className="mb-1 font-semibold">
                          [Unit {question.unit}] {renderFormattedText(question.q)}
                        </div>
                        <div className="text-slate-600 dark:text-slate-300">
                          Your choice: <strong>{LABELS[cIdx]}</strong> (
                          {renderFormattedText(question.options[cIdx])}) &bull; Correct:{" "}
                          <strong className="text-emerald-600 dark:text-emerald-400">
                            {LABELS[question.ans]}
                          </strong>{" "}
                          ({renderFormattedText(question.options[question.ans])})
                        </div>
                        <p className="mt-1 italic text-slate-500 dark:text-slate-400">
                          {renderFormattedText(question.exp)}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
