import { WebSocket } from "ws";
import { HttpsProxyAgent } from "https-proxy-agent";
import crypto from "node:crypto";
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const agent = new HttpsProxyAgent(proxy);
const TOKEN = "6A5AA1D4EAFF4E9FB37E23D68491D6F4";
function gec() {
  const ticks = Math.floor((Date.now() / 1000 + 11644473600) * 1e7);
  const floored = ticks - (ticks % (5 * 60 * 1e7));
  return crypto.createHash("sha256").update(`${floored}${TOKEN}`).digest("hex").toUpperCase();
}
const GEC = gec();
const VERSION = "2-144.0.3717.0";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36 Edg/144.0.3717.0";
async function attempt(name, url) {
  return new Promise((resolve) => {
    const ws = new WebSocket(url, { agent, host: new URL(url).host, origin: "chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold", headers: { "User-Agent": UA } });
    const t = setTimeout(() => { try { ws.terminate(); } catch {} resolve(name + ": TIMEOUT"); }, 45000);
    ws.on("open", () => { clearTimeout(t); ws.close(); resolve(name + ": OPEN OK"); });
    ws.on("error", (e) => { clearTimeout(t); resolve(name + ": ERR " + e.message); });
    ws.on("unexpected-response", (_q, res) => { clearTimeout(t); resolve(name + ": HTTP " + res.statusCode); });
  });
}
const cid = crypto.randomUUID().replaceAll("-", "");
console.log("GEC:", GEC.slice(0, 16) + "...");
console.log(await attempt("NEW+GEC", `wss://api.msedgeservices.com/tts/cognitiveservices/websocket/v1?Ocp-Apim-Subscription-Key=${TOKEN}&ConnectionId=${cid}&Sec-MS-GEC=${GEC}&Sec-MS-GEC-Version=${VERSION}`));
console.log(await attempt("OLD+GEC", `wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken=${TOKEN}&ConnectionId=${cid}&Sec-MS-GEC=${GEC}&Sec-MS-GEC-Version=${VERSION}`));
