export function updatePreference(weights, category, status, rating) {
  const next = { ...weights };
  const delta =
    status === "完成"
      ? 0.15
      : status === "采纳"
        ? 0.05
        : status === "忽略"
          ? -0.05
          : 0;
  next[category] = Math.max(
    0.1,
    Math.min(
      3,
      (next[category] || 1) +
        delta +
        (Number.isFinite(rating) ? (rating - 3) * 0.05 : 0),
    ),
  );
  return next;
}
export function profileWithMeasurements(profile, records) {
  const out = { ...profile };
  for (const type of ["weight", "bodyFat"]) {
    const latest = records
      .filter((r) => r.type === type)
      .sort((a, b) => b.timestamp - a.timestamp)[0];
    if (latest) {
      out[type] = latest.value;
      out[type + "Time"] = latest.timestamp;
    }
  }
  return out;
}
