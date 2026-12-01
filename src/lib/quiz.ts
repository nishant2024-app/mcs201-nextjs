import type { Question, QuizMode } from "@/types/quiz";

export const OPTION_LABELS = ["A", "B", "C", "D"] as const;
export const SEEN_STORAGE_KEY = "mcs201_seen_ids_v1";

export interface WrongAnswer {
  question: Question;
  chosenIdx: number;
}

export type UnitStatsMap = Record<number, { right: number; total: number }>;

export function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function shuffleQuestions<T>(items: readonly T[]): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function selectQuestions(
  all: readonly Question[],
  mode: QuizMode,
  unitParam: string,
  excludeIds?: ReadonlySet<number>,
  requestedCount?: number
): { questions: Question[]; poolReset: boolean; poolTotal: number; unseenBefore: number } {
  let pool: readonly Question[] = all;

  if (unitParam !== "all") {
    const unitNum = Number(unitParam);
    if (!Number.isNaN(unitNum)) {
      pool = all.filter((q) => q.unit === unitNum);
    }
  } else if (mode === "c50") {
    pool = all.filter((q) => q.unit >= 1 && q.unit <= 8);
  } else if (mode === "py50") {
    pool = all.filter((q) => q.unit >= 9 && q.unit <= 16);
  }

  let poolReset = false;
  let candidates = excludeIds?.size
    ? pool.filter((q) => !excludeIds.has(q.id))
    : pool;

  const unseenBefore = candidates.length;
  if (candidates.length === 0) {
    candidates = pool;
    poolReset = true;
  }

  const shuffled = shuffleQuestions(candidates);
  const targetCount =
    requestedCount && requestedCount > 0
      ? requestedCount
      : mode === "marathon" || unitParam !== "all"
        ? shuffled.length
        : 50;

  return {
    questions: shuffled.slice(0, Math.min(targetCount, shuffled.length)),
    poolReset,
    poolTotal: pool.length,
    unseenBefore,
  };
}

export function getModeLabel(mode: QuizMode, unit: string, count: number): string {
  if (unit !== "all") return `Unit ${unit} (${count} Qs)`;
  switch (mode) {
    case "test50":
      return `Random Test (${count} Qs)`;
    case "c50":
      return `C Programming (${count} Qs)`;
    case "py50":
      return `Python (${count} Qs)`;
    case "marathon":
      return `Marathon (${count} Qs)`;
  }
}
