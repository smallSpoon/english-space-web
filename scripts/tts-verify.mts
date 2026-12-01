import { synthesizeSpeech } from "../lib/daily-gen/edge-tts";
import fs from "node:fs";
const buf = await synthesizeSpeech("The old stone bridge still carries the villagers who cross the river every morning.");
fs.writeFileSync("/tmp/tts-verify-ryan.mp3", buf);
console.log("OK bytes:", buf.length, "header:", buf.subarray(0, 3).toString("latin1"));
// verify Ryan voice metadata from vendor list
const res = await fetch("https://speech.platform.bing.com/consumer/speech/synthesize/readaloud/voices/list?trustedclienttoken=6A5AA1D4EAFF4E9FB37E23D68491D6F4");
console.log("voices list status:", res.status);
if (res.ok) {
  const voices = await res.json();
  const ryan = voices.find((v: any) => v.ShortName === "en-GB-RyanNeural");
  console.log("Ryan:", JSON.stringify(ryan));
}
