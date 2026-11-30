(() => {
  const data = window.TYPHOON_DATA;
  const SVG_NS = "http://www.w3.org/2000/svg";
  const timeZone = "Asia/Shanghai";

  const byId = (id) => document.getElementById(id);

  function setText(id, value) {
    const element = byId(id);
    if (element) element.textContent = value;
  }

  function formatDateTime(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "--";
    return new Intl.DateTimeFormat("zh-CN", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
      .format(date)
      .replace(/\//g, "-");
  }

  function parseSourceTime(value) {
    if (!value) return null;
    const date = new Date(`${value.replace(" ", "T")}+08:00`);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function formatPointTime(value) {
    if (!value) return "--";
    const match = value.match(/^\d{4}-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})/);
    if (!match) return value;
    return `${Number(match[1])} 月 ${Number(match[2])} 日 ${match[3]}:${match[4]}`;
  }

  function formatShortPointTime(value) {
    if (!value) return "--";
    const match = value.match(/^\d{4}-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})/);
    if (!match) return value;
    return `${match[1]}/${match[2]} ${match[3]}:${match[4]}`;
  }

  function coordinateText(point) {
    if (!point || !Number.isFinite(point.lat) || !Number.isFinite(point.lng)) return "--";
    return `${point.lat.toFixed(2)}°N / ${point.lng.toFixed(2)}°E`;
  }

  function valueOrDash(value, suffix = "") {
    return value === null || value === undefined || value === "" ? "--" : `${value}${suffix}`;
  }

  function svgElement(tag, attributes = {}, content = "") {
    const element = document.createElementNS(SVG_NS, tag);
    Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, String(value)));
    if (content) element.textContent = content;
    return element;
  }

  function showDataFailure(message) {
    setText("sourceState", "实时数据暂不可用");
    setText("sourceBadge", "ERROR");
    setText("sourceAlertText", "读取失败");
    setText("freshness", "异常");
    setText("storm-name", "数据未加载");
    setText("stormNameEn", "DATA UNAVAILABLE");
    setText("stormStatus", message);
    setText("provenanceStatus", "请查看上一次成功同步的数据");
    const freshness = byId("freshness");
    freshness?.classList.add("freshness--stale");
  }

  if (!data || data.schemaVersion !== 1) {
    showDataFailure("未找到有效的台风数据快照");
    return;
  }

  const activeTyphoon = data.typhoons?.[0] || null;
  const displayTyphoon = activeTyphoon || data.latestEnded;
  const latestPoint = displayTyphoon?.latestPoint || null;

  function updateFreshness() {
    const fetchedAt = new Date(data.source.fetchedAt);
    const ageMinutes = Math.max(0, Math.round((Date.now() - fetchedAt.getTime()) / 60_000));
    const freshness = byId("freshness");
    const statusDot = document.querySelector(".status-dot");

    freshness?.classList.remove("freshness--ok", "freshness--delayed", "freshness--stale");
    statusDot?.classList.remove("is-delayed", "is-stale");

    if (ageMinutes <= 45) {
      setText("freshness", "已同步");
      freshness?.classList.add("freshness--ok");
    } else if (ageMinutes <= 120) {
      setText("freshness", `延迟 ${ageMinutes} 分钟`);
      freshness?.classList.add("freshness--delayed");
      statusDot?.classList.add("is-delayed");
    } else {
      setText("freshness", "数据可能过期");
      freshness?.classList.add("freshness--stale");
      statusDot?.classList.add("is-stale");
    }

    setText("dataTime", `数据抓取：${formatDateTime(data.source.fetchedAt)}`);
    setText("footerSyncTime", `最近同步：${formatDateTime(data.source.fetchedAt)} · GitHub Pages`);
  }

  function renderSourceAndOverview() {
    updateFreshness();
    setText("sourceState", data.statusText);
    setText("sourceBadge", activeTyphoon ? "ACTIVE" : "NO ACTIVE");
    setText("sourceAlertText", activeTyphoon ? "路径数据已同步" : "当前无活动台风");
    setText("provenanceStatus", activeTyphoon ? "浙江省官方接口实时快照" : "浙江省官方接口无活动台风");

    if (activeTyphoon) {
      const status = latestPoint?.strong || "强度暂缺";
      setText("stormEyebrow", "浙江省台风路径实时发布系统 · 活动台风");
      setText("storm-name", activeTyphoon.name);
      setText("stormNameEn", activeTyphoon.enname);
      setText("stormCodeBadge", activeTyphoon.tfid);
      setText("stormNumber", `编号 ${activeTyphoon.tfid}`);
      setText("stormStatus", status);
      setText("stormStateTag", "实时");
      setText("stormLocation", Number.isFinite(latestPoint?.lat) ? `${latestPoint.lat.toFixed(2)}°N` : "--");
      setText(
        "stormLocationNote",
        Number.isFinite(latestPoint?.lng) ? `东经 ${latestPoint.lng.toFixed(2)}°` : "官方经纬度暂缺",
      );
      setText("stormDirection", latestPoint?.moveDirection && latestPoint.moveDirection !== "0" ? latestPoint.moveDirection : "暂无方向");
      setText(
        "stormMovement",
        Number.isFinite(latestPoint?.moveSpeedKmh)
          ? `移动速度约 ${latestPoint.moveSpeedKmh} 公里/小时`
          : "移动速度暂缺",
      );
      setText("stormWind", valueOrDash(latestPoint?.windSpeedMps));
      setText(
        "stormWindNote",
        `${status}${Number.isFinite(latestPoint?.power) ? ` · ${latestPoint.power} 级` : ""}`,
      );
      setText("stormPressure", valueOrDash(latestPoint?.pressureHpa));
      setText("stormPressureNote", `官方位置时间：${formatPointTime(latestPoint?.time)}`);
      return;
    }

    setText("stormEyebrow", "浙江省台风路径实时发布系统 · 当前状态");
    setText("storm-name", "暂无台风");
    setText("stormNameEn", "NO ACTIVE STORM");
    setText("stormCodeBadge", "LIVE");
    setText("stormNumber", "当前无活动");
    setText(
      "stormStatus",
      data.latestEnded ? `最近结束：${data.latestEnded.name}` : "暂无最近记录",
    );
    setText("stormStateTag", "实时状态");
    setText("stormLocation", "无活动台风");
    setText("stormLocationNote", "浙江省官方接口当前返回空活动列表");
    setText("stormDirection", "--");
    setText("stormMovement", "当前没有活动路径");
    setText("stormWind", "--");
    setText("stormWindNote", "当前没有活动台风强度");
    setText("stormPressure", "--");
    setText(
      "stormPressureNote",
      data.latestEnded ? `最近结束台风：${data.latestEnded.name}` : "暂无历史参考",
    );
  }

  function renderWarningPanel() {
    const sourceMarker = activeTyphoon?.warningMarker || data.latestEnded?.warningMarker || "";
    setText("activeCount", String(data.typhoons?.length || 0));
    setText("warningRawValue", sourceMarker || "空");
    setText("warningScaleNote", "源接口未提供蓝 / 黄 / 橙 / 红预警等级字段");
    setText("warningSourceBadge", "未提供等级");

    if (activeTyphoon) {
      setText("warningStateTitle", "当前路径已同步，预警信号请查官方");
      setText(
        "warningStateDescription",
        `浙江省台风路径实时发布系统已返回台风“${activeTyphoon.name}”的路径和强度，但接口没有提供蓝、黄、橙、红预警等级、发布单位及有效期。本页不会根据 ${latestPoint?.windSpeedMps ?? "--"} 米/秒自行推断预警。`,
      );
    } else {
      setText("warningStateTitle", "当前无活动台风");
      setText(
        "warningStateDescription",
        "浙江省系统当前返回无活动台风。该接口也未提供蓝、黄、橙、红预警信号；如需确认生效预警，请访问气象部门官方渠道。",
      );
    }
  }

  function renderActions() {
    if (activeTyphoon) {
      setText("actionsEyebrow", "活动台风期间提醒");
      setText("actions-title", "沿海居民提前做好防范");
    } else {
      setText("actionsEyebrow", "当前无活动台风");
      setText("actions-title", "保持关注，做好日常准备");
    }
  }

  function getMapPoints(typhoon) {
    if (!typhoon) return { history: [], forecast: [] };
    const history = (typhoon.points || []).filter(
      (point) => Number.isFinite(point.lng) && Number.isFinite(point.lat),
    );
    const forecast =
      activeTyphoon && typhoon.forecast?.points
        ? typhoon.forecast.points.filter((point) => {
            const latestTime = parseSourceTime(history.at(-1)?.time);
            const pointTime = parseSourceTime(point.time);
            return (
              Number.isFinite(point.lng) &&
              Number.isFinite(point.lat) &&
              (!latestTime || !pointTime || pointTime.getTime() > latestTime.getTime())
            );
          })
        : [];
    return { history, forecast };
  }

  function calculateProjection(history, forecast) {
    const allPoints = [...history, ...forecast];
    const fallback = [
      { lng: 110, lat: 20 },
      { lng: 145, lat: 35 },
    ];
    const points = allPoints.length ? allPoints : fallback;
    const lons = points.map((point) => point.lng);
    const lats = points.map((point) => point.lat);
    const rawMinLng = Math.min(...lons);
    const rawMaxLng = Math.max(...lons);
    const rawMinLat = Math.min(...lats);
    const rawMaxLat = Math.max(...lats);
    const centerLng = (rawMinLng + rawMaxLng) / 2;
    const centerLat = (rawMinLat + rawMaxLat) / 2;
    const lonSpan = Math.max(rawMaxLng - rawMinLng + 8, 16);
    const latSpan = Math.max(rawMaxLat - rawMinLat + 6, 12);
    const minLng = centerLng - lonSpan / 2;
    const maxLng = centerLng + lonSpan / 2;
    const minLat = centerLat - latSpan / 2;
    const maxLat = centerLat + latSpan / 2;
    const width = 1000;
    const height = 580;
    const padding = 62;
    const meanLat = (minLat + maxLat) / 2;
    const lonFactor = Math.cos((meanLat * Math.PI) / 180);
    const projectedWidth = (maxLng - minLng) * lonFactor;
    const scale = Math.min((width - padding * 2) / projectedWidth, (height - padding * 2) / (maxLat - minLat));
    const usedWidth = projectedWidth * scale;
    const usedHeight = (maxLat - minLat) * scale;
    const offsetX = (width - usedWidth) / 2;
    const offsetY = (height - usedHeight) / 2;

    return {
      minLng,
      maxLng,
      minLat,
      maxLat,
      width,
      height,
      scale,
      offsetX,
      offsetY,
      lonFactor,
      project(lng, lat) {
        return [
          this.offsetX + (lng - this.minLng) * this.lonFactor * this.scale,
          this.offsetY + (this.maxLat - lat) * this.scale,
        ];
      },
    };
  }

  function drawMapBackground(svg, projection, isActive) {
    const title = svgElement("title", { id: "map-title" }, isActive ? "活动台风真实路径" : "最近结束台风历史路径");
    const desc = svgElement(
      "desc",
      { id: "map-description" },
      "根据浙江省台风路径实时发布系统经纬度数据进行坐标投影。地图为示意底图，不用于导航。",
    );
    svg.replaceChildren(title, desc);
    svg.append(svgElement("rect", { class: "sea-base", width: 1000, height: 580, rx: 8 }));

    const lonStep = projection.maxLng - projection.minLng > 35 ? 10 : 5;
    const latStep = projection.maxLat - projection.minLat > 28 ? 10 : 5;
    const grid = svgElement("g", { class: "dynamic-map-grid", "aria-hidden": "true" });

    for (let lng = Math.ceil(projection.minLng / lonStep) * lonStep; lng <= projection.maxLng; lng += lonStep) {
      const [x] = projection.project(lng, projection.minLat);
      grid.append(svgElement("line", { x1: x, y1: 0, x2: x, y2: 580 }));
      grid.append(svgElement("text", { x: x + 4, y: 566 }, `${lng}°E`));
    }

    for (let lat = Math.ceil(projection.minLat / latStep) * latStep; lat <= projection.maxLat; lat += latStep) {
      const [, y] = projection.project(projection.minLng, lat);
      grid.append(svgElement("line", { x1: 0, y1: y, x2: 1000, y2: y }));
      grid.append(svgElement("text", { x: 10, y: y - 5 }, `${lat}°N`));
    }
    svg.append(grid);

    const landShapes = [
      [
        [108, 34],
        [123, 34],
        [122.5, 32],
        [121.6, 30.8],
        [121.8, 29.5],
        [121.1, 28.4],
        [120.2, 27.2],
        [119.8, 25.8],
        [118.4, 24.7],
        [116.6, 23.6],
        [114.4, 22.4],
        [112.2, 21.5],
        [109.8, 21.6],
        [108, 22.5],
      ],
      [
        [120.1, 25.3],
        [121.3, 25.2],
        [122, 24.1],
        [121.6, 22.4],
        [120.8, 21.9],
        [120.1, 23.1],
      ],
      [
        [108.6, 20.1],
        [110.6, 20.1],
        [110.8, 18.1],
        [109.2, 18],
      ],
    ];

    const land = svgElement("g", { class: "dynamic-land", "aria-hidden": "true" });
    landShapes.forEach((shape) => {
      const points = shape
        .map(([lng, lat]) => projection.project(lng, lat).map((value) => value.toFixed(1)).join(","))
        .join(" ");
      land.append(svgElement("polygon", { points }));
    });
    svg.append(land);

    const labels = svgElement("g", { class: "dynamic-map-labels", "aria-hidden": "true" });
    const labelDefinitions = [
      [113.5, 29.8, "中 国", "province-label"],
      [121.1, 23.8, "台 湾", "place-label"],
      [126, 28.5, "东 海", "sea-label"],
      [128, 18, "南 海", "sea-label"],
      [145, 24, "西北太平洋", "sea-label sea-label--large"],
    ];

    labelDefinitions.forEach(([lng, lat, label, className]) => {
      if (lng < projection.minLng || lng > projection.maxLng || lat < projection.minLat || lat > projection.maxLat) {
        return;
      }
      const [x, y] = projection.project(lng, lat);
      labels.append(svgElement("text", { x, y, class: className }, label));
    });
    svg.append(labels);
  }

  function pathPoints(points, projection) {
    return points
      .map((point) => projection.project(point.lng, point.lat).map((value) => value.toFixed(2)).join(","))
      .join(" ");
  }

  function drawMap(typhoon) {
    const svg = byId("typhoonMap");
    if (!svg) return [];
    const { history, forecast } = getMapPoints(typhoon);
    const projection = calculateProjection(history, forecast);
    drawMapBackground(svg, projection, Boolean(activeTyphoon));

    if (!history.length) {
      svg.append(
        svgElement(
          "text",
          {
            x: 500,
            y: 290,
            "text-anchor": "middle",
            class: "map-empty-message",
          },
          "暂无可用路径数据",
        ),
      );
      return [];
    }

    const historyLayer = svgElement("g", { id: "historyLayer" });
    const historyLinePoints = pathPoints(history, projection);
    historyLayer.append(svgElement("polyline", { class: "history-track-halo", points: historyLinePoints }));
    historyLayer.append(svgElement("polyline", { class: "history-track", points: historyLinePoints }));
    history.forEach((point, index) => {
      const [x, y] = projection.project(point.lng, point.lat);
      if (index % 2 === 0 || index === history.length - 1) {
        historyLayer.append(svgElement("circle", { cx: x, cy: y, r: 3.2, class: "history-dot" }));
      }
    });
    svg.append(historyLayer);

    const forecastLayer = svgElement("g", { id: "forecastLayer" });
    if (forecast.length) {
      const forecastPath = [...history.slice(-1), ...forecast];
      const forecastLinePoints = pathPoints(forecastPath, projection);
      forecastLayer.append(svgElement("polyline", { class: "forecast-track-halo", points: forecastLinePoints }));
      forecastLayer.append(svgElement("polyline", { class: "forecast-track", points: forecastLinePoints }));
      forecast.forEach((point, index) => {
        const [x, y] = projection.project(point.lng, point.lat);
        forecastLayer.append(
          svgElement("circle", { cx: x, cy: y, r: index === forecast.length - 1 ? 5 : 3.8, class: "forecast-dot" }),
        );
      });
    }
    svg.append(forecastLayer);

    const windLayer = svgElement("g", { id: "windLayer" });
    const radius7Values =
      latestPoint?.radius7Km
        ?.split("|")
        .map(Number)
        .filter((value) => Number.isFinite(value) && value > 0) || [];
    if (activeTyphoon && radius7Values.length && latestPoint) {
      const [x, y] = projection.project(latestPoint.lng, latestPoint.lat);
      const radius = (Math.max(...radius7Values) / 111) * projection.scale;
      windLayer.append(svgElement("circle", { cx: x, cy: y, r: radius, class: "dynamic-wind-radius" }));
    }
    svg.append(windLayer);

    const selectable = activeTyphoon
      ? [
          ...history.slice(-6).map((point, index) => ({
            id: `history-${history.length - Math.min(6, history.length) + index}`,
            kind: "history",
            point,
          })),
          ...forecast.map((point, index) => ({ id: `forecast-${index}`, kind: "forecast", point })),
        ]
      : history.slice(-8).map((point, index) => ({
          id: `history-${history.length - Math.min(8, history.length) + index}`,
          kind: "history",
          point,
        }));

    const pointLayer = svgElement("g", { class: "dynamic-point-layer", "aria-label": "可选择的路径节点" });
    selectable.forEach(({ id, point }) => {
      const [x, y] = projection.project(point.lng, point.lat);
      const group = svgElement("g", {
        class: "forecast-point",
        "data-point": id,
        tabindex: "0",
        role: "button",
        "aria-label": `${formatPointTime(point.time)}，${coordinateText(point)}`,
        "aria-pressed": "false",
      });
      group.append(svgElement("circle", { class: "point-hit", cx: x, cy: y, r: 64 }));
      group.append(svgElement("circle", { class: "point-ring", cx: x, cy: y, r: 8 }));
      group.append(svgElement("circle", { cx: x, cy: y, r: 3, class: "point-core" }));
      pointLayer.append(group);
    });
    svg.append(pointLayer);

    if (latestPoint) {
      const [x, y] = projection.project(latestPoint.lng, latestPoint.lat);
      const storm = svgElement("g", { class: "storm-current", "aria-hidden": "true" });
      storm.append(svgElement("circle", { cx: x, cy: y, r: 34, class: "storm-halo" }));
      const spiral = svgElement("g", { class: "storm-spiral", style: `transform-origin:${x}px ${y}px` });
      spiral.append(
        svgElement(
          "path",
          {
            d: `M${x} ${y - 28}c18 1 28 17 22 31-7 16-29 18-40 4-10-14 1-31 17-31 11 0 18 8 17 17-1 8-11 13-18 9`,
          },
          "",
        ),
      );
      storm.append(spiral);
      storm.append(svgElement("circle", { cx: x, cy: y, r: 4.5, class: "storm-eye" }));
      storm.append(
        svgElement(
          "text",
          { x, y: y + 54, "text-anchor": "middle", class: "storm-map-label" },
          `${typhoon.name} · ${valueOrDash(latestPoint.windSpeedMps)} m/s`,
        ),
      );
      svg.append(storm);
    }

    const stateLabel = svgElement(
      "text",
      { x: 24, y: 34, class: "map-state-label" },
      activeTyphoon ? "实时台风路径" : "最近结束台风 · 历史参考",
    );
    svg.append(stateLabel);

    return selectable;
  }

  function createForecastItem(trackPoint, baseTime, isActive) {
    const button = document.createElement("button");
    button.className = `forecast-item${isActive ? " is-active" : ""}`;
    button.type = "button";
    button.dataset.point = trackPoint.id;
    button.setAttribute("aria-pressed", String(isActive));

    const line = document.createElement("span");
    line.className = "node-line";
    line.setAttribute("aria-hidden", "true");

    const time = document.createElement("span");
    time.className = "forecast-item__time";
    const pointDate = parseSourceTime(trackPoint.point.time);
    const deltaHours =
      activeTyphoon && trackPoint.kind === "forecast" && pointDate && baseTime
        ? Math.max(0, Math.round((pointDate.getTime() - baseTime.getTime()) / 3_600_000))
        : null;
    const prefix = trackPoint.kind === "forecast" ? `+${deltaHours}h` : "历史";
    time.append(document.createTextNode(`${prefix} `));
    const strong = document.createElement("strong");
    strong.textContent = formatShortPointTime(trackPoint.point.time);
    time.append(strong);

    const place = document.createElement("span");
    place.className = "forecast-item__place";
    place.textContent = coordinateText(trackPoint.point);

    const wind = document.createElement("span");
    wind.className = "forecast-item__wind";
    wind.textContent = `${valueOrDash(trackPoint.point.windSpeedMps)} m/s · ${valueOrDash(trackPoint.point.power)} 级`;

    button.append(line, time, place, wind);
    return button;
  }

  function updateDetail(trackPoint, totalTrackPoints) {
    const point = trackPoint.point;
    const isForecast = trackPoint.kind === "forecast";
    setText("detailTime", formatPointTime(point.time));
    setText("detailTag", isForecast ? "官方预报" : activeTyphoon ? "实况 / 历史" : "历史参考");
    setText("detailPlace", coordinateText(point));
    setText("detailWind", `${valueOrDash(point.windSpeedMps)} 米/秒`);
    setText("detailScale", `${valueOrDash(point.power)} 级`);
    setText("detailPressure", `${valueOrDash(point.pressureHpa)} hPa`);

    totalTrackPoints.forEach(({ id }) => {
      document.querySelectorAll(`[data-point="${id}"]`).forEach((element) => {
        const selected = id === trackPoint.id;
        element.classList.toggle("is-active", selected);
        element.setAttribute("aria-pressed", String(selected));
      });
    });
  }

  function renderTrack(typhoon) {
    const list = byId("forecastList");
    if (!list) return;
    list.replaceChildren();

    if (!typhoon) {
      const empty = document.createElement("p");
      empty.className = "track-empty";
      empty.textContent = "暂无可用路径数据。";
      list.append(empty);
      return;
    }

    setText("trackBadge", activeTyphoon ? "实时" : "历史参考");
    setText("forecast-title", activeTyphoon ? "当前与预报" : "最近路径");
    setText("trackEyebrow", activeTyphoon ? "浙江省实时台风数据" : "最近结束台风 · 历史参考");
    setText(
      "mapNote",
      activeTyphoon
        ? "经纬度坐标投影示意图 · 数据来自浙江省官方平台"
        : "历史路径仅作参考 · 当前无活动台风",
    );

    const mapPoints = drawMap(typhoon);
    const { history, forecast } = getMapPoints(typhoon);
    const baseTime = parseSourceTime(history.at(-1)?.time);

    let trackPoints = [];
    if (activeTyphoon) {
      const recentHistory = history.slice(-3).map((point, index) => ({
        id: `history-${history.length - Math.min(3, history.length) + index}`,
        kind: "history",
        point,
      }));
      const forecastPoints = forecast.map((point, index) => ({
        id: `forecast-${index}`,
        kind: "forecast",
        point,
      }));
      trackPoints = [...recentHistory, ...forecastPoints].slice(0, 7);
    } else {
      trackPoints = history.slice(-6).map((point, index) => ({
        id: `history-${history.length - Math.min(6, history.length) + index}`,
        kind: "history",
        point,
      }));
    }

    if (!trackPoints.length) {
      const empty = document.createElement("p");
      empty.className = "track-empty";
      empty.textContent = "暂无可用路径节点。";
      list.append(empty);
      return;
    }

    const selectable = mapPoints.length ? mapPoints : trackPoints;
    const latestHistoryId = history.length ? `history-${history.length - 1}` : "";
    const selected =
      [...trackPoints, ...selectable].find((item) => item.id === latestHistoryId) ||
      selectable.at(-1) ||
      trackPoints.at(-1);

    trackPoints.forEach((trackPoint) => {
      const button = createForecastItem(trackPoint, baseTime, trackPoint.id === selected.id);
      list.append(button);
    });

    updateDetail(selected, [...trackPoints, ...selectable]);

    document.querySelectorAll("[data-point]").forEach((element) => {
      const pointId = element.dataset.point;
      const allPoint = [...trackPoints, ...selectable].find((item) => item.id === pointId);
      if (!allPoint) return;
      element.addEventListener("click", () => updateDetail(allPoint, [...trackPoints, ...selectable]));
      element.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          updateDetail(allPoint, [...trackPoints, ...selectable]);
        }
      });
    });

    document.querySelectorAll("[data-layer]").forEach((button) => {
      const layer = byId(`${button.dataset.layer}Layer`);
      const hasLayerContent = Boolean(layer?.children.length);
      button.disabled = !hasLayerContent;
      button.setAttribute("aria-pressed", String(hasLayerContent));
      button.classList.toggle("is-active", hasLayerContent);
      if (!hasLayerContent) layer?.setAttribute("hidden", "");
    });
  }

  function setupLayerControls() {
    document.querySelectorAll("[data-layer]").forEach((button) => {
      button.addEventListener("click", () => {
        const layer = byId(`${button.dataset.layer}Layer`);
        if (!layer || button.disabled) return;
        const willShow = button.getAttribute("aria-pressed") !== "true";
        button.setAttribute("aria-pressed", String(willShow));
        button.classList.toggle("is-active", willShow);
        layer.hidden = !willShow;
      });
    });
  }

  function buildShareSummary() {
    if (activeTyphoon) {
      return [
        `【浙江省台风实时数据】台风“${activeTyphoon.name}”`,
        `编号：${activeTyphoon.tfid}`,
        `数据抓取：${formatDateTime(data.source.fetchedAt)}`,
        `位置：${coordinateText(latestPoint)}`,
        `移动：${latestPoint?.moveDirection || "暂缺"}，${valueOrDash(latestPoint?.moveSpeedKmh)} 公里/小时`,
        `最大风速：${valueOrDash(latestPoint?.windSpeedMps)} 米/秒，${valueOrDash(latestPoint?.power)} 级`,
        "预警：源接口未提供蓝黄橙红等级，请查看浙江省官方平台及气象部门发布。",
        `来源：${data.source.url}`,
      ].join("\n");
    }

    const latestEndedText = data.latestEnded
      ? `最近结束：${data.latestEnded.name}（${data.latestEnded.tfid}）`
      : "暂无最近结束记录";
    return [
      "【浙江省台风实时数据】当前西太平洋无活动台风",
      `数据抓取：${formatDateTime(data.source.fetchedAt)}`,
      latestEndedText,
      "预警：源接口未提供蓝黄橙红等级，请查看官方渠道。",
      `来源：${data.source.url}`,
    ].join("\n");
  }

  function fallbackCopy(textValue) {
    const textArea = document.createElement("textarea");
    textArea.value = textValue;
    textArea.setAttribute("readonly", "");
    textArea.style.position = "fixed";
    textArea.style.opacity = "0";
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand("copy");
    textArea.remove();
  }

  const toast = byId("toast");
  let toastTimer;

  function showToast(message) {
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add("is-visible");
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2200);
  }

  function setupShareButton() {
    byId("shareButton").addEventListener("click", async () => {
      const summary = buildShareSummary();
      try {
        if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
          await navigator.share({ title: "浙江台风实时简报", text: summary });
          showToast("台风简报已打开分享");
          return;
        }

        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(summary);
        } else {
          fallbackCopy(summary);
        }
        showToast("台风简报已复制");
      } catch (error) {
        if (error.name !== "AbortError") {
          fallbackCopy(summary);
          showToast("台风简报已复制");
        }
      }
    });
  }

  renderSourceAndOverview();
  renderWarningPanel();
  renderActions();
  renderTrack(displayTyphoon);
  setupLayerControls();
  setupShareButton();
  window.setInterval(updateFreshness, 60_000);
})();
