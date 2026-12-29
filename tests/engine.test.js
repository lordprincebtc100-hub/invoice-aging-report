import { test } from "node:test";
import assert from "node:assert/strict";
import { calculate, example } from "../site/engine.js";
const [options, rows] = example;
test("worked example", () => {
  const result = calculate(options, rows);
  assert.equal(result[0], "600.00");
  assert.equal(result[2].length, rows.length);
});
test("row boundaries", () => {
  assert.throws(() => calculate(options, []));
  assert.throws(() => calculate(options, Array(51).fill(rows[0])));
  assert.equal(calculate(options, Array(50).fill(rows[0]))[2].length, 50);
});
test("reject missing or malformed values", () => {
  for (const v of [
    "",
    null,
    NaN,
    "-1",
    "1e4",
    "0.0000001",
    "1,000",
    "9".repeat(40),
  ]) {
    assert.throws(() => calculate([v], rows));
    assert.throws(() => calculate(options, [[v]]));
  }
});
test("domain boundaries", () => {
  assert.throws(() => calculate([1], [[10, 11, 2]]));
  assert.equal(calculate([30], [[10, 2, 30]])[0], "8.00");
});

test("reject malformed shapes and preserve the original inputs", () => {
  const copy = structuredClone(example);
  assert.throws(() => calculate([], rows));
  assert.throws(() => calculate(options, new Array(1)));
  assert.throws(() => calculate(options, [[...rows[0], 1]]));
  const invalid = structuredClone(rows);
  invalid[0][0] = [invalid[0][0]];
  assert.throws(() => calculate(options, invalid));
  calculate(options, rows);
  assert.deepEqual(example, copy);
});

test("Partial settlement at the threshold", () => {
  assert.equal(calculate([30], [[100, 40, 30], [100, 0, 29], [100, 100, 90]])[0], "60.00");
});

test("recovery target selects the fewest eligible open invoices", () => {
  const result = calculate([30, 210], [[100,40,30], [250,50,45], [500,0,29], [50,50,90]]);
  assert.equal(result[0], "260.00");
  assert.match(result[2][0][1], /Recovery priority 2/);
  assert.match(result[2][1][1], /Recovery priority 1/);
  assert.doesNotMatch(result[2][2][1], /Recovery priority/);
  assert.doesNotMatch(result[2][3][1], /Recovery priority/);
  assert.match(result[3], /Prioritised 2 of 2 eligible invoices.*Potential full-payment recovery 260.00 · Uncovered target 0.00/);
});

test("equal balances favour older eligible invoices and report uncovered target", () => {
  const result = calculate([30, 80], [[50,0,45],[50,0,60],[50,0,40]]);
  assert.match(result[2][1][1], /Recovery priority 1/);
  assert.match(result[2][0][1], /Recovery priority 2/);
  assert.doesNotMatch(result[2][2][1], /Recovery priority/);
  const short = calculate([30, 200], [[50,0,45], [50,0,40]]);
  assert.match(short[3], /Potential full-payment recovery 100.00 · Uncovered target 100.00/);
});

test("optional and legacy target disabled, invalid target rejected", () => {
  assert.deepEqual(calculate([30], rows),calculate([30,""], rows));
  assert.deepEqual(calculate([30], rows),calculate([30,0], rows));
  for (const invalid of ["-1","1e6","1.000","5000000001",null]) assert.throws(() => calculate([30,invalid],rows));
});
