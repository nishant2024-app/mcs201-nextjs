import type { Question, QuizMode } from "@/types/quiz";

export const OPTION_LABELS = ["A", "B", "C", "D"] as const;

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
  unitParam: string
): Question[] {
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

  const shuffled = shuffleQuestions(pool);
  const limit =
    mode === "marathon" || unitParam !== "all"
      ? shuffled.length
      : Math.min(50, shuffled.length);

  return shuffled.slice(0, limit);
}

export function getModeLabel(mode: QuizMode, unit: string): string {
  if (unit !== "all") return `Unit ${unit} Practice`;
  switch (mode) {
    case "test50":
      return "50-Mark Exam Test";
    case "c50":
      return "C Programming (50 Marks)";
    case "py50":
      return "Python Programming (50 Marks)";
    case "marathon":
      return "Full Syllabus Marathon";
  }
}
