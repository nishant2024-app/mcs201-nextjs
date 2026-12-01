"use client";

import React, { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { HomeView } from "@/components/HomeView";
import {
  PwaRegistrar,
  type BeforeInstallPromptEvent,
} from "@/components/PwaRegistrar";
import { QuizView } from "@/components/QuizView";
import { SummaryView } from "@/components/SummaryView";
import {
  getModeLabel,
  SEEN_STORAGE_KEY,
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

const EMPTY_SEEN: number[] = [];
let cachedRaw: string | null = null;
let cachedParsed: number[] = EMPTY_SEEN;
const listeners = new Set<() => void>();

function subscribeSeen(cb: () => void): () => void {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === SEEN_STORAGE_KEY) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function getSeenSnapshot(): number[] {
  try {
    const raw = window.localStorage.getItem(SEEN_STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_SEEN;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw);
    cachedParsed = Array.isArray(parsed)
      ? parsed.filter((n) => typeof n === "number")
      : EMPTY_SEEN;
    return cachedParsed;
  } catch {
    return EMPTY_SEEN;
  }
}

function getServerSeenSnapshot(): number[] {
  return EMPTY_SEEN;
}

function writeSeenToStorage(ids: readonly number[]): void {
  try {
    const raw = JSON.stringify(ids);
    cachedRaw = raw;
    cachedParsed = ids.slice();
    window.localStorage.setItem(SEEN_STORAGE_KEY, raw);
    listeners.forEach((cb) => cb());
  } catch {
    // Ignore storage quota / private-mode errors.
  }
}

export default function QuizTrainer({
  totalInBank,
  unitsMeta,
  initialQuestions,
}: QuizTrainerProps) {
  const [screen, setScreen] = useState<Screen>("home");
  const [mode, setMode] = useState<QuizMode>("test50");
  const [unit, setUnit] = useState<string>("all");
  const [questionCount, setQuestionCount] = useState<number>(50);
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

  const seenIds = useSyncExternalStore(
    subscribeSeen,
    getSeenSnapshot,
    getServerSeenSnapshot
  );

  useEffect(() => {
    if (screen !== "quiz") return;
    const timer = setInterval(() => setElapsed((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, [screen]);

  const markQuestionSeen = useCallback((qId: number) => {
    const prev = getSeenSnapshot();
    if (prev.includes(qId)) return;
    writeSeenToStorage([...prev, qId]);
  }, []);

  const handleResetSeen = useCallback(() => {
    try {
      cachedRaw = null;
      cachedParsed = EMPTY_SEEN;
      window.localStorage.removeItem(SEEN_STORAGE_KEY);
      listeners.forEach((cb) => cb());
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const handleInstall = useCallback(async () => {
    if (!installEvt) return;
    await installEvt.prompt();
    await installEvt.userChoice;
    setInstallEvt(null);
  }, [installEvt]);

  const startSession = useCallback(
    async (nextMode: QuizMode, nextUnit: string, countOverride?: number) => {
      const targetCount = countOverride ?? questionCount;
      setMode(nextMode);
      setUnit(nextUnit);
      setLoading(true);
      setScreen("quiz");
      try {
        const currentSeen = getSeenSnapshot();
        const res = await fetch("/api/questions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({
            mode: nextMode,
            unit: nextUnit,
            count: targetCount,
            excludeIds: currentSeen,
          }),
        });
        const data = (await res.json()) as {
          questions: Question[];
          poolReset?: boolean;
        };
        if (data.poolReset && nextUnit === "all" && nextMode !== "c50" && nextMode !== "py50") {
          handleResetSeen();
        }
        if (data.questions[0]) {
          markQuestionSeen(data.questions[0].id);
        }
        setDeck(data.questions);
        setIdx(0);
        setScore(0);
        setAnswered(0);
        setStreak(0);
        setChosenIdx(null);
        setEliminated([]);
        setLifelinesLeft(Math.max(1, Math.min(10, Math.ceil(data.questions.length / 15))));
        setHintOpen(false);
        setHistory([]);
        setWrong([]);
        setByUnit({});
        setElapsed(0);
      } finally {
        setLoading(false);
      }
    },
    [questionCount, handleResetSeen, markQuestionSeen]
  );

  const current = deck[idx];
  const locked = chosenIdx !== null;

  const selectOption = useCallback(
    (optIdx: number) => {
      if (locked || !current || screen !== "quiz" || eliminated.includes(optIdx)) return;
      markQuestionSeen(current.id);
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
    [locked, current, screen, eliminated, markQuestionSeen]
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
      const nextIdx = idx + 1;
      if (deck[nextIdx]) {
        markQuestionSeen(deck[nextIdx].id);
      }
      setIdx(nextIdx);
      setChosenIdx(null);
      setEliminated([]);
      setHintOpen(false);
    }
  }, [locked, idx, deck, markQuestionSeen]);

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
            seenCount={seenIds.length}
            questionCount={questionCount}
            unitsMeta={unitsMeta}
            dark={dark}
            canInstall={installEvt !== null}
            onChangeCount={setQuestionCount}
            onResetSeen={handleResetSeen}
            onInstall={handleInstall}
            onToggleDark={() => setDark((d) => !d)}
            onStart={startSession}
          />
        )}

        {screen === "quiz" && (
          <QuizView
            modeLabel={getModeLabel(mode, unit, deck.length)}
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
