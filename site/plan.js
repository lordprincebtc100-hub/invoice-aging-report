import { calculate } from "./engine.js";

export const scenario = "No further payments for seven days. Current invoices are assumed due today";

// Evaluate on copies so the editable forecast and pinned results stay intact.
export function stress(settings, entries) {
  const options = settings.slice();
  const rows = entries.map(row => row.slice());
  for (const row of rows) row[2] = Number(row[2]) + 7;
  return calculate(options, rows);
}

const format = "invoice-aging-report/v2";
const legacyFormat = "invoice-aging-report/v1";
export function encode(options, rows, labels) {
  return JSON.stringify({ format, options, rows, labels }, null, 2);
}

export function decode(text) {
  const data = JSON.parse(text);
  if (![format, legacyFormat].includes(data?.format)) throw Error("Choose a plan saved by this calculator.");
  const { options, rows, labels } = data;
  const valid = value => typeof value === "string" && value.length <= 30 && !/[\r\n]/.test(value);
  if (!Array.isArray(options) || options.length !== (data.format === legacyFormat ? 1 : 2) || !options.every(valid) ||
      !Array.isArray(rows) || !rows.every(row => Array.isArray(row) && row.every(valid)) ||
      !Array.isArray(labels) || labels.length !== rows.length ||
      !labels.every(s => typeof s === "string" && s.length <= 45 && !/[\x00-\x1f]/.test(s)))
    throw Error("Invalid plan fields.");
  calculate(options, rows);
  // The calculator accepts surrounding spaces in pasted numeric fields.
  // Normalise them when reopening older plans as well.
  const normalised = options.map(s => s.trim());
  if (data.format === legacyFormat) normalised.push("");
  return [normalised, rows.map(row => row.map(s => s.trim())), labels];
}
