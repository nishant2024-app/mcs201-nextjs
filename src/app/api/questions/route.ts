import { NextRequest, NextResponse } from "next/server";
import questionsData from "@/data/questions.json";
import { selectQuestions } from "@/lib/quiz";
import type { Question, QuizMode } from "@/types/quiz";

const NO_CACHE_HEADERS = { "Cache-Control": "no-store, max-age=0" };

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = (searchParams.get("mode") || "test50") as QuizMode;
  const unitParam = searchParams.get("unit") || "all";
  const countParam = Number(searchParams.get("count"));

  const all = questionsData as Question[];
  const { questions, poolReset } = selectQuestions(
    all,
    mode,
    unitParam,
    undefined,
    Number.isFinite(countParam) && countParam > 0 ? countParam : undefined
  );

  return NextResponse.json(
    { totalInBank: all.length, questions, poolReset },
    { headers: NO_CACHE_HEADERS }
  );
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    mode?: QuizMode;
    unit?: string;
    count?: number;
    excludeIds?: number[];
  };

  const mode = body.mode || "test50";
  const unitParam = body.unit || "all";
  const count = typeof body.count === "number" && body.count > 0 ? body.count : undefined;
  const excludeSet = new Set<number>(Array.isArray(body.excludeIds) ? body.excludeIds : []);

  const all = questionsData as Question[];
  const { questions, poolReset } = selectQuestions(all, mode, unitParam, excludeSet, count);

  return NextResponse.json(
    { totalInBank: all.length, questions, poolReset },
    { headers: NO_CACHE_HEADERS }
  );
}
