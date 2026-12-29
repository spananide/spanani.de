// Builds the site, checks it and copies it into the repo root, where GitHub Pages serves it.
// Run from anywhere: node _src/publish.mjs
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const SRC = import.meta.dirname;
const DIST = path.join(SRC, "dist");
const ROOT = path.resolve(SRC, "..");

for (const step of ["site/build.mjs", "site/check.mjs"]) {
  const run = spawnSync(process.execPath, [path.join(SRC, step)], { stdio: "inherit" });
  if (run.status !== 0) process.exit(run.status ?? 1);
}

// assets/site belongs to the generator alone, so files it no longer makes go away.
const made = path.join(DIST, "assets", "site");
const live = path.join(ROOT, "assets", "site");
for (const rel of fs.readdirSync(live, { recursive: true })) {
  const file = path.join(live, rel);
  if (fs.existsSync(path.join(made, rel)) || !fs.existsSync(file)) continue;
  fs.rmSync(file, { recursive: true });
  console.log(`Removed assets/site/${rel}`);
}

// The flag quiz is edited in place, dist/ only holds a copy for the link check.
fs.cpSync(DIST, ROOT, { recursive: true, filter: (from) => from !== path.join(DIST, "flags") });
console.log("Copied dist/ into the repo root");
