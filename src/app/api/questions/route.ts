import { NextRequest, NextResponse } from "next/server";
import questionsData from "@/data/questions.json";
import { selectQuestions } from "@/lib/quiz";
import type { Question, QuizMode } from "@/types/quiz";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = (searchParams.get("mode") || "test50") as QuizMode;
  const unitParam = searchParams.get("unit") || "all";

  const all = questionsData as Question[];
  const selected = selectQuestions(all, mode, unitParam);

  return NextResponse.json({
    totalInBank: all.length,
    questions: selected,
  });
}
