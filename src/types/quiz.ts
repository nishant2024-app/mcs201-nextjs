export interface Question {
  id: number;
  unit: number;
  topic: string;
  q: string;
  options: [string, string, string, string];
  ans: 0 | 1 | 2 | 3;
  exp: string;
}

export type QuizMode = "test50" | "c50" | "py50" | "marathon";

export interface UnitMeta {
  unit: number;
  count: number;
}
