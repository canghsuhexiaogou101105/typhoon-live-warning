#!/usr/bin/env node

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(SCRIPT_DIR, "..");
const API_BASE = process.env.TYPHOON_DATA_BASE_URL || "https://typhoon.slt.zj.gov.cn/Api";
const SOURCE_URL = "https://typhoon.slt.zj.gov.cn/";
const USER_AGENT =
  "typhoon-live-warning/1.0 (+https://github.com/canghsuhexiaogou101105/typhoon-live-warning)";

const sleep = (milliseconds) => new Promise((resolvePromise) => setTimeout(resolvePromise, milliseconds));

function text(value) {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function numberOrNull(value) {
  if (value === null || value === undefined || String(value).trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizePoint(point = {}) {
  return {
    time: text(point.time),
    lng: numberOrNull(point.lng),
    lat: numberOrNull(point.lat),
    strong: text(point.strong),
    power: numberOrNull(point.power),
    windSpeedMps: numberOrNull(point.speed),
    pressureHpa: numberOrNull(point.pressure),
    moveSpeedKmh: numberOrNull(point.movespeed),
    moveDirection: text(point.movedirection),
    radius7Km: text(point.radius7),
    radius10Km: text(point.radius10),
    radius12Km: text(point.radius12),
  };
}

function normalizeForecast(forecast = []) {
  if (!Array.isArray(forecast) || forecast.length === 0) {
    return { agency: "", points: [] };
  }

  const preferred = forecast.find((item) => text(item.tm) === "中国") || forecast[0];
  return {
    agency: text(preferred.tm),
    points: (preferred.forecastpoints || []).map(normalizePoint),
  };
}

async function requestJson(path, expectedType = "any", attempts = 3) {
  let lastError;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(`${API_BASE}${path}`, {
        headers: {
          Accept: "application/json",
          Referer: `${SOURCE_URL}`,
          "User-Agent": USER_AGENT,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(20_000),
      });

      if (!response.ok) {
        const error = new Error(`HTTP ${response.status} for ${path}`);
        error.status = response.status;
        throw error;
      }

      const parsed = await response.json();
      if (expectedType === "array" && !Array.isArray(parsed)) {
        throw new Error(`Unexpected response for ${path}: expected a JSON array`);
      }
      if (expectedType === "object" && (!parsed || Array.isArray(parsed) || typeof parsed !== "object")) {
        throw new Error(`Unexpected response for ${path}: expected a JSON object`);
      }
      return parsed;
    } catch (error) {
      lastError = error;
      const canRetry = !error.status || error.status === 429 || error.status >= 500;
      if (!canRetry || attempt === attempts) break;
      await sleep(attempt * 1500);
    }
  }

  throw new Error(`Failed to fetch ${path}: ${lastError?.message || "unknown error"}`);
}

function normalizeTyphoon(detail, events = []) {
  const points = Array.isArray(detail.points) ? detail.points.map(normalizePoint) : [];
  const latestPoint = points.at(-1) || null;
  const latestForecast = latestPoint
    ? normalizeForecast(Array.isArray(detail.points?.at(-1)?.forecast) ? detail.points.at(-1).forecast : [])
    : { agency: "", points: [] };

  return {
    tfid: text(detail.tfid),
    name: text(detail.name) || "未命名",
    enname: text(detail.enname) || "NAMELESS",
    isActive: text(detail.isactive) === "1",
    startTime: text(detail.starttime),
    endTime: text(detail.endtime),
    warningMarker: text(detail.warnlevel),
    latestPoint,
    points: points.slice(-48),
    historicalPointCount: points.length,
    forecast: latestForecast,
    events: events.slice(-20).map((event) => ({
      time: text(event.time),
      type: text(event.etype),
      name: text(event.ename),
      lng: numberOrNull(event.lng),
      lat: numberOrNull(event.lat),
      description: text(event.description),
      url: text(event.url),
    })),
  };
}

async function fetchTyphoonDetail(tfid) {
  const detail = await requestJson(`/TyphoonInfo/${encodeURIComponent(tfid)}`, "object");
  if (!detail || Array.isArray(detail) || !text(detail.tfid)) {
    throw new Error(`Invalid typhoon detail for ${tfid}`);
  }

  let events = [];
  try {
    events = await requestJson(`/TyphoonEvent/${encodeURIComponent(tfid)}/False`, "array");
  } catch (error) {
    console.warn(`Event data unavailable for ${tfid}: ${error.message}`);
  }

  return normalizeTyphoon(detail, events);
}

function pickLatestEnded(list) {
  return [...list]
    .filter((item) => text(item.tfid))
    .sort((a, b) => text(b.endtime).localeCompare(text(a.endtime)) || text(b.tfid).localeCompare(text(a.tfid)))[0];
}

async function run() {
  const fetchedAt = new Date();
  const year = fetchedAt.getFullYear();
  const activity = await requestJson("/TyhoonActivity", "array");

  if (activity.length > 0) {
    const typhoons = [];
    for (const item of activity) {
      const tfid = text(item.tfid);
      if (!tfid) continue;
      typhoons.push(await fetchTyphoonDetail(tfid));
    }

    typhoons.sort((a, b) => {
      const warningA = a.warningMarker === "1" ? 1 : 0;
      const warningB = b.warningMarker === "1" ? 1 : 0;
      return warningB - warningA || b.tfid.localeCompare(a.tfid);
    });

    const payload = {
      schemaVersion: 1,
      source: {
        name: "浙江省台风路径实时发布系统",
        publisher: "浙江省水利厅",
        url: SOURCE_URL,
        apiBase: API_BASE,
        fetchedAt: fetchedAt.toISOString(),
        updateIntervalMinutes: 15,
        warningSignalAvailable: false,
        warningNotice:
          "源接口提供路径、强度、风圈和预报数据，但未公开蓝、黄、橙、红预警信号、发布单位与有效期。",
      },
      state: "active",
      statusText: typhoons.length > 1 ? `当前有 ${typhoons.length} 个活动台风` : "当前有活动台风",
      typhoons,
      latestEnded: null,
    };

    await writePayload(payload);
    console.log(`Updated active typhoon data: ${typhoons.map((item) => `${item.name}(${item.tfid})`).join(", ")}`);
    return;
  }

  const yearList = await requestJson(`/TyphoonList/${year}`, "array");
  const latestEndedItem = pickLatestEnded(yearList);
  const latestEnded = latestEndedItem ? await fetchTyphoonDetail(latestEndedItem.tfid) : null;

  const payload = {
    schemaVersion: 1,
    source: {
      name: "浙江省台风路径实时发布系统",
      publisher: "浙江省水利厅",
      url: SOURCE_URL,
      apiBase: API_BASE,
      fetchedAt: fetchedAt.toISOString(),
      updateIntervalMinutes: 15,
      warningSignalAvailable: false,
      warningNotice:
        "源接口提供路径、强度、风圈和预报数据，但未公开蓝、黄、橙、红预警信号、发布单位与有效期。",
    },
    state: "no-active",
    statusText: "当前西太平洋无活动台风",
    typhoons: [],
    latestEnded,
  };

  await writePayload(payload);
  console.log(`No active typhoon. Latest ended: ${latestEnded ? `${latestEnded.name}(${latestEnded.tfid})` : "none"}`);
}

async function writePayload(payload) {
  const dataDirectory = resolve(PROJECT_ROOT, "data");
  await mkdir(dataDirectory, { recursive: true });

  const json = `${JSON.stringify(payload, null, 2)}\n`;
  await writeFile(resolve(dataDirectory, "typhoon.json"), json, "utf8");
  await writeFile(
    resolve(dataDirectory, "typhoon-data.js"),
    `window.TYPHOON_DATA = ${JSON.stringify(payload, null, 2)};\n`,
    "utf8",
  );
}

run().catch((error) => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
