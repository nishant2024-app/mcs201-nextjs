import { NextRequest, NextResponse } from "next/server";
import questionsData from "@/data/questions.json";
import type { Question, QuizMode } from "@/types/quiz";

function shuffle<T>(arr: T[]): T[] {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = (searchParams.get("mode") || "test50") as QuizMode;
  const unitParam = searchParams.get("unit") || "all";

  const all = questionsData as Question[];
  let pool = all;

  if (unitParam !== "all") {
    const u = Number(unitParam);
    if (!Number.isNaN(u)) {
      pool = all.filter((q) => q.unit === u);
    }
  } else if (mode === "c50") {
    pool = all.filter((q) => q.unit >= 1 && q.unit <= 8);
  } else if (mode === "py50") {
    pool = all.filter((q) => q.unit >= 9 && q.unit <= 16);
  }

  const shuffled = shuffle(pool);
  const limit =
    mode === "marathon" || unitParam !== "all"
      ? shuffled.length
      : Math.min(50, shuffled.length);

  return NextResponse.json({
    totalInBank: all.length,
    questions: shuffled.slice(0, limit),
  });
}
