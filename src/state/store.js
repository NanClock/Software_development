export function createStore(initial) {
  let value = initial;
  const listeners = new Set();
  return {
    get: () => value,
    set(update) {
      value =
        typeof update === "function" ? update(value) : { ...value, ...update };
      listeners.forEach((fn) => fn(value));
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
export function createBus() {
  const listeners = new Map();
  return {
    on(event, fn) {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event).add(fn);
      return () => listeners.get(event).delete(fn);
    },
    emit(event, data) {
      listeners.get(event)?.forEach((fn) => fn(data));
    },
  };
}
export function generation() {
  let n = 0;
  return { next: () => ++n, current: () => n, valid: (token) => token === n };
}
