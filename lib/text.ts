// Plain text helpers shared by server and client code (no React here,
// so route handlers can import this safely).

/** Split plain English text into sentences (keeps the end punctuation). */
export function splitSentences(text: string): string[] {
  const m = text.match(/[^.!?]+[.!?]+["')]?|[^.!?]+$/g);
  return (m ?? [text]).map((s) => s.trim()).filter(Boolean);
}
