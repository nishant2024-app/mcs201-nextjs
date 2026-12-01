"use client";

import React, { useCallback, useEffect, useState } from "react";
import { HomeView } from "@/components/HomeView";
import {
  PwaRegistrar,
  type BeforeInstallPromptEvent,
} from "@/components/PwaRegistrar";
import { QuizView } from "@/components/QuizView";
import { SummaryView } from "@/components/SummaryView";
import {
  getModeLabel,
  type UnitStatsMap,
  type WrongAnswer,
} from "@/lib/quiz";
import type { Question, QuizMode, UnitMeta } from "@/types/quiz";

interface QuizTrainerProps {
  totalInBank: number;
  unitsMeta: UnitMeta[];
  initialQuestions: Question[];
}

type Screen = "home" | "quiz" | "summary";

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
  const [eliminated, setEliminated] = useState<number[]>([]);
  const [lifelinesLeft, setLifelinesLeft] = useState(3);
  const [hintOpen, setHintOpen] = useState(false);
  const [history, setHistory] = useState<("ok" | "bad")[]>([]);
  const [wrong, setWrong] = useState<WrongAnswer[]>([]);
  const [byUnit, setByUnit] = useState<UnitStatsMap>({});
  const [loading, setLoading] = useState(false);
  const [dark, setDark] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [installEvt, setInstallEvt] = useState<BeforeInstallPromptEvent | null>(null);
  const seenIdsRef = React.useRef<Set<number>>(new Set());

  useEffect(() => {
    if (screen !== "quiz") return;
    const timer = setInterval(() => setElapsed((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, [screen]);

  const handleInstall = useCallback(async () => {
    if (!installEvt) return;
    await installEvt.prompt();
    await installEvt.userChoice;
    setInstallEvt(null);
  }, [installEvt]);

  const startSession = useCallback(async (nextMode: QuizMode, nextUnit: string) => {
    setMode(nextMode);
    setUnit(nextUnit);
    setLoading(true);
    setScreen("quiz");
    try {
      const res = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          mode: nextMode,
          unit: nextUnit,
          excludeIds: Array.from(seenIdsRef.current),
        }),
      });
      const data = (await res.json()) as {
        questions: Question[];
        poolReset?: boolean;
      };
      if (data.poolReset) {
        seenIdsRef.current.clear();
      }
      for (const q of data.questions) {
        seenIdsRef.current.add(q.id);
      }
      setDeck(data.questions);
      setIdx(0);
      setScore(0);
      setAnswered(0);
      setStreak(0);
      setChosenIdx(null);
      setEliminated([]);
      setLifelinesLeft(nextMode === "marathon" ? 10 : 3);
      setHintOpen(false);
      setHistory([]);
      setWrong([]);
      setByUnit({});
      setElapsed(0);
    } finally {
      setLoading(false);
    }
  }, []);

  const current = deck[idx];
  const locked = chosenIdx !== null;

  const selectOption = useCallback(
    (optIdx: number) => {
      if (locked || !current || screen !== "quiz" || eliminated.includes(optIdx)) return;
      setChosenIdx(optIdx);
      setAnswered((a) => a + 1);

      const isCorrect = optIdx === current.ans;
      setHistory((h) => [...h, isCorrect ? "ok" : "bad"]);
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
    [locked, current, screen, eliminated]
  );

  const useFiftyFifty = useCallback(() => {
    if (locked || !current || lifelinesLeft <= 0 || eliminated.length > 0) return;
    const wrongIndices = [0, 1, 2, 3].filter((i) => i !== current.ans);
    for (let i = wrongIndices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [wrongIndices[i], wrongIndices[j]] = [wrongIndices[j], wrongIndices[i]];
    }
    setEliminated(wrongIndices.slice(0, 2));
    setLifelinesLeft((l) => l - 1);
  }, [locked, current, lifelinesLeft, eliminated.length]);

  const goNext = useCallback(() => {
    if (!locked) return;
    if (idx + 1 >= deck.length) {
      setScreen("summary");
    } else {
      setIdx((i) => i + 1);
      setChosenIdx(null);
      setEliminated([]);
      setHintOpen(false);
    }
  }, [locked, idx, deck.length]);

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
      } else if (k === "h" && !locked) {
        setHintOpen((v) => !v);
      } else if ((e.key === "Enter" || e.key === "ArrowRight") && locked) {
        goNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [screen, loading, current, locked, selectOption, goNext]);

  return (
    <div className={dark ? "dark" : ""}>
      <PwaRegistrar onInstallAvailable={setInstallEvt} />
      <div className="min-h-screen bg-slate-100 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
        {screen === "home" && (
          <HomeView
            totalInBank={totalInBank}
            unitsMeta={unitsMeta}
            dark={dark}
            canInstall={installEvt !== null}
            onInstall={handleInstall}
            onToggleDark={() => setDark((d) => !d)}
            onStart={startSession}
          />
        )}

        {screen === "quiz" && (
          <QuizView
            modeLabel={getModeLabel(mode, unit)}
            current={current}
            idx={idx}
            total={deck.length}
            score={score}
            answered={answered}
            streak={streak}
            elapsed={elapsed}
            chosenIdx={chosenIdx}
            eliminated={eliminated}
            lifelinesLeft={lifelinesLeft}
            hintOpen={hintOpen}
            history={history}
            loading={loading}
            dark={dark}
            onToggleDark={() => setDark((d) => !d)}
            onHome={() => setScreen("home")}
            onSelect={selectOption}
            onUseFiftyFifty={useFiftyFifty}
            onToggleHint={() => setHintOpen((v) => !v)}
            onNext={goNext}
            onFinish={() => setScreen("summary")}
          />
        )}

        {screen === "summary" && (
          <SummaryView
            score={score}
            answered={answered}
            total={deck.length}
            elapsed={elapsed}
            byUnit={byUnit}
            wrong={wrong}
            onPlayAgain={() => startSession(mode, unit)}
            onHome={() => setScreen("home")}
          />
        )}
      </div>
    </div>
  );
}
