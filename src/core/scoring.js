const clamp = (x, a = 0, b = 100) => Math.min(b, Math.max(a, x));
export function linearMap(value, knots) {
  if (!Number.isFinite(value)) return null;
  if (value <= knots[0][0]) return knots[0][1];
  for (let i = 1; i < knots.length; i++) {
    if (value <= knots[i][0]) {
      const [x0, y0] = knots[i - 1],
        [x1, y1] = knots[i];
      return y0 + ((value - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return knots.at(-1)[1];
}
export function score(records, calibration = null, now = Date.now()) {
  const latest = (type) =>
    records
      .filter(
        (r) =>
          r.type === type &&
          r.timestamp <= now &&
          r.timestamp >= now - 86400000 &&
          Number.isFinite(r.value),
      )
      .sort((a, b) => b.timestamp - a.timestamp)[0]?.value;
  const sleep = latest("sleep"),
    hr = records.filter(
      (r) =>
        r.type === "heartRate" &&
        r.timestamp <= now &&
        r.timestamp >= now - 86400000,
    ),
    steps = latest("steps"),
    m = latest("mood"),
    e = latest("energy");
  const values = [
    sleep === undefined ? null : clamp(100 - Math.abs(8 - sleep) * 18),
    hr.length
      ? clamp(
          100 -
            Math.abs(hr.reduce((a, r) => a + r.value, 0) / hr.length - 65) *
              1.5,
        )
      : null,
    steps === undefined ? null : clamp((steps / 8000) * 100),
    m === undefined && e === undefined
      ? null
      : (((m ?? e) + (e ?? m) - 2) / 8) * 100,
  ];
  const weights = [0.3, 0.2, 0.2, 0.3],
    total = values.reduce((s, v, i) => s + (v === null ? 0 : weights[i]), 0);
  if (!total)
    return {
      value: null,
      base: null,
      offset: 0,
      dimensions: values,
      weights: [0, 0, 0, 0],
      mask: 0,
    };
  const base = values.reduce((s, v, i) => s + (v ?? 0) * weights[i], 0) / total;
  const offset =
    calibration &&
    Number.isFinite(calibration.delta) &&
    Number.isFinite(calibration.timestamp)
      ? calibration.delta *
        0.3 *
        Math.exp(-Math.max(0, now - calibration.timestamp) / 86400000)
      : 0;
  return {
    value: Math.round(clamp(base + offset)),
    base,
    offset,
    dimensions: values,
    weights: weights.map((w, i) => (values[i] === null ? 0 : w / total)),
    mask: values.reduce((s, v, i) => s + (v === null ? 0 : 1 << i), 0),
  };
}
export function association(activity, observations, allActivities = []) {
  const obs = observations
      .filter((o) => Number.isFinite(o.value) && Number.isFinite(o.timestamp))
      .sort((a, b) => a.timestamp - b.timestamp),
    changes = [],
    baselines = [];
  const targets = allActivities.filter((a) => a.type === activity);
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  for (const a of targets) {
    const before = obs
        .filter((o) => o.timestamp <= a.end && o.timestamp >= a.end - 7200000)
        .at(-1),
      after = obs.filter(
        (o) => o.timestamp > a.end && o.timestamp <= a.end + 7200000,
      );
    if (!before || !after.length) continue;
    const controls = [];
    for (let i = 0; i < obs.length; i++) {
      const b = obs[i];
      if (
        Math.abs(
          new Date(b.timestamp).getUTCHours() - new Date(a.end).getUTCHours(),
        ) > 1 ||
        Math.abs(b.timestamp - a.end) < 7200000
      )
        continue;
      const later = obs.filter(
        (o) =>
          o.timestamp > b.timestamp && o.timestamp <= b.timestamp + 7200000,
      );
      if (
        !later.length ||
        targets.some(
          (x) =>
            x.end >= b.timestamp - 7200000 && x.end <= b.timestamp + 7200000,
        )
      )
        continue;
      controls.push(mean(later.map((o) => o.value)) - b.value);
    }
    if (controls.length) {
      changes.push(mean(after.map((o) => o.value)) - before.value);
      baselines.push(mean(controls));
    }
  }
  const n = changes.length,
    confidence = n / (n + 5);
  return {
    n,
    confidence,
    effect: n ? (mean(changes) - mean(baselines)) * confidence : null,
    label:
      confidence < 0.4
        ? "初步观察，样本较少"
        : confidence < 0.75
          ? "存在一定关联参考"
          : "规律较为稳定",
  };
}
export function statistics(rows) {
  const feedback = rows.filter((r) => r.kind === "feedback"),
    actions = rows.filter((r) => r.kind === "action");
  return {
    agreement: feedback.length
      ? Math.round(
          (feedback.filter((r) => r.agree).length / feedback.length) * 100,
        )
      : null,
    completion: actions.length
      ? Math.round(
          (actions.filter((r) => r.completed).length / actions.length) * 100,
        )
      : null,
    interactions: rows.length,
    improvement: actions
      .filter((r) => Number.isFinite(r.after) && Number.isFinite(r.before))
      .reduce((s, r, _, a) => s + (r.after - r.before) / a.length, 0),
  };
}
