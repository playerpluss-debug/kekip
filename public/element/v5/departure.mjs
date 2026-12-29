// Warm only the content-addressed assets used by the existing actor adapters.
// Browser preload cache is shared with fetch. Validation stays in the adapters.
export function prepareActors() {
  if (navigator.connection?.saveData) return;
  const warm = (url) => {
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "fetch";
    link.crossOrigin = "anonymous";
    link.href = url;
    document.head.append(link);
  };
  return Promise.allSettled([
    import("../../party-lab/gece-city-v79.mjs?v=172-perf23").then((m) =>
      warm(m.GECE_MODEL_URL),
    ),
    import("../../party-lab/golge-city-glb.mjs?v=8").then((m) =>
      warm(m.GOLGE_MODEL_URL),
    ),
    import("../../party-lab/gece-face-core-city.mjs?v=505").then((m) =>
      warm(m.NATURAL_FACE_ASSET.url),
    ),
  ]);
}

export function departure(panel, status) {
  const meter = panel.querySelector("progress"),
    label = panel.querySelector("span");
  let steps = 0;
  const mark = performance.mark("iskele:start");
  panel.hidden = false;
  return (stage, caption) => {
    if (panel.hidden) return;
    const end = performance.mark("iskele:" + stage);
    performance.measure("iskele:elapsed:" + stage, {
      start: mark.startTime,
      end: end.startTime,
    });
    meter.value = ++steps;
    label.textContent = steps + " / " + meter.max;
    status.textContent = caption;
  };
}
