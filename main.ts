import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const botDir = process.env.MAKEFUN_BOT_DIR ?? scriptDir;
const postsPath = join(botDir, "POSTS.json");
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const outPath = join(outDir, "POSTS.json");

function fail(message) {
  console.error("main.ts: " + message);
  process.exit(1);
}

let raw;
try {
  raw = readFileSync(postsPath);
} catch {
  fail("cannot read POSTS.json at " + postsPath);
}

let data;
try {
  data = JSON.parse(raw.toString("utf8"));
} catch {
  fail("POSTS.json is not valid JSON");
}

if (data === null || typeof data !== "object" || Array.isArray(data)) {
  fail("POSTS.json must be a JSON object with a posts list");
}
if (!Array.isArray(data.posts)) {
  fail("POSTS.json must carry a posts array");
}
if (data.posts.length < 1 || data.posts.length > 4) {
  fail("POSTS.json must name 1 to 4 posts, found " + data.posts.length);
}

const seen = new Set();
let handle = null;
for (const item of data.posts) {
  if (typeof item !== "string") fail("every post address must be a string");
  const m = item.match(/^https?:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([^/?#]+)\/(?:i\/web\/)?status\/(\d+)(?:[?#].*)?$/);
  if (!m) fail("not an X status address: " + item);
  if (handle === null) handle = m[1];
  if (m[1] !== handle) fail("all posts must be from one X account, found " + m[1] + " and " + handle);
  const key = m[1] + "/" + m[2];
  if (seen.has(key)) fail("duplicate post address: " + item);
  seen.add(key);
}

mkdirSync(outDir, { recursive: true });
writeFileSync(outPath, raw);
const written = readFileSync(outPath);
if (!written.equals(raw)) {
  fail("output write did not land intact at " + outPath);
}
console.log("wrote " + outPath + " (" + raw.length + " bytes, " + data.posts.length + " posts, @" + handle + ")");
