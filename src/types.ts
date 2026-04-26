export interface QuestionResult {
  questionNumber: number;
  studentAnswer: string | null;
  correctAnswer: string;
  isCorrect: boolean;
}

export interface GradingResult {
  testCode: string;
  totalQuestions: number;
  correctCount: number;
  totalScore: number;
  results: QuestionResult[];
}

export type AnswerKey = Record<string, Record<number, string>>;
