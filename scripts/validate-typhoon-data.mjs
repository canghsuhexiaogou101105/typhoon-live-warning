#!/usr/bin/env node

import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(SCRIPT_DIR, "..");

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const jsonText = await readFile(resolve(PROJECT_ROOT, "data/typhoon.json"), "utf8");
const jsText = await readFile(resolve(PROJECT_ROOT, "data/typhoon-data.js"), "utf8");
const data = JSON.parse(jsonText);

assert(data.schemaVersion === 1, "Unsupported data schema");
assert(data.source?.name, "Missing data source name");
assert(data.source?.url === "https://typhoon.slt.zj.gov.cn/", "Unexpected data source URL");
assert(!Number.isNaN(Date.parse(data.source.fetchedAt)), "Invalid fetchedAt timestamp");
assert(["active", "no-active"].includes(data.state), "Invalid typhoon state");
assert(Array.isArray(data.typhoons), "typhoons must be an array");

if (data.state === "active") {
  assert(data.typhoons.length > 0, "Active state requires at least one typhoon");
  for (const typhoon of data.typhoons) {
    assert(typhoon.tfid, "Active typhoon is missing tfid");
    assert(typhoon.name, `Typhoon ${typhoon.tfid} is missing a name`);
    assert(typhoon.latestPoint, `Typhoon ${typhoon.tfid} is missing latestPoint`);
    assert(Number.isFinite(typhoon.latestPoint.lng), `Typhoon ${typhoon.tfid} has invalid longitude`);
    assert(Number.isFinite(typhoon.latestPoint.lat), `Typhoon ${typhoon.tfid} has invalid latitude`);
    assert(Array.isArray(typhoon.points) && typhoon.points.length > 0, `Typhoon ${typhoon.tfid} has no track`);
  }
} else {
  assert(data.latestEnded, "No-active state requires latestEnded reference data");
  assert(data.latestEnded.tfid, "latestEnded is missing tfid");
  assert(Array.isArray(data.latestEnded.points), "latestEnded is missing historical points");
}

assert(
  jsText.trim() === `window.TYPHOON_DATA = ${JSON.stringify(data, null, 2)};`,
  "typhoon-data.js is out of sync with typhoon.json",
);

console.log(
  `Validated ${data.state} data from ${data.source.name}; fetched at ${data.source.fetchedAt}`,
);
