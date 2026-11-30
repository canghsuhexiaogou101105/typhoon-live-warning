const forecastData = {
  current: {
    time: "11 月 30 日 08:00",
    tag: "当前实况",
    place: "西北太平洋",
    wind: "48 米/秒",
    scale: "15 级",
    pressure: "935 hPa",
  },
  p12: {
    time: "11 月 30 日 20:00",
    tag: "12 小时预报",
    place: "台湾以东洋面",
    wind: "52 米/秒",
    scale: "16 级",
    pressure: "928 hPa",
  },
  p24: {
    time: "12 月 1 日 08:00",
    tag: "24 小时预报",
    place: "台湾东北部近海",
    wind: "50 米/秒",
    scale: "15 级",
    pressure: "930 hPa",
  },
  p36: {
    time: "12 月 1 日 20:00",
    tag: "36 小时预报",
    place: "福建北部沿海",
    wind: "42 米/秒",
    scale: "14 级",
    pressure: "950 hPa",
  },
  p48: {
    time: "12 月 2 日 08:00",
    tag: "48 小时预报",
    place: "浙江南部近海",
    wind: "33 米/秒",
    scale: "12 级",
    pressure: "970 hPa",
  },
};

const detailFields = {
  time: document.querySelector("#detailTime"),
  tag: document.querySelector("#detailTag"),
  place: document.querySelector("#detailPlace"),
  wind: document.querySelector("#detailWind"),
  scale: document.querySelector("#detailScale"),
  pressure: document.querySelector("#detailPressure"),
};

function selectForecastPoint(pointId) {
  const point = forecastData[pointId];
  if (!point) return;

  Object.entries(detailFields).forEach(([field, element]) => {
    element.textContent = point[field];
  });

  document.querySelectorAll("[data-point]").forEach((element) => {
    const isSelected = element.dataset.point === pointId;

    if (element.classList.contains("forecast-item")) {
      element.classList.toggle("is-active", isSelected);
      element.setAttribute("aria-pressed", String(isSelected));
    }

    if (element.classList.contains("forecast-point")) {
      element.classList.toggle("is-active", isSelected);
      element.setAttribute("aria-pressed", String(isSelected));
    }
  });
}

document.querySelectorAll("[data-point]").forEach((element) => {
  element.addEventListener("click", () => selectForecastPoint(element.dataset.point));
  element.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectForecastPoint(element.dataset.point);
    }
  });
});

document.querySelectorAll("[data-layer]").forEach((button) => {
  button.addEventListener("click", () => {
    const layerName = button.dataset.layer;
    const layer = document.querySelector(`#${layerName}Layer`);
    const willShow = button.getAttribute("aria-pressed") !== "true";

    button.setAttribute("aria-pressed", String(willShow));
    button.classList.toggle("is-active", willShow);
    layer.hidden = !willShow;
  });
});

const toast = document.querySelector("#toast");
let toastTimer;

function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("is-visible");
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2200);
}

function fallbackCopy(text) {
  const textArea = document.createElement("textarea");
  textArea.value = text;
  textArea.setAttribute("readonly", "");
  textArea.style.position = "fixed";
  textArea.style.opacity = "0";
  document.body.appendChild(textArea);
  textArea.select();
  document.execCommand("copy");
  textArea.remove();
}

document.querySelector("#shareButton").addEventListener("click", async () => {
  const summary = [
    "【演示数据】台风“青鸥”简报",
    "数据时间：2026-11-30 08:00",
    "位置：西北太平洋，蓝湾市东南约 420 公里",
    "移动：西北偏西，约 18 公里/小时",
    "最大风力：48 米/秒，15 级，阵风 58 米/秒",
    "蓝湾市预警：橙色预警（虚构演示）",
    "说明：本简报不对应真实台风，不可用于避险决策。",
  ].join("\n");

  try {
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      await navigator.share({
        title: "台风“青鸥”演示简报",
        text: summary,
      });
      showToast("演示简报已打开分享");
      return;
    }

    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(summary);
    } else {
      fallbackCopy(summary);
    }
    showToast("演示简报已复制");
  } catch (error) {
    if (error.name !== "AbortError") {
      fallbackCopy(summary);
      showToast("演示简报已复制");
    }
  }
});
