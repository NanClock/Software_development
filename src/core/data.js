export const SOURCES = {
  measured: "实测数据",
  imported: "导入数据",
  demo: "演示数据",
  missing: "数据暂缺",
};
export const limits = {
  heartRate: [30, 230],
  weight: [20, 350],
  bodyFat: [3, 65],
  steps: [0, 150000],
  mood: [1, 5],
  energy: [1, 5],
  fatigue: [1, 5],
  sleep: [0, 16],
};
export const escapeHTML = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export function cleanRecords(rows, profileId, source = "imported") {
  const valid = [],
    errors = [],
    seen = new Set();
  rows.forEach((r, i) => {
    if (
      !r ||
      !r.type ||
      r.value === null ||
      r.value === undefined ||
      r.value === ""
    ) {
      errors.push(`第 ${i + 1} 行数据暂缺`);
      return;
    }
    const value = Number(r.value),
      timestamp =
        typeof r.timestamp === "number" ? r.timestamp : Date.parse(r.timestamp),
      range = limits[r.type];
    if (
      !range ||
      !Number.isFinite(value) ||
      value < range[0] ||
      value > range[1] ||
      !Number.isFinite(timestamp)
    ) {
      errors.push(`第 ${i + 1} 行数值或时间不合理，请核实`);
      return;
    }
    const key = r.type + ":" + timestamp;
    if (seen.has(key)) return;
    seen.add(key);
    valid.push({
      id: profileId + ":" + key,
      profileId,
      type: r.type,
      value,
      timestamp,
      source,
    });
  });
  return { valid: valid.sort((a, b) => a.timestamp - b.timestamp), errors };
}
export function splitSleep(start, end) {
  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    end <= start ||
    end - start > 48 * 3600000
  )
    throw Error("请填写有效的睡眠起止时间（最长48小时）");
  const pieces = [];
  let cursor = start;
  while (cursor < end) {
    const next = new Date(cursor);
    next.setHours(24, 0, 0, 0);
    const stop = Math.min(end, next.getTime());
    pieces.push({ start: cursor, end: stop });
    cursor = stop;
  }
  return pieces;
}
export function validateProfile(p) {
  if (
    !String(p.name || "").trim() ||
    !Number.isFinite(p.age) ||
    p.age < 6 ||
    p.age > 110 ||
    !Number.isFinite(p.height) ||
    p.height < 80 ||
    p.height > 230
  )
    throw Error("请核实姓名、年龄（6–110）与身高（80–230厘米）");
  if (
    p.weight !== null &&
    (!Number.isFinite(p.weight) || p.weight < 20 || p.weight > 350)
  )
    throw Error("请核实体重");
  return p;
}
