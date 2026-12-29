export const settings = [["Follow-up after (days)", "0", 1.0, 3650.0]];
export const columns = [
  ["Invoice total", "2", 0.0, 100000000.0],
  ["Paid", "2", 0.0, 100000000.0],
  ["Days overdue", "0", 0.0, 36500.0],
];
export const example = [
  [30],
  [
    [800, 200, 45],
    [350, 0, 5],
    [100, 100, 70],
    [200, 0, 0],
  ],
  ["INV-A", "INV-B", "INV-C", "INV-D"],
];
const decimal = (n) =>
  (n / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const money = decimal;

// Parse fixed precision fields from text to avoid floating point input rounding.
function parse(value, [label, precision, min, max]) {
  if (typeof value !== "string" && typeof value !== "number")
    throw Error(label + " is required.");
  const text = String(value).trim();
  if (precision === "time") {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(text))
      throw Error("Enter an appointment time.");
    return Number(text.slice(0, 2)) * 60 + Number(text.slice(3));
  }
  const [whole, fraction = ""] = text.split(".");
  if (
    text.length > 30 ||
    !/^\d+(?:\.\d+)?$/.test(text) ||
    fraction.length > Number(precision) ||
    Number(text) < min ||
    Number(text) > max
  )
    throw Error(
      label +
        " must be " +
        min +
        " to " +
        max +
        " with up to " +
        precision +
        " decimal places.",
    );
  return Number(whole + fraction.padEnd(Number(precision), "0"));
}
export function calculate(inputs, entries) {
  if (!Array.isArray(entries) || entries.length < 1 || entries.length > 50)
    throw Error("Include 1 to 50 rows.");
  if (!Array.isArray(inputs) || inputs.length !== settings.length)
    throw Error("Check the plan settings.");
  const [goal, second] = settings.map((field, i) => parse(inputs[i], field));
  const rows = Array.from(entries, (row, i) => {
    if (!Array.isArray(row) || row.length !== columns.length)
      throw Error("Check fields in row " + (i + 1));
    try {
      return columns.map((field, j) => parse(row[j], field));
    } catch (e) {
      throw Error("Row " + (i + 1) + ": " + e.message);
    }
  });
  let due = 0,
    open = 0,
    follow = 0;
  const lines = rows.map(([total, paid, days], i) => {
    if (paid > total)
      throw Error("Row " + (i + 1) + ": payment exceeds invoice total.");
    const balance = total - paid;
    open += balance;
    if (days > 0) due += balance;
    if (days >= goal) follow += balance;
    const band =
      days === 0
        ? "Current"
        : days <= 30
          ? "1–30 days"
          : days <= 60
            ? "31–60 days"
            : days <= 90
              ? "61–90 days"
              : "Over 90 days";
    return [
      !balance
        ? "Paid"
        : days >= goal
          ? "Follow up"
          : days
            ? "Overdue"
            : "Current",
      balance ? band : "Settled",
      money(balance),
    ];
  });
  return [
    money(follow),
    "Unpaid at or beyond follow-up threshold",
    lines,
    money(due) + " overdue · " + money(open) + " total outstanding",
  ];
}
