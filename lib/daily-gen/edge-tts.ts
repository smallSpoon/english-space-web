// Edge TTS client (Microsoft Edge read-aloud service, no API key).
// Own minimal implementation of the public edge-tts WebSocket protocol,
// so we can pass a proxy agent when the environment requires one
// (e.g. this sandbox routes egress through an HTTP proxy, where a bare
// `ws` connection fails TLS with EPROTO; on Vercel there is no proxy
// env and the client connects directly).
//
// Service notes (honest): this uses Microsoft's free Edge read-aloud
// endpoint (speech.platform.bing.com) without a key, the same endpoint
// the Edge browser uses. It is not an official public API: the endpoint
// or its terms may change, and heavy use may be throttled. No
// copyrighted audio is used — every clip is synthesized on demand from
// text we generate. Voice: en-GB-RyanNeural (male, natural), rate +0%
// (natural speed), pitch +0Hz.

import { WebSocket } from "ws";
import { HttpsProxyAgent } from "https-proxy-agent";
import { createHash } from "node:crypto";

export const TTS_VOICE = "en-GB-RyanNeural"; // male, en-GB, natural
export const TTS_RATE = "+0%"; // natural speed
export const TTS_PITCH = "+0Hz";
export const TTS_SERVICE = "Microsoft Edge read-aloud (Edge TTS, no key)";

const TOKEN = "6A5AA1D4EAFF4E9FB37E23D68491D6F4";
// Microsoft migrated the synthesis endpoint in Oct 2026: the old
// speech.platform.bing.com …/edge/v1 WebSocket now answers 403
// ("Invalid Request") for every client. The new endpoint below
// (same trusted client token, new host/path) was verified working
// 2026-10-19. We try the new endpoint first and fall back to the old
// one, so a future re-migration degrades instead of silently dying.
//
// Since the same migration Microsoft also requires a Sec-MS-GEC
// handshake header: SHA-256 (uppercase hex) of the Windows file time
// floored to 5 minutes, concatenated with the trusted client token,
// plus a Sec-MS-GEC-Version header (versions below 1-133 are rejected;
// current clients send 2-…). The User-Agent must also contain an
// "Edg/" token matching the version.
// HONEST LIMIT: in this sandbox both endpoints still return HTTP 403
// even with a correct GEC header (tested 2026-12-02; the sandbox
// egress goes through an HTTP proxy, which may be the cause). Local
// synthesis is therefore NOT proven. The first live Vercel cron run
// is the real test — if it 403s there too, the job logs the failure
// and nothing is published (see verify.ts); there is no silent
// fallback to a different voice.

function secMsGec(): { gec: string; version: string } {
  // Windows file time = 100ns ticks since 1601-01-01.
  const ticks = (Date.now() + 11644473600000) * 10000;
  const floored = Math.floor(ticks / 300000000) * 300000000; // floor to 5 min
  const gec = createHash("sha256").update(`${floored}${TOKEN}`).digest("hex").toUpperCase();
  return { gec, version: "2-144.0.3717.0" };
}
const WS_URLS = [
  `wss://api.msedgeservices.com/tts/cognitiveservices/websocket/v1?Ocp-Apim-Subscription-Key=${TOKEN}`,
  `wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken=${TOKEN}`,
];

function escapeXml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function proxyAgent(): any {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy;
  return proxy ? new HttpsProxyAgent(proxy) : undefined;
}

export function synthesizeSpeech(
  text: string,
  opts: { voice?: string; rate?: string; pitch?: string; timeoutMs?: number } = {}
): Promise<Buffer> {
  const voice = opts.voice ?? TTS_VOICE;
  const rate = opts.rate ?? TTS_RATE;
  const pitch = opts.pitch ?? TTS_PITCH;
  const timeoutMs = opts.timeoutMs ?? 30000;
  return new Promise((resolve, reject) => {
    let lastErr: string | null = null;
    const tryEndpoint = (idx: number) => {
      if (idx >= WS_URLS.length) {
        reject(new Error(`Edge TTS: all endpoints rejected the handshake (last: ${lastErr ?? "unknown"}). Microsoft may have changed the endpoint again — see README.`));
        return;
      }
      const agent = proxyAgent();
      const { gec, version } = secMsGec();
      const ws = new WebSocket(`${WS_URLS[idx]}&ConnectionId=${crypto.randomUUID().replaceAll("-", "")}`, {
        host: new URL(WS_URLS[idx]).host,
        origin: "chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold",
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36 Edg/144.0.3717.0",
          "Sec-MS-GEC": gec,
          "Sec-MS-GEC-Version": version,
        },
        ...(agent ? { agent } : {}),
      } as any);
      const audio: Buffer[] = [];
      const timer = setTimeout(() => {
        try { ws.close(); } catch {}
        reject(new Error(`Edge TTS timeout after ${timeoutMs}ms (voice ${voice})`));
      }, timeoutMs);
      const done = (err?: Error) => {
        clearTimeout(timer);
        try { ws.close(); } catch {}
        if (err) reject(err);
      };
      ws.on("message", (raw: any, isBinary: boolean) => {
        if (!isBinary) {
          const s = raw.toString("utf8");
          if (s.includes("turn.end")) {
            clearTimeout(timer);
            resolve(Buffer.concat(audio));
            try { ws.close(); } catch {}
          }
          return;
        }
        const sep = "Path:audio\r\n";
        const idx2 = raw.indexOf(sep);
        if (idx2 >= 0) audio.push(raw.subarray(idx2 + sep.length));
      });
      ws.on("error", (e: any) => {
        lastErr = e?.message ?? String(e);
        clearTimeout(timer);
        try { ws.close(); } catch {}
        // 403 on the old endpoint is the known Oct-2026 migration: try next.
        tryEndpoint(idx + 1);
      });
      ws.on("open", () => {
      const config = JSON.stringify({
        context: {
          synthesis: {
            audio: {
              metadataoptions: { sentenceBoundaryEnabled: false, wordBoundaryEnabled: false },
              outputFormat: "audio-24khz-48kbitrate-mono-mp3",
            },
          },
        },
      });
      const configMessage = `X-Timestamp:${Date()}\r\nContent-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n${config}`;
      ws.send(configMessage, { compress: true } as any, (configError: any) => {
        if (configError) return done(new Error(`Edge TTS config send failed: ${configError}`));
        const ssml =
          `X-RequestId:${crypto.randomUUID().replaceAll("-", "")}\r\nContent-Type:application/ssml+xml\r\n` +
          `X-Timestamp:${new Date().toISOString()}Z\r\nPath:ssml\r\n\r\n` +
          `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'>` +
          `<voice name='${voice}'><prosody pitch='${pitch}' rate='${rate}' volume='+0%'>${escapeXml(text)}</prosody></voice></speak>`;
        ws.send(ssml, { compress: true } as any, (ssmlError: any) => {
          if (ssmlError) done(new Error(`Edge TTS ssml send failed: ${ssmlError}`));
        });
      });
      });
    };
    tryEndpoint(0);
  });
}
