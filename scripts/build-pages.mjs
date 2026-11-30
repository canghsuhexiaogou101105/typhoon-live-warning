#!/usr/bin/env node

import { cp, mkdir, rm } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(SCRIPT_DIR, "..");
const DIST_DIR = resolve(PROJECT_ROOT, "dist");

await rm(DIST_DIR, { recursive: true, force: true });
await mkdir(resolve(DIST_DIR, "data"), { recursive: true });

for (const file of ["index.html", "styles.css", "app.js"]) {
  await cp(resolve(PROJECT_ROOT, file), resolve(DIST_DIR, file));
}

for (const file of ["typhoon-data.js", "typhoon.json"]) {
  await cp(resolve(PROJECT_ROOT, "data", file), resolve(DIST_DIR, "data", file));
}

console.log(`Built static Pages artifact at ${DIST_DIR}`);
