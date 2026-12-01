// Ebbinghaus spaced review, as in the original English space:
// first learn today, then review on day 1, 2, 4, 7, 15, 30.
// Correct: advance one step. Wrong: step back (min = today).
export const REVIEW_INTERVALS = [0, 1, 2, 4, 7, 15, 30];

export function nextReviewDate(
  learnedAt: Date,
  step: number,
  correct: boolean
): { step: number; dueAt: Date } {
  const nextStep = correct
    ? Math.min(step + 1, REVIEW_INTERVALS.length - 1)
    : Math.max(step - 1, 0);
  const dueAt = new Date(learnedAt);
  dueAt.setDate(dueAt.getDate() + REVIEW_INTERVALS[nextStep]);
  return { step: nextStep, dueAt };
}

export function dueToday(dueAt: string | Date): boolean {
  const due = new Date(dueAt);
  const now = new Date();
  return due.toDateString() <= now.toDateString();
}
