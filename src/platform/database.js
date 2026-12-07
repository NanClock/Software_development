export const STORES = [
  "profiles",
  "metrics",
  "activities",
  "plans",
  "conversations",
  "validation",
];
export function openDatabase(
  factory = globalThis.indexedDB,
  name = "gentle-day",
) {
  return new Promise((resolve, reject) => {
    if (!factory)
      return reject(Error("此浏览器无法使用本地数据库，请使用普通窗口。"));
    const request = factory.open(name, 1);
    request.onupgradeneeded = () => {
      for (const name of STORES) {
        const s = request.result.createObjectStore(name, { keyPath: "id" });
        s.createIndex("profileTime", ["profileId", "timestamp"]);
      }
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(Error("请关闭其他应用标签页后重试"));
    request.onsuccess = () => resolve(request.result);
  });
}
export function transaction(db, names, mode, work) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(names, mode);
    let result;
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || Error("事务已取消"));
    try {
      result = work(tx);
    } catch (e) {
      tx.abort();
      reject(e);
    }
  });
}
export async function all(db, name) {
  let rows;
  await transaction(db, [name], "readonly", (tx) => {
    tx.objectStore(name).getAll().onsuccess = (e) => (rows = e.target.result);
  });
  return rows;
}
export const put = (db, name, row) =>
  transaction(db, [name], "readwrite", (tx) => tx.objectStore(name).put(row));
export async function deleteProfile(db, id) {
  await transaction(db, STORES, "readwrite", (tx) => {
    for (const name of STORES) {
      const s = tx.objectStore(name);
      s.openCursor().onsuccess = (e) => {
        const c = e.target.result;
        if (c) {
          if (
            c.value.profileId === id ||
            (name === "profiles" && c.value.id === id)
          )
            c.delete();
          c.continue();
        }
      };
    }
  });
}
export async function snapshot(db) {
  const data = {};
  await transaction(db, STORES, "readonly", (tx) => {
    for (const name of STORES)
      tx.objectStore(name).getAll().onsuccess = (e) =>
        (data[name] = e.target.result);
  });
  return data;
}
export async function checksum(data) {
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
export async function backup(db) {
  const data = await snapshot(db);
  return { version: 1, data, checksum: await checksum(data) };
}
export async function validateBackup(file) {
  if (
    file.version !== 1 ||
    !file.data ||
    (await checksum(file.data)) !== file.checksum
  )
    throw Error("备份格式或校验和不正确");
  for (const name of STORES) {
    const rows = file.data[name];
    if (!Array.isArray(rows)) throw Error("缺少数据表 " + name);
    const ids = new Set();
    for (const row of rows) {
      if (
        !row ||
        typeof row.id !== "string" ||
        !row.id ||
        ids.has(row.id) ||
        !Number.isFinite(row.timestamp) ||
        typeof row.profileId !== "string"
      )
        throw Error("备份记录无效");
      ids.add(row.id);
    }
  }
  const profiles = new Set(file.data.profiles.map((p) => p.id));
  for (const name of STORES.slice(1))
    if (file.data[name].some((r) => !profiles.has(r.profileId)))
      throw Error("备份存在孤立记录");
  return file.data;
}
export async function restore(db, file) {
  const data = await validateBackup(file);
  await transaction(db, STORES, "readwrite", (tx) => {
    for (const name of STORES) {
      const s = tx.objectStore(name);
      s.clear();
      data[name].forEach((row) => s.put(row));
    }
  });
}
export function preference(key, value) {
  try {
    if (value !== undefined)
      localStorage.setItem("gentle:" + key, JSON.stringify(value));
    return JSON.parse(localStorage.getItem("gentle:" + key) || "null");
  } catch {
    return null;
  }
}
