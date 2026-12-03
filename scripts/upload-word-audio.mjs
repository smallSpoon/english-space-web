// Upload word human-recording MP3s to Supabase Storage (public `audio` bucket).
//
// Usage:
//   SUPABASE_SERVICE_ROLE_KEY=... NEXT_PUBLIC_SUPABASE_URL=... node scripts/upload-word-audio.mjs
//   # or put both vars in ~/workspace/english-space-web/.env.local and run:
//   node scripts/upload-word-audio.mjs --env-file .env.local
//
// What it does:
// - Reads MP3s from ~/workspace/word-audio-work/mp3/<slug>.mp3 (NOT from the
//   git repo — the audio files are deliberately not committed; they live in
//   Supabase Storage, the site only ships the manifest lib/content/word-audio.ts).
// - Uploads each to bucket `audio` at key `words/<slug>.mp3`
//   (contentType audio/mpeg, upsert:false — an existing object is skipped,
//   never overwritten, so re-runs are safe).
// - Verifies each upload by HEAD-ing its public URL.
// - Prints a per-file result + a summary (uploaded / skipped / failed).
//
// Credentials: needs NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
// (server-only env vars, never in code). The anon key CANNOT upload (the
// bucket's storage policies only allow the service role to write). If the
// vars are missing the script fails loudly and says exactly what's missing —
// it never guesses a password. Get the service role key from the Supabase
// Dashboard (Project Settings -> API -> service_role) or `vercel env pull`.
// The public URL pattern is fixed:
//   https://<project-ref>.supabase.co/storage/v1/object/public/audio/words/<slug>.mp3
// which is what lib/content/word-audio.ts already points at.
import { createClient } from "@supabase/supabase-js";
import { readdir, readFile, stat } from "node:fs/promises";
import { join, basename } from "node:path";
import { existsSync } from "node:fs";

const BUCKET = "audio";
const PREFIX = "words/";
const MP3_DIR = "/home/hatch/workspace/word-audio-work/mp3";

function loadEnvFile(path) {
  if (!existsSync(path)) return;
  const text = require("node:fs").readFileSync(path, "utf8");
  for (const line of text.split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    const v = m[2].replace(/^["']|["']$/g, "");
    if (!process.env[m[1]]) process.env[m[1]] = v;
  }
}

const args = process.argv.slice(2);
const envIdx = args.indexOf("--env-file");
if (envIdx >= 0 && args[envIdx + 1]) loadEnvFile(args[envIdx + 1]);

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const missing = [];
if (!url) missing.push("NEXT_PUBLIC_SUPABASE_URL");
if (!key) missing.push("SUPABASE_SERVICE_ROLE_KEY");
if (missing.length > 0) {
  console.error("缺少 Supabase 凭证，无法上传：");
  for (const m of missing) console.error(`  - ${m}`);
  console.error("取得方法：Supabase Dashboard -> Project Settings -> API -> service_role key；");
  console.error("或在 Vercel 项目里 `vercel env pull` 生成 .env.local，再用 --env-file .env.local 运行。");
  console.error("不要把 key 写进代码或聊天记录。");
  process.exit(2);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });

async function objectExists(objectKey) {
  const dir = objectKey.slice(0, objectKey.lastIndexOf("/"));
  const name = objectKey.slice(objectKey.lastIndexOf("/") + 1);
  const { data, error } = await supabase.storage.from(BUCKET).list(dir, { search: name });
  if (error) return false;
  return (data ?? []).some((o) => o.name === name);
}

async function headOk(publicUrl) {
  try {
    const r = await fetch(publicUrl, { method: "HEAD" });
    return r.ok;
  } catch {
    return false;
  }
}

const files = (await readdir(MP3_DIR)).filter((f) => f.endsWith(".mp3")).sort();
if (files.length === 0) {
  console.error(`在 ${MP3_DIR} 里没有找到 MP3 文件。先等音频抓取完成（见 word-audio-work/word-audio-report.md）。`);
  process.exit(2);
}
console.log(`待上传：${files.length} 个 MP3 -> bucket \`${BUCKET}\` / ${PREFIX}*.mp3`);
let uploaded = 0, skipped = 0, failed = 0;
const failures = [];
for (const f of files) {
  const slug = basename(f, ".mp3");
  const objectKey = PREFIX + f;
  const buf = await readFile(join(MP3_DIR, f));
  if (await objectExists(objectKey)) {
    skipped++;
    continue;
  }
  const { error } = await supabase.storage.from(BUCKET).upload(objectKey, buf, {
    contentType: "audio/mpeg",
    upsert: false,
  });
  if (error) {
    // 另一轮可能刚好建了它——再查一次，存在就当跳过。
    if (await objectExists(objectKey)) { skipped++; continue; }
    failed++;
    failures.push(`${f}: ${error.message}`);
    console.error(`FAIL ${f}: ${error.message}`);
    continue;
  }
  const publicUrl = supabase.storage.from(BUCKET).getPublicUrl(objectKey).data.publicUrl;
  const ok = await headOk(publicUrl);
  if (!ok) {
    failed++;
    failures.push(`${f}: 上传后 HEAD 公开地址失败 (${publicUrl})`);
    console.error(`FAIL ${f}: upload ok but public URL HEAD failed`);
    continue;
  }
  uploaded++;
  if (uploaded % 50 === 0) console.log(`  …已上传 ${uploaded}`);
}
console.log(`\n完成：上传 ${uploaded} 个，跳过已存在 ${skipped} 个，失败 ${failed} 个（共 ${files.length} 个）。`);
if (failures.length > 0) {
  console.log("失败清单：");
  for (const f of failures) console.log("  - " + f);
  process.exit(1);
}
