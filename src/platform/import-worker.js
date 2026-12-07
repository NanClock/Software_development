import { csvRows } from "./importer.js";
import { cleanRecords } from "../core/data.js";
self.onmessage = (event) => {
  try {
    const { text, name, profileId } = event.data;
    const rows = name.toLowerCase().endsWith(".json")
      ? JSON.parse(text)
      : csvRows(text);
    if (!Array.isArray(rows)) throw Error("JSON应为记录数组");
    self.postMessage({ result: cleanRecords(rows, profileId) });
  } catch (err) {
    self.postMessage({ error: err.message });
  }
};
