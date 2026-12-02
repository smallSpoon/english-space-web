// Dry-run for the new daily kinds (nonfic / bookrec-story /
// bookrec-nonfic), 2026-12-02..09.
// Simulates 8 days of generateDay with no Supabase, no LLM key and no
// audio: loadUsedSets(null) → generateDay → validateGenerated +
// dedupCheckScoped per new-kind item → markUsed (as if published).
// Day 8 must fail honestly (all three 7-item pools exhausted), never
// invent. The booklist is 2 books a day: 1 BL novel (bookrec-story)
// + 1 non-fiction writing book (bookrec-nonfic).
import { generateDay, itemToCandidate, itemTitle, loadUsedSets } from "../lib/daily-gen/generate";
import { validateGenerated } from "../lib/daily-gen/validate";
import { dedupCheckScoped, emptyWordHistory, markUsed } from "../lib/daily-gen/dedup";

async function main() {
  const { usedAll, wordHist } = await loadUsedSets(null);
  const words = emptyWordHistory();
  for (const [k, s] of Object.entries(wordHist)) words[k] = new Set(s);
  const days = ["2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09"];
  for (const date of days) {
    // Snapshot the PRE-DAY sets: generateDay marks the day's picks
    // into the live sets, so the dedup re-check must run against the
    // snapshot (the cron route does the same via a second loadUsedSets).
    const snapAll = { themes: new Set(usedAll.themes), words: new Set(usedAll.words), fingerprints: new Set(usedAll.fingerprints) };
    const snapWords: Record<string, Set<string>> = {};
    for (const [k, s] of Object.entries(words)) snapWords[k] = new Set(s);
    const gen = await generateDay(date, usedAll, words);
    console.log(`\n== ${date} ==`);
    for (const kind of ["nonfic", "bookrec-story", "bookrec-nonfic"] as const) {
      const item: any = gen.items[kind];
      if (!item) {
        console.log(`  ${kind}: NOT GENERATED — failures: ${JSON.stringify(gen.failures.filter((f) => f.startsWith(kind)))}`);
        continue;
      }
      const vErrs = validateGenerated(item);
      const dErr = dedupCheckScoped(itemToCandidate(item), kind, snapAll, snapWords);
      const sentences = kind === "nonfic" ? item.paragraphs.flatMap((p: string) => p.split(/(?<=[.!?])\s+/)) : [item.title];
      console.log(`  ${kind}: "${itemTitle(item)}" level=${item.level} validate=${vErrs.length ? "FAIL " + vErrs.join("; ") : "ok"} dedup=${dErr ?? "ok"} sentences=${sentences.length}`);
      if (kind === "nonfic") {
        console.log(`    subtype=${item.subtype} paragraphs=${item.paragraphs.length} fullZh=${item.fullZh.length} words=${item.words.length} grammar=${item.grammar.length} concepts=${item.concepts.length} quiz=${item.quiz.length} source=${item.sourceName} / ${item.sourceDate}`);
      } else {
        console.log(`    author=${item.author} publisher=${item.publisher} year=${item.year} cat=${item.cat} rights=${item.rights} links=${(item.links ?? []).map((l: any) => l.url).join(" | ")} source=${item.sourceName} / ${item.sourceDate}`);
      }
    }
    // Simulate publication: mark every generated item used, then next day.
    for (const kind of Object.keys(gen.items) as (keyof typeof gen.items)[]) {
      const item = gen.items[kind];
      if (item) markUsed(itemToCandidate(item), usedAll);
    }
    if (gen.failures.length) console.log(`  other failures: ${JSON.stringify(gen.failures)}`);
  }
}

main().catch((e) => {
  console.error("DRY-RUN ERROR", e);
  process.exit(1);
});
