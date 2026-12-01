import questionsData from "@/data/questions.json";
import QuizTrainer from "@/components/QuizTrainer";
import type { Question, UnitMeta } from "@/types/quiz";

export default function HomePage() {
  const all = questionsData as Question[];
  const unitMap = new Map<number, number>();
  for (const q of all) {
    unitMap.set(q.unit, (unitMap.get(q.unit) || 0) + 1);
  }
  const unitsMeta: UnitMeta[] = Array.from(unitMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([unit, count]) => ({ unit, count }));

  return (
    <QuizTrainer
      totalInBank={all.length}
      unitsMeta={unitsMeta}
      initialQuestions={all.slice(0, 50)}
    />
  );
}
