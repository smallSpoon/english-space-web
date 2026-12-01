import { WebSocket } from "ws";
import { HttpsProxyAgent } from "https-proxy-agent";
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const agent = new HttpsProxyAgent(proxy);
const base = "wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken=6A5AA1D4EAFF4E9FB37E23D68491D6F4&ConnectionId=test1234567890";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0";
async function attempt(name, opts) {
  return new Promise((resolve) => {
    const ws = new WebSocket(base, { agent, ...opts });
    const t = setTimeout(() => { try { ws.terminate(); } catch {} resolve(name + ": TIMEOUT"); }, 15000);
    ws.on("open", () => { clearTimeout(t); ws.close(); resolve(name + ": OPEN OK"); });
    ws.on("error", (e) => { clearTimeout(t); resolve(name + ": ERR " + e.message); });
    ws.on("unexpected-response", (_req, res) => { clearTimeout(t); resolve(name + ": HTTP " + res.statusCode); });
  });
}
console.log(await attempt("A:default+origin-chrome-ext", { host: "speech.platform.bing.com", origin: "chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold", headers: { "User-Agent": UA } }));
console.log(await attempt("B:no-perMessageDeflate", { perMessageDeflate: false, host: "speech.platform.bing.com", origin: "chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold", headers: { "User-Agent": UA } }));
console.log(await attempt("C:origin-bing", { host: "speech.platform.bing.com", origin: "https://www.bing.com", headers: { "User-Agent": UA } }));
console.log(await attempt("D:no-origin", { host: "speech.platform.bing.com", headers: { "User-Agent": UA } }));
