import { cleanRecords } from "../core/data.js";
export function csvRows(text) {
  const rows = [];
  let row = [],
    cell = "",
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && (c === "," || c === "\n")) {
      row.push(cell.replace(/\r$/, ""));
      cell = "";
      if (c === "\n") {
        rows.push(row);
        row = [];
      }
    } else cell += c;
  }
  if (quoted) throw Error("CSV引号未闭合");
  if (cell || row.length) {
    row.push(cell.replace(/\r$/, ""));
    rows.push(row);
  }
  const headers = rows.shift()?.map((s) => s.replace(/^\uFEFF/, "").trim());
  if (!["type", "value", "timestamp"].every((k) => headers?.includes(k)))
    throw Error("CSV需含 type,value,timestamp 表头");
  return rows
    .filter((r) => r.some(Boolean))
    .map((r) => Object.fromEntries(headers.map((h, i) => [h, r[i]])));
}
export async function importFile(file, profileId, onProgress = () => {}) {
  if (file.size > 50 * 1024 * 1024) throw Error("文件超过50MB，请拆分后导入");
  let text = "";
  const decoder = new TextDecoder();
  for (let offset = 0; offset < file.size; offset += 262144) {
    text += decoder.decode(
      await file.slice(offset, offset + 262144).arrayBuffer(),
      { stream: true },
    );
    onProgress(Math.min(1, (offset + 262144) / file.size));
    await new Promise((r) => setTimeout(r, 0));
  }
  text += decoder.decode();
  if (typeof Worker !== "undefined")
    return new Promise((resolve, reject) => {
      const worker = new Worker(
        new URL("./import-worker.js", import.meta.url),
        { type: "module" },
      );
      worker.onmessage = ({ data }) => {
        worker.terminate();
        data.error ? reject(Error(data.error)) : resolve(data.result);
      };
      worker.onerror = () => {
        worker.terminate();
        reject(Error("文件解析失败，请检查文件格式"));
      };
      worker.postMessage({ text, name: file.name, profileId });
    });
  const rows = file.name.toLowerCase().endsWith(".json")
    ? JSON.parse(text)
    : csvRows(text);
  if (!Array.isArray(rows)) throw Error("JSON应为记录数组");
  return cleanRecords(rows, profileId);
}
